import {build} from 'esbuild';
import {mkdir,writeFile} from 'node:fs/promises';
const out=process.argv[2]||'dist';
await mkdir(out,{recursive:true});
const result=await build({entryPoints:['main.tsx'],outdir:out,entryNames:'studio-[hash]',bundle:true,minify:true,jsx:'automatic',alias:{'react-native':'react-native-web'},define:{'process.env.NODE_ENV':'"production"','__DEV__':'false'},metafile:true});
const files=Object.keys(result.metafile.outputs).map(p=>p.split('/').pop());
await writeFile(out+'/index.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f2f5f1"><title>Munde AI · Voice health companion</title><link rel="stylesheet" href="./${files.find(f=>f.endsWith('.css'))}"></head><body><div id="root"></div><script defer src="./vendor/livekit-client-2.25.0.umd.js"></script><script defer src="./${files.find(f=>f.endsWith('.js'))}"></script></body></html>`);
const {copyFile}=await import('node:fs/promises');
await mkdir(out+'/voice-assets',{recursive:true});
for(const file of ['espeak-ng.js','espeak-ng.data','COPYING']){
  await copyFile('node_modules/@echogarden/espeak-ng-emscripten/'+file,out+'/voice-assets/'+file);
}
await copyFile('node_modules/vosk-browser/dist/vosk.js',out+'/voice-assets/vosk.js');
await copyFile('public/speech-worker.js',out+'/voice-assets/speech-worker.js');
await copyFile('public/NOTICE.txt',out+'/voice-assets/NOTICE.txt');
