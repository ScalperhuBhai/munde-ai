// A reliable data packet can overtake the same turn's WebRTC jitter buffer.
// Use only the assistant's received audio. No microphone or persistence.
export function audibleBeats(deliver) {
  let ctx, source, analyser, samples, pending, timer;
  function cancel() {
    clearTimeout(timer);
    pending = null;
  }
  function release() {
    const batch = pending;
    cancel();
    for (const event of batch || []) deliver(event);
  }
  function attach(stream) {
    if (!stream || !window.AudioContext) return;
    try {
      ctx = new AudioContext();
      analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      samples = new Float32Array(analyser.fftSize);
      source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);
      ctx.resume().catch(()=>{});
    } catch { analyser = null; }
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
    source?.disconnect();
    ctx?.close().catch(()=>{});
  }
  return {attach,event,close};
}
