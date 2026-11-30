// A short-lived display value. No samples leave the audio graph.
export function displayLevel(samples){
  if(!samples.length)return 0;
  let energy=0;
  for(const value of samples)energy+=value*value;
  const rms=Math.sqrt(energy/samples.length);
  return Math.min(1,Math.sqrt(Math.max(0,rms-.004)*5));
}

// Follow the clock of a scheduled browser-synthesized reply. The callback holds
// the existing PCM only until playback ends or is interrupted.
export function playbackLevel(audio,pcm,sampleRate){
  const start=audio.currentTime;
  return ()=>{
    if(audio.state!=='running')return 0;
    const offset=Math.max(0,Math.floor((audio.currentTime-start)*sampleRate));
    return displayLevel(pcm.subarray(offset,offset+512));
  };
}
