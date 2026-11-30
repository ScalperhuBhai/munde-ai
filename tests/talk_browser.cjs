// Usage: DEMO_URL=http://localhost:8080 node tests/talk_browser.cjs (needs playwright-core). Prints a JSON summary.
// Check Talk to Munde + Live talk in the keyless Docker build. A fake SpeechRecognition stands in for the
// browser's speech service (headless Chromium has none); everything else is the real app.
const {chromium}=require('playwright-core');const fs=require('fs');
const BASE=process.env.DEMO_URL||'http://localhost:8080', OUT=process.env.TALK_OUT||require('os').tmpdir()+'/munde-talk'; fs.mkdirSync(OUT,{recursive:true});
function fakeRecognition(){
  window.__say=[];window.__recStarts=0;
  class R{constructor(){this.lang='';}start(){window.__recStarts++;const me=this;const t=setInterval(()=>{if(!window.__say.length)return;clearInterval(t);const text=window.__say.shift();
      const ev=(fin,txt)=>({results:Object.assign([Object.assign([{transcript:txt}],{isFinal:fin})],{})});
      setTimeout(()=>me.onresult&&me.onresult(ev(false,text.split(' ').slice(0,2).join(' '))),300);
      setTimeout(()=>me.onresult&&me.onresult(ev(true,text)),1200);setTimeout(()=>me.onend&&me.onend(),1400);},200);this._t=t;}
    stop(){clearInterval(this._t);} abort(){clearInterval(this._t);}}
  window.SpeechRecognition=R;window.webkitSpeechRecognition=R;
}
const cap=async(p,t)=>p.evaluate(t=>{let d=document.getElementById('judge-cap');if(!d){d=document.createElement('div');d.id='judge-cap';d.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:2147483647;background:#1656BA;color:#fff;font:600 19px/1.3 sans-serif;padding:10px 20px;border-radius:10px;pointer-events:none';document.body.appendChild(d);}d.textContent=t;d.style.display=t?'block':'none';},t);
const shot=async(p,n)=>{await cap(p,'');await p.screenshot({path:`${OUT}/${n}.png`});};
const res={};
(async()=>{
 const b=await chromium.launch({args:['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const errs=[];
 for(const [w,h,tag] of [[1440,900,'desk'],[390,844,'phone']]){
  const ctx=await b.newContext({viewport:{width:w,height:h},permissions:['microphone'],recordVideo:{dir:OUT+'/video-'+tag,size:{width:w,height:h}}});
  await ctx.addInitScript(fakeRecognition);
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(tag+' '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(tag+' '+m.text())});
  // A: Talk to Munde
  await p.goto(BASE+'/app.html');await p.waitForTimeout(3500);
  await cap(p,'Judge clicks “Talk to Munde”');await p.waitForTimeout(1500);
  await p.locator('.speak-action').click();await p.waitForTimeout(2500);
  res[tag+'_A_bubble']=await p.locator('.voice-bubble, [class*=bubble]').count();res[tag+'_A_phase']=await p.locator('.voice-state').innerText().catch(()=>'');
  await shot(p,tag+'-A1-listening');
  await cap(p,'Judge says: “I have a headache”');await p.waitForTimeout(1200);
  await p.evaluate(()=>window.__say.push('I have a headache'));
  const r=await p.waitForResponse(x=>x.url().endsWith('/api/demo'),{timeout:20000}).then(x=>x.json()).catch(()=>null);
  res[tag+'_A_api']=r?r.action+' '+(r.topic||''):'NO REQUEST';
  await p.waitForTimeout(2500);await shot(p,tag+'-A2-answer');
  await p.waitForTimeout(9000);await shot(p,tag+'-A3-scene');
  await cap(p,'Judge says: “I have chest pain”');await p.evaluate(()=>window.__say.push('I have chest pain'));await p.waitForTimeout(4500);
  res[tag+'_A_112']=await p.getByText(/Call 112/).count();await shot(p,tag+'-A4-112');
  // B: Live talk from the landing page
  await p.goto(BASE+'/');await p.waitForTimeout(3000);
  await cap(p,'Judge clicks “Live talk” on the home page');await p.waitForTimeout(1500);
  await p.locator('[data-live-talk]').first().click();await p.waitForURL(/app\.html/);await p.waitForTimeout(3500);
  res[tag+'_B_url']=p.url();res[tag+'_B_phase']=await p.locator('.voice-state').innerText().catch(()=>'');res[tag+'_B_recStarts']=await p.evaluate(()=>window.__recStarts);
  await shot(p,tag+'-B1-livetalk');
  await cap(p,'Judge says: “मुझे बुखार है”');await p.evaluate(()=>window.__say.push('मुझे बुखार है'));
  const r2=await p.waitForResponse(x=>x.url().endsWith('/api/demo'),{timeout:20000}).then(x=>x.json()).catch(()=>null);
  res[tag+'_B_api']=r2?r2.action+' '+(r2.topic||''):'NO REQUEST';await p.waitForTimeout(9000);await shot(p,tag+'-B2-scene');
  await ctx.close();
 }
 // C: a browser with no speech recognition (e.g. Firefox): what does Talk show?
 const c=await b.newContext({viewport:{width:1440,height:900},permissions:['microphone']});
 await c.addInitScript(()=>{delete window.SpeechRecognition;delete window.webkitSpeechRecognition;Object.defineProperty(window,'webkitSpeechRecognition',{value:undefined});});
 const q=await c.newPage();await q.goto(BASE+'/app.html');await q.waitForTimeout(3000);await q.locator('.speak-action').click();await q.waitForTimeout(3000);
 res.C_alert=await q.locator('[role=alert]').allInnerTexts();res.C_form=await q.locator('.studio-form').isVisible();await shot(q,'C-no-recognition');await c.close();
 await b.close();res.errors=errs;fs.writeFileSync(OUT+'/talk.json',JSON.stringify(res,null,1));console.log(JSON.stringify(res,null,1));
})().catch(e=>{console.error('FAIL',e);process.exit(1);});
