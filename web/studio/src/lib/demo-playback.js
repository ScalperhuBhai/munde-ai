// Resolve after this segment. Abort also releases a pending silent or spoken beat.
export function playUtterance(text, lang, signal, show) {
  return new Promise(resolve => {
    if (signal.aborted) { resolve(); return; }
    const synth = window.speechSynthesis;
    const prefix = lang === 'en' ? 'en' : 'hi';
    const voices = synth?.getVoices().filter(v => v.lang.toLowerCase().startsWith(prefix)) || [];
    const voice = voices.find(v => v.localService && /\b(male|david|ravi|daniel)\b/i.test(v.name)) ||
      voices.find(v => v.localService) || voices[0];
    let utterance, timer, shown = false, finished = false;
    function start() {
      if (!shown && !finished) { shown = true; show(); }
    }
    function finish() {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
      if (utterance) utterance.onstart = utterance.onend = utterance.onerror = null;
      resolve();
    }
    function abort() { finish(); if (utterance) synth.cancel(); }
    function silent() {
      if (finished) return;
      clearTimeout(timer);
      if (utterance) {
        utterance.onstart = utterance.onend = utterance.onerror = null;
        synth.cancel();
      }
      start();
      timer = setTimeout(finish, Math.min(6500, Math.max(1900, text.length * 55)));
    }
    signal.addEventListener('abort', abort, {once:true});
    if (!voice || !window.SpeechSynthesisUtterance) { silent(); return; }
    utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.onstart = () => {
      clearTimeout(timer);
      start();
      timer = setTimeout(silent, Math.max(15000, text.length * 160));
    };
    utterance.onend = () => { start(); finish(); };
    utterance.onerror = silent;
    timer = setTimeout(silent, 2500);
    try { synth.speak(utterance); } catch { silent(); }
  });
}
