import {build} from 'esbuild';
import {mkdir,writeFile} from 'node:fs/promises';
const out=process.argv[2]||'dist';
await mkdir(out,{recursive:true});
const result=await build({entryPoints:['main.tsx'],outdir:out,entryNames:'studio-[hash]',bundle:true,minify:true,format:"esm",splitting:true,chunkNames:"chunks/[name]-[hash]",jsx:'automatic',alias:{'react-native':'react-native-web'},define:{'process.env.NODE_ENV':'"production"','__DEV__':'false'},metafile:true});
const main=Object.entries(result.metafile.outputs).find(([p,meta])=>meta.entryPoint==='main.tsx' && p.endsWith('.js'));
const js=main[0].split('/').pop(), css=main[1].cssBundle.split('/').pop();
await writeFile(out+'/app.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#eff6fc"><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='8' fill='%2321544a'/%3E%3Cpath d='M4 12h4l2-5 4 10 2-5h4' fill='none' stroke='white' stroke-width='2'/%3E%3C/svg%3E"><style>@font-face{font-family:"DM Sans";src:url("./landing-media/dm-sans.woff2") format("woff2");font-weight:100 1000;font-display:swap}</style><title>Munde AI · Voice health companion</title><link rel="stylesheet" href="./${css}"></head><body><div id="root"></div><script type="module" src="./${js}"></script></body></html>`);
const {cp,copyFile}=await import('node:fs/promises');
await cp('../vendor',out+'/vendor',{recursive:true});
// Landing page (same as vixitai.com/munde-ai/) at the site root; the studio lives at app.html.
await copyFile('landing/index.html',out+'/index.html');
await cp('landing/landing-media',out+'/landing-media',{recursive:true});
await cp('public/lib',out+'/lib',{recursive:true});
await copyFile('public/NOTICE.txt',out+'/NOTICE.txt');
