// A reliable data packet can overtake the same turn's WebRTC jitter buffer.
// Use only the assistant's received audio. No microphone or persistence.
import {displayLevel} from './voice-level.js';

export function audibleBeats(deliver) {
  let ctx, source, analyser, samples, pending, timer, microphone, micAnalyser, micSamples;
  function cancel() {
    clearTimeout(timer);
    pending = null;
  }
  function release() {
    const batch = pending;
    cancel();
    for (const event of batch || []) deliver(event);
  }
  function attach(stream,side='output') {
    const input=side==='input';
    if(input){microphone?.disconnect();micAnalyser?.disconnect();microphone=micAnalyser=null;}
    else {
      // An old track can disappear while its diagram is waiting for playout.
      cancel();source?.disconnect();analyser?.disconnect();source=analyser=null;
    }
    if (!stream || !window.AudioContext) return;
    try {
      ctx ||= new AudioContext();
      const meter=ctx.createAnalyser();
      meter.fftSize=512;
      const node=ctx.createMediaStreamSource(stream);
      node.connect(meter);
      const buffer=new Float32Array(meter.fftSize);
      if(input){microphone=node;micAnalyser=meter;micSamples=buffer;}
      else {source=node;analyser=meter;samples=buffer;}
      ctx.resume().catch(()=>{});
    } catch { /* Playback and the SDK speaker-state fallback still work. */ }
  }
  function level(side){
    const meter=side==='input'?micAnalyser:analyser;
    const buffer=side==='input'?micSamples:samples;
    if(!meter || ctx?.state!=='running')return null;
    meter.getFloatTimeDomainData(buffer);
    return displayLevel(buffer);
  }
  function event(msg) {
    if (msg.type === 'beat' && analyser && ctx.state === 'running') {
      if (pending) release();
      pending = [msg];
      const arrived = performance.now();
      function listen() {
        analyser.getFloatTimeDomainData(samples);
        if (samples.some(x=>Math.abs(x)>.014) || performance.now()-arrived >= 1100) release();
        else timer=setTimeout(listen,10);
      }
      listen();
    } else if (pending && msg.beat_compat) {
      pending.push(msg);
    } else {
      if (msg.type==='red_flag' || msg.type==='freeze' || msg.type==='clear') cancel();
      if (msg.type==='beat_end' && pending) release();
      deliver(msg);
    }
  }
  function close() {
    cancel();
    attach(null,'input');attach(null);
    ctx?.close().catch(()=>{});
  }
  return {attach,event,close,level};
}
