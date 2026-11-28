import {useState} from 'react';
import {BellPlus, Check, ChevronRight, Plus, Trash2} from 'lucide-react';
import {useMunde} from '../context/MundeContext';

export default function Care(){
  const m = useMunde(), en = m.langCode === 'en';
  const [filter, setFilter] = useState('all');
  const [draft, setDraft] = useState('');
  const [message, setMessage] = useState('');
  const done = m.reminders.filter(r=>r.completed).length;
  const total = m.reminders.length;
  const visible = m.reminders.filter(r=>filter==='all' || Boolean(r.completed)===(filter==='done'));
  function add(title, icon){
    const caption = title.trim();
    if (!caption) return;
    if (m.reminders.some(r=>r.title.trim().toLocaleLowerCase()===caption.toLocaleLowerCase())) {
      setMessage(en?'Already in your reminders.':'यह रिमाइंडर पहले से मौजूद है।');
      return;
    }
    m.addReminder({caption,icon});
    setDraft('');
    setFilter('all');
    setMessage(en?'Reminder added.':'रिमाइंडर जोड़ा गया।');
  }
  const tabs = [
    ['all',en?'All':'सभी',total],['open',en?'Open':'बाकी',total-done],['done',en?'Done':'पूरे',done],
  ];
  return <main className="sub-page care-page">
    <h1>{en?'Your care':'आपकी देखभाल'}</h1>
    <div className="care-layout">
      <div className="care-summary">
        <h2>{en?'Your progress':'आपकी प्रगति'}</h2>
        <div className="care-tally"><strong>{done}</strong><span>/ {total}</span></div>
        <span>{en?'reminders completed':'रिमाइंडर पूरे हुए'}</span>
        <progress aria-label={en?'Completed reminders':'पूरे हुए रिमाइंडर'} value={done} max={total||1}/>
      </div>
      <div className="care-detail"><section><h2>{en?'Reminders':'रिमाइंडर'}</h2>
        <form className="add-care" onSubmit={e=>{e.preventDefault();add(draft,'custom');}}>
          <input aria-label={en?'New reminder':'नया रिमाइंडर'} placeholder={en?'Write a reminder…':'रिमाइंडर लिखें…'} maxLength={120} value={draft} onChange={e=>{setDraft(e.target.value);setMessage('');}}/>
          <button disabled={!draft.trim()}><Plus size={17}/>{en?'Add':'जोड़ें'}</button>
        </form>
        <div className="care-presets">{[['measure_bp',en?'Recheck BP after 5 min':'5 मिनट बाद रक्तचाप जाँचें'],['water',en?'Drink water':'पानी पिएँ']].map(([icon,caption])=><button key={icon} onClick={()=>add(caption,icon)}><BellPlus size={15}/>{caption}</button>)}</div>
        {message && <p role="status" className="care-feedback">{message}</p>}
        <div className="care-filters" role="group" aria-label={en?'Filter reminders':'रिमाइंडर छाँटें'}>{tabs.map(([id,title,count])=>
          <button key={id} aria-pressed={filter===id} onClick={()=>setFilter(String(id))}>{title} <span>{count}</span></button>)}</div>
        {!visible.length && <p>{(filter==='all'?(en?'No saved reminders.':'कोई रिमाइंडर नहीं।'):filter==='open'?(en?'No open reminders.':'कोई बाकी रिमाइंडर नहीं।'):(en?'No completed reminders.':'कोई पूरा रिमाइंडर नहीं।'))}</p>}
        {visible.map(r=><div className="care-row" key={r.id}><button className="row-label" role="checkbox" aria-checked={!!r.completed} onClick={()=>m.toggleReminder(r.id,!r.completed)}><span className={'check-box '+(r.completed?'checked':'')}>{r.completed&&<Check size={14}/>}</span>{r.title}</button><button className="icon-button" aria-label={(en?'Remove ':'हटाएँ ')+r.title} onClick={()=>{m.removeReminder(r.id);setMessage(en?'Reminder removed.':'रिमाइंडर हटाया गया।');}}><Trash2 size={17}/></button></div>)}
      </section><section><h2>{en?'Recent conversations':'हाल की बातचीत'}</h2>{m.visits.length?m.visits.map(v=><button className="history-row" key={v.id} onClick={()=>m.restoreVisitScene(v)}>{v.complaint}<ChevronRight size={17}/></button>):<p>{en?'No saved conversations.':'कोई सहेजी गई बातचीत नहीं।'}</p>}
      {m.visits.length>0&&<button className="quiet-button" onClick={m.handleForgetMemory}>{m.uiCopy.forget}</button>}</section></div>
    </div>
  </main>;
}
