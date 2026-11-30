import {useLayoutEffect, useRef} from 'react';
import {ArrowLeft, PhoneCall} from 'lucide-react';

interface RedFlagOverlayRNProps {
  message: string;
  number: string;
  helplineType: 'emergency' | 'suicide';
  helplineName?: string;
  spokenLine: string;
  language: string;
  callLabel: string;
  backLabel: string;
  isRtl: boolean;
  onDismiss: () => void;
}

export function RedFlagOverlayRN({message, number, helplineName, spokenLine, language, callLabel, backLabel, onDismiss}: RedFlagOverlayRNProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const call = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    (call.current||element.querySelector('button'))?.focus({preventScroll:true});
    return () => element.close();
  }, []);
  function dial() {
    const digits = number.replace(/[^\d+]/g, '');
    if (digits) window.location.href = 'tel:' + digits;
  }
  return <dialog ref={dialog} className="urgent-dialog" role="alertdialog" aria-labelledby="urgent-title" onCancel={e=>e.preventDefault()}>
    <div className="urgent-layout">
      <header><span>Munde AI</span><button type="button" onClick={onDismiss}><ArrowLeft size={17}/>{backLabel}</button></header>
      <div className="urgent-content">
        <h1 id="urgent-title" dir="auto">{message}</h1>
        {spokenLine && spokenLine!==message && <p>{spokenLine}</p>}
        {number && <button type="button" className="urgent-call" ref={call} aria-label={language === 'en' ? 'Call '+number : number+' · '+callLabel} onClick={dial}><PhoneCall size={25}/>{helplineName?helplineName+' · ':''}{number}</button>}
        {number && <span>{callLabel}</span>}
      </div>
    </div>
  </dialog>;
}
