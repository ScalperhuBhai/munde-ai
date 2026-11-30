// Optional OpenAI realtime voice. Only used when the server reports OPENAI_API_KEY is set.
// Care questions are delegated back to Munde's own checked engine; the model only speaks the result.
import {audibleBeats} from './src/lib/audible-beat.js';
import {playUtterance} from './src/lib/demo-playback.js';

// Live transcript deltas have timestamps but no turn IDs. Preserve each speaker's
// fragments independently. Group for display; a caption boundary is never a clinical decision.
function transcriptTimeline(){
  let parts=[];
  const checkedEnds=new Set();
  function add(role,event,audible=true){
    if(typeof event.delta!=='string'||!event.delta||!Number.isFinite(event.start_ms)||!Number.isFinite(event.end_ms))return false;
    if(event.start_ms<0||event.end_ms<event.start_ms)return false;
    parts.push({role,text:event.delta.slice(0,1600),start:event.start_ms,end:event.end_ms,audible});
    parts.sort((a,b)=>a.start-b.start||a.end-b.end);
    if(parts.length>450)parts=parts.slice(-450);
    return true;
  }
  function turns(until=Infinity){
    const last={},result=[];
    for(const part of parts){
      if(part.start>until)break;
      const previous=last[part.role],other=last[part.role==='user'?'assistant':'user'];
      // A short overlap can be an acknowledgment while the same person continues.
      const gap=previous?part.start-previous.end:Infinity;
      // Replies can overlap the preceding speaker. The other speaker's most
      // recent audio and a completed care check both mark a possible handoff.
      const newTurn=!previous || gap>3500 || (gap>900 && other && other.end>=previous.end) ||
        (part.role==='user' && gap>350 && checkedEnds.has(previous.end));
      if(newTurn){
        const turn={role:part.role,content:part.text,heard:part.audible?part.text:'',start:part.start,end:part.end};
        result.push(turn);last[part.role]=turn;
      }else{
        previous.content+=part.text;if(part.audible)previous.heard+=part.text;previous.end=Math.max(previous.end,part.end);
      }
    }
    return result;
  }
  function checked(end){
    checkedEnds.add(end);
    if(checkedEnds.size>450)checkedEnds.delete(checkedEnds.values().next().value);
  }
  return {add,turns,checked};
}

function gatheredOffer(peer,signal){
  return new Promise((resolve,reject)=>{
    let timer;
    function clean(){
      clearTimeout(timer);peer.removeEventListener('icegatheringstatechange',read);
      signal.removeEventListener('abort',aborted);
    }
    function read(){
      if(peer.iceGatheringState!=='complete')return;
      clean();
      const offer=peer.localDescription;
      if(offer?.type==='offer' && typeof offer.sdp==='string')resolve(offer.sdp);
      else reject(Error('The browser did not provide a complete audio offer.'));
    }
    function aborted(){clean();reject(signal.reason||Error('Voice connection canceled.'));}
    timer=setTimeout(()=>{clean();reject(Error('Could not gather a voice connection route.'));},9000);
    signal.addEventListener('abort',aborted,{once:true});
    peer.addEventListener('icegatheringstatechange',read);
    if(signal.aborted)aborted();else read();
  });
}

// The reviewed closing or emergency line plays on this device so it is heard even as the call ends.
function playLocalLine(text,lang,locale,signal,done){
  playUtterance(text,lang,signal,()=>{}).then(()=>done(!signal.aborted),()=>done(false));
}

export async function openaiLive({lang,locale,microphone,signal,onEvent,onCaption,onStatus,onActivity,onMeter,onSpokenWords,onError,onClose,negotiate,endSession,delegateCare}){
  if(!microphone)throw Error('Choose text conversation to type a question.');
  if(!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection)throw Error('Live voice requires a browser with microphone and WebRTC support.');
  if(typeof negotiate!=='function'||typeof endSession!=='function')throw Error('Live voice is unavailable.');
  signal.throwIfAborted();
  const lifecycle=new AbortController(),closingLine=new AbortController();
  const meter=audibleBeats(onEvent),timeline=transcriptTimeline();
  const peer=new RTCPeerConnection(),channel=peer.createDataChannel('oai-events');
  const audio=document.createElement('audio');audio.autoplay=true;audio.id='munde-audio';
  const received=new Set(),tasksSeen=new Set();
  let mic,room,deadline,startTimer,poll,drain,disconnected,task;
  let transportEnded=false,serverClosing=false,waitingOnCaller=null;
  let settleTimer,checkRevision=0,latestInput=null,checkedInput=null,resultDelegation=null;
  let ended=false,closing=false,finishing=false,started=false,ready=false;
  let suppressAfter=null,lastUserEnd=-1,phase='',recentInput=0,recentOutput=0;
  let rejectStart,resolveStart;
  const opened=new Promise((ok,no)=>{resolveStart=ok;rejectStart=no;});
  const status=next=>{if(phase!==next){phase=next;onStatus(next);}};
  const command=(type,fields={})=>{
    if(channel.readyState!=='open')return false;
    try{channel.send(JSON.stringify({type,event_id:crypto.randomUUID(),...fields}));return true;}catch{return false;}
  };
  function release(id){
    if(id)try{Promise.resolve(endSession(id)).catch(()=>{});}catch{}
  }
  function requestServerClose(){
    if(!room || serverClosing)return;
    serverClosing=true;release(room);
  }
  function stopMedia(){
    clearTimeout(settleTimer);
    if(mic)for(const track of mic.getTracks()){track.onended=null;track.stop();}
    audio.muted=true;
    clearInterval(poll);meter.close();onMeter?.(null);
  }
  function detachTransport(){
    if(transportEnded)return;transportEnded=true;
    clearTimeout(disconnected);clearTimeout(drain);clearInterval(poll);
    channel.onclose=channel.onmessage=channel.onerror=null;peer.onconnectionstatechange=peer.ontrack=null;
    try{channel.close();}catch{}try{peer.close();}catch{}
    audio.srcObject=null;audio.remove();requestServerClose();room=null;
  }
  function dispose(){
    if(ended)return;ended=true;
    clearTimeout(deadline);clearTimeout(startTimer);
    lifecycle.abort();task?.abort();closingLine.abort();stopMedia();detachTransport();
    signal.removeEventListener('abort',close);window.removeEventListener('pagehide',leavePage);
    rejectStart(Error('Live voice connection ended.'));
    onClose();
  }
  function close(){
    if(ended || closing)return;
    closing=true;closingLine.abort();task?.abort();lifecycle.abort();stopMedia();
    awaitServerClose();
  }
  function awaitServerClose(){
    // Let the authenticated server issue the provider close and observe the
    // receipt while this primary transport is still present. Capture is off.
    requestServerClose();
    const finish=()=>finishing&&!closing?detachTransport():dispose();
    if(transportEnded || !room || channel.readyState!=='open'){finish();return;}
    if(!drain)drain=setTimeout(finish,8500);
  }
  function leavePage(){close();dispose();}
  function fail(message){
    if(ended||closing||finishing)return;
    if(ready)onError(message);else rejectStart(Error(message));
    close();
  }
  function confirmed(){
    if(started && channel.readyState==='open' && !ended && !closing){
      status('listening');resolveStart();
    }
  }
  function renderStatus(){
    if(ended||closing||finishing||!started)return;
    const now=performance.now(),input=meter.level('input'),output=meter.level('output');
    if(input>.09)recentInput=now+180;
    if(!audio.muted && output>.07)recentOutput=now+180;
    if(recentInput>now)status('hearing');
    else if(!audio.muted && recentOutput>now)status('speaking');
    else status(task?'thinking':'listening');
  }
  function scheduleCheck(delay){
    clearTimeout(settleTimer);
    settleTimer=setTimeout(()=>{
      if(ended||closing||finishing)return;
      if(meter.level('input')>.09){scheduleCheck(240);return;}
      void handleTask();
    },delay);
  }
  async function handleTask(){
    if(ended||closing||finishing||!latestInput||waitingOnCaller||checkedInput===latestInput)return;
    const revision=checkRevision,caller=latestInput,text=caller.content.trim();
    const controller=new AbortController();task=controller;waitingOnCaller=caller;
    const current=()=>!ended&&!closing&&!finishing&&!controller.signal.aborted&&task===controller&&revision===checkRevision;
    const report=content=>command('session.commentary.append',{delegation_id:resultDelegation,content});
    const timer=setTimeout(()=>controller.abort(),25000);
    try{
      if(!delegateCare || !text){
        audio.muted=false;
        report('No verified care result is available. Ask the caller to clarify.');return;
      }
      if(text.length>400){audio.muted=false;report('The caller’s question is too long for a verified care check. Ask which concern they would like to discuss first.');return;}
      const turns=timeline.turns();
      const pos=turns.findLastIndex(t=>t.role==='user'&&t.start===caller.start);
      const history=turns.slice(0,pos).filter(t=>t.heard.trim()).map(({role,heard})=>({role,content:heard.slice(-480)}));
      while(history.length>16)history.shift();
      const result=await delegateCare(text,lang,history,controller.signal);
      if(!current())return;
      if(!Array.isArray(result?.events)||typeof result.speech!=='string'||!result.speech.trim())throw Error();
      checkedInput=caller;
      timeline.checked(caller.end);
      const urgent=result.events.find(e=>e.type==='red_flag');
      if(urgent||result.finished===true){
        // The receiving track has no per-turn end marker. Play the reviewed
        // final line locally so completion corresponds to real playout.
        finishing=true;stopMedia();status('speaking');
        awaitServerClose();
        const line=urgent?.message||result.speech;
        result.events.forEach(onEvent);onCaption(line,true);onSpokenWords?.(line);
        playLocalLine(line,lang,locale,closingLine.signal,played=>{
          if(!played&&!closing&&!ended)onError('Audio playback ended early. The message is on screen.');
          close();
        });
        return;
      }
      result.events.forEach(onEvent);
      suppressAfter=null;audio.muted=false;
      report(result.speech.slice(0,1800));
    }catch{
      if(current() || (task===controller&&revision===checkRevision&&!closing&&!finishing&&!ended))
        fail('The care check timed out or was unavailable. Please try again.');
    }finally{
      clearTimeout(timer);
      if(task===controller){task=null;waitingOnCaller=null;}
    }
  }
  function handleMessage({data}){
    let e;try{e=JSON.parse(data);}catch{return;}
    if(e.type==='session.closed' && finishing && !closing){detachTransport();return;}
    if(e.type==='session.closed'){if(!started)rejectStart(Error('Live voice ended during connection.'));dispose();return;}
    if(ended||closing||finishing)return;
    if(e.event_id){if(received.has(e.event_id))return;received.add(e.event_id);if(received.size>1500)received.delete(received.values().next().value);}
    if(e.type==='error'){fail('The live voice provider could not continue this call.');return;}
    if(e.type==='session.started'){started=true;confirmed();return;}
    if(!started)return;
    if(e.type==='session.delegation.created'){
      const d=e.delegation;
      if(d?.target!=='client'||typeof d.id!=='string'||!d.id||tasksSeen.has(d.id))return;
      tasksSeen.add(d.id);if(tasksSeen.size>128)tasksSeen.delete(tasksSeen.values().next().value);
      if(latestInput && Number.isFinite(e.offset_ms) && e.offset_ms<latestInput.start-150)return;
      resultDelegation=d.id;scheduleCheck(420);return;
    }
    const input=e.type==='session.input_transcript.delta';
    if(!input && e.type!=='session.output_transcript.delta')return;
    const role=input?'user':'assistant';
    if(!timeline.add(role,e,input||!audio.muted))return;
    const turn=timeline.turns().findLast(t=>t.role===role);
    if(input){
      if(!latestInput || turn.start!==latestInput.start || turn.content!==latestInput.content){
        if(latestInput && turn.start!==latestInput.start)resultDelegation=null;
        latestInput=turn;checkRevision++;task?.abort();task=null;waitingOnCaller=null;
        if(delegateCare)audio.muted=true;
        scheduleCheck(1050);
      }
      lastUserEnd=Math.max(lastUserEnd,e.end_ms);
      if(meter.level('input')==null)recentInput=performance.now()+250;
    }else{
      if(delegateCare && latestInput && checkedInput!==latestInput)return;
      if(suppressAfter!==null){
        if(lastUserEnd<=suppressAfter || e.start_ms<lastUserEnd)return;
        suppressAfter=null;audio.muted=false;
      }
      if(meter.level('output')==null)recentOutput=performance.now()+250;
    }
    const words=input?turn.content:turn.heard;
    if(!words.trim())return;
    onActivity?.(input?'input':'output');onCaption(words,!input);
    if(!input)onSpokenWords?.(words);
    renderStatus();
  }
  function interrupt(){
    if(closing||ended||finishing)return;
    suppressAfter=lastUserEnd;audio.muted=true;recentOutput=0;
    clearTimeout(settleTimer);checkRevision++;task?.abort();task=null;waitingOnCaller=null;onSpokenWords?.('');status('listening');
  }
  channel.onmessage=handleMessage;channel.onopen=confirmed;
  channel.onclose=()=>{if(finishing&&!closing)detachTransport();else if(closing)dispose();else fail('The live voice connection closed.');};
  channel.onerror=()=>fail('The voice event connection failed.');
  peer.ontrack=e=>{
    if(ended||closing||finishing||e.track.kind!=='audio')return;
    const stream=e.streams[0]||new MediaStream([e.track]);audio.srcObject=stream;meter.attach(stream);
    audio.play().catch(()=>{if(!ended&&!closing)fail('Playback is blocked. Allow audio and start the call again.');});
  };
  peer.onconnectionstatechange=()=>{
    clearTimeout(disconnected);
    if(ended||closing||finishing)return;
    if(peer.connectionState==='failed')fail('The live audio connection failed.');
    if(peer.connectionState==='disconnected')disconnected=setTimeout(()=>fail('The live audio connection was lost.'),8000);
  };
  signal.addEventListener('abort',close,{once:true});window.addEventListener('pagehide',leavePage,{once:true});
  startTimer=setTimeout(()=>fail('Live voice connection timed out.'),27000);
  async function negotiateMedia(){
    status('microphone');
    mic=await navigator.mediaDevices.getUserMedia({audio:{channelCount:{ideal:1},echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    if(ended||closing){mic.getTracks().forEach(t=>t.stop());return;}
    const track=mic.getAudioTracks()[0];if(!track||track.readyState!=='live')throw Error('No working microphone found.');
    track.onended=()=>fail('The microphone was disconnected.');
    meter.attach(mic,'input');onMeter?.(side=>side==='output'&&audio.muted?0:meter.level(side));
    peer.addTrack(track,mic);document.body.append(audio);status('connecting');
    const offer=await peer.createOffer();await peer.setLocalDescription(offer);
    lifecycle.signal.throwIfAborted();
    const sdp=await gatheredOffer(peer,lifecycle.signal);
    const admission=await negotiate({sdp,lang,signal:lifecycle.signal});
    if(ended||closing){release(admission.room);return;}
    room=admission.room;
    if(typeof admission.sdp!=='string'||!room||!Number.isFinite(admission.deadline))throw Error('Invalid voice session.');
    deadline=setTimeout(close,Math.max(0,Math.min(admission.deadline-Date.now(),600000)));
    await peer.setRemoteDescription({type:'answer',sdp:admission.sdp});
    if(!ended&&!closing&&!finishing)poll=setInterval(renderStatus,100);
  }
  negotiateMedia().catch(error=>fail(error?.name==='NotAllowedError'?'Microphone permission was denied.':error?.message||'Could not connect live voice.'));
  try{await opened;clearTimeout(startTimer);ready=true;}
  catch(error){close();throw error;}
  return {close,interrupt,hasMic:true,send:async()=>{throw Error('Switch to text conversation to type a question.');}};
}
