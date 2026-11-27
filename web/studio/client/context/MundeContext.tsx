import {spokenTopic} from '../components/SpokenDiagram';
import {deviceVoice} from '../../device-voice';
import {createContext,useContext,useEffect,useRef,useState} from 'react';
import {getLanguageOption,getUiCopy} from '../../src/lib/lexicon';
import {connect,checkMode,demoReply} from '../../voice';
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
  return {...empty,regions,focus,effect:effects.has(event.effect)?event.effect:null,
    causeCaption:event.cause?.label||'',steps:(event.steps||[]).map(s=>({icon:iconMap[s.icon]||s.icon,caption:s.label})),
    reading:bp?{label:'BP',type:'bp',unit:'mmHg',value:bp,secondaryValue:diastolic||undefined}:null};
}
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
function store(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
function routeFromHash(){const p=location.hash.slice(1);return ['/care','/explore','/profile'].includes(p)?p:'/';}

export function MundeProvider({children}){
  const [route,setRoute]=useState(routeFromHash),[langCode,language]=useState(()=>read('munde.studio.language','en'));
  const [spokenCue,setSpokenCue]=useState(null);
  const [phase,setPhase]=useState('home'),[scene,setScene]=useState(empty),[liveUserLine,userLine]=useState(''),[mundeCaption,caption]=useState('');
  const [input,setInput]=useState(''),[errorBanner,error]=useState(''),[mode,setMode]=useState('loading'),[callActive,active]=useState(false);
  const [visits,setVisits]=useState(()=>read('munde.studio.visits',[])),[reminders,setReminders]=useState(()=>read('munde.studio.care',[]));
  const live=useRef(null),opening=useRef(null),generation=useRef(0),urgent=useRef(false),lastScene=useRef(null),lastNotes=useRef([]),listening=useRef(null);
  const navigate=p=>{location.hash=p;setRoute(p);};
  useEffect(()=>{const change=()=>setRoute(routeFromHash());addEventListener('hashchange',change);
    checkMode().then(h=>setMode(h.resting?'resting':h.mode||'voice')).catch(()=>setMode('offline'));
    return ()=>{removeEventListener('hashchange',change);opening.current?.abort();};},[]);
  useEffect(()=>store('munde.studio.visits',visits),[visits]);
  useEffect(()=>store('munde.studio.care',reminders),[reminders]);
  lastNotes.current=visits.map(v=>v.note).filter(Boolean).slice(0,3).reverse();
  function reset(){
    setSpokenCue(null);generation.current++; opening.current?.abort();opening.current=null;live.current=null;urgent.current=false;
    listening.current?.abort();listening.current=null;window.speechSynthesis?.cancel();
    active(false);setPhase('home');error('');userLine('');caption('');setScene(empty);lastScene.current=null;
  }
  function accept(e,remember=true){
    if(urgent.current && e.type!=='red_flag')return;
    if(e.type==='red_flag'){setSpokenCue(null);urgent.current=true;setScene({...empty,redFlag:{message:e.message,number:'112',helpline_type:'emergency'}});caption(e.message);navigate('/');return;}
    if(e.type==='clear'){lastScene.current=null;setScene(empty);}
    if(e.type==='scene'){lastScene.current=e;setScene(visual(e));}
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
    let currentMode=mode;
    if(!['voice','browser','demo'].includes(currentMode)){
      try{const h=await checkMode();currentMode=h.resting?'resting':h.mode||'voice';setMode(currentMode);}
      catch{currentMode='offline';}
      if(opening.current || live.current)return live.current;
      if(!['voice','browser','demo'].includes(currentMode)){error('Live voice is unavailable. You can try a sample below.');return null;}
    }
    const controller=new AbortController(), id=++generation.current;
    opening.current=controller;urgent.current=false;error('');caption('');setScene(empty);active(true);setPhase('thinking');
    try{
      const adapter=currentMode==='voice'?connect:deviceVoice;
      const c=await adapter({localDemo:currentMode==='demo',onError:error,lang:langCode,microphone,signal:controller.signal,
        memory:()=>({notes:lastNotes.current,scene:visits[0]?.raw||null}),
        onEvent:e=>{if(id===generation.current)accept(e);},
        onStatus:p=>{if(id===generation.current)setPhase(p);},
        onCaption:(s,assistant)=>{
          if(id!==generation.current||urgent.current)return;
          (assistant?caption:userLine)(s);
          if(currentMode==='voice')setSpokenCue(assistant?spokenTopic(s,lastScene.current):null);
        },
        onClose:()=>{if(id===generation.current){live.current=null;opening.current=null;setSpokenCue(null);active(false);setPhase('ready');}}});
      if(controller.signal.aborted || id!==generation.current){await c.close();return null;}
      live.current=c;if(microphone&&!c.hasMic)error('Microphone unavailable. Type your question below.');return c;
    }catch(e){if(id===generation.current){error(e.message||'Could not start the call.');opening.current=null;setSpokenCue(null);active(false);setPhase('ready');}return null;}
  }
  function present(result,remember=false){
    result.events.forEach(e=>accept(e,remember));caption(result.speech);setPhase('ready');
    if(window.speechSynthesis){speechSynthesis.cancel();const text=new SpeechSynthesisUtterance(result.speech);text.lang=langCode==='en'?'en-IN':'hi-IN';speechSynthesis.speak(text);}
  }
  async function sendText(value){
    const text=value.trim();if(!text||urgent.current)return;error('');
    const c=await start(false);if(!c)return;
    try{userLine(text);setInput('');setPhase('thinking');await c.send(text);}catch{error('Message could not be sent. Try again.');}
  }
  async function talk(){
    if(callActive){reset();return;}
    await start(true);
  }
  function changeLanguage(code){if(callActive)reset();language(code);store('munde.studio.language',code);}
  const value={spokenCue,route,navigate,langCode,setLangCode:changeLanguage,langOption:getLanguageOption(langCode),uiCopy:getUiCopy(langCode),isRtl:false,
    phase,scene,liveUserLine,mundeCaption,errorBanner,voiceLevel:0,user:null,input,setInput,sendText,callActive,mode,visits,latestMemory:visits[0],reminders,
    handleTalkToMunde:talk,handleResetSession:reset,dismissRedFlag:reset,redFlagSpoken:scene.redFlag?.message,
    handleBodyRegionTap:r=>{if(urgent.current)return;navigate('/');setInput('I have pain in my '+r.replaceAll('_',' '));setScene(visual({regions:[r]}));},
    runDemoScenario:s=>{reset();navigate('/');userLine('Demo · '+s.label);present(examples[langCode==='en'?'en':'hi'][s.id]);},
    restoreVisitScene:v=>{reset();setScene(v.raw?visual(v.raw):empty);caption(v.complaint);navigate('/');},
    handleForgetMemory:()=>{reset();setVisits([]);setReminders([]);localStorage.removeItem('munde.memory.v1');},
    addReminder:s=>setReminders(a=>a.some(x=>x.title===s.caption)?a:[{id:Date.now(),title:s.caption,icon:s.icon,completed:false,scheduleLabel:'Next check-in'},...a]),
    toggleReminder:(id,completed)=>setReminders(a=>a.map(r=>r.id===id?{...r,completed}:r)),removeReminder:id=>setReminders(a=>a.filter(r=>r.id!==id))};
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useMunde=()=>useContext(Ctx);
