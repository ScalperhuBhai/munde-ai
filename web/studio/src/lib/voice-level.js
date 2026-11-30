// A short-lived display value. No samples leave the audio graph.
export function displayLevel(samples){
  if(!samples.length)return 0;
  let energy=0;
  for(const value of samples)energy+=value*value;
  const rms=Math.sqrt(energy/samples.length);
  return Math.min(1,Math.sqrt(Math.max(0,rms-.004)*5));
}
