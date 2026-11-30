// Run against a compiled keyless studio using Playwright Core and Chromium.
const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const base = process.env.DEMO_URL || 'http://127.0.0.1:18481';
const output = path.resolve(__dirname, '../docs/screenshots');
const capture = process.argv.includes('--screenshots');
const banner = 'No keys needed — Live talk runs through Munde’s own server (see README)';  // run the gate with MUNDE_CLOUD_VOICE=off: it checks the keyless fallback voice
const cases = {
  headache: ['My head hurts', 'मेरे सिर में दर्द है', 'head', 'pain', 'drink.water'],
  fever: ['I have a fever', 'मुझे बुखार है', 'whole_body', 'fever', 'obj.thermometer', 'food.khichdi'],
  bp: ['My BP is 160', 'मेरा बीपी 160 है', 'heart', 'pressure', 'obj.bp_cuff', 'food.palak', 'avoid.pickle'],
  acid: ['I have heartburn after meals. What should I avoid?', 'खाने के बाद पेट में जलन है। किन चीज़ों से बचूँ?', 'stomach', 'acid', 'food.banana', 'avoid.fried'],
  dengue: ['I have dengue', 'मुझे डेंगू है', 'whole_body', 'fever', 'cause.mosquito', 'obj.thermometer', 'obj.mosquito_net', 'obj.doctor'],
};
const keyNotSet = {en:'OpenAI voice: key not set — using the free demo voice', hi:'OpenAI आवाज़: कुंजी सेट नहीं — मुफ़्त डेमो आवाज़ चल रही है'};
function voiceFixture() {
  window.spoken = [];
  class Utterance { constructor(text) { this.text = text; } }
  Object.defineProperty(window, 'SpeechSynthesisUtterance', {value:Utterance});
  Object.defineProperty(window, 'speechSynthesis', {value:{
    getVoices: () => ['en-IN','hi-IN'].map(lang => ({lang, name:'Local', localService:true})),
    speak: u => {window.pendingSpeech=u; window.spoken.push(u.text);},
    cancel: () => {window.pendingSpeech=null;},
  }});
}
async function type(page, text) {
  if (!await page.locator('.studio-form').isVisible()) await page.locator('.text-action').click();
  await page.locator('.studio-form input').fill(text);
  const result = page.waitForResponse(r => r.url()===base+'/api/demo' && r.request().method()==='POST');
  await page.locator('.studio-form button').click();
  const response = await result;
  assert.equal(response.status(),200);
  return response.json();
}
async function noOverflow(page) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'horizontal overflow');
}
async function snap(page, name) {
  if (!capture) return;
  await page.evaluate(() => {
    const gallery=document.querySelector('.beat-gallery');
    const offset=innerWidth<600 ? gallery.getBoundingClientRect().top + scrollY - 68 : 0;
    scrollTo({top:offset,behavior:'instant'});
  });
  await page.waitForTimeout(550);
  await page.screenshot({path:path.join(output,name+'.png'),timeout:15000});
}
async function verifyPage(browser, width, lang, renderers) {
  const page=await browser.newPage({viewport:{width,height:width===390?844:900},reducedMotion:'no-preference'});
  const errors=[], requests=[];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {if(m.type()==='error')errors.push(m.text());});
  page.on('request', req => requests.push(req.url()));
  await page.addInitScript(voiceFixture);
  try {
    await page.goto(base+'/app.html');
    await page.getByText(banner,{exact:true}).waitFor();
    assert(!requests.some(url=>/renderer-|vendor\/livekit/.test(url)), 'initial load fetched 3D or room code');
    await page.locator('select').selectOption(lang);
    await page.getByText(keyNotSet[lang],{exact:true}).waitFor();
    for (const [name, sample] of Object.entries(cases)) {
      const result=await type(page,sample[lang==='en'?0:1]);
      assert.equal(result.action,'scene');
      const seen=[];
      for (const [index,beat] of result.beats.entries()) {
        await page.waitForFunction(s=>window.pendingSpeech?.text===s,beat.say);
        // While queued, the display must still be on the preceding segment.
        const prior=await page.locator('.beat-panel').getAttribute('data-beat-index',{timeout:150}).catch(()=>null);
        assert.equal(prior,index?String(index):null);
        await page.evaluate(()=>window.pendingSpeech.onstart());
        await page.locator('[data-beat-index="'+(index+1)+'"]').waitFor({state:'attached'});
        const body=page.locator('.anatomy-stage');
        assert.equal(await body.getAttribute('data-region'),sample[2]);
        assert.equal(await body.getAttribute('data-effect'),sample[3]);
        assert.equal(await page.locator('.assistant-line').innerText(),beat.say);
        for (const group of beat.show.filter(s=>s.t==='cards')) {
          for (const item of group.items) {
            const fig=page.locator('figure.'+group.mode+'[data-picture="'+item+'"]');
            await fig.waitFor();
            await fig.locator('img').evaluate(img=>img.decode());
            seen.push(item);
            if (item==='obj.bp_cuff') assert.match(await fig.innerText(),/160/);
            if (group.mode==='avoid') assert(item.startsWith('avoid.'));
          }
          await page.locator('.beat-arrow-path[d]').waitFor({state:'attached'});
          if (width===1440 && lang==='en' && name==='acid' && group.mode==='do') await snap(page,'demo-heartburn-desktop');
          if (width===390 && lang==='hi' && name==='fever' && group.items.includes('food.khichdi')) await snap(page,'demo-fever-phone');
          if (width===390 && lang==='en' && name==='acid' && group.mode==='avoid') await snap(page,'demo-avoid-phone');
        }
        renderers.add(await body.getAttribute('data-renderer'));
        await noOverflow(page);
        await page.evaluate(()=>{const u=window.pendingSpeech;window.pendingSpeech=null;u.onend();});
      }
      assert(sample.slice(4).every(id=>seen.includes(id)));
      await page.locator('.studio-memory').waitFor();
    }
    await page.locator('.studio-memory button').click();
    assert.equal(await page.locator('.studio-memory').count(),0);
    // Interrupt a speaking fever beat. The emergency replaces it before its voice starts.
    const fever=await type(page,cases.fever[lang==='en'?0:1]);
    await page.waitForFunction(s=>window.pendingSpeech?.text===s,fever.beats[0].say);
    await page.evaluate(()=>window.pendingSpeech.onstart());
    const spokenBeforeEmergency=await page.evaluate(()=>window.spoken.length);
    const urgent=await type(page,lang==='en'?'I have chest pain':'मेरे सीने में दर्द है');
    await page.getByRole('alertdialog').waitFor();
    assert.match(await page.locator('#urgent-title').innerText(),/112/);
    assert.deepEqual(await page.evaluate(i=>window.spoken.slice(i),spokenBeforeEmergency),[urgent.speech]);
    assert.equal(await page.locator('.beat-panel').count(),0);
    await noOverflow(page);
    assert.deepEqual(errors,[]);
    assert(requests.every(url=>url.startsWith(base+'/') || url.startsWith('data:')));
    assert(!requests.some(url=>/\/api\/(token|turn|challenge|openai-live)|\/vendor\/livekit|openai-live-/.test(url)));
    console.log(width,lang,'headache, fever, BP 160, heartburn + avoid, dengue + cause, OpenAI key not set, 112, Forget passed');
  } finally {await page.close();}
}
async function silentFallback(browser) {
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  try {
    await page.addInitScript(()=>Object.defineProperty(window,'speechSynthesis',{value:undefined}));
    await page.goto(base+'/app.html');
    await page.getByText(banner,{exact:true}).waitFor();
    await type(page,'My right knee hurts');
    await page.locator('.anatomy-stage[data-renderer="svg"][data-region="knee_right"]').waitFor();
    await page.locator('figure[data-picture="obj.ice_pack"]').waitFor();
    await page.locator('.beat-arrow-path[d]').waitFor({state:'attached'});
    console.log('Silent timed playback and reduced-motion body passed');
  } finally {await page.close();}
}
// With a key the call would use OpenAI voice. A failing provider must fall back to the free demo voice.
async function openaiFallback(browser) {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {if(m.type()==='error' && !/status of 503/.test(m.text()))errors.push(m.text());});
  try {
    await page.route('**/api/health', r => r.fulfill({json:{ok:true, mode:'demo', openai:{available:true, provider:'openai'}}}));
    await page.route('**/api/openai-live', r => r.fulfill({status:503, json:{error:'OpenAI voice connection unavailable.'}}));
    await page.goto(base+'/app.html');
    await page.getByText(/Voice by OpenAI/).first().waitFor();
    await page.locator('.speak-action').click();
    await page.getByText(/OpenAI voice connection unavailable/).first().waitFor({timeout:30000});
    await type(page,'I have dengue');
    await page.locator('figure.cause[data-picture="cause.mosquito"]').waitFor();
    assert.deepEqual(errors,[]);
    console.log('OpenAI voice failure falls back to the demo voice passed');
  } finally {await page.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    args:['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const renderers=new Set();
    for (const width of [1440,390]) for (const lang of ['en','hi']) await verifyPage(browser,width,lang,renderers);
    assert(renderers.has('3d'),'no WebGL body seen');
    await silentFallback(browser);
    await openaiFallback(browser);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
