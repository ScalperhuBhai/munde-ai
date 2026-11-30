// Each recognition update replaces the previous snapshot, including corrected words.
const food = /\bsamos(?:a|as|e|ay)\b|(?<=ate a )somoza\b|सम[ोौ]स[ाे]|ସମୋସା|സമോസ|سمبوسة|サモサ|samoussa|chamuça|চামোচা|萨摩萨|薩摩薩|самоса|સમોસા|সিঙাড়া|সিঙ্গারা|சமோசா|సమోసా|ಸಮೋಸಾ|سموسہ|ਸਮੋਸਾ/iu;
const stomach = /\b(?:stomach|abdom(?:en|inal)|belly)\b|\b(?:pet|paet|pait|peit)\s+(?:(?:me|mein|men|mai|ka)\s+)?(?:dard|jalan|pain|cramp)|स्टमक(?: पेन)?|पोट|पेट|পেট(?:ে|ব্যথা)|પેટ|வயிறு|வயிற்று|కడుపు|ಹೊಟ್ಟೆ|വയറ്|معد[ہة]|ਪੇਟ|est[oó]mago|ventre|bauch|живот|perut|肚子|胃|腹部|お腹|estomac|magen|желудок|lambung|abd[oô]men|ମୋ ପେଟ|ପେଟ|வயிற|উদৰ|پیٹ|بطن|വയറ്റ/iu;
const counts = new Map([
  ['one',1],['a',1],['an',1],['ek',1],['एक',1],['two',2],['do',2],['दो',2],
  ['three',3],['teen',3],['तीन',3],['four',4],['char',4],['chaar',4],['चार',4],
  ['five',5],['paanch',5],['पांच',5],['पाँच',5],['six',6],['chhe',6],['छह',6],
  ['seven',7],['सात',7],['eight',8],['आठ',8],['nine',9],['नौ',9],['ten',10],['दस',10],
]);
const deniedBefore = /(?:\b(?:no|without|not|didn['’]?t|don['’]?t)\s+(?:(?:have|any|eat|ate|a|the|feel|one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+){0,4}|(?:नहीं|नही|nahi[n]?)\s+(?:(?:खाए|खाया|khaya)\s+)?)[\s]*$/iu;
const deniedAfter = /^\s*(?:(?:mein|me|में|दर्द|dard|pain|hai|है|khaya|खाया|खाए|khaye)\s+){0,4}(?:nahi[n]?\b|नहीं|नही|isn['’]t hurting\b|does(?:n['’]t| not) hurt\b)/iu;

function affirmed(text, pattern) {
  // Prefer the most recent mention when a caller repeats or corrects the noun.
  const matches = [...text.matchAll(new RegExp(pattern.source,'giu'))];
  const match = matches.at(-1);
  if (!match) return null;
  const before = text.slice(0, match.index), after = text.slice(match.index+match[0].length);
  return deniedBefore.test(before) || deniedAfter.test(after) ? null : {before, after};
}

function quantity(before) {
  const phrase=before.replace(/[०-९]/gu,d=>String(d.charCodeAt(0)-0x966)).trimEnd();
  const tokens=phrase.match(/[\p{L}\p{M}\d]+/gu)||[];
  const last=tokens.at(-1);
  if(!last || /(?:\d[.,]\d+|\d\s*[-–]\s*\d+|\d\s*\/\s*\d+)$/u.test(phrase) ||
    /(?:\b(?:or|about|around|half|nearly|ya|lagbhag)|या|लगभग|आधा)\s+\S+$/iu.test(phrase))return null;
  if(/^\d{1,2}$/.test(last))return Number(last);
  return counts.get(last)??null;
}
const ateBefore=/(?:\bi\s+(?:ate|had|have eaten|just ate)\s+)(?:(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+)?$/iu;
const ateAfter=/^\s*(?:(?:kha\s*(?:li(?:ya|ye|a|e)|lia|liye)|khay[aei]|khae|खाया|खाये|खाए|खाये|खाई|खा\s*(?:लिया|लिए|लिये|ली)))(?=$|[^\p{L}\p{M}])/iu;
const localPain=/^(?:\s+(?:me|mein|में|मेंही|ka|is|has|में भी)){0,2}\s*(?:dard|दर्द|pain|hurts?|ache|cramps?)\b/iu;
export function heardDetails(words) {
  const text=String(words||'').normalize('NFC').toLowerCase();
  const foodMatch=affirmed(text,food), organ=affirmed(text,stomach);
  let count=foodMatch?quantity(foodMatch.before):null;
  const revision=foodMatch?.after.match(/^\s*[,—-]?\s*(?:actually|i mean|mera matlab|मेरा मतलब)\s+([\p{L}\p{M}\d०-९]+)(?=\s*(?:$|[,.!?।]))/iu);
  if(revision)count=quantity(revision[1]);
  const meal=count===0?null:foodMatch;
  const bowelMatch=affirmed(text,/\bconstipat(?:ion|ed)\b|\bkab[zj]\b|कब्ज़?|कब्ज़/iu);
  const bowel=Boolean(bowelMatch&&!/\?|क्या|\b(?:if|whether|could|kya)\b/iu.test(text) &&
    (/\b(?:i(?: am|'m|’m| have)|mujhe|mujko|mujhko)\s+(?:also\s+)?$/iu.test(bowelMatch.before) ||
     /^\s*(?:भी\s+|bhi\s+)?(?:है|hai\b)/iu.test(bowelMatch.after)));
  if(!meal&&!organ&&!bowel)return null;
  const stage=meal&&(organ||bowel)?'meal-stomach':meal?'meal':'stomach';
  const organWords=organ?text.slice(organ.before.length,text.length-organ.after.length):'';
  const pain=Boolean(organ && (/dard|दर्द|pain|cramp|पेन/iu.test(organWords) ||
    localPain.test(organ.after) || /^\s*(?:में\s+)?दर्द/u.test(organ.after) ||
    /(?:\bpain\s+in\s+(?:my|the)\s+)$/iu.test(organ.before)));
  return {stage,bowel,bowelOnly:bowel&&!organ,count:meal?count:null,eaten:Boolean(meal&&(ateBefore.test(meal.before)||(/(?:\b(?:maine|mene|mainne|mein ne)\b|मैंने|मैने)/iu.test(meal.before)&&ateAfter.test(meal.after)))),pain};
}
export function heardScene(words){return heardDetails(words)?.stage??null;}

const sensations=[
  [/\bburn(?:ing)?\b|जलन|jalan/iu,'Burning','जलन','It feels like burning.','मुझे जलन महसूस होती है।'],
  [/\bcramp(?:ing|s)?\b|ऐंठन|मरोड़/iu,'Cramping','ऐंठन','It feels like cramping.','मुझे ऐंठन महसूस होती है।'],
  [/\bnause(?:a|ous)\b|मतली|जी मिचल/iu,'Nausea','मतली','I feel nauseous.','मुझे मतली महसूस होती है।'],
];
export function replyChoices(question){
  if(!/[?？]\s*$/u.test(question))return [];
  const found=sensations.filter(([match])=>match.test(question));
  return found.length>=2?found:[];
}

export const sceneLabels={
  en:['Samosa','Stomach'],hi:['समोसा','पेट'],hinglish:['समोसा','पेट'],bn:['সমোসা','পেট'],
  mr:['समोसा','पोट'],te:['సమోసా','కడుపు'],ta:['சமோசா','வயிறு'],gu:['સમોસા','પેટ'],
  ur:['سموسہ','پیٹ'],kn:['ಸಮೋಸಾ','ಹೊಟ್ಟೆ'],or:['ସମୋସା','ପେଟ'],ml:['സമോസ','വയറ്'],
  pa:['ਸਮੋਸਾ','ਪੇਟ'],as:['চামোচা','পেট'],zh:['萨摩萨','胃'],es:['Samosa','Estómago'],
  ar:['سمبوسة','المعدة'],fr:['Samoussa','Estomac'],pt:['Chamuça','Estômago'],ru:['Самоса','Желудок'],
  id:['Samosa','Lambung'],ja:['サモサ','胃'],de:['Samosa','Magen']
};
