import {demoReply, modelTurn} from './voice';
import {playUtterance} from './src/lib/demo-playback';

export async function deviceVoice({lang, microphone, signal, onEvent, onCaption, onStatus, onError, onClose, localDemo}) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition, request, topic, closed = false, responding = false, urgent = false, turn = 0;
  let history = [];

  function listen() {
    if (closed || urgent) return;
    responding = false;
    onStatus('listening');
    try { recognition?.start(); } catch { /* Already listening. */ }
  }
  function close() {
    if (closed) return;
    closed = true;
    request?.abort();
    recognition?.abort();
    signal.removeEventListener('abort', close);
    onClose();
  }
  async function present(result, id, abort) {
    const events = result.events || [];
    const emergency = events.find(e => e.type === 'red_flag');
    if (emergency) {
      urgent = true;
      onEvent(emergency);
      await playUtterance(emergency.message, lang, abort, () => onStatus('speaking'));
      return;
    }
    const scene = events.find(e => e.type === 'scene');
    if (result.beats?.length && scene) {
      onEvent({type:'candidates', ids:scene.steps.map(step => step.picture)});
      for (const [index, beat] of result.beats.entries()) {
        if (abort.aborted) return;
        await playUtterance(beat.say, lang, abort, () => {
          const items = beat.show.filter(s => s.t === 'cards').flatMap(s => s.items);
          onEvent({v:2, type:'beat', turn:id, beat:index+1, show:beat.show, readings:result.readings});
          onEvent({...scene, steps:scene.steps.filter(step => items.includes(step.picture))});
          onCaption(beat.say, true);
          onStatus('speaking');
        });
      }
      if (abort.aborted) return;
      events.forEach(onEvent);
      topic = result.topic;
    } else {
      events.forEach(onEvent);
      await playUtterance(result.speech, lang, abort, () => {
        onCaption(result.speech, true);
        onStatus('speaking');
      });
    }
    if (!abort.aborted) listen();
  }
  async function send(text) {
    if (closed || urgent || !text.trim()) return;
    request?.abort();
    const controller = new AbortController();
    request = controller;
    const id = ++turn;
    responding = true;
    recognition?.abort();
    onEvent({type:'clear'});
    onCaption(text, false);
    onCaption('', true);
    onStatus('thinking');
    try {
      const result = localDemo ? await demoReply(text, lang, topic, controller.signal)
        : await modelTurn(text, lang, history, controller.signal);
      if (controller.signal.aborted) return;
      if (result.topic) topic = result.topic;
      if (!localDemo) history = [...history,{role:'user',content:text},{role:'assistant',content:result.speech}].slice(-6);
      void present(result, id, controller.signal).catch(() => {
        if (!controller.signal.aborted) { onError('Could not play the reply.'); listen(); }
      });
    } catch (e) {
      if (!controller.signal.aborted) { listen(); throw e; }
    }
  }
  if (microphone && Recognition) {
    recognition = new Recognition();
    recognition.lang = lang === 'en' ? 'en-IN' : 'hi-IN';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onresult = e => {
      if (closed || responding || urgent) return;
      const last = e.results[e.results.length-1];
      const text = last[0].transcript;
      if (last.isFinal) void send(text).catch(() => onError('Could not send the question. Try typing it.'));
      else onCaption(text, false);
    };
    recognition.onerror = e => {
      if (!recognition || closed || e.error === 'aborted' || e.error === 'no-speech') return;
      recognition.onend = null;
      recognition = null;
      onError(lang==='en' ? 'Microphone unavailable. Type your question below.' : 'माइक उपलब्ध नहीं है। अपना सवाल लिखें।');
    };
    recognition.onend = () => { if (!responding && !closed && !urgent) listen(); };
  }
  signal.throwIfAborted();
  signal.addEventListener('abort', close, {once:true});
  listen();
  return {send, close, hasMic:!!recognition};
}
