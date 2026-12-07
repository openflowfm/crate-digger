import { useEffect, useState } from 'react';
import { readAudio } from './media';

// Share the current source decode between the waveform and successive WAV cuts.
let cached: { key: string; audio: Promise<AudioBuffer> } | undefined;
export function decodeRecording(asset?: string, source?: string) {
  const key = asset ?? source;
  if (!key) throw new Error('Audio unavailable');
  if (cached?.key === key) return cached.audio;
  const audio = (async () => {
    const blob = asset ? await readAudio(asset) : await fetch(source!).then(response => {
      if (!response.ok) throw new Error('Audio unavailable');
      return response.blob();
    });
    return new OfflineAudioContext(2, 1, 44100).decodeAudioData(await blob.arrayBuffer());
  })();
  cached = { key, audio };
  audio.catch(() => { if (cached?.audio === audio) cached = undefined; });
  return audio;
}

function envelope(buffer: AudioBuffer, start: number, end: number) {
  const first = Math.max(0, Math.round(start * buffer.sampleRate));
  const last = Math.min(buffer.length, Math.round(end * buffer.sampleRate));
  const count = Math.min(640, last - first);
  if (count <= 0) return '';
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
  const top = [], bottom = [];
  let peak = .001;
  for (let bin = 0; bin < count; bin++) {
    let hi = 0, lo = 0;
    const from = first + Math.floor(bin * (last - first) / count);
    const to = first + Math.floor((bin + 1) * (last - first) / count);
    for (const channel of channels) {
      for (let i = from; i < to; i++) {
        hi = Math.max(hi, channel[i]);
        lo = Math.min(lo, channel[i]);
      }
    }
    top.push(hi); bottom.push(lo);
    peak = Math.max(peak, hi, -lo);
  }
  const point = (level: number, i: number) => (i * 640 / Math.max(1, count - 1)).toFixed(2) + ' ' + (25 - level * 24 / peak).toFixed(2);
  return 'M' + top.map(point).join(' L') + ' L' + bottom.map(point).reverse().join(' L') + ' Z';
}

export function useRecordEnvelope(asset: string | undefined, source: string | undefined, start: number, end: number) {
  const [result, setResult] = useState<{ path: string; asset?: string; source?: string; start: number; end: number }>();
  useEffect(() => {
    if (!asset && !source) return;
    let active = true;
    decodeRecording(asset, source).then(buffer => {
      if (active) setResult({ path: envelope(buffer, start, end), asset, source, start, end });
    }).catch(() => { if (active) setResult({ path: '', asset, source, start, end }); });
    return () => { active = false; };
  }, [asset, source, start, end]);
  return result && result.asset === asset && result.source === source && result.start === start && result.end === end ? result.path : undefined;
}
