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

// LiveKit sends a revised snapshot for each caller segment. A pause can produce
// a second segment before Munde answers. Keep both in the visible caller turn.
export function callerCaptions() {
  const segments = new Map();
  let turn = 0;
  const assistantSegments = new Set();
  let revision = 0;

  function assistantStarted(id) {
    if (assistantSegments.has(id)) return;
    assistantSegments.add(id);
    turn++;
  }

  function open(id, final) {
    let segment = segments.get(id);
    if (!segment) {
      segment = {turn, text:'', final:false, revision:0};
      segments.set(id, segment);
    }
    if (segment.final) return () => undefined;
    const version = ++revision;
    segment.revision = version;
    segment.final = final;
    return text => {
      if (segment.revision !== version || !text.trim()) return;
      segment.text = text.trim();
      const visible = [...segments.values()].filter(s => s.text);
      if (visible.at(-1)?.turn !== segment.turn) return;
      return visible.filter(s => s.turn === segment.turn).map(s => s.text).join(' ');
    };
  }
  return {open, assistantStarted};
}
