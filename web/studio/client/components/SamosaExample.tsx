import {useEffect,useRef,useState} from 'react';
import {heardDetails} from '../../src/lib/heard-scene.mjs';
import example from '../../src/lib/samosa-example.json';
import {HeardScene} from './HeardScene';
import {StoryStage} from './StoryStage';

const points=[0,example.partials.find(([_,s])=>heardDetails(s)?.count===2)[0],
  example.partials.find(([_,s])=>heardDetails(s)?.pain)[0],...example.turns.map(turn=>turn.ms)].map(Number);
const frames=example.partials.map(([at,words])=>({at:Number(at),words:String(words)}));
const timeIndex=(ms:number)=>frames.findLastIndex(row=>row.at<=ms);

export function SamosaExample({en,catalog,onClose,onTalk}){
  const dialog=useRef(null),audio=useRef(null),manual=useRef(false);
  const [snapshot,setSnapshot]=useState(-1),[part,setPart]=useState(-1);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const el=dialog.current,player=audio.current;el.showModal();
    let animation=0,lastFrame=-2,lastPart=-2;
    function sync(){
      if(manual.current)return;
      const ms=player.currentTime*1000;
      const nextFrame=timeIndex(ms),nextPart=points.findLastIndex(at=>at<=ms);
      if(nextFrame!==lastFrame){lastFrame=nextFrame;setSnapshot(nextFrame);}
      if(nextPart!==lastPart){lastPart=nextPart;setPart(nextPart);}
    }
    function tick(){sync();if(!player.paused&&!player.ended)animation=requestAnimationFrame(tick);}
    function playing(){manual.current=false;lastFrame=lastPart=-2;cancelAnimationFrame(animation);tick();}
    player.addEventListener('playing',playing);
    for(const event of ['seeked','pause','ended'])player.addEventListener(event,sync);
    return ()=>{
      cancelAnimationFrame(animation);player.removeEventListener('playing',playing);
      for(const event of ['seeked','pause','ended'])player.removeEventListener(event,sync);
      player.pause();el.close();
    };
  },[]);
  const words=snapshot>=0?frames[snapshot].words:'';
  const preview=part<0;
  const details=heardDetails(preview?'two samosas':words);
  const title=en?'Two samosas and stomach pain':'दो समोसे और पेट दर्द';
  const row=example.turns[part-3];
  const labels=en?['Food','Pain','Care','Update','Finish']:['भोजन','दर्द','देखभाल','बदलाव','समापन'];
  const chapters=[1,2,3,3+example.turns.findIndex(t=>t.id==='limit'),3+example.turns.findIndex(t=>t.id==='done')];
  const activeChapter=chapters.findLastIndex(start=>start<=Math.max(1,part));
  const titleForRow=row?.[en?'en':'hi'];
  function jump(index){
    const ms=points[index]+8;
    const player=audio.current,target=ms/1000;
    const canSeek=!failed&&Array.from({length:player.seekable.length},(_,i)=>i)
      .some(i=>player.seekable.start(i)<=target&&target<=player.seekable.end(i));
    manual.current=!canSeek;
    if(canSeek)player.currentTime=target;else player.pause();
    setSnapshot(timeIndex(ms));setPart(index);
  }
  return <dialog className="story-example samosa-example" ref={dialog} aria-label={title} onCancel={e=>{e.preventDefault();onClose();}}>
    <div className="example-bar"><strong>{en?'Hinglish voice example':'हिंग्लिश का उदाहरण'}</strong><button onClick={onClose}>{en?'Close':'बंद करें'}</button></div>
    <div className="example-stage" data-example-step={part} data-dialogue-turn={row?.id||'opening'}>
      {part<3?(details?<HeardScene details={details} lang={en?'en':'hi'} caption={preview?'':words}/>:<div className="example-listening">{words||(en?'Listening…':'सुन रहे हैं…')}</div>):
        row?.art?<StoryStage key={part} frames={[{key:row.id,mode:row.art==='severity'?'explain':'do',
          diagram:row.art==='severity'?'severity':null,entry:catalog?.get(row.art),title:titleForRow}]} en={en} lang={en?'en':'hi'}/>:
        <div className="example-listening" data-speaker={row?.role}><div><small>{row?.role==='Caller'?(en?'Caller':'कॉलर'):'Munde'}</small><strong>{titleForRow}</strong></div></div>}
    </div>
    <audio controls preload="metadata" ref={audio} onError={()=>setFailed(true)} aria-label={en?'Recorded Hindi example':'हिंदी ऑडियो उदाहरण'} src={new URL(example.file,document.baseURI).href}/>
    {failed&&<p role="status">{en?'Audio unavailable. Select a scene below.':'ऑडियो उपलब्ध नहीं है। नीचे एक दृश्य चुनें।'}</p>}
    <div className="example-chapters">{labels.map((label,i)=><button key={label} aria-pressed={activeChapter===i} onClick={()=>jump(chapters[i])}>{label}</button>)}</div>
    <button className="sample-talk" onClick={onTalk}>{en?'Talk live in Hinglish':'हिंग्लिश में बात करें'}</button>
    <a href="https://www.healthdirect.gov.au/abdominal-pain" target="_blank" rel="noreferrer">{en?'Healthdirect · Abdominal pain':'Healthdirect · पेट दर्द'}</a>
  </dialog>;
}
