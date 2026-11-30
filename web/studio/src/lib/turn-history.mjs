const constraint=/allerg|alérg|allergi|embaraz|pregnan|fluid restriction|limit.{0,18}(?:fluid|drink|water)|restricted|doctor (?:told|says|said)|गर्भ|एलर्जी|डॉक्टर|पानी सीमित|கர்ப்ப|ஒவ்வாமை|গর্ভ|অ্যালার্জ|妊娠|怀孕|過敏|过敏|حامل|حساسية/iu;

export function trimHistory(rows,keepRecent=8){
  if(rows.length<=2){rows.shift();return;}
  const last=Math.max(2,rows.length-keepRecent);
  const i=rows.findIndex((m,i)=>i>0&&i<last&&(m.role!=='user'||!constraint.test(m.content)));
  rows.splice(i>0?i:1,1);
}
export function rememberTurn(rows,text,assistant){
  rows.push({role:'user',content:text},assistant);
  while(rows.length>16)trimHistory(rows);
}
