import {rememberTurn} from './src/lib/turn-history.mjs';
import {playbackLevel} from './src/lib/voice-level.js';
import {modelTurn} from './voice';

// The recognizer and synthesizer may use the same speaker. Stop capture during playback.
export async function browserLanguage({lang,microphone,signal,onCaption,onEvent,onStatus,onActivity,onSpokenWords,onMeter,onError,onClose,locale}){
  const Recognition=window.SpeechRecognition || window.webkitSpeechRecognition;
  const synth=window.speechSynthesis;
  let recognizer, request, utterance, restart, capture=false, closed=false, urgent=false, finishing=false, turn=0, busy=false;
  const history=[];
  let audio,worker,source,outputLevel,wordTimer,rendering=false;
  if(microphone)onMeter?.(side=>side==='output'?outputLevel?.():null);
  if(microphone){try{audio=new AudioContext();void audio.resume().catch(()=>{});}catch{}}
  function stopOutput(){
    clearTimeout(wordTimer);
    outputLevel=null;
    if(utterance){
      utterance.onstart=utterance.onboundary=utterance.onend=utterance.onerror=null;
      synth.cancel();utterance=null;
    }
    if(source){source.onended=null;try{source.stop();}catch{}source=null;}
    if(rendering){worker?.terminate();worker=null;rendering=false;}
  }
  function stopInput(){
    clearTimeout(restart);
    if(recognizer){
      const r=recognizer;recognizer=null;
      r.onspeechstart=r.onspeechend=r.onend=r.onresult=r.onerror=null;r.abort();
    }
  }
  function listen(){
    if(closed || urgent || finishing || busy)return;
    onStatus(capture?'listening':'textReady');
    if(!capture)return;
    const r=new Recognition();recognizer=r;r.lang=locale;r.interimResults=true;r.continuous=false;
    const listening=()=>recognizer===r && !closed && !busy && !urgent;
    function heard(){onStatus('hearing');onActivity?.('input');}
    r.onspeechstart=()=>{if(listening())heard();};
    r.onspeechend=()=>{if(listening())onStatus('listening');};
    r.onresult=e=>{
      if(!listening())return;
      const words=Array.from(e.results,r=>r[0].transcript).join(' ').trim();
      if(!words)return;
      onCaption(words,false);heard();
      if(e.results[e.results.length-1].isFinal)void send(words);
    };
    function disabled(){
      capture=false;stopInput();onError('Speech input is unavailable for this language on this browser. Type your message below.');onStatus('textReady');
    }
    r.onerror=e=>{if(listening() && e.error!=='no-speech' && e.error!=='aborted')disabled();};
    r.onend=()=>{if(listening()){recognizer=null;onStatus('listening');restart=setTimeout(listen,250);}};
    try{r.start();}catch{disabled();}
  }
  function close(){
    if(closed)return;closed=true;onMeter?.(null);turn++;stopInput();request?.abort();
    stopOutput();worker?.terminate();audio?.close().catch(()=>{});signal.removeEventListener('abort',close);window.removeEventListener('pagehide',close);onClose();
  }
  function interrupt(){
    if(closed || urgent || finishing || !busy)return false;
    turn++;busy=false;request?.abort();stopOutput();listen();
    return true;
  }
  async function send(text){
    if(closed || urgent || finishing || !text.trim())return;
    const generation=++turn;busy=true;stopInput();request?.abort();
    stopOutput();
    request=new AbortController();onCaption(text,false);onStatus('thinking');onError('');
    let assistantRecord,replyText='';
    const current=()=>!closed && busy && turn===generation;
    const done=()=>{if(current()){if(assistantRecord)assistantRecord.content=replyText;clearTimeout(wordTimer);busy=false;utterance=null;source=null;outputLevel=null;if(finishing)close();else listen();}};
    const playing=()=>{if(current()){onStatus('speaking');onActivity?.('output');}};
    try{
      const result=await modelTurn(text.slice(0,400),lang,history,request.signal);
      if(closed||turn!==generation)return;
      finishing=result.finished===true;
      urgent=result.events.some(e=>e.type==='red_flag');
      result.events.forEach(onEvent);onCaption(result.speech,true);
      replyText=result.speech;assistantRecord={role:'assistant',content:microphone?'':replyText};
      rememberTurn(history,text,assistantRecord);
      const voice=synth?.getVoices().find(v=>v.lang.toLowerCase().split(/[-_]/)[0]===lang);
      if(!voice){
        if(!microphone || !audio){done();return;}
        if(!worker)worker=new Worker(new URL('voice-assets/speech-worker.js?marks=1',document.baseURI),{type:'module'});
        const unavailable=()=>{onError('Voice playback is unavailable. Your reply is on screen.');done();};
        worker.onerror=()=>{if(current()){worker.terminate();worker=null;rendering=false;unavailable();}};
        worker.onmessage=event=>{
          if(!current() || event.data.id!==generation)return;
          rendering=false;
          const pcm=event.data.pcm;
          if(!pcm?.length || audio.state!=='running'){unavailable();return;}
          const clip=audio.createBuffer(1,pcm.length,22050);clip.copyToChannel(pcm,0);
          source=audio.createBufferSource();source.buffer=clip;source.connect(audio.destination);
          const marks=event.data.marks||[];
          const started=audio.currentTime;
          let next=0;
          const followPlayback=()=>{
            if(!current() || next>=marks.length)return;
            const elapsed=(audio.currentTime-started)*1000;
            let end=0;
            while(next<marks.length && marks[next].ms<=elapsed)end=marks[next++].end;
            if(end){assistantRecord.content=result.speech.slice(0,end);onSpokenWords?.(assistantRecord.content);}
            if(next<marks.length)wordTimer=setTimeout(followPlayback,Math.max(20,Math.min(500,marks[next].ms-elapsed)));
          };
          source.onended=done;outputLevel=playbackLevel(audio,pcm,clip.sampleRate);source.start(started);playing();followPlayback();
        };
        rendering=true;
        worker.postMessage({id:generation,text:result.speech,lang});
        return;
      }
      utterance=new SpeechSynthesisUtterance(result.speech);utterance.voice=voice;utterance.lang=voice.lang;
      utterance.onstart=playing;utterance.onboundary=event=>{
        if(!current())return;
        onActivity?.('output');
        if(!Number.isInteger(event?.charIndex)||event.name==='sentence')return;
        const start=event.charIndex;
        let length=event.charLength;
        if(!length){
          const tail=result.speech.slice(start);
          const segments=typeof Intl.Segmenter==='function'?new Intl.Segmenter(locale,{granularity:'word'}).segment(tail):null;
          length=segments?.[Symbol.iterator]().next().value?.segment.length||Array.from(tail)[0]?.length||0;
        }
        if(length){assistantRecord.content=result.speech.slice(0,start+length);onSpokenWords?.(assistantRecord.content);}
      };
      utterance.onend=done;utterance.onerror=()=>{if(current()){onError('Voice playback is unavailable. Your reply is on screen.');done();}};
      synth.speak(utterance);
    }catch(e){if(turn===generation && !closed){onError(e.message);done();}}
  }
  signal.throwIfAborted();signal.addEventListener('abort',close,{once:true});window.addEventListener('pagehide',close,{once:true});
  synth?.getVoices();capture=Boolean(microphone && Recognition);listen();
  return {close,send,interrupt,get hasMic(){return capture;}};
}
