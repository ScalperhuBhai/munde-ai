import {useState} from 'react';
import {useMunde} from '../context/MundeContext';
import {SUPPORTED_LANGUAGES} from '../../src/lib/lexicon';

export default function Profile(){
  const m=useMunde(), en=m.langCode==='en';
  const [message,setMessage]=useState('');
  return <main className="sub-page"><h1>{en?'Your profile':'आपकी प्रोफ़ाइल'}</h1>
    <section><h2>{en?'Conversation language':'बातचीत की भाषा'}</h2>
      <select aria-label="Conversation language" className="settings-select" value={m.langCode} onChange={e=>{setMessage('');m.setLangCode(e.target.value);}}>
        {SUPPORTED_LANGUAGES.map(l=><option key={l.code} value={l.code}>{l.nativeLabel}</option>)}
      </select></section>
    <section><h2>{en?'Device memory':'डिवाइस मेमोरी'}</h2>
      <p>{en?'Munde can use saved conversation notes in your next call. Your care checklist is saved separately in this browser.':'मुंडे अगली कॉल में बातचीत के सहेजे नोट इस्तेमाल कर सकता है। आपकी देखभाल की सूची इस ब्राउज़र में अलग सहेजी जाती है।'}</p>
      <dl className="memory-counts"><div><dt>{en?'Saved conversations':'सहेजी गई बातचीत'}</dt><dd>{m.visits.length}</dd></div>
      <div><dt>{en?'Care reminders':'देखभाल के रिमाइंडर'}</dt><dd>{m.reminders.length}</dd></div></dl>
      <button className="quiet-button" onClick={()=>{m.handleForgetMemory();setMessage(en?'Conversation history cleared.':'बातचीत का इतिहास मिटा दिया गया।');}}>{en?'Forget my history':'मेरा इतिहास मिटाएँ'}</button>
      {m.reminders.length>0 && <button className="quiet-button" onClick={()=>{
        if(window.confirm(en?'Delete all saved care reminders from this browser?':'इस ब्राउज़र से सभी सहेजे रिमाइंडर मिटाएँ?')){
          m.clearReminders();setMessage(en?'Care reminders cleared.':'देखभाल के रिमाइंडर मिटा दिए गए।');
        }
      }}>{en?'Clear reminders':'रिमाइंडर मिटाएँ'}</button>}
      <p role="status">{message}</p>
    </section></main>;
}
