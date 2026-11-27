import {useMunde} from '../context/MundeContext';
import {SUPPORTED_LANGUAGES} from '../../src/lib/lexicon';
export default function Profile(){
  const {langCode,setLangCode,handleForgetMemory}=useMunde();
  return <main className="preferences"><h1>Profile & language</h1><label>Conversation language <select value={langCode} onChange={e=>setLangCode(e.target.value)}>{SUPPORTED_LANGUAGES.map(l=><option key={l.code} value={l.code}>{l.nativeLabel}</option>)}</select></label><h2>Device memory</h2><p>Visit notes and saved care steps stay in this browser. Recent notes can be used when you start another call.</p><button onClick={handleForgetMemory}>Forget my history</button></main>;
}
