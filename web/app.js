// Munde AI page controller: live call (LiveKit + Munde voice agent), scene playback, captions, memory, demo.
import { Body } from './body.js?v=8';
import { icon } from './icons.js?v=8';

const $ = (s) => document.querySelector(s);
import { setupDemo } from './demo.js';

const API = '/api';
const MEM_KEY = 'munde.memory.v1';
const T = {
  hinglish: { talk: 'Munde se baat karein', why: 'Wajah', todo: 'Kya karein', listening: 'Sun raha hoon…', speaking: 'Munde bol raha hai',
    connecting: 'Jud raha hai…', end: 'Call khatam', mute: 'Mute', unmute: 'Unmute', type: 'Likh kar poochhein…', send: 'Bhejein',
    remembers: 'Munde ko yaad hai', forget: 'Bhool jao', demo: 'Demo dekhein', micDenied: 'Mic band hai — likh kar baat karein.',
    hint: 'Boliye: "BP high hai aur left leg mein dard hai"', ended: 'Call khatam hui. Apna khayal rakhiye.' },
  hi: { talk: 'मुंडे से बात करें', why: 'वजह', todo: 'क्या करें', listening: 'सुन रहा हूँ…', speaking: 'मुंडे बोल रहा है',
    connecting: 'जुड़ रहा है…', end: 'कॉल खत्म', mute: 'म्यूट', unmute: 'अनम्यूट', type: 'लिखकर पूछें…', send: 'भेजें',
    remembers: 'मुंडे को याद है', forget: 'भूल जाओ', demo: 'डेमो देखें', micDenied: 'माइक बंद है — लिखकर बात करें।',
    hint: 'बोलिए: "मेरा बीपी बढ़ा है और बाएं पैर में दर्द है"', ended: 'कॉल खत्म हुई। अपना ख्याल रखिए।' },
  en: { talk: 'Talk to Munde', why: 'Why', todo: 'What to do', listening: 'Listening…', speaking: 'Munde is speaking',
    connecting: 'Connecting…', end: 'End call', mute: 'Mute', unmute: 'Unmute', type: 'Type your question…', send: 'Send',
    remembers: 'Munde remembers', forget: 'Forget', demo: 'Watch a demo', micDenied: 'Mic is off — you can type instead.',
    hint: 'Say: "My BP is high and my left leg hurts"', ended: 'Call ended. Take care.' },
};
let lang = localStorage.getItem('munde.lang') || 'en';
const t = (k) => (T[lang] || T.en)[k];

const body = new Body($('#stage-body'));
const state = { room: null, muted: false, timers: [], sentMemory: false };

// ---------------- memory (this device only) ----------------
function loadMem() { try { return JSON.parse(localStorage.getItem(MEM_KEY)) || { notes: [] }; } catch { return { notes: [] }; } }
function saveMem(m) { try { localStorage.setItem(MEM_KEY, JSON.stringify(m)); } catch { } renderMem(); }
function remember(note) {
  const m = loadMem(); note.date = new Date().toISOString().slice(0, 10);
  const same = m.notes.findIndex(n => n.complaint && note.complaint && n.complaint.toLowerCase() === note.complaint.toLowerCase());
  if (same >= 0) m.notes[same] = { ...m.notes[same], ...note, readings: { ...m.notes[same].readings, ...note.readings } };
  else m.notes.push(note);
  m.notes = m.notes.slice(-6); saveMem(m);
}
function renderMem() {
  const m = loadMem(), chip = $('#memory'), last = m.notes[m.notes.length - 1];
  if (!last) { chip.hidden = true; return; }
  const readings = Object.entries(last.readings || {}).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(', ');
  $('#memory-text').textContent = `${t('remembers')}: ${last.complaint}${readings ? ' · ' + readings : ''} · ${last.date}`;
  $('#memory-forget').textContent = t('forget');
  chip.hidden = false;
}
$('#memory-forget').onclick = () => { demo.reset(); activeScene = null; stopTimers(); localStorage.removeItem(MEM_KEY); renderMem(); body.clear(); body.focus('whole_body'); hidePanels(); };

// ---------------- scene playback ----------------
function later(ms, fn) { state.timers.push(setTimeout(fn, ms)); }
function stopTimers() { state.timers.forEach(clearTimeout); state.timers = []; }
function hidePanels() { for (const id of ['#cause', '#steps', '#gauge', '#redflag']) $(id).classList.remove('show'); }

function gauge(effect, intensity, reading) {
  const g = $('#gauge'); let html = '';
  if (effect === 'pressure') {
    const systolic = Number.parseInt(reading, 10);
    const ang = Number.isFinite(systolic) ? -90 + 180 * Math.max(0, Math.min(1, (systolic-60)/150)) : 0;
    html = `<svg viewBox="0 0 120 70"><path d="M10,62 A50,50 0 0 1 110,62" class="g-track"/><path d="M10,62 A50,50 0 0 1 60,12" class="g-ok"/><path d="M60,12 A50,50 0 0 1 95,26" class="g-warn"/><path d="M95,26 A50,50 0 0 1 110,62" class="g-high"/>
      <line x1="60" y1="62" x2="60" y2="20" class="g-needle" style="--a:${ang}deg"/><circle cx="60" cy="62" r="5" fill="#fff"/></svg><b>BP ${/^\d{2,3}(?:\/\d{2,3})?$/.test(reading) ? reading : ''}</b>`;
  } else if (effect === 'fever') html = `<div class="thermo"><i style="--h:${70 + intensity * 25}%"></i></div><b>°C</b>`;
  else if (effect === 'sugar') html = `<div class="meter sugar"><i style="--h:${60 + intensity * 35}%"></i></div><b>Sugar</b>`;
  else if (effect === 'fast_heartbeat') html = `<svg viewBox="0 0 120 40" class="ecg"><path d="M0,22 L20,22 L26,8 L32,34 L38,22 L60,22 L66,6 L72,36 L78,22 L120,22"/></svg><b>♥</b>`;
  else if (effect === 'dehydration') html = `<div class="meter water"><i style="--h:${35 - intensity * 20}%"></i></div><b>H₂O</b>`;
  else { g.classList.remove('show'); return; }
  g.innerHTML = html; g.classList.add('show');
}

const stepCues = {
  bp_cuff: /five minutes|पाँच मिनट|पांच मिनट|पाँच मिनिट|5 मि|recheck|re-check|नाप|measure/i,
  salt: /salt|नमक|namak/i, leg_raise: /raise|elevat|ऊँचा|ऊंचा|ऊपर|uncha/i,
  doctor: /doctor|डॉक्टर|चिकित्सक|medical advice/i, rest: /rest|आराम|aaram|aaraam/i,
  water: /water|drink|fluid|पानी|तरल|paani|pani/i, thermometer: /temperature|thermometer|तापमान|बुखार नाप/i,
  ice: /cold|ice|बर्फ|ठंड/i, heat: /warm|heat|गर्म/i, stretch: /stretch|खिंचा|स्ट्रेच/i,
  walk: /walk|चलें|टहल/i, breathe: /breath|साँस|सांस/i, sleep: /sleep|नींद|सोए/i,
};
let activeScene, shownSteps;
const shortLabel = value => String(value || '').trim().split(/\s+/).slice(0,6).join(' ');
function showStep(index) {
  const st = activeScene?.steps?.[index];
  if (!st || shownSteps.has(index)) return;
  shownSteps.add(index);
  const box = $('#steps');
  box.classList.add('show');
  const li = document.createElement('li');
  li.innerHTML = `${icon(st.icon, 'draw')}<span>${esc(shortLabel(st.label))}</span>`;
  box.querySelector('ol').appendChild(li);
  requestAnimationFrame(() => li.classList.add('in'));
}
function syncSteps(text) {
  (activeScene?.steps || []).forEach((st,i) => {
    if ((st.cue && text.toLowerCase().includes(st.cue.toLowerCase())) || text.toLowerCase().includes(st.label.toLowerCase()) || stepCues[st.icon]?.test(text)) showStep(i);
  });
}
function scene(s, restored = false) {
  stopTimers(); hidePanels();
  activeScene = s; shownSteps = new Set();
  body.scene(s); gauge(s.effect, s.intensity || .6, s.bp);
  if (!restored) try { const m = loadMem(); m.scene = s; localStorage.setItem(MEM_KEY, JSON.stringify(m)); } catch { }
  if (s.cause?.label) {
    $('#cause').innerHTML = `<small>${t('why')}</small><span class="cause-dot"></span><b>${esc(shortLabel(s.cause.label))}</b>`;
    $('#cause').classList.add('show');
  }
  $('#steps').innerHTML = `<small>${t('todo')}</small><ol></ol>`;
  if (restored || !state.room) (s.steps || []).forEach((_,i) => later(restored ? 0 : 1100 + i * 650, () => showStep(i)));
}
function redFlag(m) {
  stopTimers(); hidePanels(); body.clear(); (m.regions || []).forEach(r => body.glow(r, '#ff2d55'));
  activeScene = null; state.emergency = true; $('#caption').classList.remove('show');
  const n = '112';
  $('#redflag').innerHTML = `<div class="rf-pulse"></div>${icon('phone_112')}<b>${esc(m.message || 'Call 112 now')}</b>
    <a class="rf-call" href="tel:${n}">${n}</a><small>Emergency · आपातकाल</small>`;
  $('#redflag').classList.add('show');
  $('#redflag').scrollIntoView({block:'nearest', behavior:'instant'});
}
function handle(msg) {
  if (msg.type === 'hello') { sendMemory(true); return; }
  if (state.emergency && state.room && ['scene','listen','clear','remember'].includes(msg.type)) return;
  if (msg.type === 'scene') scene(msg);
  else if (msg.type === 'listen') { body.listen(msg.regions || [], msg.effect); }
  else if (msg.type === 'red_flag') redFlag(msg);
  else if (msg.type === 'clear') { activeScene = null; stopTimers(); hidePanels(); body.clear(); body.focus('whole_body'); }
  else if (msg.type === 'remember' && msg.note) remember(msg.note);
}
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------------- captions ----------------
let capTimer;
function caption(text) {
  syncSteps(text);
  const c = $('#caption'); c.textContent = text.trim().split(/\s+/).slice(-6).join(' '); c.classList.add('show');
  clearTimeout(capTimer); capTimer = setTimeout(() => c.classList.remove('show'), 4000);
}

// ---------------- call ----------------
function status(text, mode = '') { $('#status').textContent = text; document.body.dataset.mode = mode; }
async function solve(token) {
  const enc = new TextEncoder();
  for (let i = 0; i < 2e6; i++) {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(`${token}:${i}`)));
    if (h[0] === 0 && h[1] < 16) return String(i);
  }
  throw new Error('check failed');
}
function loadLK() {
  if (window.LivekitClient) return Promise.resolve(window.LivekitClient);
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/vendor/livekit-client-2.25.0.umd.js'; s.onload = () => ok(window.LivekitClient); s.onerror = no; document.head.appendChild(s); });
}
async function start() {
  if (state.room || state.starting) return;
  state.starting = true; state.muted = false; state.emergency = false;
  document.body.dataset.microphone='requesting';
  const capture = Promise.resolve().then(()=>navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}))
    .then(stream=>({stream}),error=>({error}));
  let published=false;
  status(t('connecting'), 'connecting');
  try {
    const [LK, ch] = await Promise.all([loadLK(), fetch(`${API}/challenge`).then(r => r.json())]);
    const solution = await solve(ch.token);
    const res = await fetch(`${API}/token`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lang, token: ch.token, solution }) });
    const j = await res.json();
    if (!res.ok) { status(j.error || 'Busy', 'idle'); return; }
    const room = new LK.Room({ singlePeerConnection: false, adaptiveStream: true, dynacast: true });
    state.room = room; state.sentMemory = false;
    const { RoomEvent, Track } = LK;
    room.on(RoomEvent.TrackSubscribed, (track, pub, participant) => { if (participant.identity === 'munde' && track.kind === Track.Kind.Audio) { const a = track.attach(); a.id = 'munde-audio'; document.body.appendChild(a); } });
    room.on(RoomEvent.DataReceived, (payload, p, kind, topic) => { if (p?.identity === 'munde' && topic === 'munde.scene') try { handle(JSON.parse(new TextDecoder().decode(payload))); } catch { } });
    room.on(RoomEvent.ActiveSpeakersChanged, (sp) => {
      const talking = sp.some(p => p.identity === 'munde');
      document.body.classList.toggle('munde-talking', talking);
      if (state.room && document.body.dataset.microphone !== 'unavailable') status(talking ? t('speaking') : t('listening'), 'live');
    });
    room.on(RoomEvent.ParticipantConnected, (p) => { if (p.identity === 'munde') sendMemory(); });
    room.on(RoomEvent.ParticipantDisconnected, p => { if (p.identity === "munde" && state.room === room) endCall(); });
    room.on(RoomEvent.Disconnected, () => { if (state.room === room) endCall(true); });
    room.registerTextStreamHandler('lk.transcription', async (reader, info) => {
      if (info.identity !== 'munde') return;
      let text = ''; for await (const chunk of reader) { text += chunk; caption(text); }
    });
    state.bookedRoom = j.room;
    await room.connect(j.url, j.token);
    await room.startAudio();
    state.deadline = setTimeout(() => { if (state.room === room) endCall(); }, Math.max(0,j.deadline-Date.now()));
    window.mundeRoom = room;
    if ([...room.remoteParticipants.values()].some(p => p.identity === 'munde')) sendMemory();
    try {
      document.body.dataset.micStage="capture";
      const {stream,error}=await capture;
      if(error) throw error;
      const track=stream.getAudioTracks()[0];
      document.body.dataset.micStage="publish";
      try {
        await room.localParticipant.publishTrack(track,{source:Track.Source.Microphone});
      } catch (error) {
        if (error.name !== 'OperationError' || room.state !== 'connected') throw error;
        // Retry after the initial WebRTC offer has settled.
        await new Promise(resolve=>setTimeout(resolve,400));
        await room.localParticipant.publishTrack(track,{source:Track.Source.Microphone});
      }
      state.micTrack=track; published=true;
      document.body.dataset.microphone='ready';
      status(t('listening'), 'live');
    } catch (error) {
      document.body.dataset.microphone='unavailable';
      document.body.dataset.micError=error.name || 'AudioError';
      console.warn('Munde microphone',document.body.dataset.micStage,document.body.dataset.micError);
      status(t('micDenied'), 'live'); $('#typebox').hidden = false;
    }
    $('#controls').hidden = false; $('#talk').hidden = true;
  } catch (e) { await endCall(); status('Could not connect. Try again.', 'idle'); }
  finally { state.starting = false; if (!published) capture.then(({stream})=>stream?.getTracks().forEach(track=>track.stop())); }
}
function sendMemory(retry = false) {
  if ((!retry && state.sentMemory) || !state.room) return; state.sentMemory = true;
  const m = loadMem();
  const payload = JSON.stringify({ notes: (m.notes || []).slice(-3), scene: m.scene || null });
  state.room.localParticipant.publishData(new TextEncoder().encode(payload), { reliable: true, topic: 'munde.memory', destinationIdentities: ['munde'] }).catch(() => { state.sentMemory = false; });
}
async function endCall(fromEvent = false) {
  const room = state.room; if (!room) return; state.room = null; clearTimeout(state.deadline);
  try { fetch(`${API}/done`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ room: state.bookedRoom || room.name }), keepalive: true }); } catch { }
  state.micTrack?.stop(); state.micTrack=null;
  if (!fromEvent) await room.disconnect();
  document.getElementById('munde-audio')?.remove();
  document.body.classList.remove('munde-talking');
  $('#controls').hidden = true; $('#talk').hidden = false; $('#typebox').hidden = true;
  status(t('ended'), 'idle');
}
$('#talk').onclick = start;
$('#end').onclick = () => endCall();
$('#mute').onclick = async () => {
  if (!state.room) return; state.muted = !state.muted;
  await state.room.localParticipant.setMicrophoneEnabled(!state.muted);
  $('#mute').textContent = state.muted ? t('unmute') : t('mute');
};
$('#kbd').onclick = () => { $('#typebox').hidden = !$('#typebox').hidden; $('#typein').focus(); };
$('#typebox').onsubmit = async (e) => {
  e.preventDefault(); const v = $('#typein').value.trim(); if (!v || !state.room) return;
  $('#typein').value = ''; await state.room.localParticipant.sendText(v, { topic: 'lk.chat' });
};

const demo = setupDemo({
  getLang: () => lang,
  handle,
  status,
});
// ---------------- language + boot ----------------
function setLang(l) {
  lang = l; localStorage.setItem('munde.lang', l); document.documentElement.lang = l === 'en' ? 'en' : 'hi';
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === l));
  $('#talk-label').textContent = t('talk'); demo.translate(l); $('#hint').textContent = '';
  $('#typein').placeholder = t('type'); $('#send').textContent = t('send'); $('#end').textContent = t('end');
  $('#mute').textContent = state.muted ? t('unmute') : t('mute'); renderMem();
}
document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => setLang(b.dataset.lang));
setLang(lang);
async function selectMode() {
  try {
    const res = await fetch(API + '/health');
    if (!res.ok) throw new Error();
    const health = await res.json();
    if (health.mode === 'demo') {
      demo.enable();
    } else if (health.mode === 'voice') {
      $('#talk').hidden = false;
      if (health.resting) {
        $('#talk-label').textContent = 'Munde is resting, try later';
        $('#talk').disabled = true;
      }
    } else throw new Error();
  } catch {
    status('Could not reach Munde. Reload to try again.');
  }
}
selectMode();
const mem = loadMem();
if (mem.scene) scene(mem.scene, true);
