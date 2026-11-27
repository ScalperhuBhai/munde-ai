import initialize from './espeak-ng.js';
const engine=initialize().then(m=>new m.eSpeakNGWorker());
self.onmessage=async ({data:{text,lang,id}})=>{
  try{
    const tts=await engine;
    tts.set_voice(lang==='en'?'en':'hi','');
    const chunks=[];
    tts.synthesize(text.replace(/[<>&]/g,' '),(samples)=>{if(samples?.length)chunks.push(new Int16Array(samples));});
    const pcm=new Float32Array(chunks.reduce((n,c)=>n+c.length,0));let offset=0;
    for(const c of chunks){for(const s of c)pcm[offset++]=s/32768;}
    self.postMessage({id,pcm},[pcm.buffer]);
  }catch{self.postMessage({id,error:true});}
};
