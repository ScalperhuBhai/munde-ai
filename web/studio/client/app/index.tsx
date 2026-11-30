import {useEffect,useRef,useState} from 'react';
import {ScanLine, Activity, ArrowRight, ArrowUpRight, BookOpen, ChevronRight, Footprints, HeartPulse, Keyboard, Mic, RotateCcw, Square, Thermometer} from 'lucide-react';
import {DEMO_SCENARIOS} from '../../src/lib/lexicon';
import {BeatPanel} from '../components/BeatPanel';
import {AnatomyStage} from '../components/AnatomyStage';
import {SpokenDiagram} from '../components/SpokenDiagram';
import {StepCardsRN} from '../components/StepCardsRN';
import {loadVoiceSdk} from '../../src/lib/voice-sdk';
import {useMunde} from '../context/MundeContext';

const icons={bp:Activity,knee:Footprints,fever:Thermometer,chest:HeartPulse};
const names={bp:'रक्तचाप',knee:'घुटने का दर्द',fever:'बुखार',chest:'सीने में दर्द'};

export default function HomeScreen(){
  const m=useMunde(),en=m.langCode==='en';
  const gallery=useRef(null),field=useRef(null);
  const [typing,setTyping]=useState(false);
  const active=m.callActive,scene=m.scene,shown=active||!!m.liveUserLine||!!scene.regions?.length||!!m.mundeCaption;
  const warmVoice=()=>{if(m.mode==='voice')void loadVoiceSdk().catch(()=>{});};
  const openField=()=>{setTyping(true);requestAnimationFrame(()=>field.current?.focus());};
  const reset=()=>{setTyping(false);m.handleResetSession();};
  useEffect(()=>{if(m.input)openField();},[m.input]);
  useEffect(()=>{if(!m.beat?.turn||!gallery.current||scene.redFlag)return;const b=gallery.current.getBoundingClientRect();if(b.top>=innerHeight||b.bottom<=0)gallery.current.scrollIntoView({block:'start'});},[m.beat?.turn,scene.redFlag]);
  const status=({microphone:en?'Allow the microphone…':'माइक की अनुमति दें…',connecting:en?'Connecting…':'जुड़ रहे हैं…',listening:en?'Listening':'सुन रहे हैं',hearing:en?'Hearing you':'आपको सुन रहे हैं',thinking:en?'Thinking…':'सोच रहे हैं…',speaking:en?'Munde is speaking':'मुंडे बोल रहा है'})[m.phase];
  return <main className="studio-home">
    <section className={'studio-hero'+(shown?' in-session':'')}><div className="hero-inner">
      <div className="hero-copy">
        {active && <div className="voice-state" role="status"><i/>{status|| (en?'Call active':'कॉल जारी है')}</div>}
        {shown?<h1 className="session-title">{scene.causeCaption || (en?'Your conversation':'आपकी बातचीत')}</h1>:<h1>{en?'How are you':'आज आप'}{' '}<em>{en?'feeling?':'कैसे हैं?'}</em></h1>}
        {!shown && <p className="intro">{en?'Say it in your own language — Munde shows it on your body and tells you what to eat, do and avoid.':'अपनी भाषा में तकलीफ़ बताइए — मुंडे शरीर पर दिखाएगा और बताएगा क्या खाएँ, क्या करें, किससे बचें।'}</p>}
        {m.liveUserLine && <p className="caller-line">“{m.liveUserLine}”</p>}
        {m.mundeCaption && <p className="assistant-line">{m.mundeCaption}</p>}
        {m.errorBanner && <p className="ui-error" role="alert">{m.errorBanner}</p>}
        <div className="hero-actions"><button className="speak-action" onPointerDown={active?undefined:warmVoice} aria-label={active?'End call':m.uiCopy.tapToSpeak} onClick={()=>void m.handleTalkToMunde()}>{active?<Square size={17}/>:<Mic size={20}/>} {active?(en?'End call':'कॉल समाप्त'):(en?'Talk to Munde':'मुंडे से बात करें')}</button>
        <button className="text-action" onClick={()=>{if(m.openaiCall)m.handleResetSession();warmVoice();openField();}}><Keyboard size={17}/>{m.openaiCall?(en?'End call and type':'कॉल बंद करके लिखें'):(en?'Type instead':'लिखकर पूछें')}</button>
        {shown&&!active&&<button className="reset-action" onClick={reset} aria-label="Reset session"><RotateCcw size={17}/></button>}</div>
        {(typing||active||!!m.input)&&!m.openaiCall&&<form className="studio-form" onSubmit={e=>{e.preventDefault();void m.sendText(m.input);}}><input ref={field} aria-label="Your health question" placeholder={en?'Type your question':'अपना सवाल लिखें'} maxLength={400} value={m.input} onChange={e=>m.setInput(e.target.value)}/><button disabled={m.isSending||!m.input.trim()} aria-label="Send"><ArrowRight size={19}/></button></form>}
        <p className="safety-line">{en?m.uiCopy.disclaimer:'स्वास्थ्य जानकारी, चिकित्सीय निदान नहीं।'} <a className="emergency-shortcut" href="tel:112">{en?'Emergency in India · 112':'भारत में आपातकाल · 112'}</a></p>
        {!['loading','offline'].includes(m.mode)&&<p className="voice-note" data-openai={m.openai?.available?'on':'off'}>{m.openai?.available?(en?'Voice by OpenAI · typing uses the free demo engine':'आवाज़: OpenAI · लिखे सवालों के लिए मुफ़्त डेमो'):(en?'OpenAI voice: key not set — using the free demo voice':'OpenAI आवाज़: कुंजी सेट नहीं — मुफ़्त डेमो आवाज़ चल रही है')}</p>}
        {m.latestMemory&&<div className="studio-memory">{m.uiCopy.mundeRemembers} · {m.latestMemory.complaint}<button onClick={m.handleForgetMemory}>{m.uiCopy.forget}</button></div>}
      </div>
      <div className="visual-column">
        {!shown?<div className="home-atlas"><div className="atlas-plate"><div className="atlas-orbit" aria-hidden="true"/><img className="atlas-engraving" src="./lib/munde-brain-715.gif" alt={en?'Historical anatomical illustration of the brain':'मस्तिष्क का शारीरिक चित्र'}/><div className="plate-caption"><span>{en?'Brain':'मस्तिष्क'}</span><button onClick={()=>m.navigate('/explore')}>{en?'Explore body':'शरीर देखें'} <ArrowUpRight size={15}/></button></div></div><nav className="atlas-shortcuts" aria-label={en?'Body map shortcuts':'शरीर के हिस्से'}><ScanLine size={18} aria-hidden="true"/>{[['head','Head','सिर'],['chest','Chest','सीना'],['right_knee','Right knee','दायाँ घुटना']].map(([id,title,hi])=><a key={id} href={'#/explore?region='+id}>{en?title:hi}<ArrowUpRight size={13}/></a>)}</nav></div>:
        <div className="beat-gallery" ref={gallery}><div className="session-body"><AnatomyStage enabled={active&&!scene.redFlag} lang={m.langCode} frozen={m.beat?.frozen && scene.body?.region===m.beat.body?.region} body={(m.phase==='listening'&&scene.body)||m.beat?.body||scene.body} regions={scene.regions} focus={scene.focus} effect={scene.effect} effectLevel={scene.effectLevel} reading={scene.reading} askBodyTap={scene.askBodyTap} askBodyTapCaption={scene.causeCaption||m.uiCopy.tapBodyPrompt} isSpeaking={m.phase==='speaking'} isListening={m.phase==='listening'} onRegionTap={m.handleBodyRegionTap}/>
          {active&&m.phase==='speaking'&&!scene.redFlag&&m.spokenCue&&<SpokenDiagram key={m.spokenCue[0]} topic={m.spokenCue} lang={m.langCode}/>}</div>
          {m.beat&&!scene.redFlag&&<BeatPanel beat={m.beat} zone={gallery} lang={m.langCode}/>}</div>}
      </div>
    </div></section>
    {!!scene.steps?.length&&<section className="studio-steps"><h2>{en?'Next steps':'अगले कदम'}</h2><StepCardsRN beat={m.beat} steps={scene.steps} reminders={m.reminders} en={en} onSaveReminder={m.addReminder}/></section>}
    <section className="studio-samples"><h2>{en?'Try a sample':'एक उदाहरण चुनें'}</h2><div className="sample-grid">{DEMO_SCENARIOS.map(s=>{const Icon=icons[s.id]||BookOpen;return <button key={s.id} aria-label={'Try '+s.label} onClick={()=>{setTyping(false);m.runDemoScenario(s);window.scrollTo({top:0});}}><Icon className="sample-icon" size={23}/><span>{en?s.label:names[s.id]}</span><ChevronRight size={16}/></button>;})}</div></section>
  </main>;
}
