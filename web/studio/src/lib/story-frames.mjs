const modes=new Set(['do','avoid','measure','cause']);
const meters={'obj.bp_cuff':'bp','obj.thermometer':'temperature','obj.glucometer':'sugar'};
const spokenNames={'food.light_meal':['हल्का सादा खाना','हल्का खाना','सादा खाना','small meal'],'avoid.fried':['तला हुआ खाना','तला हुआ','fried foods']};
const diagrams={headache:['Headache','सिरदर्द'],stress:['Stress','तनाव'],fluids:['Fluid intake','तरल पदार्थ'],water:['Hydration','पानी'],screen:['Screen time','स्क्रीन का समय'],sleep:['Sleep','नींद'],duration:['Duration','अवधि'],severity:['Intensity','तीव्रता']};
const words=value=>String(value||'').normalize('NFC').toLocaleLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[];
const normalized=value=>' '+words(value).join(' ')+' ';

export function storyFrames(beat,catalog,en,steps=[]){
  const frames=[];
  if(beat?.withdrawn||!catalog)return frames;
  function add(frame){
    if(!frames.some(existing=>existing.key===frame.key))frames.push(frame);
  }
  if(beat?.localSteps){
    for(const [i,step] of steps.entries()){
      if(!step.caption)continue;
      const entry=catalog.get(step.picture);
      const usePicture=entry?.reviewed&&modes.has(step.mode);
      add({key:'step-'+i,entry:usePicture?entry:null,mode:usePicture?step.mode:'step',title:step.caption,cue:step.cue});
    }
    return frames;
  }
  for(const cue of beat?.show||[]){
    if(cue.t==='diagram' && Object.hasOwn(diagrams,cue.id)){
      add({key:'diagram-'+cue.id,diagram:cue.id,mode:'explain',title:diagrams[cue.id][en?0:1]});
    }
    if(cue.t!=='cards'||!modes.has(cue.mode)||!Array.isArray(cue.items))continue;
    for(const id of cue.items){
      const entry=catalog.get(id);
      if(!entry?.reviewed)continue;
      const reading=cue.mode==='measure'?beat.readings?.[meters[id]]:null;
      add({key:cue.mode+'-'+id,entry,mode:cue.mode,title:entry[en?'en':'hi'],reading});
    }
  }
  return frames;
}

// Only names attached to the current audio cue can take over its illustration.
export function spokenFrame(frames,text){
  const line=normalized(text);
  const raw=String(text||'').normalize('NFC').toLocaleLowerCase();
  let cueEnd=-1,cued=-1;
  frames.forEach((frame,index)=>{
    if(!frame.cue)return;
    const cue=frame.cue.normalize('NFC').toLocaleLowerCase();
    const at=raw.lastIndexOf(cue);
    if(at>=0 && at+cue.length>cueEnd){cueEnd=at+cue.length;cued=index;}
  });
  if(cued>=0)return cued;
  let end=-1,matched=0,length=0;
  frames.forEach((frame,index)=>{
    for(const label of [frame.entry?.en,frame.entry?.hi,frame.title,...(spokenNames[frame.entry?.id]||[])]){
      if(!label)continue;
      const term=normalized(label);
      const at=line.lastIndexOf(term);
      if(at<0)continue;
      const last=at+term.length;
      if(last>end || (last===end && term.length>length)){end=last;length=term.length;matched=index;}
    }
  });
  return matched;
}

const callerNames={
  'food.banana':['banana','bananas','kela','केला','केले','plátano','வாழைப்பழம்'],
  'food.apple':['apple','apples','seb','सेब','manzana'], 'food.rice':['rice','chawal','चावल','arroz','அரிசி'],
  'food.dal':['dal','daal','दाल'], 'food.roti':['roti','chapati','रोटी','चपाती'],
  'food.khichdi':['khichdi','खिचड़ी'],'food.curd':['curd','dahi','दही'],
  'food.oats':['oats','ओट्स','avena'],'food.idli':['idli','इडली','இட்லி'],
  'food.chilli':['chilli','chili','मिर्च','mirch'],'drink.water':['water','paani','pani','पानी','agua','தண்ணீர்']
};
export function foodMentions(text,catalog,en,useSpokenLabel=false){
  if(!catalog||!text)return [];
  const line=normalized(text);
  const found=[];
  for(const [id,aliases] of Object.entries(callerNames)){
    const entry=catalog.get(id);
    if(!entry?.reviewed)continue;
    let latest=-1,spokenLabel='';
    for(const alias of aliases){
      const term=normalized(alias),at=line.lastIndexOf(term);
      if(at===-1)continue;
      const before=line.slice(Math.max(0,at-42),at+1);
      const after=line.slice(at+term.length);
      if(/(?: no | without | not | didn t | don t )(?:eat |drink |have |any |a |some )*$/.test(before)||
        /^(?:nahi|nahin|नहीं|नही)(?: |$)/u.test(after))continue;
      if(at>=latest){latest=at;spokenLabel=alias;}
    }
    if(latest>=0)found.push({at:latest,key:id,entry,mode:'mention',cue:spokenLabel,title:useSpokenLabel?spokenLabel:entry[en?'en':'hi']});
  }
  return found.sort((a,b)=>a.at-b.at).slice(-4);
}

// Keep a complete thought when punctuation arrives. Decimal readings remain intact.
export function currentSubtitle(text){
  const parts=String(text||'').trim().split(/(?<=[.!?।])\s+|(?<=[。！？])(?=\S)/u);
  return parts.at(-1)||'';
}
