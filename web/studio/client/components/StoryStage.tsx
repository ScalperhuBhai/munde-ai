import {useEffect,useRef,useState} from 'react';
import {Activity,ArrowLeft,ArrowRight,BookOpen,Check,ClipboardList,MessageCircle,ScanLine,Slash} from 'lucide-react';
import {StoryIllustration,illustrated} from './StoryIllustration';
import {ExplanationArt} from './ExplanationArt';
import {spokenFrame} from '../../src/lib/story-frames.mjs';

const copy={
  do:['Care step','देखभाल',Check],avoid:['Avoid','परहेज़',Slash],cause:['Possible cause','संभावित कारण',Activity],
  measure:['Measure','मापें',ScanLine],mention:['You mentioned','आपने कहा',MessageCircle],step:['Your care step','आपकी देखभाल',ClipboardList],
  explain:['What happens','क्या होता है',BookOpen],trigger:['Possible trigger','संभावित कारण',Activity]
};

export function StoryStage({frames,words='',en,lang,caption='',frozen=false}){
  const [pinned,pin]=useState(null);
  const strip=useRef(null);
  const automatic=spokenFrame(frames,words);
  const lastSpoken=useRef(automatic);
  useEffect(()=>{if(!frozen)lastSpoken.current=automatic;},[automatic,frozen]);
  const selection=frames.findIndex(f=>f.key===pinned);
  const index=selection>=0?selection:frozen?Math.min(lastSpoken.current,frames.length-1):automatic;
  const item=frames[index];
  useEffect(()=>{
    const rail=strip.current;
    const tab=rail?.children[index];
    if(tab && (tab.offsetLeft<rail.scrollLeft||tab.offsetLeft+tab.offsetWidth>rail.scrollLeft+rail.clientWidth))
      rail.scrollLeft=tab.offsetLeft-(rail.clientWidth-tab.offsetWidth)/2;
  },[index,frames.length]);
  if(!item)return null;
  const mode=copy[item.mode],Icon=mode[2];
  const label=mode[en?0:1];
  return <section className="story-stage" data-story-mode={item.mode} data-story-item={item.entry?.id||item.key} aria-label={en?'Visual guide':'दृश्य मार्गदर्शिका'}>
    <div className="story-interior">
      <div key={item.key} className={'story-scene'+(item.mode==='step'?' words-only':'')} data-frozen={frozen?'yes':'no'}>
        <div className="story-art" aria-hidden="true">
          {item.diagram?<ExplanationArt id={item.diagram}/>:item.entry?
            <div className={'story-object '+(illustrated.has(item.entry.id)?'illustrated':['food','drink'].includes(item.entry.kind)?'on-plate':'')}>
              {illustrated.has(item.entry.id)?<StoryIllustration id={item.entry.id}/>:
              <img src={new URL(item.entry.file,document.baseURI).href} alt="" width={item.entry.w} height={item.entry.h}/>}
              {item.mode==='avoid'&&<i className="story-strike"/>}
            </div>:<ClipboardList size={58} strokeWidth={1.2}/>}
        </div>
        <div className="story-details"><span className="story-intent"><Icon size={15} aria-hidden="true"/>{label}</span>
          <h2 dir="auto" lang={lang}>{item.title}{item.reading&&<strong> {String(item.reading)}</strong>}</h2>
          {caption&&selection<0&&<p className="story-caption" dir="auto" lang={lang}>{caption}</p>}
        </div>
      </div>
      {frames.length>1&&<div className="story-picker">
        <div className="story-thumbs" ref={strip} aria-label={en?'Illustrations in this step':'इस चरण के चित्र'}>{frames.map((f,i)=><button key={f.key} type="button" aria-label={copy[f.mode][en?0:1]+' · '+f.title} aria-pressed={i===index} onClick={()=>pin(f.key)}>
          {f.entry?<img alt="" src={new URL(f.entry.file,document.baseURI).href}/>:<span>{i+1}</span>}
        </button>)}</div>
        {selection>=0&&<button className="story-follow" onClick={()=>pin(null)}>{en?'Follow voice':'आवाज़ के साथ'}</button>}
      </div>}
    </div>
  </section>;
}

export function StoryExample({catalog,en,onClose}){
  const pages=[
    {id:'food.chilli',mode:'trigger',title:en?'Spicy foods':'तीखा खाना',line:en?'For some people, spicy foods can trigger heartburn.':'कुछ लोगों में तीखे खाने से सीने में जलन हो सकती है।'},
    {id:'food.light_meal',mode:'do',title:en?'Smaller meals':'छोटे भोजन',line:en?'If large meals bring on heartburn, a smaller portion may help.':'अगर ज़्यादा खाने से जलन होती है, तो एक बार में थोड़ा कम खाना मदद कर सकता है।'}
  ];
  const [index,setIndex]=useState(0),[playing,setPlaying]=useState(false),[voiceError,setVoiceError]=useState(false);
  const dialog=useRef(null),generation=useRef(0),utterance=useRef(null);
  function stop(){
    generation.current++;
    if(utterance.current){utterance.current.onend=utterance.current.onerror=null;utterance.current=null;window.speechSynthesis?.cancel();}
    setPlaying(false);
  }
  useEffect(()=>{
    const el=dialog.current;el.showModal();
    return ()=>{generation.current++;if(utterance.current)window.speechSynthesis?.cancel();el.close();};
  },[]);
  function play(i,id){
    const s=new SpeechSynthesisUtterance(pages[i].line);
    utterance.current=s;s.lang=en?'en-IN':'hi-IN';
    s.onend=()=>{if(generation.current!==id)return;utterance.current=null;if(i+1<pages.length){setIndex(i+1);play(i+1,id);}else setPlaying(false);};
    s.onerror=()=>{if(generation.current===id){utterance.current=null;setPlaying(false);setVoiceError(true);}};
    speechSynthesis.speak(s);
  }
  function move(i){stop();setIndex(i);}
  const page=pages[index],entry=catalog?.get(page.id);
  return <dialog ref={dialog} className="story-example" aria-label={en?'Heartburn food example':'सीने में जलन का उदाहरण'} onCancel={e=>{e.preventDefault();onClose();}}>
    <div className="example-bar"><strong>{en?'Food guide example':'भोजन का उदाहरण'}</strong><button type="button" onClick={onClose}>{en?'Close':'बंद करें'}</button></div>
    <div className="example-stage">{entry?.reviewed&&<StoryStage frames={[{key:page.id,entry,mode:page.mode,title:page.title}]} en={en} lang={en?'en':'hi'} caption={page.line}/>}</div>
    <div className="example-controls"><button aria-label={en?'Previous scene':'पिछला दृश्य'} disabled={!index} onClick={()=>move(index-1)}><ArrowLeft size={19}/></button>
      {window.speechSynthesis&&<button onClick={()=>{if(playing){stop();return;}const start=index===pages.length-1?0:index;setIndex(start);setVoiceError(false);setPlaying(true);play(start,++generation.current);}}>{playing?(en?'Pause':'रोकें'):(en?'Play with sound':'आवाज़ के साथ चलाएँ')}</button>}
      <span>{index+1} / {pages.length}</span><button aria-label={en?'Next scene':'अगला दृश्य'} disabled={index===pages.length-1} onClick={()=>move(index+1)}><ArrowRight size={19}/></button></div>
    {voiceError&&<p role="status">{en?'Audio unavailable. Use the arrows.':'आवाज़ उपलब्ध नहीं है। तीरों का उपयोग करें।'}</p>}
    <a href="https://www.nhs.uk/conditions/heartburn-and-acid-reflux/" target="_blank" rel="noreferrer">NHS · {en?'Heartburn and acid reflux':'सीने में जलन और एसिड रिफ्लक्स'}</a>
  </dialog>;
}
