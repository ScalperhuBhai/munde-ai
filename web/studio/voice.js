import {audibleBeats} from './src/lib/audible-beat';
 // Each visitor gets a short-lived, signed LiveKit room from the same-origin Munde API.
const endpoint = name => new URL('api/' + name, document.baseURI);
async function json(name, payload, signal) {
  const res = await fetch(endpoint(name), payload ? {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload),signal} : {});
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Voice service unavailable');
  return data;
}
export const checkMode = () => json('health');
export const demoReply = (text,lang,topic,signal) => json('demo',{text,lang,topic},signal);
async function proof(token) {
  const encoder = new TextEncoder();
  for (let i=0; i<2000000; i++) {
    const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(token + ':' + i)));
    if (!bytes[0] && bytes[1]<16) return String(i);
  }
  throw new Error('Connection check expired. Please try again.');
}
// Optional OpenAI voice: a signed challenge, then the browser's WebRTC offer goes to the same-origin API.
export async function negotiateOpenAI({sdp,lang,signal}){
  const challenge=await fetch(endpoint('challenge'),{signal});
  if(!challenge.ok)throw new Error('Could not start a secure call. Try again.');
  const {token}=await challenge.json();
  const solution=await proof(token);
  signal.throwIfAborted();
  const response=await fetch(endpoint('openai-live'),{
    method:'POST',headers:{'Content-Type':'application/json'},signal,
    body:JSON.stringify({sdp,lang,token,solution})
  });
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||'OpenAI voice is unavailable.');
  return result;
}
export function endOpenAI(room){
  return fetch(endpoint('openai-live-close'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({room}),keepalive:true}).catch(()=>{});
}
export async function connect({lang, microphone, signal, onEvent, onCaption, onStatus, onClose, memory}) {
  const beatOutput = audibleBeats(onEvent);
  const LK = window.LivekitClient;
  const room = new LK.Room({singlePeerConnection:false,adaptiveStream:true});
  let agentIdentity="munde";
  let ended=false, admission, deadline, track, audio, readyTimer, probeTimer, agentReady=false, settleReady;
  const ready=new Promise(resolve=>{settleReady=resolve;});
  onStatus('connecting');
  const capture = microphone ? navigator.mediaDevices?.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}).catch(()=>null) : null;
  async function close() {
    if (ended) return;
    ended=true; clearTimeout(deadline);clearTimeout(readyTimer);clearInterval(probeTimer);settleReady(false);
    signal.removeEventListener('abort',close);
    window.removeEventListener('pagehide',close);
    track?.stop(); Promise.resolve(capture).then(s=>s?.getTracks().forEach(t=>t.stop()));
    beatOutput.close();audio?.remove(); release(); onClose(); await room.disconnect();
  }
  function agentJoined(){
    if(ended)return;
    agentReady=true;clearTimeout(readyTimer);clearInterval(probeTimer);settleReady(true);
  }
  function sendMemory(){
    room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({...memory(),input:microphone?"voice":"text"})),{reliable:true,topic:'munde.memory',destinationIdentities:[agentIdentity]}).catch(()=>{});
  }
  function release() {
    if (!admission) return;
    fetch(endpoint('done'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({room:admission.room}),keepalive:true}).catch(()=>{});
    admission=null;
  }
  signal.addEventListener('abort',close,{once:true});
  window.addEventListener('pagehide',close,{once:true});
  try {
    const {token}=await json('challenge');
    const solution=await proof(token);
    signal.throwIfAborted();
    admission=await json('token',{token,solution,lang});
    signal.throwIfAborted();
    if(admission.room.startsWith('munde-dev-'))agentIdentity='munde-dev';
    const E=LK.RoomEvent;
    room.on(E.TrackSubscribed,(t,_pub,p)=>{
      if (!ended && p.identity===agentIdentity && t.kind==='audio') {
        if(microphone)agentJoined();
        sendMemory();audio=t.attach(); audio.id='munde-audio'; document.body.append(audio);beatOutput.attach(audio.srcObject);
      }
    });
    room.on(E.ActiveSpeakersChanged,sp=>{if(!ended && agentReady) onStatus(sp.some(p=>p.identity===agentIdentity)?'speaking':'listening');});
    room.on(E.DataReceived,(bytes,p,_kind,topic)=>{
      if(ended || topic!=='munde.scene' || p?.identity!==agentIdentity) return;
      const msg=JSON.parse(new TextDecoder().decode(bytes));
      agentJoined();
      if(msg.type==='hello')sendMemory();
      else beatOutput.event(msg);
    });
    room.registerTextStreamHandler('lk.transcription',async (reader,p)=>{
      let line=''; for await(const part of reader){line+=part;if(!ended) onCaption(line,p.identity===agentIdentity);}
    });
    room.on(E.ParticipantDisconnected,p=>{if(p.identity===agentIdentity) void close();});
    room.on(E.Disconnected,close);
    await room.connect(admission.url,admission.token);
    signal.throwIfAborted(); await room.startAudio();
    if(!agentReady){
      // On a cold worker the audio track and the text-stream handler become ready at different times.
      const ping=()=>{if(room.remoteParticipants.has(agentIdentity))room.localParticipant.publishData(
        new Uint8Array(0),{reliable:true,topic:'munde.ready',destinationIdentities:[agentIdentity]}).catch(()=>{});};
      readyTimer=setTimeout(()=>settleReady(false),45000);
      probeTimer=setInterval(ping,1500);
      ping();
    }
    deadline=setTimeout(close,Math.max(0,admission.deadline-Date.now()));
    const stream=await capture;
    signal.throwIfAborted();
    track=stream?.getAudioTracks()[0];
    if(track) {
      try {await room.localParticipant.publishTrack(track,{source:LK.Track.Source.Microphone});}
      catch(error){if(error.name!=='OperationError') throw error; await new Promise(r=>setTimeout(r,400));signal.throwIfAborted();await room.localParticipant.publishTrack(track,{source:LK.Track.Source.Microphone});}
    }
    if(!await ready)throw new Error('The voice worker could not join. Please try again.');
    clearTimeout(readyTimer);signal.throwIfAborted();onStatus('listening');
    return {close,hasMic:!!track,send:text=>room.localParticipant.sendText(text,{topic:'lk.chat'})};
  } catch(error) {release();await close();throw error;}
}
export async function modelTurn(text,lang,history,signal){
  const {token}=await json('challenge');
  const solution=await proof(token);signal.throwIfAborted();
  const r=await fetch(endpoint('turn'),{method:'POST',headers:{'Content-Type':'application/json'},signal,body:JSON.stringify({text,lang,history,token,solution})});
  if(!r.ok)throw new Error((await r.json().catch(()=>({}))).error||'Could not reach Munde. Please try again.');
  return r.json();
}
