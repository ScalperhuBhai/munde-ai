const hindi={head:'सिर',brain:'मस्तिष्क',eyes:'आँखें',throat:'गला',chest:'सीना',heart:'हृदय',lungs:'फेफड़े',stomach:'पेट',liver:'यकृत',kidneys:'गुर्दे',intestines:'आंतें',bladder:'मूत्राशय',back:'पीठ',spine:'रीढ़',arteries:'धमनियाँ',veins:'शिराएँ',nerves:'नसें',skin:'त्वचा',hips:'कूल्हे',whole_body:'पूरा शरीर',shoulder:'कंधा',arm:'बाँह',hand:'हाथ',hip:'कूल्हा',thigh:'जाँघ',knee:'घुटना',calf:'पिंडली',foot:'पैर'};
export function labelRegion(id,lang){
  const [part,side]=id.split('_');
  if(lang==='en')return id==='whole_body'?'Whole body':[side,part].filter(Boolean).join(' ').replace(/^./,c=>c.toUpperCase());
  return hindi[id] || (hindi[part] && side ? (side==='left'?'बायाँ':'दायाँ')+' '+hindi[part] : id);
}
