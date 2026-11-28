// LiveKit streams partial words. Keep decimal readings inside their sentence.
export function spokenSentence(transcript) {
  const line=String(transcript || '');
  let start=0, sentence='';
  for (const match of line.matchAll(/[.!?।]+(?=\s|$)/gu)) {
    const end=match.index+match[0].length;
    sentence=line.slice(start,end).trim();
    start=end;
  }
  return sentence.split(/\s+/u).length>1 ? sentence : '';
}
