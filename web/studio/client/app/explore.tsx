import {useEffect, useState} from 'react';
import {ArrowRight, ArrowUpRight, Search, X} from 'lucide-react';
import {BodyCanvasRN} from '../components/BodyCanvasRN';
import {useMunde} from '../context/MundeContext';
import {DEMO_SCENARIOS} from '../../src/lib/lexicon';
import {labelRegion} from '../../src/lib/body-labels';

const areas = [
  'head','eyes','throat','chest','heart','lungs','stomach','back','hips',
  ...['shoulder','arm','hand','thigh','knee','calf','foot'].flatMap(part => ['left_'+part,'right_'+part]),
];
const sampleNames = {bp:'रक्तचाप',knee:'घुटने का दर्द',fever:'बुखार',chest:'सीने में दर्द'};
const shortcuts = ['head','chest','stomach','back','left_knee','right_knee'];
const canonical = region => region.replace(/^(left|right)_(.+)$/, '$2_$1');
function selectedFromUrl(){
  const value = new URLSearchParams(location.hash.split('?')[1]).get('region');
  return areas.includes(value) ? value : '';
}

export default function Explore(){
  const m = useMunde();
  const en = m.langCode === 'en';
  const [selected, setSelected] = useState(selectedFromUrl);
  const [query, setQuery] = useState('');
  const label = id => labelRegion(canonical(id), m.langCode);
  useEffect(() => {
    const sync = () => {setSelected(selectedFromUrl()); setQuery('');};
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  function select(region){
    setSelected(region);
    history.replaceState(history.state, '', '#/explore?region='+encodeURIComponent(region));
  }
  const needle = query.trim().toLocaleLowerCase();
  const results = needle ? areas.filter(id => [label(id), labelRegion(canonical(id),'en'), labelRegion(canonical(id),'hi')].some(name => name.toLocaleLowerCase().includes(needle))) : shortcuts;
  return <main className="sub-page atlas-page">
    <h1>{en?'Explore the body':'शरीर देखें'}</h1>
    <div className="atlas-layout">
      <div className="atlas-map"><div className="atlas-map-title"><span>{en?'Body map':'शरीर का नक्शा'}</span><span>{en?'Front view':'सामने से'}</span></div>
        <BodyCanvasRN lang={m.langCode} regions={selected?[selected]:[]} focus="full" effect={null} effectLevel={1} reading={null}
          askBodyTap={true} askBodyTapCaption="" isSpeaking={false} isListening={false} onRegionTap={select}/>
        <div className="atlas-selection"><strong aria-live="polite">{selected?label(selected):(en?'Whole body':'पूरा शरीर')}</strong>
          {selected && <button className="atlas-ask" onClick={()=>m.handleBodyRegionTap(selected)}>{en?'Ask Munde':'मुंडे से पूछें'} <ArrowUpRight size={16}/></button>}</div>
      </div>
      <div className="atlas-tools">
        <section><h2>{en?'Find a body area':'शरीर का हिस्सा खोजें'}</h2>
          <label className="atlas-search"><Search size={19}/><input type="search" aria-label={en?'Search body areas':'शरीर का हिस्सा खोजें'} placeholder={en?'Search head, knee, back…':'सिर, घुटना, पीठ खोजें…'} value={query} onChange={e=>setQuery(e.target.value)}/></label>
          <div className="region-list">{results.map(id=><button key={id} aria-pressed={selected===id} onClick={()=>select(id)}>{label(id)}</button>)}</div>
          {!results.length && <div className="atlas-empty">{en?'No matching areas.':'कोई हिस्सा नहीं मिला।'} <button onClick={()=>setQuery('')}><X size={14}/>{en?'Clear':'हटाएँ'}</button></div>}
        </section>
        <section><h2>{en?'Try a sample':'एक उदाहरण चुनें'}</h2>{DEMO_SCENARIOS.map(s=><button className="history-row" key={s.id} onClick={()=>m.runDemoScenario(s)}>{en?s.label:sampleNames[s.id]}<ArrowRight size={17}/></button>)}</section>
      </div>
    </div>
  </main>;
}
