import {useEffect,useRef,useState} from 'react';
import {BodyCanvasRN} from './BodyCanvasRN';

export function AnatomyStage({enabled,body,lang,frozen, ...fallback}){
  const host=useRef(null), instance=useRef(null),current=useRef(null);
  const [ready,setReady]=useState(false);
  current.current={body,lang,tap:fallback.onRegionTap};
  useEffect(()=>{
    if(!enabled)return;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    let alive=true, sequence=0;
    async function choose(){
      const id=++sequence;
      instance.current?.dispose();instance.current=null;setReady(false);
      if(motion.matches || (navigator.deviceMemory && navigator.deviceMemory<=2)){
        host.current.dataset.fallback=motion.matches?'reduced-motion':'memory';return;
      }
      try {
        const {mountBody}=await import('../body/renderer');
        if(!alive||id!==sequence)return;
        const view=mountBody(host.current,()=>{instance.current=null;setReady(false);},r=>current.current.tap(r));
        if(view){
          instance.current=view;view.apply(current.current.body,current.current.lang);setReady(true);
        }
      }catch(error){if(host.current)host.current.dataset.fallback=error.name;setReady(false);}
    }
    choose();motion.addEventListener('change',choose);
    return ()=>{alive=false;motion.removeEventListener('change',choose);instance.current?.dispose();instance.current=null;setReady(false);};
  },[enabled]);
  useEffect(()=>{instance.current?.apply(body,lang);},[body,lang]);
  useEffect(()=>{instance.current?.freeze(!!frozen);},[ready,body,frozen]);
  return <div className="anatomy-stage" data-renderer={ready?'3d':'svg'} data-region={body?.region} data-effect={body?.effect}>
    {!ready && <BodyCanvasRN {...fallback} lang={lang}/>}
    <div ref={host} className={'anatomy-surface'+(ready?' ready':'')} aria-label={lang==='en'?'Interactive body':'शरीर का मॉडल'} role="img"/>
  </div>;
}
