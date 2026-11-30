// Turn one checked demo-engine reply into display events for a live voice call.
// The voice model speaks the reply in its own rhythm, so every picture group is
// shown together in one beat instead of being timed sentence by sentence.
const order=['cause','measure','do','avoid'];
export function careEvents(result,turn){
  const events=Array.isArray(result?.events)?result.events:[];
  const urgent=events.filter(e=>e.type==='red_flag');
  if(urgent.length)return urgent;
  const scene=events.find(e=>e.type==='scene');
  const body=result?.beats?.[0]?.show?.find(s=>s.t==='body');
  if(!scene||!body)return [{type:'clear'},...events];
  const groups=new Map();
  for(const beat of result.beats)for(const s of beat.show||[]){
    if(s.t!=='cards'||!Array.isArray(s.items))continue;
    const items=groups.get(s.mode)||[];
    for(const id of s.items)if(!items.includes(id))items.push(id);
    groups.set(s.mode,items);
  }
  const cards=order.filter(m=>groups.has(m)).map(mode=>({t:'cards',mode,items:groups.get(mode)}));
  const show=[body,...(cards.length?[{t:'arrow',from:'region:'+body.region,to:'cards'}]:[]),...cards];
  return [{type:'clear'},{type:'candidates',ids:cards.flatMap(c=>c.items)},
    {v:2,type:'beat',turn,beat:1,show,readings:result.readings||{}},...events];
}
