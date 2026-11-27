import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const work=await mkdtemp(join(tmpdir(),'munde-cues-'));
try {
  const output=join(work,'cues.cjs');
  await build({entryPoints:[fileURLToPath(new URL('../client/components/SpokenDiagram.tsx',import.meta.url))],outfile:output,bundle:true,jsx:'automatic',platform:'node',format:'cjs'});
  const {spokenTopic}=createRequire(import.meta.url)(output);
  let caption='';
  for(const [part,cue] of [
    ['A headache on its own is common','headache'],[' and often linked to stress','stress'],
    [', dehydration','fluids'],[', screen time','screen'],[' or poor sleep.','sleep'],
    [' How long','duration'],[' has it lasted? Is it mild or severe?','severity'],
  ]){
    caption+=part;
    assert.equal(spokenTopic(caption)[0],cue);
  }
  assert.equal(spokenTopic('तनाव और पानी की कमी')[0],'fluids');
  assert.equal(spokenTopic('बैठकर फिर नापें',{steps:[{label:'फिर नापें',icon:'bp_cuff'}]})[0],'step-bp_cuff');
  assert.equal(spokenTopic('Good morning'),null);
} finally {
  await rm(work,{recursive:true,force:true});
}
