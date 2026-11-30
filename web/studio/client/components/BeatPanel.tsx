import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {loadCatalog,preloadPictures} from '../../src/lib/beat-assets';
import {ExplanationArt} from './ExplanationArt';

const metric={'obj.bp_cuff':'bp','obj.thermometer':'temperature','obj.glucometer':'sugar'};
const labels={en:{do:'Care steps',avoid:'Avoid',measure:'Measure',cause:'Possible cause'},hi:{do:'क्या करें',avoid:'इससे बचें',measure:'नापें',cause:'संभावित कारण'}};
const fallbackNames={brain:'head',kidneys:'back',spine:'back',intestines:'stomach',liver:'stomach',skin:'whole_body',veins:'arteries',nerves:'whole_body',bladder:'hips'};
function anchor(zone,id){
  const box=zone.getBoundingClientRect();
  if(id.startsWith('region:')){
    const key=id.slice(7), body=zone.querySelector('.anatomy-surface');
    const p=body?.projectRegion?.(key);
    if(p)return {...p,x:p.x-box.left,y:p.y-box.top};
    const alias=fallbackNames[key]||key.replace(/^(.*)_(left|right)$/,'$2_$1').replace(/^(left|right)_hip$/,'hips');
    const node=zone.querySelector('[data-anchor="'+CSS.escape(alias)+'"]');
    if(node){const r=node.getBoundingClientRect();return {x:r.left+r.width/2-box.left,y:r.top+r.height/2-box.top,rx:r.width/2,ry:r.height/2};}
    return null;
  }
  const node=id==='cards'?zone.querySelector('.picture-row'):id.startsWith('card:')?zone.querySelector('[data-picture="'+CSS.escape(id.slice(5))+'"]'):null;
  if(!node)return null;
  const r=node.getBoundingClientRect();return {x:r.left+r.width/2-box.left,y:r.top-box.top};
}

function Arrow({zone,from,to,frozen}){
  const ref=useRef(null);
  useLayoutEffect(()=>{
    let frame;
    function draw(){
      const panel=zone.current,path=ref.current;
      if(!panel||!path)return;
      const a=anchor(panel,from),b=anchor(panel,to);
      if(a&&b){
        const side=b.x>=a.x?1:-1;
        const x=a.x+side*(a.rx||0)*.95, y=a.y+(a.ry||0)*.24;
        const endX=b.x-side*(b.rx||0)*.9,endY=b.y-(b.ry||0)*.18;
        const bend=Math.max(22,Math.min(68,Math.abs(endY-y)*.25));
        const d=`M ${x} ${y} C ${x+side*bend} ${y+3}, ${endX} ${endY-bend}, ${endX} ${endY-4}`;
        if(path.getAttribute('d')!==d)path.setAttribute('d',d);
      } else path.removeAttribute('d');
      if(!frozen)frame=requestAnimationFrame(draw);
    }
    draw();
    const observer=frozen && zone.current ? new ResizeObserver(draw) : null;
    if(observer)observer.observe(zone.current);
    return ()=>{cancelAnimationFrame(frame);observer?.disconnect();};
  },[zone,from,to,frozen]);
  return <path className="beat-arrow-path" ref={ref} pathLength="1" markerEnd="url(#care-arrow-head)"/>;
}

export function BeatPanel({beat,zone,lang}){
  const [catalog,setCatalog]=useState(null);
  useEffect(()=>{let alive=true;loadCatalog().then(c=>{if(alive)setCatalog(c);});return ()=>{alive=false;};},[]);
  const groups=beat.show.filter(s=>s.t==='cards');
  const diagram=beat.show.find(s=>s.t==='diagram');
  const language=lang==='en'?'en':'hi';
  useEffect(()=>{if(beat.legacy)preloadPictures(groups.flatMap(g=>g.items));},[beat]);
  return <div className={'beat-panel'+(beat.frozen?' beat-frozen':'')} data-beat-index={beat.beat}>
    {diagram && <div className="beat-diagram"><ExplanationArt id={diagram.id}/></div>}
    {groups.map((g,group)=><section className="care-pictures" data-mode={g.mode} key={(beat.beat||0)+'-'+group} aria-label={labels[language][g.mode]}>
      <h3>{labels[language][g.mode]}</h3><div className="picture-row">
      {g.items.map((id,i)=>{
        const entry=catalog?.get(id);if(!entry?.reviewed)return null;
        const value=g.mode==='measure' && beat.readings?.[metric[id]];
        return <figure className={'picture '+g.mode} data-picture={id} key={id} style={{'--order':i}}>
          <span><img src={new URL(entry.file,document.baseURI).href} width={entry.w} height={entry.h} alt="" decoding="async"/></span>
          <figcaption>{entry[language]}{value && <strong>{value}</strong>}</figcaption></figure>;
      })}</div></section>)}
    {beat.show.some(s=>s.t==='arrow') && <svg className="beat-arrows" aria-hidden="true">
      <defs><marker id="care-arrow-head" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L8 4L0 8Z" fill="#397867"/></marker></defs>
      {beat.show.filter(s=>s.t==='arrow').map((a,i)=><Arrow key={beat.beat+'-'+i} zone={zone} from={a.from} to={a.to} frozen={beat.frozen}/>)}
    </svg>}
  </div>;
}
