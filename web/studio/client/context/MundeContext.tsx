import {loadVoiceSdk} from '../../src/lib/voice-sdk';
import {labelRegion} from '../../src/lib/body-labels';
import {spokenSentence} from '../../src/lib/captions';
import {loadCatalog,preloadPictures,legacyBeat} from '../../src/lib/beat-assets';
import {BeatClock} from '../../src/lib/beat-clock';
import {spokenTopic} from '../components/SpokenDiagram';
import {deviceVoice} from '../../device-voice';
import {createContext,useContext,useEffect,useRef,useState} from 'react';
import {getLanguageOption,getUiCopy} from '../../src/lib/lexicon';
import {connect,checkMode,demoReply,negotiateOpenAI,endOpenAI} from '../../voice';
import {careEvents} from '../../src/lib/care-events.mjs';
import examples from '../../examples.json';

const Ctx=createContext(null);
const empty={regions:[],focus:'full',effect:null,effectLevel:2,steps:[],causeCaption:'',reading:null,redFlag:null};
const regionAliases={brain:'head',kidneys:'back',spine:'back',intestines:'stomach',liver:'stomach',skin:'whole_body',veins:'arteries',nerves:'whole_body',bladder:'hips'};
const effects=new Set(['pain','pressure','flow','inflammation','nerve','fever','sugar','acid','breath']);
const iconMap={bp_cuff:'measure_bp',salt:'less_salt',leg_raise:'raise_leg',food_plate:'food',ice:'rest',thermometer:'doctor'};
function region(id){return regionAliases[id]||id?.replace(/^(.*)_(left|right)$/, '$2_$1').replace(/^(left|right)_hip$/,'hips');}
function visual(event){
  const regions=[...new Set((event.regions||[]).map(region))];
  const target=region(event.focus)||regions[0]||'whole_body';
  const focus=/knee|calf|foot|thigh/.test(target)?(target.startsWith('left')?'left_leg':'right_leg'):({head:'head',eyes:'head',lungs:'chest',heart:'heart_arteries',chest:'chest',stomach:'abdomen'})[target]||'full';
  const [bp,diastolic]=String(event.bp||'').split('/').map(Number);
  return {...empty,body:event.regions?.length?{region:event.focus||event.regions[0],effect:event.effect||'highlight',camera:event.focus==='whole_body'?'wide':'focus'}:null,regions,focus,effect:effects.has(event.effect)?event.effect:null,
    causeCaption:event.cause?.label||'',steps:(event.steps||[]).map(s=>({icon:iconMap[s.icon]||s.icon,sourceIcon:s.icon,picture:s.picture,mode:s.mode,caption:s.label})),
    reading:bp?{label:'BP',type:'bp',unit:'mmHg',value:bp,secondaryValue:diastolic||undefined}:null};
}
// OpenAI voice delegates each care question back to Munde's keyless, checked engine.
function careCheck(){
  let topic,turn=0;
  return async(text,lang,_history,signal)=>{
    const result=await demoReply(text,lang,topic,signal);
    if(result.topic)topic=result.topic;
    return {...result,events:careEvents(result,++turn)};
  };
}
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
function readRows(key,valid){
  const rows=read(key,[]);
  return Array.isArray(rows)?rows.filter(row=>row && ['number','string'].includes(typeof row.id) && valid(row)):[];
}
function readVisits(){
  return readRows('munde.studio.visits',v=>typeof v.complaint==='string').map(v=>{
    const raw=v.raw;
    const valid=raw && Array.isArray(raw.regions) && raw.regions.every(r=>typeof r==='string') &&
      (!raw.steps || (Array.isArray(raw.steps) && raw.steps.every(s=>s && typeof s.label==='string'))) &&
      (!raw.focus || typeof raw.focus==='string') && (!raw.cause?.label || typeof raw.cause.label==='string');
    return {...v,raw:valid?raw:null};
  });
}
function store(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
function routeFromHash(){const p=location.hash.slice(1).split('?')[0];return ['/care','/explore','/profile'].includes(p)?p:'/';}

export function MundeProvider({children}){
  const [route,setRoute]=useState(routeFromHash),[langCode,language]=useState(()=>getLanguageOption(String(read('munde.studio.language','en'))).code);
  const clock=useRef(new BeatClock());
  const [beat,setBeat]=useState(null);
  const [spokenCue,setSpokenCue]=useState(null);
  const [phase,setPhase]=useState('home'),[scene,setScene]=useState(empty),[liveUserLine,userLine]=useState(''),[mundeCaption,caption]=useState('');
  const [input,setInput]=useState(''),[errorBanner,error]=useState(''),[mode,setMode]=useState('loading'),[callActive,active]=useState(false);
  const [openai,setOpenai]=useState({available:false}),[openaiCall,setOpenaiCall]=useState(false),openaiReady=useRef(false);
  const [visits,setVisits]=useState(readVisits),[reminders,setReminders]=useState(()=>readRows('munde.studio.care',r=>typeof r.title==='string'));
  const sending=useRef(null), [isSending,setSending]=useState(false);
  const live=useRef(null),opening=useRef(null),generation=useRef(0),urgent=useRef(false),lastScene=useRef(null),lastNotes=useRef([]),listening=useRef(null);
  const navigate=p=>{location.hash=p;setRoute(p);};
  useEffect(()=>{const change=()=>setRoute(routeFromHash());addEventListener('hashchange',change);
    checkMode().then(h=>{setMode(h.resting?'resting':h.mode||'voice');setOpenai(h.openai||{available:false});openaiReady.current=!!h.openai?.available;}).catch(()=>setMode('offline'));
    return ()=>{removeEventListener('hashchange',change);opening.current?.abort();};},[]);
  useEffect(()=>store('munde.studio.visits',visits),[visits]);
  useEffect(()=>store('munde.studio.care',reminders),[reminders]);
  lastNotes.current=visits.map(v=>v.note).filter(Boolean).slice(0,3).reverse();
  function reset(){
    sending.current=null;setSending(false);setInput('');
    clock.current=new BeatClock();setBeat(null);setSpokenCue(null);generation.current++; opening.current?.abort();opening.current=null;live.current=null;urgent.current=false;
    listening.current?.abort();listening.current=null;window.speechSynthesis?.cancel();
    active(false);setOpenaiCall(false);setPhase('home');error('');userLine('');caption('');setScene(empty);lastScene.current=null;
  }
  function accept(e,remember=true){
    if(e.type==='candidates' && !urgent.current && Array.isArray(e.ids)){
      preloadPictures(e.ids).catch(()=>{});return;
    }
    if(clock.current.accept(e)){
      const body=e.show.find(s=>s.t==='body');
      setSpokenCue(null);
      setBeat(old=>({...e,body:body||(e.show.some(s=>s.t==='clear')?null:old?.body),frozen:false}));
      if(body)setScene(old=>({...old,...visual({regions:[body.region],focus:body.region,effect:body.effect,bp:e.readings?.bp})}));
      return;
    }
    if(e.type==='freeze' || e.type==='beat_end'){
      setBeat(old=>old?.turn===e.turn && (e.type==='freeze'||old.beat===e.beat)?{...old,frozen:true}:old);
      return;
    }
    if(e.type==='red_flag')setBeat(null);
    if(urgent.current && e.type!=='red_flag')return;
    if(e.type==='red_flag'){setSpokenCue(null);urgent.current=true;setScene({...empty,redFlag:{message:e.message,number:'112',helpline_type:'emergency'}});caption(e.message);navigate('/');return;}
    if(e.type==='clear'){setBeat(null);lastScene.current=null;setScene(empty);}
    if(e.type==='scene'){
      lastScene.current=e;setScene(visual(e));
      if(!e.beat_compat)setBeat(legacyBeat(e));
    }
    if(e.type==='listen' && e.regions?.length)setScene(visual(e));
    if(e.type==='remember' && remember && e.note){
      const note=e.note, raw=lastScene.current;
      if(!note.complaint || !(raw?.regions?.length || note.readings?.bp))return;
      const entry={id:Date.now(),createdAt:Date.now(),complaint:note.complaint,reading:note.readings?.bp,raw,note,causeCaption:raw?.cause?.label};
      setVisits(v=>[entry,...v.filter(x=>x.complaint!==entry.complaint)].slice(0,6));
    }
  }
  async function start(microphone){
    if(live.current)return live.current;
    if(opening.current)return null;
    const before=generation.current;
    let currentMode=mode;
    if(!['voice','browser','demo'].includes(currentMode)){
      try{const h=await checkMode();currentMode=h.resting?'resting':h.mode||'voice';setMode(currentMode);}
      catch{currentMode='offline';}
      if(before!==generation.current)return null;
      if(opening.current || live.current)return live.current;
      if(!['voice','browser','demo'].includes(currentMode)){error('Live voice is unavailable. You can try a sample below.');return null;}
    }
    const controller=new AbortController(), id=++generation.current;
    clock.current=new BeatClock();setBeat(null);opening.current=controller;urgent.current=false;error('');caption('');setScene(empty);active(true);setPhase('thinking');
    try{
      if(currentMode==='voice'){
        setPhase('connecting');
        await loadVoiceSdk();
        controller.signal.throwIfAborted();
      }
      const closed=()=>{if(id===generation.current){live.current=null;opening.current=null;setBeat(null);setSpokenCue(null);setOpenaiCall(false);active(false);setPhase('ready');}};
      // Keep the OpenAI fallback notice visible if the demo voice reports a later problem.
      let fallbackNote='';
      const callbacks={onError:(m:string)=>error(fallbackNote&&m?fallbackNote+' '+m:m),lang:langCode,microphone,signal:controller.signal,
        memory:()=>({notes:lastNotes.current,scene:visits[0]?.raw||null}),
        onEvent:e=>{if(id===generation.current)accept(e);},
        onStatus:p=>{if(id===generation.current)setPhase(p);},
        onCaption:(s,assistant)=>{
          if(id!==generation.current||urgent.current)return;
          if(assistant)caption(spokenSentence(s));else userLine(s);
          if(currentMode==='voice' && !clock.current.turn)setSpokenCue(assistant?spokenTopic(s,lastScene.current):null);
        },
        onClose:closed};
      let c=null,fallback='';
      if(microphone && openaiReady.current){
        // Optional OpenAI voice. Any failure falls back to the free demo voice in the same call.
        let started=false;
        setOpenaiCall(true);
        try{
          const {openaiLive}=await import('../../openai-live');
          c=await openaiLive({...callbacks,locale:langCode==='en'?'en-IN':'hi-IN',onClose:()=>{if(started)closed();},
            negotiate:negotiateOpenAI,endSession:endOpenAI,delegateCare:careCheck()});
          started=true;
        }catch(e){
          if(controller.signal.aborted || id!==generation.current)return null;
          setOpenaiCall(false);setPhase('thinking');
          fallback=(e?.message||'OpenAI voice is unavailable.')+(langCode==='en'?' Using the free demo voice.':' मुफ़्त डेमो आवाज़ चल रही है।');
          fallbackNote=fallback;
        }
      }
      if(!c){
        const adapter=currentMode==='voice'?connect:deviceVoice;
        c=await adapter({...callbacks,localDemo:currentMode==='demo'});
      }
      if(controller.signal.aborted || id!==generation.current){await c.close();return null;}
      live.current=c;
      if(fallback)error(fallback);
      else if(microphone&&!c.hasMic)error('Microphone unavailable. Type your question below.');
      return c;
    }catch(e){if(id===generation.current){error(e.message||'Could not start the call.');opening.current=null;setSpokenCue(null);setOpenaiCall(false);active(false);setPhase('ready');}return null;}
  }
  function present(result,remember=false){
    result.events.forEach(e=>accept(e,remember));caption(result.speech);setPhase('ready');
    if(window.speechSynthesis){speechSynthesis.cancel();const text=new SpeechSynthesisUtterance(result.speech);text.lang=langCode==='en'?'en-IN':'hi-IN';speechSynthesis.speak(text);}
  }
  async function sendText(value){
    const text=value.trim();
    if(!text || urgent.current || sending.current)return;
    const attempt=Symbol();
    sending.current=attempt;setSending(true);error('');
    try{
      const c=await start(false);
      if(!c || sending.current!==attempt || urgent.current)return;
      setPhase('thinking');
      await c.send(text);
      if(sending.current!==attempt || urgent.current)return;
      userLine(text);setInput(current=>current.trim()===text?'':current);
    }catch{
      if(sending.current===attempt && !urgent.current){
        setPhase('ready');error(langCode==='en'?'Message could not be sent. Try again.':'सवाल नहीं भेज पाए। फिर कोशिश करें।');
      }
    }finally{
      if(sending.current===attempt){sending.current=null;setSending(false);}
    }
  }
  async function talk(){
    if(callActive){reset();return;}
    await start(true);
  }
  function changeLanguage(code){if(callActive)reset();language(code);store('munde.studio.language',code);}
  const value={beat,spokenCue,route,navigate,langCode,setLangCode:changeLanguage,langOption:getLanguageOption(langCode),uiCopy:getUiCopy(langCode),isRtl:false,
    phase,scene,liveUserLine,mundeCaption,errorBanner,voiceLevel:0,user:null,input,setInput,sendText,isSending,callActive,mode,openai,openaiCall,visits,latestMemory:visits[0],reminders,
    handleTalkToMunde:talk,handleResetSession:reset,dismissRedFlag:reset,redFlagSpoken:scene.redFlag?.message,
    handleBodyRegionTap:r=>{if(urgent.current)return;navigate('/');const name=labelRegion(r.replace(/^(left|right)_(.+)$/,'$2_$1'),langCode);setInput(langCode==='en'?'I have a question about my '+name.toLowerCase():name+' के बारे में मेरा एक सवाल है');setScene(visual({regions:[r]}));},
    runDemoScenario:s=>{
      reset();navigate('/');
      if(mode==='demo'||mode==='loading'){
        const hindi={bp:'मेरा बीपी 160 है',knee:'मेरे दाएँ घुटने में दर्द है',fever:'मुझे बुखार है',chest:'मेरे सीने में दर्द है'};
        void sendText(langCode==='en'?s.finalText:hindi[s.id]);
      } else {userLine('Demo · '+s.label);present(examples[langCode==='en'?'en':'hi'][s.id]);}
    },
    restoreVisitScene:v=>{reset();setScene(v.raw?visual(v.raw):empty);caption(v.complaint);navigate('/');},
    handleForgetMemory:()=>{reset();lastNotes.current=[];setVisits([]);try{localStorage.removeItem('munde.memory.v1');}catch{}},
    clearReminders:()=>setReminders([]),
    addReminder:s=>setReminders(a=>a.some(x=>x.title===s.caption)?a:[{id:Date.now(),title:s.caption,icon:s.icon,completed:false,scheduleLabel:'Next check-in'},...a]),
    toggleReminder:(id,completed)=>setReminders(a=>a.map(r=>r.id===id?{...r,completed}:r)),removeReminder:id=>setReminders(a=>a.filter(r=>r.id!==id))};
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useMunde=()=>useContext(Ctx);
