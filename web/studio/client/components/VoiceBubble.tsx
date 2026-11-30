import {useEffect,useRef} from 'react';

export function VoiceBubble({meter,phase,docked,canInterrupt,onInterrupt,english}){
  const surface=useRef<HTMLSpanElement>(null);
  useEffect(()=>{
    const el=surface.current;
    if(!el)return;
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let timer,level=0;
    let lastLevel='',lastSpeaker='';
    function apply(value,speaker){
      const rounded=value.toFixed(3);
      if(rounded!==lastLevel){el.style.setProperty('--level',rounded);lastLevel=rounded;}
      if(speaker!==lastSpeaker){el.dataset.speaker=speaker;lastSpeaker=speaker;}
    }
    function paint(){
      const {read,input,output}=meter.current;
      const now=performance.now();
      function activity(side,at){
        const sampled=read?.(side);
        return typeof sampled==='number'?sampled:Math.max(0,1-(now-at)/360)*.55;
      }
      const caller=activity('input',input),assistant=activity('output',output);
      const target=caller>.09?caller:assistant;
      const response=target>level ? .67 : .31;
      level+=(target-level)*response;
      if(level<.004)level=0;
      apply(level,caller>.09?'caller':assistant>.05?'assistant':'quiet');
    }
    function schedule(){
      clearInterval(timer);
      if(reduce.matches||document.hidden){level=0;apply(0,'quiet');return;}
      paint();timer=setInterval(paint,40);
    }
    schedule();reduce.addEventListener('change',schedule);document.addEventListener('visibilitychange',schedule);
    return ()=>{clearInterval(timer);reduce.removeEventListener('change',schedule);document.removeEventListener('visibilitychange',schedule);};
  },[meter]);
  return <div className="voice-bubble" data-voice-bubble="" data-layout={docked?'docked':'center'} data-phase={phase}>
    <span className="bubble-surface" ref={surface} aria-hidden="true"><span className="bubble-light"/><span className="bubble-wave"/></span>
    {canInterrupt&&<button className="bubble-interrupt" onClick={onInterrupt}>{english?'Interrupt reply':'जवाब रोकें'}</button>}
  </div>;
}
