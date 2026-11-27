import {parseInstantSpeech} from './src/lib/lexicon';
import {modelTurn,demoReply} from './voice';
const scriptUrl=p=>new URL(p,document.baseURI).href;
let library;
function loadVosk(){
  if(!library)library=new Promise((ok,no)=>{
    const tag=document.createElement('script');tag.src=scriptUrl('voice-assets/vosk.js');
    tag.onload=()=>ok(window.Vosk);tag.onerror=()=>{library=null;no(new Error('Speech download failed. Try again.'));};document.head.append(tag);
  });return library;
}
export async function deviceVoice({lang,microphone,signal,onEvent,onCaption,onStatus,onClose,onError,initialHistory=[],localDemo=false}){
  const ctx=new AudioContext();
  await ctx.resume();
  let model,recognizer,mic,processor,synth,output,nativeSpeech,ended=false,turn=0,answerId=0,muted=false;
  let history=initialHistory.slice(-6),request;
  function silence(){
    answerId++; if(output){try{output.stop();}catch{}output=null;}
    if(nativeSpeech){speechSynthesis.cancel();nativeSpeech=null;}
  }
  function close(){
    if(ended)return;ended=true;turn++;request?.abort();silence();processor?.disconnect();mic?.getTracks().forEach(t=>t.stop());
    recognizer?.remove();model?.terminate();synth?.terminate();ctx.close().catch(()=>{});onClose();
    signal.removeEventListener('abort',close);window.removeEventListener('pagehide',close);
  }
  signal.addEventListener('abort',close,{once:true});window.addEventListener('pagehide',close,{once:true});
  function speak(text){
    silence();const id=answerId;onStatus('speaking');
    function done(){if(!ended && id===answerId)onStatus('listening');}
    function portable(){
      if(ended || id!==answerId)return;
      if(!synth)synth=new Worker(scriptUrl('voice-assets/speech-worker.js'),{type:'module'});
      synth.onerror=()=>{onError('Voice playback failed. The full reply is on screen.');done();};
      synth.onmessage=e=>{
        if(ended||e.data.id!==answerId)return;
        if(!e.data.pcm?.length){onError('Voice playback failed. The full reply is on screen.');done();return;}
        const buffer=ctx.createBuffer(1,e.data.pcm.length,22050);buffer.copyToChannel(e.data.pcm,0);
        output=ctx.createBufferSource();output.buffer=buffer;output.connect(ctx.destination);output.onended=done;output.start();
      };
      synth.postMessage({id,text,lang});
    }
    const voice=window.speechSynthesis?.getVoices().find(v=>v.localService && v.lang.toLowerCase().startsWith(lang==='en'?'en':'hi'));
    if(!voice){portable();return;}
    nativeSpeech=new SpeechSynthesisUtterance(text);nativeSpeech.voice=voice;nativeSpeech.lang=voice.lang;
    nativeSpeech.onend=done;nativeSpeech.onerror=portable;speechSynthesis.speak(nativeSpeech);
  }
  async function send(text){
    if(ended||muted||!text.trim())return;
    const id=++turn;request?.abort();const controller=new AbortController();request=controller;silence();onCaption(text,false);onStatus('thinking');
    try{
      const result=localDemo?await demoReply(text.slice(0,400),lang):await modelTurn(text.slice(0,400),lang,history,controller.signal);
      if(id!==turn || ended)return;
      muted=result.events.some(e=>e.type==='red_flag');
      result.events.forEach(onEvent);onCaption(result.speech,true);speak(result.speech);
      if(result.mode==='limited')onError('Limited demo response. The model is temporarily unavailable.');
      history=[...history,{role:'user',content:text},{role:'assistant',content:result.speech}].slice(-6);
    }catch(e){if(id===turn&&!ended){onError(e.message);onStatus('listening');}}
  }
  try{
    if(microphone){
      try{mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1}});}
      catch{onError('Microphone unavailable. Type your question below.');}
      if(mic && !ended){
        onError('Preparing on-device speech recognition…');
        const Vosk=await loadVosk();signal.throwIfAborted();
        model=await Vosk.createModel(scriptUrl('voice-assets/'+(lang==='en'?'english':'hindi')+'.model'),-1);
        signal.throwIfAborted();recognizer=new model.KaldiRecognizer(ctx.sampleRate);
        recognizer.on('partialresult',e=>{
          const text=e.result.partial;if(!text||muted||ended)return;
          onCaption(text,false);silence();onStatus('listening');const parsed=parseInstantSpeech(text);
          if(parsed.regions.length)onEvent({type:'listen',regions:parsed.regions,effect:parsed.effect});
        });
        recognizer.on('result',e=>{if(e.result.text)void send(e.result.text);});
        processor=ctx.createScriptProcessor(4096,1,1);processor.onaudioprocess=e=>{if(!ended)recognizer.acceptWaveform(e.inputBuffer);};
        ctx.createMediaStreamSource(mic).connect(processor);processor.connect(ctx.destination);onError('');
      }
    }
    signal.throwIfAborted();onStatus('listening');return {close,hasMic:!!mic,send};
  }catch(e){if(ended){mic?.getTracks().forEach(t=>t.stop());model?.terminate();}else close();throw e;}
}
