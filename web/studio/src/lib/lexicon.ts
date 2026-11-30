import type { BodyRegion, EffectType, FocusZone, LanguageOption, VitalReading } from '../types/munde';

import extraLanguages from './conversation_languages.json';
export const browserLanguages = new Set(extraLanguages.map(row=>row[0]));
export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {code:'en',bcp47:'en-IN',label:'English',nativeLabel:'English',isRtl:false,isIndian:true},
  {code:'hi',bcp47:'hi-IN',label:'Hindi',nativeLabel:'हिन्दी',isRtl:false,isIndian:true},
  {code:'hinglish',bcp47:'hi-IN',label:'Hinglish',nativeLabel:'Hinglish',isRtl:false,isIndian:true},
  ...extraLanguages.map(([code,bcp47,label,nativeLabel])=>({code,bcp47,label,nativeLabel,isIndian:bcp47.endsWith('-IN'),isRtl:['ur','ar'].includes(code)}))
];
export const RTL_LANG_CODES = new Set(['ar', 'ur', 'fa', 'he']);

export function isRtlLanguage(langCode: string): boolean {
  const base = langCode.toLowerCase().split('-')[0];
  return RTL_LANG_CODES.has(base);
}

export function getLanguageOption(langCode: string): LanguageOption {
  const exact = SUPPORTED_LANGUAGES.find((l) => l.code.toLowerCase() === langCode.toLowerCase() || l.bcp47.toLowerCase() === langCode.toLowerCase());
  if (exact) return exact;
  const base = langCode.toLowerCase().split('-')[0];
  return SUPPORTED_LANGUAGES.find((l) => l.code.toLowerCase() === base) ?? SUPPORTED_LANGUAGES[0];
}

export interface EmergencyRegionInfo {
  region: 'IN' | 'US' | 'GB' | 'EU';
  emergencyNumber: string;
  helplineNumber: string;
  helplineName: string;
}

export function detectEmergencyRegion(): EmergencyRegionInfo {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const navLang = (typeof navigator !== 'undefined' ? navigator.language : '') || '';
    if (tz.includes('Kolkata') || tz.includes('Calcutta') || navLang.endsWith('-IN')) {
      return { region: 'IN', emergencyNumber: '112', helplineNumber: '14416', helplineName: 'Tele-MANAS' };
    }
    if (tz.includes('London') || navLang.endsWith('-GB')) {
      return { region: 'GB', emergencyNumber: '999', helplineNumber: '116 123', helplineName: 'Samaritans' };
    }
    if (tz.startsWith('America/') && (navLang.endsWith('-US') || navLang.endsWith('-CA') || tz.includes('New_York') || tz.includes('Los_Angeles') || tz.includes('Chicago') || tz.includes('Denver'))) {
      return { region: 'US', emergencyNumber: '911', helplineNumber: '988', helplineName: '988 Lifeline' };
    }
    if (tz.startsWith('Europe/')) {
      return { region: 'EU', emergencyNumber: '112', helplineNumber: '116 123', helplineName: 'Crisis Helpline' };
    }
  } catch {
    // default to India-first
  }
  return { region: 'IN', emergencyNumber: '112', helplineNumber: '14416', helplineName: 'Tele-MANAS' };
}

export interface UiCopy {
  tagline: string;
  talkToMunde: string;
  holdToTalk: string;
  releaseToSend: string;
  tapToSpeak: string;
  listening: string;
  thinking: string;
  speaking: string;
  disclaimer: string;
  greeting: string;
  unclearSpeech: string;
  tapBodyPrompt: string;
  mundeRemembers: string;
  forget: string;
  callNow: string;
  helplineCall: string;
  imSafeBack: string;
  returningGreeting: (complaint: string, reading?: string) => string;
  emergencySpoken: (num: string) => string;
  suicideSpoken: (name: string, num: string) => string;
}

const HINDI_HELPLINE_NAMES: Record<string, string> = {
  'Tele-MANAS': 'टेली-मानस',
  'Samaritans': 'समैरिटन्स',
  '988 Lifeline': '988 लाइफ़लाइन',
  'Crisis Helpline': 'संकट हेल्पलाइन',
};

const UI_COPY_MAP: Record<string, UiCopy> = {
  hi: {
    tagline: 'आपका पहला स्वास्थ्य साथी',
    talkToMunde: 'मुंडे से बात करें',
    holdToTalk: 'दबाकर बोलें',
    releaseToSend: 'भेजने के लिए छोड़ें',
    tapToSpeak: 'बोलने के लिए टैप करें',
    listening: 'सुन रहा हूँ…',
    thinking: 'सोच रहा हूँ…',
    speaking: 'मुंडे बोल रहा है',
    disclaimer: 'यह स्वास्थ्य संबंधी जानकारी है, चिकित्सीय निदान नहीं।',
    greeting: 'नमस्ते, मैं मुंडे हूँ, आपका पहला स्वास्थ्य साथी। बताइए, क्या परेशानी है?',
    unclearSpeech: 'एक बार फिर बोलिए, ठीक से सुनाई नहीं दिया।',
    tapBodyPrompt: 'दर्द कहाँ है? उस जगह पर टैप करें।',
    mundeRemembers: 'मुंडे को याद है',
    forget: 'भूल जाइए',
    callNow: 'अभी कॉल करें',
    helplineCall: 'मदद के लिए कॉल करें',
    imSafeBack: 'वापस जाइए',
    returningGreeting: (complaint, reading) =>
      reading
        ? `नमस्ते। पिछली बार आपने ${complaint} की रीडिंग ${reading} बताई थी। अब कैसा महसूस कर रहे हैं?`
        : `नमस्ते। पिछली बार आपने ${complaint} के बारे में बताया था। अब कैसा महसूस कर रहे हैं?`,
    emergencySpoken: (num) =>
      `अभी ${num} पर कॉल करें या तुरंत अस्पताल जाएँ। यह आपात स्थिति हो सकती है।`,
    suicideSpoken: (name, num) =>
      `आप अकेले नहीं हैं। मदद के लिए अभी ${HINDI_HELPLINE_NAMES[name] ?? name} के नंबर ${num} पर कॉल करें।`,
  },
  hinglish: {
    tagline: 'Aapka pehla health partner',
    talkToMunde: 'Munde se baat karein',
    holdToTalk: 'Dabakar boliye',
    releaseToSend: 'Chhodiye',
    tapToSpeak: 'Boliye',
    listening: 'Sun raha hoon...',
    thinking: 'Samajh raha hoon...',
    speaking: 'Munde bol rahe hain',
    disclaimer: 'Health information, not a diagnosis',
    greeting: 'Namaste, main Munde hoon, aapka pehla health partner. Bataiye, kya pareshani hai?',
    unclearSpeech: 'Maaf kijiye, ek baar phir boliye.',
    tapBodyPrompt: 'Dard kahan hai? Tap kijiye.',
    mundeRemembers: 'Munde ko yaad hai',
    forget: 'Bhool jaiye',
    callNow: 'Abhi call karein',
    helplineCall: 'Madad ke liye call karein',
    imSafeBack: 'Wapas jaiye',
    returningGreeting: (complaint, reading) =>
      reading
        ? `Namaste. Pichli baar aapka ${complaint} ${reading} tha. Ab kaisa hai?`
        : `Namaste. Pichli baar aapko ${complaint} ki pareshani thi. Ab kaisa hai?`,
    emergencySpoken: (num) =>
      `Ye emergency ho sakti hai. Abhi ${num} par call kijiye ya turant hospital jaiye.`,
    suicideSpoken: (name, num) =>
      `Aap akele nahi hain. Kripya abhi ${name} ${num} par baat kijiye, madad 24 ghante uplabdh hai.`,
  },
  ta: {
    tagline: 'உங்கள் முதல் உடல்நலத் துணை',
    talkToMunde: 'முண்டேவிடம் பேசுங்கள்',
    holdToTalk: 'அழுத்திப் பேசுங்கள்',
    releaseToSend: 'விடுங்கள்',
    tapToSpeak: 'பேசுங்கள்',
    listening: 'கேட்கிறேன்...',
    thinking: 'புரிந்து கொள்கிறேன்...',
    speaking: 'முண்டே பேசுகிறார்',
    disclaimer: 'உடல்நல தகவல் மட்டுமே, மருத்துவ பரிசோதனை அல்ல',
    greeting: 'வணக்கம், நான் முண்டே, உங்கள் முதல் உடல்நலத் துணை. என்ன பிரச்சனை என்று சொல்லுங்கள்?',
    unclearSpeech: 'மன்னிக்கவும், இன்னொரு முறை சொல்லுங்கள்.',
    tapBodyPrompt: 'வலி எங்கே உள்ளது? தொடுங்கள்.',
    mundeRemembers: 'முண்டே நினைவில் உள்ளது',
    forget: 'மறந்துவிடு',
    callNow: 'இப்போது அழைக்கவும்',
    helplineCall: 'உதவிக்கு அழைக்கவும்',
    imSafeBack: 'திரும்பு',
    returningGreeting: (complaint, reading) =>
      reading
        ? `வணக்கம். கடந்த முறை உங்கள் ${complaint} ${reading} ஆக இருந்தது. இப்போது எப்படி இருக்கிறது?`
        : `வணக்கம். கடந்த முறை உங்கள் ${complaint} பற்றி பேசினோம். இப்போது எப்படி உள்ளது?`,
    emergencySpoken: (num) =>
      `இது அவசர நிலையாக இருக்கலாம். உடனே ${num} அழைக்கவும் அல்லது மருத்துவமனை செல்லவும்.`,
    suicideSpoken: (name, num) =>
      `நீங்கள் தனியாக இல்லை. தயவுசெய்து இப்போது ${name} ${num} அழைத்து பேசுங்கள்.`,
  },
  es: {
    tagline: 'Tu primer compañero de salud',
    talkToMunde: 'Hablar con Munde',
    holdToTalk: 'Mantén y habla',
    releaseToSend: 'Suelta',
    tapToSpeak: 'Habla ahora',
    listening: 'Escuchando...',
    thinking: 'Analizando...',
    speaking: 'Munde está hablando',
    disclaimer: 'Información de salud, no un diagnóstico',
    greeting: 'Hola, soy Munde, tu primer compañero de salud. Cuéntame, ¿cómo te sientes hoy?',
    unclearSpeech: 'Perdón, no te escuché bien. Repite por favor.',
    tapBodyPrompt: '¿Dónde te duele? Toca el cuerpo.',
    mundeRemembers: 'Munde recuerda',
    forget: 'Olvidar',
    callNow: 'Llamar ahora',
    helplineCall: 'Llamar a ayuda',
    imSafeBack: 'Volver',
    returningGreeting: (complaint, reading) =>
      reading
        ? `Hola. La última vez tu ${complaint} fue ${reading}. ¿Cómo estás hoy?`
        : `Hola. La última vez hablamos de tu ${complaint}. ¿Cómo te sientes ahora?`,
    emergencySpoken: (num) =>
      `Esto puede ser una emergencia. Llama al ${num} ahora mismo o ve al hospital.`,
    suicideSpoken: (name, num) =>
      `No estás solo. Por favor llama ahora al ${name} ${num}, hay ayuda disponible.`,
  },
  ar: {
    tagline: 'شريكك الصحي الأول',
    talkToMunde: 'تحدث مع موندي',
    holdToTalk: 'اضغط وتحدث',
    releaseToSend: 'أفلت',
    tapToSpeak: 'تحدث',
    listening: 'أستمع إليك...',
    thinking: 'أفهم حالتك...',
    speaking: 'موندي يتحدث',
    disclaimer: 'معلومات صحية وليست تشخيصاً طبياً',
    greeting: 'مرحباً، أنا موندي، شريكك الصحي الأول. أخبرني، بماذا تشعر اليوم؟',
    unclearSpeech: 'عفواً، يرجى التحدث مرة أخرى.',
    tapBodyPrompt: 'أين الألم؟ اضغط على الجسم.',
    mundeRemembers: 'موندي يتذكر',
    forget: 'نسـيان',
    callNow: 'اتصل الآن',
    helplineCall: 'اتصل للمساعدة',
    imSafeBack: 'رجوع',
    returningGreeting: (complaint, reading) =>
      reading
        ? `مرحباً. في المرة السابقة كان ${complaint} لديك ${reading}. كيف حالك الآن؟`
        : `مرحباً. في المرة السابقة تحدثنا عن ${complaint}. كيف تشعر الآن؟`,
    emergencySpoken: (num) =>
      `قد تكون هذه حالة طارئة. اتصل بالرقم ${num} فوراً أو اذهب إلى المستشفى.`,
    suicideSpoken: (name, num) =>
      `لست وحدك. يرجى الاتصال بـ ${name} على الرقم ${num} الآن للحصول على الدعم.`,
  },
  ur: {
    tagline: 'آپ کا پہلا ہیلتھ پارٹنر',
    talkToMunde: 'منڈے سے بات کریں',
    holdToTalk: 'دبا کر بولیں',
    releaseToSend: 'چھوڑ دیں',
    tapToSpeak: 'بولیں',
    listening: 'سن رہا ہوں...',
    thinking: 'سمجھ رہا ہوں...',
    speaking: 'منڈے بول رہے ہیں',
    disclaimer: 'صحت کی معلومات، طبی تشخیص نہیں',
    greeting: 'السلام علیکم، میں منڈے ہوں، آپ کا پہلا ہیلتھ پارٹنر۔ بتائیے، کیا پریشانی ہے؟',
    unclearSpeech: 'معاف کیجیے، ایک بار پھر بولیں۔',
    tapBodyPrompt: 'درد کہاں ہے؟ جسم پر ٹیپ کریں۔',
    mundeRemembers: 'منڈے کو یاد ہے',
    forget: 'بھول جائیں',
    callNow: 'ابھی کال کریں',
    helplineCall: 'مدد کے لیے کال کریں',
    imSafeBack: 'واپس جائیں',
    returningGreeting: (complaint, reading) =>
      reading
        ? `السلام علیکم۔ پچھلی بار آپ کا ${complaint} ${reading} تھا۔ اب کیسا ہے؟`
        : `السلام علیکم۔ پچھلی بار آپ کو ${complaint} کی پریشانی تھی۔ اب کیسا ہے؟`,
    emergencySpoken: (num) =>
      `یہ ایمرجنسی ہو سکتی ہے۔ ابھی ${num} پر کال کریں یا فوراً ہسپتال جائیں۔`,
    suicideSpoken: (name, num) =>
      `آپ اکیلے نہیں ہیں۔ براہ کرم ابھی ${name} ${num} پر بات کریں۔`,
  },
  en: {
    tagline: 'Your first health partner',
    talkToMunde: 'Talk to Munde',
    holdToTalk: 'Hold to talk',
    releaseToSend: 'Release',
    tapToSpeak: 'Speak',
    listening: 'Listening...',
    thinking: 'Thinking...',
    speaking: 'Munde is speaking',
    disclaimer: 'Health information, not a diagnosis',
    greeting: 'Namaste, I am Munde, your first health partner. Tell me, what is troubling you today?',
    unclearSpeech: 'Sorry, please say that one more time.',
    tapBodyPrompt: 'Where does it hurt? Tap the body.',
    mundeRemembers: 'Munde remembers',
    forget: 'Forget',
    callNow: 'Call now',
    helplineCall: 'Call helpline',
    imSafeBack: 'Go back',
    returningGreeting: (complaint, reading) =>
      reading
        ? `Hello. Last time your ${complaint} was ${reading}. How is it today?`
        : `Hello. Last time you mentioned ${complaint}. How does it feel now?`,
    emergencySpoken: (num) =>
      `This could be an emergency. Please call ${num} right now or go to the hospital immediately.`,
    suicideSpoken: (name, num) =>
      `You are not alone. Please call ${name} at ${num} right now—support is here for you.`,
  },
};

export function getUiCopy(langCode: string): UiCopy {
  const base = langCode.toLowerCase().split('-')[0];
  return UI_COPY_MAP[base] || UI_COPY_MAP.hi;
}

// =============================================================================
// MULTILINGUAL SPOKEN NUMBER NORMALIZER
// Converts spoken numbers in English, Hindi/Hinglish, Spanish, French, Portuguese, etc.
// =============================================================================
const NUMBER_PHRASES: Array<[RegExp, string]> = [
  // Hindi / Hinglish compound hundreds (100 - 250 common health readings)
  [/\bek\s*sau\s*saath\b|\bएक\s*सौ\s*साठ\b/gi, '160'],
  [/\bek\s*sau\s*pachaas\b|\bएक\s*सौ\s*पचास\b/gi, '150'],
  [/\bek\s*sau\s*sattar\b|\bएक\s*सौ\s*सत्तर\b/gi, '170'],
  [/\bek\s*sau\s*assi\b|\bएक\s*सौ\s*अस्सी\b/gi, '180'],
  [/\bek\s*sau\s*chaalis\b|\bएक\s*सौ\s*चालीस\b/gi, '140'],
  [/\bek\s*sau\s*bees\b|\bएक\s*सौ\s*बीस\b/gi, '120'],
  [/\bek\s*sau\s*tees\b|\bएक\s*सौ\s*तीस\b/gi, '130'],
  [/\bek\s*sau\s*nabbe\b|\bएक\s*सौ\s*नब्बे\b/gi, '190'],
  [/\bdo\s*sau\s*chaalis\b|\bदो\s*सौ\s*चालीस\b/gi, '240'],
  [/\bdo\s*sau\s*pachaas\b|\bदो\s*सौ\s*पचास\b/gi, '250'],
  [/\bdo\s*sau\b|\bदो\s*सौ\b/gi, '200'],
  [/\bek\s*sau\s*do\b|\bएक\s*सौ\s*दो\b/gi, '102'],
  [/\bek\s*sau\s*teen\b|\bएक\s*सौ\s*तीन\b/gi, '103'],
  [/\bek\s*sau\s*ek\b|\bएक\s*सौ\s*एक\b/gi, '101'],
  [/\bek\s*sau\s*chaar\b|\bएक\s*सौ\s*चार\b/gi, '104'],
  [/\bek\s*sau\b|\bएक\s*सौ\b/gi, '100'],
  [/\bninyanve\b|\bनिन्यानवे\b/gi, '99'],
  [/\bassi\b|\bअस्सी\b/gi, '80'],
  [/\bnabbe\b|\bनब्बे\b/gi, '90'],
  // English spoken shorthand
  [/\bone\s+(?:hundred\s+(?:and\s+)?)?sixty\b/gi, '160'],
  [/\bone\s+(?:hundred\s+(?:and\s+)?)?fifty\b/gi, '150'],
  [/\bone\s+(?:hundred\s+(?:and\s+)?)?seventy\b/gi, '170'],
  [/\bone\s+(?:hundred\s+(?:and\s+)?)?eighty\b/gi, '180'],
  [/\bone\s+(?:hundred\s+(?:and\s+)?)?forty\b/gi, '140'],
  [/\bone\s+(?:hundred\s+(?:and\s+)?)?thirty\b/gi, '130'],
  [/\bone\s+(?:hundred\s+(?:and\s+)?)?twenty\b/gi, '120'],
  [/\bone\s+(?:hundred\s+(?:and\s+)?)?ninety\b/gi, '190'],
  [/\bone\s+(?:hundred\s+(?:and\s+)?)?oh\s+two\b|\bone\s+hundred\s+two\b/gi, '102'],
  [/\bone\s+(?:hundred\s+(?:and\s+)?)?oh\s+three\b|\bone\s+hundred\s+three\b/gi, '103'],
  [/\bone\s+(?:hundred\s+(?:and\s+)?)?oh\s+one\b|\bone\s+hundred\s+one\b/gi, '101'],
  [/\btwo\s+hundred\s+(?:and\s+)?forty\b/gi, '240'],
  [/\btwo\s+hundred\b/gi, '200'],
  // Spanish
  [/\bciento\s+sesenta\b/gi, '160'],
  [/\bciento\s+cincuenta\b/gi, '150'],
  [/\bciento\s+setenta\b/gi, '170'],
  [/\bciento\s+ochenta\b/gi, '180'],
  [/\bciento\s+cuarenta\b/gi, '140'],
  [/\bciento\s+veinte\b/gi, '120'],
  [/\btreinta\s+y\s+nueve\b/gi, '39'],
  [/\btreinta\s+y\s+ocho\b/gi, '38'],
  [/\bcuarenta\b/gi, '40'],
  // Tamil
  [/\bநூற்று\s*அறுபது\b|\bnutru\s*arubathu\b/gi, '160'],
  [/\bநூற்று\s*ஐம்பது\b/gi, '150'],
  // French
  [/\bcent\s+soixante\b/gi, '160'],
  [/\bcent\s+cinquante\b/gi, '150'],
  [/\btrente[- ]neuf\b/gi, '39'],
  // Portuguese
  [/\bcento\s+e\s+sessenta\b/gi, '160'],
  [/\btrinta\s+e\s+nove\b/gi, '39'],
];

// Convert Devanagari / Arabic-Indic / Tamil / Bengali digits to ASCII 0-9
export function normalizeSpokenNumbers(input: string): string {
  let text = input
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));

  for (const [pattern, replacement] of NUMBER_PHRASES) {
    text = text.replace(pattern, replacement);
  }
  return text;
}

// =============================================================================
// INSTANT LAYER BODY-WORD LEXICON (ALL INDIAN + GLOBAL LANGUAGES)
// =============================================================================
const LEFT_WORDS = [
  'left', 'baayan', 'bayan', 'baayein', 'bayein', 'baya', 'baaye', 'बायां', 'बायाँ', 'बाएं', 'बायें', 'बाईं',
  'bame', 'bam', 'বাম', 'डावा', 'डाव्या', 'dava', 'davya',
  'idathu', 'ida', 'இடது', 'edama', 'ఎడమ', 'eda', 'ಎಡ', 'idath', 'ഇടത്',
  'dabo', 'ડાબો', 'ડાબા', 'khabbe', 'ਖੱਬੇ', 'bama', 'ବାମ', 'bayen', 'بائیں',
  'izquierda', 'izquierdo', 'yasar', 'اليسرى', 'الأيسر', 'يسار',
  'esquerda', 'esquerdo', 'gauche', 'kushoto',
];

const RIGHT_WORDS = [
  'right', 'daayan', 'dayan', 'daayein', 'dayein', 'daya', 'daaye', 'दायां', 'दायाँ', 'दाएं', 'दायें', 'दाईं',
  'dane', 'dan', 'ডান', 'ujva', 'ujvya', 'उजवा', 'उजव्या',
  'valathu', 'vala', 'வலது', 'kudi', 'కుడి', 'bala', 'ಬಲ', 'valath', 'വലത്',
  'jamno', 'જમણો', 'જમણા', 'sajje', 'ਸੱਜੇ', 'dahana', 'ଡାହାଣ', 'dayen', 'دائیں',
  'derecha', 'derecho', 'yamin', 'اليمنى', 'الأيمن', 'يمين',
  'direita', 'direito', 'droite', 'kulia',
];

const CORRECTION_WORDS = [
  'nahi', 'nahin', 'na', 'नहीं', 'नही', 'नको', 'নয়', 'illa', 'illai', 'இல்லை', 'kaadu', 'కాదు',
  'alla', 'ಅಲ್ಲ', 'അല്ല', 'nathi', 'નથી', 'نہیں',
  'no', 'not', 'sorry', 'actually', 'wait', 'mean', 'meant', 'rather', 'instead',
  'non', 'não', 'nao', 'la', 'لا', 'hapana', 'sio', 'balki', 'बल्कि', 'पर', 'lekin', 'लेकिन',
];

interface BodyPartLexiconEntry {
  baseRegion: 'head' | 'eyes' | 'throat' | 'chest' | 'heart' | 'lungs' | 'stomach' | 'back' | 'shoulder' | 'arm' | 'hand' | 'hips' | 'thigh' | 'knee' | 'calf' | 'foot';
  sided: boolean;
  defaultEffect?: EffectType;
  words: string[];
}

const BODY_PART_LEXICON: BodyPartLexiconEntry[] = [
  {
    baseRegion: 'knee',
    sided: true,
    defaultEffect: 'inflammation',
    words: [
      'knee', 'knees', 'ghutna', 'ghutne', 'ghutnon', 'घुटना', 'घुटने', 'घुटनों',
      'hatu', 'হাঁটু', 'gudgha', 'गुडघा', 'गुडघे',
      'muzhangaal', 'muzhangal', 'mutti', 'முழங்கால்', 'முழங்கா', 'முழங்காலில்', 'மூட்டு',
      'mokalu', 'మోకాలు', 'monakalu', 'ಮೊಣಕಾಲು', 'muttu', 'കാൽമുട്ട്',
      'ghuntan', 'ઘૂંટણ', 'goda', 'ਗੋਡਾ', 'ਗੋਡੇ', 'aanthu', 'ଆଣ୍ଠୁ', 'گھٹنا', 'گھٹنے',
      'rodilla', 'rodillas', 'rukba', 'ركبة', 'الركبة', 'joelho', 'genou', 'goti', 'magoti',
    ],
  },
  {
    baseRegion: 'calf',
    sided: true,
    defaultEffect: 'pain',
    words: [
      'leg', 'legs', 'calf', 'calves', 'shin', 'pindli', 'pair', 'paer', 'taang', 'tang', 'पैर', 'पैरों', 'टांग', 'पिंडली',
      'paa', 'pa', 'পা', 'पाय', 'paay',
      'kaal', 'kal', 'கால்', 'காலில்', 'kaalu', 'కాలు', 'కాళ్ళు', 'ಕಾಲು', 'കാല്',
      'pag', 'પગ', 'latt', 'ਲੱਤ', 'goda', 'ଗୋଡ', 'ٹانگ', 'پیر',
      'pierna', 'piernas', 'pantorrilla', 'saq', 'ساق', 'رجل', 'ساقي', 'perna', 'jambe', 'mguu', 'miguu',
    ],
  },
  {
    baseRegion: 'foot',
    sided: true,
    defaultEffect: 'pain',
    words: [
      'foot', 'feet', 'ankle', 'heel', 'edi', 'takhna', 'panja', 'एड़ी', 'टखना', 'पंजा',
      'paatham', 'பாதம்', 'கணுக்கால்', 'paadam', 'పాదం', 'paada', 'ಪಾದ', 'പാദം',
      'pie', 'tobillo', 'qadam', 'قدم', 'pé', 'pied', 'cheville', 'kifundo',
    ],
  },
  {
    baseRegion: 'thigh',
    sided: true,
    defaultEffect: 'pain',
    words: [
      'thigh', 'thighs', 'jaangh', 'jangh', 'जांघ', 'thodai', 'தொடை', 'thoda', 'తొడ',
      'muslo', 'fakhdh', 'فخذ', 'coxa', 'cuisse', 'paja',
    ],
  },
  {
    baseRegion: 'chest',
    sided: false,
    defaultEffect: 'pressure',
    words: [
      'chest', 'seena', 'seene', 'chhati', 'chhaati', 'सीना', 'सीने', 'छाती',
      'buk', 'buke', 'বুক', 'बुके', 'chati', 'छातीत',
      'maarbu', 'marbu', 'நெஞ்சு', 'மார்பு', 'nenju', 'chhati', 'ఛాతీ', 'ede', 'ಎದೆ', 'nenj', 'നെഞ്ച്',
      'chhaati', 'છાતી', 'ਛਾਤੀ', 'chhati', 'ଛାତି', 'سینہ', 'سینے', 'چھاتی',
      'pecho', 'torax', 'sadr', 'صدر', 'صدري', 'peito', 'poitrine', 'kifua',
    ],
  },
  {
    baseRegion: 'heart',
    sided: false,
    defaultEffect: 'pressure',
    words: [
      'heart', 'dil', 'hriday', 'दिल', 'हृदय', 'dhadkan', 'धड़कन',
      'hridoy', 'হৃদয়', 'idhayam', 'இதயம்', 'gunde', 'గుండె', 'hrudaya', 'ಹೃದಯ', 'ഹൃദയം',
      'corazon', 'corazón', 'qalb', 'قلب', 'قلبي', 'coração', 'coeur', 'cœur', 'moyo',
    ],
  },
  {
    baseRegion: 'head',
    sided: false,
    defaultEffect: 'pain',
    words: [
      'head', 'headache', 'migraine', 'sar', 'sir', 'maatha', 'सिर', 'सर', 'माथा', 'chakkar', 'चक्कर',
      'matha', 'মাথা', 'doke', 'डोकं', 'डोके',
      'thalai', 'தலை', 'தலைவலி', 'tala', 'తల', 'tale', 'ತಲೆ', 'thala', 'തല',
      'mathu', 'માથું', 'sir', 'ਸਿਰ', 'munda', 'ମୁଣ୍ଡ', 'سر',
      'cabeza', 'jaqueca', 'ras', 'رأس', 'رأسي', 'صداع', 'cabeça', 'tête', 'tete', 'kichwa',
    ],
  },
  {
    baseRegion: 'stomach',
    sided: false,
    defaultEffect: 'acid',
    words: [
      'stomach', 'belly', 'tummy', 'abdomen', 'pet', 'pait', 'पेट', 'gas', 'acidity', 'jalan', 'जलन',
      'pete', 'পেট', 'pot', 'पोट',
      'vayiru', 'vayitru', 'வயிறு', 'வயிற்று', 'kadupu', 'కడుపు', 'hotte', 'ಹೊಟ್ಟೆ', 'vayar', 'വയറ്',
      'pait', 'પેટ', 'ਢਿੱਡ', 'peta', 'ପେଟ', 'پیٹ', 'معدہ',
      'estomago', 'estómago', 'barriga', 'abdomen', 'batn', 'بطن', 'معدة', 'estômago', 'ventre', 'tumbo',
    ],
  },
  {
    baseRegion: 'back',
    sided: false,
    defaultEffect: 'pain',
    words: [
      'back', 'spine', 'waist', 'kamar', 'peeth', 'कमर', 'पीठ', 'रीढ़',
      'pith', 'পিঠ', 'komor', 'কোমর', 'paath', 'पाठ',
      'mudhugu', 'முதுகு', 'veepu', 'వీపు', 'nadam', 'నడుము', 'bennu', 'ಬೆನ್ನು', 'puram', 'പുറം',
      'kamar', 'કમર', 'ਲੱਕ', 'pithi', 'ପିଠି', 'کمر', 'پیٹھ',
      'espalda', 'lumbar', 'dahr', 'ظهر', 'ظهري', 'costas', 'dos', 'mgongo',
    ],
  },
  {
    baseRegion: 'throat',
    sided: false,
    defaultEffect: 'inflammation',
    words: [
      'throat', 'neck', 'gala', 'gale', 'gardan', 'गला', 'गले', 'गर्दन',
      'gola', 'গলা', 'ghasa', 'घसा', 'thondai', 'தொண்டை', 'gonthu', 'గొంతు', 'gantalu', 'ಗಂಟಲು', 'thonda', 'തൊണ്ട',
      'garganta', 'cuello', 'halq', 'حلق', 'حنجرة', 'pescoço', 'gorge', 'koo', 'shingo',
    ],
  },
  {
    baseRegion: 'shoulder',
    sided: true,
    defaultEffect: 'pain',
    words: [
      'shoulder', 'shoulders', 'kandha', 'kandhe', 'कंधा', 'कंधे',
      'kandh', 'কাঁধ', 'khanda', 'खांदा', 'thol', 'தோள்', 'bhujam', 'భుజం',
      'hombro', 'hombros', 'katif', 'كتف', 'ombro', 'épaule', 'epaule', 'bega',
    ],
  },
  {
    baseRegion: 'arm',
    sided: true,
    defaultEffect: 'pain',
    words: [
      'arm', 'arms', 'baaju', 'baju', 'baanh', 'बाजू', 'बांह', 'कलाई',
      'haat', 'হাত', 'kai', 'கை', 'cheyi', 'చేయి', 'kai', 'ಕೈ', 'കൈ',
      'brazo', 'brazos', 'dhiraa', 'ذراع', 'braço', 'bras', 'mkono',
    ],
  },
  {
    baseRegion: 'hand',
    sided: true,
    defaultEffect: 'nerve',
    words: [
      'hand', 'hands', 'wrist', 'fingers', 'haath', 'hath', 'हाथ', 'उंगली', 'कलाई',
      'mano', 'manos', 'yad', 'يد', 'mão', 'main', 'kiganja',
    ],
  },
  {
    baseRegion: 'eyes',
    sided: false,
    defaultEffect: 'inflammation',
    words: [
      'eye', 'eyes', 'aankh', 'aankhein', 'आंख', 'आँख', 'आंखें',
      'chokh', 'চোখ', 'dole', 'डोळे', 'kan', 'கண்', 'kallu', 'కళ్ళు', 'kannu', 'ಕಣ್ಣು', 'കണ്ണ്',
      'ojo', 'ojos', 'ayn', 'عين', 'olho', 'yeux', 'jicho',
    ],
  },
  {
    baseRegion: 'lungs',
    sided: false,
    defaultEffect: 'breath',
    words: [
      'breath', 'breathing', 'saans', 'sans', 'सांस', 'साँस', 'दमा', 'khansi', 'खांसी', 'cough',
      'shwas', 'শ্বাস', 'moochu', 'மூச்சு', 'இருமல்', 'shwasa', 'శ్వాస', 'usiru', 'ಉಸಿರು', 'ശ്വാസം',
      'respirar', 'respiración', 'tos', 'nafas', 'تنفس', 'نفس', 'respiração', 'souffle', 'pumzi',
    ],
  },
];

// Symptom effect keywords
const EFFECT_KEYWORDS: Array<{ effect: EffectType; words: string[] }> = [
  { effect: 'fever', words: ['fever', 'bukhaar', 'bukhar', 'बुखार', 'ताप', 'taap', 'jor', 'জ্বর', 'kaaichal', 'kaichal', 'காய்ச்சல்', 'jwaram', 'జ్వరం', 'jwara', 'ಜ್ವರ', 'pani', 'പനി', 'tav', 'તાવ', 'بخار', 'fiebre', 'calentura', 'humma', 'حمى', 'حرارة', 'febre', 'fièvre', 'fievre', 'homa'] },
  { effect: 'pressure', words: ['bp', 'blood pressure', 'बीपी', 'ब्लड प्रेशर', 'pressure', 'presion', 'presión', 'تensión', 'tension', 'ضغط', 'pressão', 'dabaav', 'दबाव', 'रक्तदाब'] },
  { effect: 'sugar', words: ['sugar', 'diabetes', 'glucose', 'शुगर', 'मधुमेह', 'சர்க்கரை', 'azucar', 'azúcar', 'سكر', 'sucre', 'sukari'] },
  { effect: 'acid', words: ['acidity', 'acid', 'reflux', 'heartburn', 'jalan', 'जलन', 'गैस', 'gas', 'acidez', 'حموضة'] },
  { effect: 'breath', words: ['breathless', 'saans', 'सांस', 'asthma', 'wheezing', 'மூச்சு', 'ahogo', 'ضيق تنفس'] },
  { effect: 'nerve', words: ['numb', 'tingling', 'sunn', 'सुन्न', 'झुनझुनी', 'jhunjhuni', 'hormigueo', 'تنميل'] },
  { effect: 'inflammation', words: ['swollen', 'swelling', 'sujan', 'सूजन', 'വീക്കം', 'வீக்கம்', 'వాపు', 'hinchado', 'hinchazón', 'تورم'] },
  { effect: 'pain', words: ['pain', 'ache', 'hurt', 'dard', 'दर्द', 'dukh', 'दुख', 'byatha', 'ব্যথা', 'vali', 'வலி', 'noppi', 'నొప్పి', 'novu', 'ನೋವು', 'vedana', 'വേദന', 'dukhaavo', 'દુખાવો', 'درد', 'dolor', 'duele', 'alam', 'ألم', 'dor', 'douleur', 'maumivu'] },
];

export interface InstantParseResult {
  regions: BodyRegion[];
  focus: FocusZone;
  effect: EffectType | null;
  reading: VitalReading | null;
  correctedLaterality: 'left' | 'right' | null;
  normalizedText: string;
  possibleRedFlag: 'emergency' | 'suicide' | null;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWord(text: string, word: string): boolean {
  // Handle non-Latin scripts cleanly without \b breaking Devanagari/Tamil/Arabic
  const isLatin = /^[a-zA-Z0-9\s-]+$/.test(word);
  if (isLatin) {
    return new RegExp(`(?:^|[^a-zA-Z0-9])${escapeRegExp(word)}(?:$|[^a-zA-Z0-9])`, 'i').test(text);
  }
  return text.includes(word);
}

function findLastWordIndex(text: string, words: string[]): number {
  let lastIdx = -1;
  const lower = text.toLowerCase();
  for (const w of words) {
    const isLatin = /^[a-zA-Z0-9\s-]+$/.test(w);
    if (isLatin) {
      const re = new RegExp(`(?:^|[^a-zA-Z0-9])${escapeRegExp(w.toLowerCase())}(?:$|[^a-zA-Z0-9])`, 'g');
      let m: RegExpExecArray | null;
      while ((m = re.exec(lower)) !== null) {
        if (m.index > lastIdx) lastIdx = m.index;
      }
    } else {
      const idx = lower.lastIndexOf(w.toLowerCase());
      if (idx > lastIdx) lastIdx = idx;
    }
  }
  return lastIdx;
}

export function detectRedFlagKeywords(text: string): 'emergency' | 'suicide' | null {
  const lower = text.toLowerCase();

  // Suicide / self-harm (gentle helpline)
  const suicidePatterns = [
    /suicid/i, /kill\s+myself/i, /end\s+my\s+life/i, /want\s+to\s+die/i, /don'?t\s+want\s+to\s+live/i,
    /khudkushi/i, /marna\s+chaht/i, /jeena\s+nahi/i, /जीना\s+नहीं/i, /मरना\s+चाह/i, /खुदकुशी/i, /आत्महत्या/i,
    /தற்கொலை/i, /வாழ\s+பிடிக்க/i, /quitarme\s+la\s+vida/i, /no\s+quiero\s+vivir/i, /انتحار/i, /أنهي\s+حياتي/i,
    /خودکشی/i,
  ];
  if (suicidePatterns.some((p) => p.test(lower))) {
    return 'suicide';
  }

  // Medical emergencies (red override)
  const emergencyPatterns = [
    // Chest pain / pressure / tightness
    /(chest|seena|seene|chhati|सीना|सीने|छाती|pecho|maarbu|நெஞ்சு|மார்பு|صدر|سینے|سینہ|buke|বুক|ఛాతీ|ಎದೆ|നെഞ്ച്).{0,25}(pain|dard|दर्द|tight|pressure|heavy|bhari|भारी|dolor|opresion|opresión|vali|வலி|noppi|నొప్పి|ألم|درد|byatha|ব্যথা|jalan|जलन)/i,
    /(pain|dard|दर्द|dolor|vali|வலி|ألم|درد).{0,20}(chest|seena|seene|chhati|सीना|सीने|छाती|pecho|maarbu|நெஞ்சு|صدر|سینے)/i,
    /heart\s+attack|dil\s+ka\s+daura|दिल\s+का\s+दौरा|infarto/i,
    // One-sided weakness / face droop / stroke
    /(one[- ]side|ek\s+taraf|एक\s+तरफ|face\s+droop|chehra\s+tedha|चेहरा\s+टेढ़ा|lakwa|लकवा|paralysis|stroke|un\s+lado).{0,25}(weak|kamzor|कमजोर|numb|sunn|सुन्न|droop|hil\s+nahi|नहीं\s+हिल|debil|débil)/i,
    /(lakwa|लकवा|stroke|derrame\s+cerebral|سكتة\s+دماغية)/i,
    // Slurred speech
    /slurred\s+speech|bolne\s+mein\s+ladkhada|zubaan\s+ladkhada|बोलने\s+में\s+लड़खड़ा|जबान\s+लड़खड़ा|habla\s+arrastrada/i,
    // Severe breathlessness
    /(can'?t\s+breathe|cannot\s+breathe|severe\s+breathless|saans\s+nahi\s+aa|सांस\s+नहीं\s+आ|दम\s+घुट|dam\s+ghut|no\s+puedo\s+respirar|மூச்சு\s+விட\s+முடிய|لا\s+أستطيع\s+التنفس)/i,
    // Fainting / unconscious
    /(faint|fainted|behosh|बेहोश|chakkar\s+aakar\s+gir|desmay|إغماء|بے\s+ہوش)/i,
    // Heavy bleeding
    /(heavy\s+bleed|bahut\s+khoon|बहुत\s+खून|खून\s+रुक\s+नहीं|sangrado\s+abundante|نزيف\s+حاد|அதிக\s+ரத்தப்போக்கு)/i,
    // Pregnancy pain / bleeding
    /(pregnant|pregnancy|garbh|गर्भवती|प्रेग्नेंट|embarazada|حامل).{0,25}(pain|dard|दर्द|bleed|khoon|खून|dolor|ألم)/i,
  ];
  if (emergencyPatterns.some((p) => p.test(lower))) {
    return 'emergency';
  }

  return null;
}

export function extractVitalReading(normalizedText: string): VitalReading | null {
  const lower = normalizedText.toLowerCase();

  // Blood pressure: "BP 160/95", "BP 160", "blood pressure 155", "presión 160"
  const bpSlash = lower.match(/(?:bp|blood\s*pressure|बीपी|ब्लड\s*प्रेशर|presi[oó]n|ضغط|ரத்த\s*அழுத்தம்)\D{0,15}(\d{2,3})\s*(?:\/|by|over|बटा)\s*(\d{2,3})/i);
  if (bpSlash) {
    const sys = parseInt(bpSlash[1], 10);
    const dia = parseInt(bpSlash[2], 10);
    if (sys >= 70 && sys <= 260) {
      return {
        type: 'bp',
        value: sys,
        secondaryValue: dia,
        unit: 'mmHg',
        label: 'BP',
        elevated: sys >= 140 || dia >= 90,
      };
    }
  }
  const bpSingle = lower.match(/(?:bp|blood\s*pressure|बीपी|ब्लड\s*प्रेशर|presi[oó]n|ضغط|ரத்த\s*அழுத்தம்)\D{0,18}(\d{2,3})\b/i) ||
                   lower.match(/\b(\d{3})\s*(?:bp|mmhg|बीपी)\b/i);
  if (bpSingle) {
    const sys = parseInt(bpSingle[1], 10);
    if (sys >= 80 && sys <= 260) {
      return {
        type: 'bp',
        value: sys,
        unit: 'mmHg',
        label: 'BP',
        elevated: sys >= 140,
      };
    }
  }

  // Temperature: 98.6 - 106 F or 37 - 42 C
  const tempF = lower.match(/(?:fever|temp|temperature|bukha?r|बुखार|fiebre|காய்ச்சல்|حرارة|حمى|febre|fi[eè]vre|homa)\D{0,18}(9[89](?:\.\d)?|10[0-6](?:\.\d)?)\b/i) ||
                lower.match(/\b(9[9](?:\.\d)?|10[0-6](?:\.\d)?)\s*(?:°?\s*f|degree|डिग्री|bukha?r|बुखार|fever)/i);
  if (tempF) {
    const val = parseFloat(tempF[1]);
    return {
      type: 'temp',
      value: val,
      unit: '°F',
      label: 'Temp',
      elevated: val >= 100.4,
    };
  }
  const tempC = lower.match(/(?:fever|temp|temperature|fiebre|calentura|حرارة|حمى|febre|fi[eè]vre|homa|बुखार)\D{0,18}(3[7-9](?:\.\d)?|4[0-2](?:\.\d)?)\b/i) ||
                lower.match(/\b(3[7-9](?:\.\d)?|4[0-2](?:\.\d)?)\s*(?:°?\s*c|grados|degrés|degrees)/i);
  if (tempC) {
    const val = parseFloat(tempC[1]);
    return {
      type: 'temp',
      value: val,
      unit: '°C',
      label: 'Temp',
      elevated: val >= 38.0,
    };
  }

  // Blood Sugar
  const sugarMatch = lower.match(/(?:sugar|glucose|शुगर|az[uú]car|سكر|சர்க்கரை)\D{0,18}(\d{2,3})\b/i);
  if (sugarMatch) {
    const val = parseInt(sugarMatch[1], 10);
    if (val >= 40 && val <= 600) {
      return {
        type: 'sugar',
        value: val,
        unit: 'mg/dL',
        label: 'Sugar',
        elevated: val >= 180 || val < 70,
      };
    }
  }

  return null;
}

/**
 * Instant Layer parser: runs on every interim speech update (< 2ms).
 * Handles live laterality corrections like "left leg mein dard... nahi, right wale mein."
 */
export function parseInstantSpeech(rawTranscript: string): InstantParseResult {
  const normalizedText = normalizeSpokenNumbers(rawTranscript);
  const lower = normalizedText.toLowerCase();

  const reading = extractVitalReading(normalizedText);
  const possibleRedFlag = detectRedFlagKeywords(normalizedText);

  // Determine latest laterality (supports live correction: "left ... nahi, right")
  const lastLeftIdx = findLastWordIndex(lower, LEFT_WORDS);
  const lastRightIdx = findLastWordIndex(lower, RIGHT_WORDS);
  const lastCorrIdx = findLastWordIndex(lower, CORRECTION_WORDS);

  let activeSide: 'left' | 'right' | null = null;
  let correctedLaterality: 'left' | 'right' | null = null;

  if (lastLeftIdx >= 0 || lastRightIdx >= 0) {
    if (lastRightIdx > lastLeftIdx) {
      activeSide = 'right';
      if (lastLeftIdx >= 0 && lastCorrIdx > lastLeftIdx) {
        correctedLaterality = 'right';
      }
    } else if (lastLeftIdx > lastRightIdx) {
      activeSide = 'left';
      if (lastRightIdx >= 0 && lastCorrIdx > lastRightIdx) {
        correctedLaterality = 'left';
      }
    }
  }

  // Find mentioned body parts
  const matchedRegions: BodyRegion[] = [];
  let matchedEffect: EffectType | null = null;

  for (const entry of BODY_PART_LEXICON) {
    if (entry.words.some((w) => containsWord(lower, w))) {
      if (entry.sided) {
        if (activeSide === 'left') {
          matchedRegions.push(`left_${entry.baseRegion}` as BodyRegion);
        } else if (activeSide === 'right') {
          matchedRegions.push(`right_${entry.baseRegion}` as BodyRegion);
        } else {
          matchedRegions.push(`left_${entry.baseRegion}` as BodyRegion);
          matchedRegions.push(`right_${entry.baseRegion}` as BodyRegion);
        }
      } else {
        matchedRegions.push(entry.baseRegion as BodyRegion);
      }
      if (!matchedEffect && entry.defaultEffect) {
        matchedEffect = entry.defaultEffect;
      }
    }
  }

  // Check explicit effect keywords
  for (const ek of EFFECT_KEYWORDS) {
    if (ek.words.some((w) => containsWord(lower, w))) {
      matchedEffect = ek.effect;
      break;
    }
  }

  // If BP reading detected, also add heart & arteries when no body part or alongside leg
  if (reading?.type === 'bp') {
    if (!matchedRegions.includes('heart')) matchedRegions.push('heart');
    if (!matchedRegions.includes('arteries')) matchedRegions.push('arteries');
    if (!matchedEffect) matchedEffect = 'pressure';
  } else if (reading?.type === 'temp' || matchedEffect === 'fever') {
    if (matchedRegions.length === 0) matchedRegions.push('head', 'whole_body');
    matchedEffect = 'fever';
  } else if (reading?.type === 'sugar') {
    if (matchedRegions.length === 0) matchedRegions.push('arteries', 'whole_body');
    matchedEffect = 'sugar';
  }

  // Determine focus zone
  let focus: FocusZone = 'full';
  const uniqueRegions = Array.from(new Set(matchedRegions));
  if (uniqueRegions.some((r) => r.startsWith('right_') && (r.includes('calf') || r.includes('knee') || r.includes('foot') || r.includes('thigh')))) {
    focus = 'right_leg';
  } else if (uniqueRegions.some((r) => r.startsWith('left_') && (r.includes('calf') || r.includes('knee') || r.includes('foot') || r.includes('thigh')))) {
    focus = 'left_leg';
  } else if (uniqueRegions.includes('heart') || uniqueRegions.includes('arteries')) {
    focus = 'heart_arteries';
  } else if (uniqueRegions.includes('chest') || uniqueRegions.includes('lungs')) {
    focus = 'chest';
  } else if (uniqueRegions.includes('head') || uniqueRegions.includes('eyes') || uniqueRegions.includes('throat')) {
    focus = 'head';
  } else if (uniqueRegions.includes('stomach') || uniqueRegions.includes('back')) {
    focus = 'abdomen';
  }

  return {
    regions: uniqueRegions,
    focus,
    effect: matchedEffect,
    reading,
    correctedLaterality,
    normalizedText,
    possibleRedFlag,
  };
}

export function getHealthDictionaryContext(langCode: string): string[] {
  const baseWords = [
    'Munde', 'BP', 'blood pressure', 'mmHg', 'sugar', 'diabetes', 'acidity', 'fever',
    'left', 'right', 'baayan', 'daayan', 'ghutna', 'pair', 'seena', 'chhati', 'dard', 'sujan', 'bukhar', 'saans',
    'muzhangaal', 'kaal', 'vali', 'nenju', 'kaaichal', 'rodilla', 'fiebre', 'pecho', 'pierna', 'dolor',
    'изquierda', 'derecha', 'Tele-MANAS', '112', '160',
  ];
  const langSpecific: Record<string, string[]> = {
    hi: ['बीपी', 'घुटना', 'पैर', 'सीना', 'दिल', 'बुखार', 'दर्द', 'सूजन', 'दबाव', 'सांस', 'बायां', 'दायां', 'नहीं'],
    ta: ['முழங்கால்', 'கால்', 'வலி', 'நெஞ்சு', 'காய்ச்சல்', 'மூச்சு', 'இடது', 'வலது', 'இல்லை'],
    es: ['presión', 'fiebre', 'rodilla', 'pecho', 'dolor', 'izquierda', 'derecha', 'grados'],
    ar: ['ضغط الدم', 'صدر', 'ركبة', 'ألم', 'حمى', 'يسار', 'يمين'],
    ur: ['بی پی', 'سینہ', 'گھٹنا', 'درد', 'بخار', 'بائیں', 'دائیں'],
  };
  const base = langCode.split('-')[0];
  return Array.from(new Set([...baseWords, ...(langSpecific[base] || [])]));
}

export interface DemoScenario {
  id: string;
  label: string;
  language: string;
  chunks: string[];
  finalText: string;
}

export const DEMO_SCENARIOS = [
  {id:'bp',label:'Blood pressure',finalText:'My BP is 160'},
  {id:'knee',label:'Knee pain',finalText:'My right knee hurts'},
  {id:'fever',label:'Fever',finalText:'I have a fever'},
  {id:'chest',label:'Chest pain',finalText:'I have chest pain'}
];
