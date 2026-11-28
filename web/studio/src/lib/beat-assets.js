// Only the checked-in manifest can supply a browser image URL.
let catalogPromise;
const images=new Map();
export function loadCatalog(){
  catalogPromise ||= import('./catalog.json').then(m=>new Map(m.default.map(v=>[v.id,v])));
  return catalogPromise;
}
export async function preloadPictures(ids){
  const catalog=await loadCatalog();
  await Promise.all(ids.slice(0,40).map(id=>{
    const entry=catalog.get(id);
    if(!entry?.reviewed)return;
    if(!images.has(id)){
      const img=new Image(entry.w,entry.h);
      img.decoding='async';img.src=new URL(entry.file,document.baseURI).href;
      const ready=img.decode().then(()=>img).catch(()=>{images.delete(id);return null;});
      images.set(id,ready);
    }
    return images.get(id);
  }));
}
export const legacyPictures={medicine:'obj.prescription',medicine_as_prescribed:'obj.prescription',phone_112:'obj.phone_112',salt:'avoid.salt',less_salt:'avoid.salt',bp_cuff:'obj.bp_cuff',measure_bp:'obj.bp_cuff',
  thermometer:'obj.thermometer',water:'drink.water',ice:'obj.ice_pack',cold_compress:'obj.ice_pack',heat:'obj.hot_water_bag',
  warm_compress:'obj.hot_water_bag',walk:'act.walk',leg_raise:'act.leg_raise',raise_leg:'act.leg_raise',sleep:'act.sleep',rest:'act.rest',
  doctor:'obj.doctor',food_plate:'food.light_meal',fruit:'food.apple',breathe:'act.deep_breathing',stretch:'act.stretch',
  yoga:'act.yoga',sugar_test:'obj.glucometer',hospital:'obj.hospital',no_smoking:'avoid.cigarette',screen_off:'avoid.late_screen'};
export function legacyBeat(scene){
  const cards=(scene.steps||[]).map(s=>legacyPictures[s.icon]).filter(Boolean);
  if(!cards.length)return null;
  const mode=id=>id.startsWith('avoid.')?'avoid':['obj.bp_cuff','obj.glucometer','obj.thermometer'].includes(id)?'measure':'do';
  const show=['do','avoid','measure'].map(m=>({t:'cards',mode:m,items:cards.filter(id=>mode(id)===m)})).filter(g=>g.items.length);
  const region=scene.focus||scene.regions?.[0];
  if(region)show.push({t:'arrow',from:'region:'+region,to:'cards'});
  return {show,readings:scene.bp?{bp:scene.bp}:{},legacy:true};
}

export function stepPicture(catalog, step) {
  if (!catalog) return null;
  // Compatibility packets carry catalog labels even when a v1 icon is generic.
  if(step.picture)return catalog.get(step.picture)?.reviewed ? catalog.get(step.picture) : null;
  const exact = [...catalog.values()].find(e=>e.en===step.caption || e.hi===step.caption);
  const entry = exact || catalog.get(legacyPictures[step.sourceIcon || step.icon]);
  return entry?.reviewed ? entry : null;
}
