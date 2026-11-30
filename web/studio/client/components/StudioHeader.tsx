import {AudioLines, Compass, Heart, Home, Languages, UserRound} from 'lucide-react';
import {useMunde} from '../context/MundeContext';
import {SUPPORTED_LANGUAGES} from '../../src/lib/lexicon';

const links=[['/','Home','होम',Home],['/explore','Body','शरीर',Compass],['/care','Care','देखभाल',Heart],['/profile','Profile','प्रोफ़ाइल',UserRound]] as const;

export function StudioHeader(){
  const {route,navigate,uiLang,langCode,langOption,setLangCode,callActive,handleResetSession}=useMunde();
  const en=uiLang==='en';
  return <header className={callActive?"studio-header on-call":"studio-header"}><div className="studio-bar">
    <a className="studio-brand" href="#/" onClick={()=>navigate('/')} aria-label="Munde AI home"><AudioLines aria-hidden="true"/><span>Munde <b>AI</b></span></a>
    <nav className="studio-nav" aria-label="Main navigation">{links.map(([path,name,hi,Icon])=><a key={path} href={'#'+path} onClick={()=>navigate(path)} aria-current={path===route?'page':undefined}><Icon size={17}/>{en?name:hi}</a>)}</nav>
    {callActive&&route!=='/'&&<a href="#/" className="return-call">{en?'Return to call':'कॉल पर वापस'}</a>}
    {callActive && <button className="header-end" onClick={handleResetSession}>{en?"End call":"कॉल समाप्त"}</button>}
    <label className="studio-language"><Languages size={16}/><select aria-label={'Change language, currently '+langOption.label} value={langCode} onChange={e=>setLangCode(e.target.value)}>{SUPPORTED_LANGUAGES.map(l=><option key={l.code} value={l.code}>{l.nativeLabel}</option>)}</select></label>
  </div></header>;
}
