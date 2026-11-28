// A new call owns a fresh clock. Ordered room packets can outlive a caller interruption.
export class BeatClock {
  turn = 0;
  index = 0;
  frozen = 0;
  urgent = false;
  accept(e) {
    if (e.type === 'red_flag') this.urgent = true;
    if (e.type === 'freeze') this.frozen = Math.max(this.frozen, e.turn || this.turn);
    if (this.urgent || e.v !== 2 || e.type !== 'beat' || !Array.isArray(e.show)) return false;
    if (!Number.isSafeInteger(e.turn) || !Number.isSafeInteger(e.beat) || e.beat < 1 || e.beat > 6) return false;
    if (e.turn <= this.frozen || e.turn < this.turn || (e.turn === this.turn && e.beat <= this.index)) return false;
    this.turn=e.turn; this.index=e.beat;
    return true;
  }
}
