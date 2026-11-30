import {trimHistory} from './src/lib/turn-history.mjs';
import {callerCaptions} from './src/lib/captions';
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
export async function negotiateOpenAI({sdp,lang,signal}){
  const challenge=await fetch(endpoint('challenge'),{signal});
  if(!challenge.ok)throw new Error('Could not start a secure call. Try again.');
  const {token}=await challenge.json();
  const solution=await proof(token);
  const response=await fetch(endpoint('openai-live'),{
    method:'POST',headers:{'Content-Type':'application/json'},signal,
    body:JSON.stringify({sdp,lang,token,solution})
  });
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||'OpenAI voice is unavailable. Try again or type instead.');
  return result;
}
export function endOpenAI(room){
  return fetch(endpoint('openai-live-close'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({room}),keepalive:true}).catch(()=>{});
}
export async function connect({lang, microphone, signal, onEvent, onCaption, onStatus, onClose, onError, onMeter, memory}) {
  const beatOutput = audibleBeats(onEvent);
  const LK = window.LivekitClient;
  const room = new LK.Room({singlePeerConnection:false,adaptiveStream:true});
  let agentIdentity="munde";
  let ended=false, admission, deadline, track, audio, readyTimer, probeTimer, agentReady=false, settleReady;
  const ready=new Promise(resolve=>{settleReady=resolve;});
  const captions = callerCaptions();
  let capture, micPublished=false, micSid, callerActive=false, captionTimer, awaitingWords=false;
  if(microphone)onMeter?.(side=>{
    const participant=side==='input'?room.localParticipant:room.remoteParticipants.get(agentIdentity);
    return beatOutput.level(side) ?? participant?.audioLevel ?? 0;
  });
  function checkOpen() {
    signal.throwIfAborted();
    if(ended)throw new Error(micFailure('disconnected'));
  }
  const english=lang==='en';
  function micFailure(reason) {
    if (reason==='NotAllowedError') return english
      ? 'Microphone access is blocked. Allow it in your browser’s site settings, or type your question.'
      : 'माइक्रोफ़ोन की अनुमति बंद है। ब्राउज़र की साइट सेटिंग में अनुमति दें या अपना सवाल लिखें।';
    return english ? 'No working microphone found. Check your input device, or type your question.'
      : 'माइक्रोफ़ोन नहीं मिल रहा। अपना इनपुट डिवाइस जाँचें या सवाल लिखें।';
  }
  function micDisconnected() {
    if(ended)return;
    onError?.(micFailure('disconnected'));
    void close();
  }
  async function close() {
    if (ended) return;
    ended=true; clearTimeout(captionTimer);clearTimeout(deadline);clearTimeout(readyTimer);clearInterval(probeTimer);settleReady(false);
    signal.removeEventListener('abort',close);
    window.removeEventListener('pagehide',close);
    track?.removeEventListener('ended',micDisconnected);track?.stop(); Promise.resolve(capture).then(s=>s?.getTracks().forEach(t=>t.stop()),()=>{});
    onMeter?.(null);beatOutput.close();audio?.remove(); release(); onClose(); await room.disconnect();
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
    checkOpen();
    if(microphone){
      onStatus('microphone');
      if(!navigator.mediaDevices?.getUserMedia) throw new Error(micFailure('unavailable'));
      capture=navigator.mediaDevices.getUserMedia({audio:{channelCount:{ideal:1},echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
      let stream;
      try {stream=await capture;} catch(error){throw new Error(micFailure(error.name));}
      track=stream.getAudioTracks()[0];
      if(ended){stream.getTracks().forEach(t=>t.stop());checkOpen();}
      if(!track || track.readyState!=='live')throw new Error(micFailure('unavailable'));
      track.addEventListener('ended',micDisconnected,{once:true});
      beatOutput.attach(stream,'input');
    }
    checkOpen();
    onStatus('connecting');
    const {token}=await json('challenge');
    const solution=await proof(token);
    checkOpen();
    admission=await json('token',{token,solution,lang});
    checkOpen();
    if(admission.room.startsWith('munde-dev-'))agentIdentity='munde-dev';
    const E=LK.RoomEvent;
    room.on(E.TrackSubscribed,(t,_pub,p)=>{
      if (!ended && p.identity===agentIdentity && t.kind==='audio') {
        if(microphone)agentJoined();
        sendMemory();audio?.remove();audio=t.attach(); audio.id='munde-audio'; document.body.append(audio);beatOutput.attach(audio.srcObject);
      }
    });
    if(E.TrackUnsubscribed)room.on(E.TrackUnsubscribed,(t,_pub,p)=>{
      if(p.identity===agentIdentity && audio?.srcObject?.getAudioTracks().includes(t.mediaStreamTrack)){
        beatOutput.attach(null);audio.remove();audio=null;
      }
    });
    room.on(E.ActiveSpeakersChanged,speakers=>{
      if(ended || !agentReady || (microphone && !micPublished))return;
      const hearing=micPublished && speakers.some(p=>p.identity===room.localParticipant.identity);
      if(hearing && !callerActive && !captionTimer && !awaitingWords){
        captionTimer=setTimeout(()=>{
          captionTimer=undefined;awaitingWords=true;
          onStatus('unclear');
        },5500);
      }
      callerActive=hearing;
      if(hearing && !awaitingWords)onStatus('hearing');
      else if(speakers.some(p=>p.identity===agentIdentity))onStatus('speaking');
      else if(awaitingWords)onStatus('unclear');
      else onStatus(micPublished?'listening':'textReady');
    });
    room.on(E.DataReceived,(bytes,p,_kind,topic)=>{
      if(ended || topic!=='munde.scene' || p?.identity!==agentIdentity) return;
      const msg=JSON.parse(new TextDecoder().decode(bytes));
      agentJoined();
      if(msg.type==='hello')sendMemory();
      else beatOutput.event(msg);
    });
    room.registerTextStreamHandler('lk.transcription',async (reader,p)=>{
      const attrs=reader.info.attributes||{};
      const segment=attrs['lk.segment_id']||reader.info.id;
      const caller=p.identity===room.localParticipant.identity || (micSid && attrs['lk.transcribed_track_id']===micSid);
      try {
        if(caller){
          const update=captions.open(segment,attrs['lk.transcription_final']==='true');
          const publish=words=>{
            const line=update(words);
            if(ended || !line)return;
            clearTimeout(captionTimer);captionTimer=undefined;
            if(awaitingWords){awaitingWords=false;onStatus(callerActive?'hearing':'listening');}
            onCaption(line,false);
          };
          if(reader[Symbol.asyncIterator]){
            let words='';
            for await(const chunk of reader){if(ended)return;words+=chunk;publish(words);}
          }else publish(await reader.readAll());
        }else if(p.identity===agentIdentity){
          let line='';
          for await(const part of reader){
            if(ended)return;
            if(!line && part){
              captions.assistantStarted(segment);
              clearTimeout(captionTimer);captionTimer=undefined;awaitingWords=false;
            }
            line+=part;
            onCaption(line,true);
          }
        }
      }catch(error){
        if(!ended && room.state!=='disconnected')onError?.(english?'Captions were interrupted. Please repeat the last phrase.':'शब्द दिखने में रुकावट आई। आख़िरी बात दोबारा कहें।');
      }
    });
    room.on(E.ParticipantDisconnected,p=>{if(p.identity===agentIdentity) void close();});
    room.on(E.Disconnected,close);
    await room.connect(admission.url,admission.token);
    checkOpen(); await room.startAudio();
    if(!agentReady){
      // On a cold worker the audio track and the text-stream handler become ready at different times.
      const ping=()=>{if(room.remoteParticipants.has(agentIdentity))room.localParticipant.publishData(
        new Uint8Array(0),{reliable:true,topic:'munde.ready',destinationIdentities:[agentIdentity]}).catch(()=>{});};
      readyTimer=setTimeout(()=>settleReady(false),45000);
      probeTimer=setInterval(ping,1500);
      ping();
    }
    deadline=setTimeout(close,Math.max(0,admission.deadline-Date.now()));
    if(track) {
      const publish=()=>room.localParticipant.publishTrack(track,{source:LK.Track.Source.Microphone});
      let publication;
      try {publication=await publish();}
      catch(error){if(error.name!=='OperationError') throw error; await new Promise(r=>setTimeout(r,400));checkOpen();publication=await publish();}
      micSid=publication.trackSid;micPublished=true;
    }
    if(!await ready)throw new Error('The voice worker could not join. Please try again.');
    clearTimeout(readyTimer);checkOpen();onStatus(micPublished?'listening':'textReady');
    return {close,hasMic:!!track,send:text=>room.localParticipant.sendText(text,{topic:'lk.chat'})};
  } catch(error) {release();await close();throw error;}
}
export async function modelTurn(text,lang,history,signal){
  const {token}=await json('challenge');
  const solution=await proof(token);signal.throwIfAborted();
  const payload={text,lang,history:history.slice(0,16),token,solution};
  const encoder=new TextEncoder();
  while(payload.history.length && encoder.encode(JSON.stringify(payload)).length>4000){
    // Prefer the opening complaint and the latest answer when the byte budget is tight.
    trimHistory(payload.history,2);
  }
  const r=await fetch(endpoint('turn'),{method:'POST',headers:{'Content-Type':'application/json'},signal,body:JSON.stringify(payload)});
  if(!r.ok)throw new Error((await r.json().catch(()=>({}))).error||'Could not reach Munde. Please try again.');
  return r.json();
}
