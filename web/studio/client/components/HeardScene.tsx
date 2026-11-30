import {sceneLabels} from '../../src/lib/heard-scene.mjs';

type Details={stage:string,count:number|null,eaten:boolean,pain:boolean,bowel:boolean,bowelOnly:boolean};

function Samosa(){
  return <g strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 82C17 71 35 37 47 12q3-6 8-1c13 14 31 42 40 63q3 9-5 12c-19 8-53 11-75 7q-8-2-3-11Z" fill="#e9a748" stroke="#8e542d" strokeWidth="3"/>
    <path d="M51 15q9 30 20 48l19 18q-13 7-26 8L45 65Z" fill="#c98135"/>
    <path d="m51 18-7 41q-2 6 2 10l15 19" fill="none" stroke="#986038" strokeWidth="2.5"/>
    <path d="m19 83 5 3 6-4 6 3 6-4 6 2m11-56 3 6m10 24 4 5" fill="none" stroke="#ffcf79" strokeWidth="3"/>
    <g fill="#ae703d"><ellipse cx="37" cy="60" rx="2.6" ry="1.6"/><circle cx="31" cy="74" r="1.9"/><circle cx="53" cy="52" r="1.6"/><ellipse cx="70" cy="74" rx="2.7" ry="1.2"/></g>
  </g>;
}

function Meal({count}:{count:number|null}){
  const pieces=Math.min(count??1,6);
  const positions=pieces===1?[[75,10,1.1]]:pieces===2?[[40,5,.99],[107,25,1.02]]:
    Array.from({length:pieces},(_,i)=>[29+(i%3)*56+(i<3?0:12),i<3?12:40,.75]);
  return <svg className="heard-meal" viewBox="0 0 260 151" aria-hidden="true">
    <ellipse cx="131" cy="120" rx="105" ry="16" fill="#70563b" opacity=".10"/>
    <ellipse cx="130" cy="111" rx="110" ry="22" fill="#c3d4d2" stroke="#809e9d" strokeWidth="2"/>
    <ellipse cx="130" cy="106" rx="111" ry="21" fill="#fffcf0" stroke="#91aaa6" strokeWidth="2.4"/>
    <ellipse cx="130" cy="106" rx="96" ry="14" fill="none" stroke="#d6e2d8" strokeWidth="2"/>
    {positions.map(([x,y,scale],i)=><g key={i} transform={'translate('+x+' '+y+') scale('+scale+')'}>
      <g className="samosa-drop" data-piece={i+1} style={{animationDelay:i*65+'ms'}}><Samosa/></g>
    </g>)}
    {count!==null&&count>pieces&&<text x="210" y="115" fill="#543e2d" fontSize="17" fontWeight="700">+{count-pieces}</text>}
  </svg>;
}

function Abdomen({pain,bowel}:{pain:boolean,bowel:boolean}){
  return <svg className="heard-abdomen" viewBox="0 0 220 150" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M70 12q13 18 6 42l-8 24q-7 29-3 56m84-122q-12 18-5 42l8 24q8 29 4 56" stroke="#a0c4c7" strokeWidth="3"/>
    {bowel?<g stroke="#618c95" strokeWidth="6"><path d="M87 107V72q0-13 13-12l18 3q15-6 16 7l-2 31q-1 11-12 10l-7-2v15" strokeWidth="10"/><path d="M97 80q27-12 26 0t-24 8q-9 8 11 10"/></g>:
    <><path d="M110 23v23q0 10-6 18-11 15-20 18-13 5-11 33l12 0q0-17 10-18c13 1 17 13 36 6 19-7 28-29 25-45-4-16-19-22-32-11q-5 4-5-6V23" fill="#b5d6d4" stroke="#42747b" strokeWidth="3"/>
    <path d="M99 84q18 12 32 0t11-22" stroke="#f1f7ec" strokeWidth="4"/></>}
    {pain&&<g className="pain-echo" stroke="#ac6450"><circle cx="119" cy="80" r="14" strokeWidth="2"/><circle cx="119" cy="80" r="6" fill="#be7b64" stroke="none"/></g>}
  </svg>;
}

export function HeardScene({details,lang,caption=''}:{details:Details,lang:string,caption?:string}){
  const {stage,count,eaten,pain,bowel,bowelOnly}=details;
  const [foodLabel,organLabel]=sceneLabels[lang]||sceneLabels.en;
  const hi=['hi','hinglish'].includes(lang),en=lang==='en';
  const meal=stage!=='stomach',organ=stage!=='meal',both=meal&&organ;
  const food=count===null?foodLabel:en?count+' samosa'+(count===1?'':'s'):hi?count+(count===1?' समोसा':' समोसे'):count+' × '+foodLabel;
  const bowelLabel=hi?'कब्ज़':'Constipation';
  const organTitle=bowelOnly?bowelLabel:pain&&(hi||en)?(hi?'पेट दर्द':'Stomach pain'):organLabel;
  return <figure className="heard-film" data-heard={stage} data-count={count??''} data-eaten={eaten} data-pain={pain} lang={hi?'hi':lang}>
    <div className={'heard-sequence'+(both?' paired':'')}>
      {meal&&<div className="heard-subject"><Meal count={count}/><div className="heard-label"><small>{eaten?(hi?'आपने खाया':'You ate'):(hi?'आपने बताया':'You mentioned')}</small><strong>{food}</strong></div></div>}
      {both&&<div className="heard-connector"><svg viewBox="0 0 70 22" aria-hidden="true"><path d="M2 11h61m-9-8 10 8-10 8" pathLength="1"/></svg><small>{hi?'और':'also'}</small></div>}
      {organ&&<div className="heard-subject organ"><Abdomen pain={pain} bowel={bowelOnly}/><div className="heard-label"><small>{hi?'आपने बताया':'You mentioned'}</small><strong>{organTitle}</strong></div></div>}
    </div>
    {bowel&&!bowelOnly&&<span className="heard-other">{hi?'आपने यह भी बताया':'Also mentioned'} · {bowelLabel}</span>}
    {caption&&<figcaption dir="auto">{caption}</figcaption>}
  </figure>;
}
