import {useEffect,useMemo,useRef,useState} from 'react';
import {ScanLine, Activity, ArrowRight, ArrowUpRight, BookOpen, ChevronDown, ChevronRight, Footprints, HeartPulse, Keyboard, Mic, RotateCcw, Square, Thermometer} from 'lucide-react';
import {DEMO_SCENARIOS} from '../../src/lib/lexicon';
import {replyChoices} from '../../src/lib/heard-scene.mjs';
import {VoiceBubble} from '../components/VoiceBubble';
import {SamosaExample} from '../components/SamosaExample';
import {HeardScene} from '../components/HeardScene';
import {StoryStage,StoryExample} from '../components/StoryStage';
import {loadCatalog} from '../../src/lib/beat-assets';
import {currentSubtitle,foodMentions,storyFrames} from '../../src/lib/story-frames.mjs';
import {BeatPanel} from '../components/BeatPanel';
import {AnatomyStage} from '../components/AnatomyStage';
import {SpokenDiagram} from '../components/SpokenDiagram';
import {StepCardsRN} from '../components/StepCardsRN';
import {loadVoiceSdk} from '../../src/lib/voice-sdk';
import {useMunde} from '../context/MundeContext';

const icons={bp:Activity,knee:Footprints,fever:Thermometer,chest:HeartPulse};
const names={bp:'रक्तचाप',knee:'घुटने का दर्द',fever:'बुखार',chest:'सीने में दर्द'};

export default function HomeScreen(){
  const m=useMunde(),en=m.uiLang==='en';
  const gallery=useRef(null),field=useRef(null),strip=useRef(null);
  const [typing,setTyping]=useState(false);
  const active=m.callActive,scene=m.scene,shown=active||!!m.liveUserLine||!!scene.regions?.length||!!m.mundeCaption;
  const [bodyKey,showBody]=useState(null);
  const showBubble=active && m.voiceCall && !scene.redFlag && m.phase!=='textReady';
  const hasBody=Boolean(m.heard||scene.body||scene.regions?.length||(!m.beat?.withdrawn&&m.beat?.show?.length)||(m.phase==='speaking'&&m.spokenCue));
  const [example,setExample]=useState(()=>{const id=new URLSearchParams(location.search).get('watch');return ['food','samosa'].includes(id)?id:null;});
  const callerFilm=active&&m.heard&&!scene.redFlag;
  const [startHinglish,setStartHinglish]=useState(false);
  useEffect(()=>{
    if(!startHinglish||m.langCode!=='hinglish'||m.mode==='loading')return;
    setStartHinglish(false);if(!m.prefersOpenAI)void m.handleTalkToMunde();
  },[startHinglish,m.langCode,m.mode,m.prefersOpenAI]);
  const [catalog,setCatalog]=useState(null);
  useEffect(()=>{
    if(!active&&!example)return;
    let open=true;
    loadCatalog().then(rows=>{if(open)setCatalog(rows);}).catch(()=>{});
    return ()=>{open=false;};
  },[active,example]);
  const spokenFrames=useMemo(()=>storyFrames(m.beat,catalog,en,scene.steps),[m.beat,catalog,en,scene.steps]);
  const mentioned=useMemo(()=>foodMentions(m.callerWords,catalog,en,m.extended),[m.callerWords,catalog,en,m.extended]);
  const callerFrame=!!mentioned.length && !m.heard;
  const frames=callerFrame?mentioned:spokenFrames;
  const storyAvailable=active&&m.voiceCall&&!scene.redFlag&&!m.heard&&frames.length>0;
  const stageKey=callerFrame?'caller':m.beat?.legacy||m.beat?.localSteps?'legacy-'+frames.map(f=>f.key+f.title).join('|'):(m.beat?.turn+'-'+m.beat?.beat);
  const canSwitch=storyAvailable&&Boolean(scene.regions?.length||m.beat?.body);
  const storyVisible=storyAvailable&&!(canSwitch&&bodyKey===stageKey);
  useEffect(()=>{if(!active)showBody(null);},[active]);
  function closeExample(){
    setExample(null);
    const url=new URL(location.href);if(url.searchParams.has('watch')){url.searchParams.delete('watch');history.replaceState(history.state,'',url);}
  }
  const [phone,setPhone]=useState(()=>matchMedia('(max-width:740px)').matches);
  const [transcriptOpen,setTranscriptOpen]=useState(false);
  const compact=active && m.voiceCall && phone && !(m.extended && (m.errorBanner || m.phase==='textReady'));
  useEffect(()=>{
    const query=matchMedia('(max-width:740px)');
    const resize=()=>setPhone(query.matches);
    query.addEventListener('change',resize);
    return ()=>query.removeEventListener('change',resize);
  },[]);
  useEffect(()=>{
    if(compact)window.scrollTo(0,0);
    else setTranscriptOpen(false);
  },[compact]);
  // Consume a request made by the Live talk link in this tab exactly once.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (m.mode==='loading' || url.searchParams.get('talk') !== '1') return;
    url.searchParams.delete('talk');
    history.replaceState(history.state, '', url);
    let requestedAt = 0;
    try {
      requestedAt = Number(sessionStorage.getItem('munde.liveTalkRequestedAt'));
      sessionStorage.removeItem('munde.liveTalkRequestedAt');
    } catch { /* The studio's own microphone button remains available. */ }
    const age = Date.now() - requestedAt;
    if (!m.prefersOpenAI && requestedAt > 0 && age >= 0 && age < 60000) void m.handleTalkToMunde();
  }, [m.mode,m.prefersOpenAI]);
  const warmVoice=()=>{if(m.mode==='voice'&&!m.prefersOpenAI)void loadVoiceSdk().catch(()=>{});};
  const openField=()=>{if(compact)setTranscriptOpen(true);setTyping(true);requestAnimationFrame(()=>field.current?.focus());};
  function beginTyping(initial=''){
    if(m.openaiCall){m.handleResetSession();if(initial)m.setInput(initial);}
    else if(initial)m.setInput(initial);
    openField();
  }
  function toggleTranscript(){
    setTranscriptOpen(!transcriptOpen);
    requestAnimationFrame(()=>{
      if(transcriptOpen)window.scrollTo(0,0);
      else strip.current?.scrollIntoView({block:'start'});
    });
  }
  const reset=()=>{setTyping(false);m.handleResetSession();};
  useEffect(()=>{if(m.input)openField();},[m.input]);
  const status=({unclear:en?'Voice detected. Check the language or try that phrase again.':'आवाज़ आ रही है। भाषा जाँचें या वही बात दोबारा कहें।',microphone:en?'Waiting for microphone access…':'माइक्रोफ़ोन की अनुमति का इंतज़ार…',hearing:en?'Hearing you':'आपकी आवाज़ आ रही है',textReady:en?'Ready for your message':'अपना सवाल लिखें',connecting:en?'Connecting…':'जुड़ रहे हैं…',listening:en?'Listening':'सुन रहे हैं',thinking:en?'Thinking…':'सोच रहे हैं…',speaking:en?'Munde is speaking':'मुंडे बोल रहा है'})[m.phase];
  const voiceStatus=<div className="voice-state" role="status"><i aria-hidden="true"/>{status||(en?'Call active':'कॉल जारी है')}</div>;
  const conversation=<div className="hero-copy" id={compact?"call-transcript":undefined} hidden={compact&&!transcriptOpen}>
        {active && !compact && voiceStatus}
        {shown?<h1 className="session-title">{scene.causeCaption || (en?'Your conversation':'आपकी बातचीत')}</h1>:<h1>{en?'How are you':'आज आप'}{' '}<em>{en?'feeling?':'कैसे हैं?'}</em></h1>}
        {!shown && m.extended && !m.prefersOpenAI && <p className="intro">Speak or type in {m.langOption.label}. Microphone support varies by browser. Your browser may send microphone audio to its speech service.</p>}
        {!shown && !m.extended && !m.prefersOpenAI && <p className="intro">{en?'Say it in your own language — Munde shows it on your body and tells you what to eat, do and avoid.':'अपनी भाषा में तकलीफ़ बताइए — मुंडे शरीर पर दिखाएगा और बताएगा क्या खाएँ, क्या करें, किससे बचें।'}</p>}
        {!shown && m.prefersOpenAI && <p className="intro">{en?'Say it in your own language — Munde shows it on your body and tells you what to eat, do and avoid.':'अपनी भाषा में तकलीफ़ बताइए — मुंडे शरीर पर दिखाएगा और बताएगा क्या खाएँ, क्या करें, किससे बचें।'}</p>}
        {m.liveUserLine && <div className="caller-transcript"><p dir="auto" lang={m.langOption.bcp47} className="caller-line">“{m.liveUserLine}”</p>
          {active && !scene.redFlag && <button type="button" className="edit-transcript" onClick={()=>beginTyping(m.liveUserLine)}>{en?'Correct words':'शब्द सुधारें'}</button>}</div>}
        {m.mundeCaption && <p dir="auto" lang={m.langOption.bcp47} className="assistant-line">{m.mundeCaption}</p>}
        {m.errorBanner && !compact && <p className="ui-error" role="alert">{m.errorBanner}</p>}
        <div className="hero-actions"><button className="speak-action" onPointerDown={active?undefined:warmVoice} aria-label={active?'End call':m.uiCopy.tapToSpeak} onClick={()=>void m.handleTalkToMunde()}>{active?<Square size={17}/>:<Mic size={20}/>} {active?(en?'End call':'कॉल समाप्त'):(en?'Talk to Munde':'मुंडे से बात करें')}</button>
        <button className="text-action" onClick={()=>beginTyping()}><Keyboard size={17}/>{m.openaiCall?(en?'End call and type':'कॉल बंद करके लिखें'):(en?'Type instead':'लिखकर पूछें')}</button>
        {shown&&!active&&<button className="reset-action" onClick={reset} aria-label="Reset session"><RotateCcw size={17}/></button>}</div>
        {(typing||!!m.input||(active&&m.extended&&!m.openaiCall)||(active&&!!m.errorBanner))&&!m.openaiCall&&<form className="studio-form" onSubmit={e=>{e.preventDefault();void m.sendText(m.input);}}><input ref={field} aria-label="Your health question" placeholder={en?'Type your question':'अपना सवाल लिखें'} maxLength={400} value={m.input} onChange={e=>m.setInput(e.target.value)}/><button disabled={m.isSending||!m.input.trim()} aria-label="Send"><ArrowRight size={19}/></button></form>}
        <p className="safety-line">{en?m.uiCopy.disclaimer:'स्वास्थ्य जानकारी, चिकित्सीय निदान नहीं।'}{m.prefersOpenAI?(en?' · Voice by OpenAI':' · आवाज़: OpenAI'):''} <a className="emergency-shortcut" href="tel:112">{en?'Emergency in India · 112':'भारत में आपातकाल · 112'}</a></p>
        {!['loading','offline'].includes(m.mode)&&!m.openai?.available&&<p className="voice-note" data-openai="off">{en?'OpenAI voice: key not set — using the free demo voice':'OpenAI आवाज़: कुंजी सेट नहीं — मुफ़्त डेमो आवाज़ चल रही है'}</p>}
        {m.latestMemory&&<div className="studio-memory">{m.uiCopy.mundeRemembers} · {m.latestMemory.complaint}<button onClick={m.handleForgetMemory}>{m.uiCopy.forget}</button></div>}
      </div>;
  return <main className="studio-home">
    <section className={'studio-hero'+(shown?' in-session':'')+(compact?' phone-call':'')}><div className="hero-inner">
      {!compact && conversation}
      <div className="visual-column">
        <div className="beat-gallery" ref={gallery}><div className={'session-body'+((storyVisible||callerFilm)?' story-active':showBubble&&!hasBody?' orb-stage':'')}>{showBubble&&<VoiceBubble meter={m.meter} phase={m.phase} docked={hasBody||storyVisible} english={en} canInterrupt={(m.extended||m.openaiCall)&&['thinking','speaking'].includes(m.phase)} onInterrupt={m.interrupt}/>}{!callerFilm&&!storyVisible&&(!showBubble||hasBody)&&<AnatomyStage enabled={active&&!scene.redFlag} lang={m.uiLang} frozen={m.beat?.frozen && scene.body?.region===m.beat.body?.region} body={((m.phase==='listening'||m.phase==='hearing')&&scene.body)||m.beat?.body||scene.body} regions={scene.regions} focus={scene.focus} effect={scene.effect} effectLevel={scene.effectLevel} reading={scene.reading} askBodyTap={scene.askBodyTap} askBodyTapCaption={scene.causeCaption||m.uiCopy.tapBodyPrompt} isSpeaking={m.phase==='speaking'} isListening={m.phase==='listening'||m.phase==='hearing'} onRegionTap={shown?m.handleBodyRegionTap:r=>{location.hash='/explore?region='+encodeURIComponent(r);}}/>}
          {storyVisible&&<StoryStage key={stageKey} frames={frames} words={callerFrame?m.callerWords:m.stageWords} en={en} lang={m.extended?m.langOption.bcp47:(en?'en':'hi')} caption={!callerFrame?currentSubtitle(m.stageWords):''} frozen={!!m.beat?.frozen&&!callerFrame}/>}
          {canSwitch&&<button type="button" className="story-switch" onClick={()=>showBody(storyVisible?stageKey:null)}>{storyVisible?(en?'View body':'शरीर देखें'):(en?'View guide':'चित्र देखें')}</button>}
          {callerFilm&&<HeardScene details={m.heard} lang={m.langCode} caption={m.callerWords}/>}
          {active&&!callerFilm&&!storyVisible&&m.phase==='speaking'&&!scene.redFlag&&m.spokenCue&&<SpokenDiagram key={m.spokenCue[0]} topic={m.spokenCue} lang={m.uiLang}/>}</div>
          {compact && <>
            <div className="call-strip" ref={strip}>{voiceStatus}
              <button type="button" className="transcript-toggle" aria-expanded={transcriptOpen} aria-controls="call-transcript" onClick={toggleTranscript}>
                {en?'Transcript':'बातचीत'} <ChevronDown size={16} aria-hidden="true"/>
              </button>
            </div>
            {m.errorBanner && <p className="ui-error" role="alert">{m.errorBanner}</p>}
            {conversation}
          </>}
          {active&&!m.openaiCall&&!scene.redFlag && replyChoices(m.replyQuestion).length>0 && <div className="heard-options">{replyChoices(m.replyQuestion).map(choice=><button type="button" key={choice[1]} disabled={m.isSending} onClick={()=>void m.sendText(choice[en?3:4])}>{choice[en?1:2]}</button>)}</div>}
          {m.beat&&(!m.beat.withdrawn||!m.voiceCall)&&!m.beat.localSteps&&!storyVisible&&!callerFilm&&!scene.redFlag&&<BeatPanel beat={m.beat} zone={gallery} lang={m.uiLang}/>}</div>
        {!shown && <nav className="atlas-links" aria-label={en?'Body map shortcuts':'शरीर के हिस्से'}>
          <a className="atlas-index" href="#/explore"><ScanLine size={18}/>{en?'Explore body':'शरीर देखें'}</a>
          {[['head','Head','सिर'],['chest','Chest','सीना'],['right_knee','Right knee','दायाँ घुटना']].map(([id,title,hi])=><a key={id} href={'#/explore?region='+id}>{en?title:hi}<ArrowUpRight size={14}/></a>)}
        </nav>}
      </div>
    </div></section>
    {!!scene.steps?.length&&<section className="studio-steps"><h2>{en?'Next steps':'अगले कदम'}</h2><StepCardsRN beat={m.beat} steps={scene.steps} reminders={m.reminders} en={en} onSaveReminder={m.addReminder}/></section>}
    <section className="studio-samples">{!active&&<div className="watch-examples"><button className="watch-example" onClick={()=>setExample('samosa')}><Mic size={18}/>{en?'Watch the samosa conversation':'समोसे की बातचीत देखें'}<ArrowRight size={16}/></button><button className="watch-example" onClick={()=>setExample('food')}><BookOpen size={18}/>{en?'Watch a food example':'भोजन का उदाहरण देखें'}<ArrowRight size={16}/></button></div>}<h2>{en?'Try a sample':'एक उदाहरण चुनें'}</h2><div className="sample-grid">{DEMO_SCENARIOS.map(s=>{const Icon=icons[s.id]||BookOpen;return <button key={s.id} aria-label={'Try '+s.label} onClick={()=>{setTyping(false);m.runDemoScenario(s);window.scrollTo({top:0});}}><Icon className="sample-icon" size={23}/><span>{en?s.label:names[s.id]}</span><ChevronRight size={16}/></button>;})}</div></section>
    {example==='samosa'&&!active&&<SamosaExample en={en} catalog={catalog} onClose={closeExample} onTalk={()=>{closeExample();m.setLangCode('hinglish');setStartHinglish(true);}}/>}
    {example==='food'&&!active&&<StoryExample catalog={catalog} en={en} onClose={closeExample}/>}
  </main>;
}
