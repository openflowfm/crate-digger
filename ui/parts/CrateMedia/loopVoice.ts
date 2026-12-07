import type { Selection } from '../../model/types';

/** The audio device schedules both boundaries. The UI clock only reads the position. */
export class LoopVoice {
  private context = new AudioContext();
  private buffer?: { url: string; pending: Promise<AudioBuffer> };
  private node?: AudioBufferSourceNode;
  private range?: Selection;
  private generation = 0;
  position?: () => number;

  resume() {
    return this.context.resume();
  }

  async play(url: string, range: Selection, cue: number) {
    this.stop();
    const generation = this.generation;
    this.range = range;
    this.position = () => cue;
    const resumed = this.context.resume();
    if (this.buffer?.url !== url) {
      const pending = fetch(url).then(response => {
        if (!response.ok) throw new Error('Audio unavailable');
        return response.arrayBuffer();
      }).then(bytes => this.context.decodeAudioData(bytes));
      this.buffer = { url, pending };
      pending.catch(() => { if (this.buffer?.pending === pending) this.buffer = undefined; });
    }
    const [buffer] = await Promise.all([this.buffer.pending, resumed]);
    if (generation !== this.generation) return;
    this.startBuffer(buffer, this.range!, cue);
  }

  private startBuffer(buffer: AudioBuffer, range: Selection, cue: number) {
    const end = Math.min(range.end, buffer.duration);
    const start = Math.max(0, range.start);
    if (end <= start) throw new Error('Loop is outside audio');
    const offset = cue >= start && cue < end ? cue : start;
    const node = this.context.createBufferSource();
    node.buffer = buffer;
    node.loop = true;
    node.loopStart = start;
    node.loopEnd = end;
    node.connect(this.context.destination);
    const when = this.context.currentTime;
    node.start(when, offset);
    this.node = node;
    this.position = () => start + (offset - start + this.context.currentTime - when) % (end - start);
  }

  // Moving a tab normally just edits the sounding node. Keep its phase so the
  // next trip across the seam is audible without retriggering the sample.
  setRange(range: Selection) {
    this.range = range;
    const node = this.node;
    if (!node?.buffer || !this.position) return;
    const start = range.start;
    const end = Math.min(range.end, node.buffer.duration);
    if (end <= start || (node.loopStart === start && node.loopEnd === end)) return;
    const at = this.position();
    if (at < start || at >= end) {
      node.stop();
      node.disconnect();
      this.startBuffer(node.buffer, range, start);
      return;
    }
    const when = this.context.currentTime;
    node.loopStart = start;
    node.loopEnd = end;
    this.position = () => start + (at - start + this.context.currentTime - when) % (end - start);
  }

  stop() {
    this.generation++;
    this.node?.stop();
    this.node?.disconnect();
    this.node = undefined;
    this.position = undefined;
  }

  dispose() {
    this.stop();
    void this.context.close();
  }
}
