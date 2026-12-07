import { useEffect, useState } from 'react';
import { pressing } from '../RecordBin/pressings';
import type { Find } from '../../model/types';

export function sourceArtwork(find?: Find) {
  if (find?.artworkUrl) return find.artworkUrl;
  if (!find?.pageUrl) return;
  const page = new URL(find.pageUrl);
  const path = page.pathname.split('/');
  let video: string | null = null;
  if (page.hostname === 'youtu.be') video = path[1];
  if (['www.youtube.com', 'youtube.com', 'm.youtube.com'].includes(page.hostname)) {
    video = page.searchParams.get('v') ?? (['shorts', 'embed', 'live'].includes(path[1]) ? path[2] : null);
  }
  if (video && /^[a-zA-Z0-9_-]{11}$/.test(video)) return `https://i.ytimg.com/vi/${video}/hqdefault.jpg`;
  if (page.hostname === 'archive.org' && path[1] === 'details' && path[2]) return `https://archive.org/services/img/${path[2]}`;
}

function openAudioStore(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('crate-digger-audio', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('files');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveAudio(id: string, file: Blob) {
  const db = await openAudioStore();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('files', 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
      tx.objectStore('files').put(file, id);
    });
  } finally { db.close(); }
}

export async function readAudio(id: string): Promise<Blob> {
  const db = await openAudioStore();
  try {
    return await new Promise<Blob>((resolve, reject) => {
      const request = db.transaction('files').objectStore('files').get(id);
      request.onsuccess = () => request.result instanceof Blob ? resolve(request.result) : reject(new Error('Audio file is missing.'));
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
}

export function usePreviewAudio(find: Find | null) {
  const id = find?.audioAssetId;
  const [stored, setStored] = useState<{ id: string; url: string }>();
  useEffect(() => {
    if (!id) return;
    let active = true;
    let url: string | undefined;
    readAudio(id).then((blob) => {
      if (active) { url = URL.createObjectURL(blob); setStored({ id, url }); }
    }).catch(() => { if (active) setStored(undefined); });
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [id]);
  return id ? (stored?.id === id ? stored.url : undefined) : find ? pressing(find.id)?.audio : undefined;
}
