// The browser API exposes voice names and locales, but no standard gender field.
const maleName = /\b(?:male|man|david|mark|alex|daniel|george|rishi|hemant|madhur|ravi|prabhat|aarav|aaron|oliver|fred|tom|james|guy)\b/i;
const copy = {
  en: ['What’s bothering you?', 'Try “My BP is 160”', 'Send', 'Listening…', 'Microphone unavailable. Type your concern below.'],
  hi: ['क्या तकलीफ़ है?', 'जैसे “मेरा बीपी 160 है”', 'भेजें', 'सुन रहा हूँ…', 'माइक उपलब्ध नहीं है। अपनी बात लिखें।'],
  hinglish: ['Kya takleef hai?', 'Jaise “Mera BP 160 hai”', 'Bhejein', 'Sun raha hoon…', 'Mic band hai. Apni baat likhein.'],
};
export function setupDemo({getLang, handle, status}) {
  const byId = id => document.getElementById(id);
  const input = byId('demo-input');
  const output = byId('demo-reply');
  const synth = window.speechSynthesis;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let request;
  let recognition;
  function reset() {
    request?.abort();
    request = null;
    if (recognition) {
      recognition.onresult = recognition.onerror = recognition.onend = null;
      recognition.abort();
      recognition = null;
    }
    synth?.cancel();
    input.value = '';
    output.textContent = '';
    status('');
  }
  function speak(text, lang) {
    const locale = lang === 'en' ? 'en' : 'hi';
    const voices = synth?.getVoices() || [];
    const voice = voices.find(v => v.lang.toLowerCase().startsWith(locale) && maleName.test(v.name));
    if (!voice) return;
    const line = new SpeechSynthesisUtterance(text);
    line.voice = voice;
    line.lang = voice.lang;
    synth.speak(line);
  }
  async function ask(text) {
    if (!text.trim()) return;
    reset();
    const current = new AbortController();
    request = current;
    const lang = getLang();
    try {
      const response = await fetch('/api/demo', {
        method: 'POST', signal: current.signal, headers: {'Content-Type':'application/json'},
        body: JSON.stringify({text, lang}),
      });
      if (!response.ok) throw new Error();
      const answer = await response.json();
      if (current !== request) return;
      for (const event of answer.events) handle(event);
      output.textContent = answer.speech;
      speak(answer.speech, lang);
    } catch (error) {
      if (current === request) {
        input.value = text;
        status('Could not load your reply. Try again.');
      }
    }
  }
  function listen() {
    reset();
    const mic = new Recognition();
    recognition = mic;
    mic.lang = getLang() === 'en' ? 'en-IN' : 'hi-IN';
    mic.onresult = event => ask(event.results[0][0].transcript.slice(0, 400));
    mic.onerror = () => { status(copy[getLang()][4]); input.focus(); };
    mic.onend = () => {
      recognition = null;
      if (byId('status').textContent === copy[getLang()][3]) status('');
    };
    try { mic.start(); status(copy[getLang()][3]); }
    catch { mic.onerror(); }
  }
  function enable() {
    byId('demo-panel').hidden = false;
    byId('talk').hidden = !Recognition;
    byId('talk').onclick = listen;
    synth?.getVoices();
    byId('demo-form').onsubmit = event => { event.preventDefault(); ask(input.value.trim()); };
  }
  function translate(lang) {
    const [heading, placeholder, send] = copy[lang] || copy.en;
    byId('demo-heading').textContent = heading;
    input.placeholder = placeholder;
    byId('demo-send').textContent = send;
  }
  return {enable, reset, translate};
}
