import { useEffect, useState, type DragEvent } from 'react';
import '../../../app/js/pcm-wav.js';
import { fileName } from '../../model/store';
import type { CrateItem } from '../../model/types';
import { pressing } from '../RecordBin/pressings';
import { decodeRecording } from './recording';

declare global {
  interface Window {
    crateFiles?: {
      prepare: (name: string, bytes: ArrayBuffer) => Promise<string>;
      drag: (token: string) => void;
    };
  }
}

// Draw the envelope from the same channel slices that go into the exported WAV.
function waveformPath(channels: Float32Array[]) {
  const samples = channels[0].length;
  const count = Math.min(96, samples);
  const peaks = Array.from({ length: count }, (_, bar) => {
    const start = Math.floor(bar * samples / count);
    const end = Math.floor((bar + 1) * samples / count);
    let peak = 0;
    for (const channel of channels) {
      for (let i = start; i < end; i++) peak = Math.max(peak, Math.abs(channel[i]));
    }
    return peak;
  });
  const scale = 15 / (Math.max(...peaks) || 1);
  return peaks.map((peak, i) => {
    const height = Math.max(.45, peak * scale);
    const x = (i + .5) * 96 / count;
    return `M${x},${(16 - height).toFixed(2)}v${(2 * height).toFixed(2)}`;
  }).join(' ');
}

async function renderFile(item: CrateItem, source?: string) {
  const decoded = await decodeRecording(item.find?.audioAssetId, source);
  const start = item.whole ? 0 : Math.max(0, Math.round(item.start * decoded.sampleRate));
  const end = item.whole ? decoded.length : Math.min(decoded.length, Math.round(item.end * decoded.sampleRate));
  if (end <= start) throw new Error('Empty selection');
  const channels = Array.from({ length: Math.min(2, decoded.numberOfChannels) }, (_, channel) => decoded.getChannelData(channel).subarray(start, end));
  const file = new File([globalThis.crateDiggerPCM.encodeWav(channels, decoded.sampleRate, 16)], fileName(0, item, 1), { type: 'audio/wav' });
  return { file, waveform: waveformPath(channels) };
}

// Decode one recording at a time when a large crate opens in list view.
let previousRender: Promise<void> = Promise.resolve();

export function useCutWav(item: CrateItem) {
  const source = pressing(item.findId)?.audio;
  const available = !item.stem && !!(source || item.find?.audioAssetId);
  const [ready, setReady] = useState<{ key: string; file: File; waveform: string; url: string; token?: string }>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { key, start, end, whole, title, findId } = item;
  const asset = item.find?.audioAssetId;
  useEffect(() => {
    setFailed(false);
    setReady(undefined);
    if (!available) return;
    let active = true;
    let url: string | undefined;
    previousRender = previousRender.then(async () => {
      if (!active) return;
      const { file, waveform } = await renderFile(item, source);
      if (!active) return;
      const token = await window.crateFiles?.prepare(file.name, await file.arrayBuffer());
      if (!active) return;
      url = URL.createObjectURL(file);
      setReady({ key, file, waveform, token, url });
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [key, start, end, whole, title, findId, asset, available, source, attempt]);
  const wav = available && ready?.key === key ? ready : undefined;
  function dragWav(event: DragEvent) {
    if (!wav) { event.preventDefault(); return; }
    if (wav.token && window.crateFiles) {
      event.preventDefault();
      window.crateFiles.drag(wav.token);
    } else {
      event.dataTransfer.clearData();
      event.dataTransfer.effectAllowed = 'copy';
      event.dataTransfer.items.add(wav.file);
      event.dataTransfer.setData('DownloadURL', `audio/wav:${wav.file.name}:${wav.url}`);
    }
  }
  return { wav, available, failed, retry: () => setAttempt(value => value + 1), dragWav };
}

export function WavHandle({ item }: { item: CrateItem }) {
  const { wav, available, failed, retry, dragWav } = useCutWav(item);
  if (!available) return <small>Audio unavailable</small>;
  if (failed) return <button onClick={retry}>Retry WAV</button>;
  if (!wav) return <small role="status">Preparing WAV…</small>;
  return <a className="cd-wav-handle" draggable href={wav.url} download={wav.file.name}
    title={wav.token ? 'Drag this WAV into your DAW, or click to download' : 'Download WAV, or drag to a compatible drop target'}
    onDragStart={dragWav}>⠿ WAV</a>;
}
