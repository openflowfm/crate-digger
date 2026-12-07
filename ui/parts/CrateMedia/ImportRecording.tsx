import { useState, type FormEvent } from 'react';
import { crateItem } from '../../model/fixtures';
import type { CrateItem, Find } from '../../model/types';
import { saveAudio } from './media';

export function ImportRecording({ onSave, onCancel }: { onSave: (item: CrateItem) => void; onCancel: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true); setError('');
    try {
      const raw = String(data.get('source') || '').trim();
      const page = raw ? new URL(raw) : undefined;
      if (page && !['http:', 'https:'].includes(page.protocol)) throw new Error('Use an http or https source link.');
      const upload = data.get('audio') as File;
      let file: Blob = upload;
      let title = upload.name?.replace(/\.[^.]+$/, '') || '';
      let creator: string | undefined;
      let artworkUrl: string | undefined;
      const archiveId = page?.hostname === 'archive.org' && page.pathname.match(/^\/details\/([^/]+)/)?.[1];
      if (!upload.size && archiveId) {
        const response = await fetch('https://archive.org/metadata/' + archiveId);
        if (!response.ok) throw new Error('Could not read this archive item.');
        const entry = await response.json();
        const track = entry.files?.find((f: {name: string}) => /\.mp3$/i.test(f.name));
        if (!track) throw new Error('Attach an audio file for this archive item.');
        const res = await fetch('https://archive.org/download/' + archiveId + '/' + track.name.split('/').map(encodeURIComponent).join('/'));
        if (!res.ok) throw new Error('Could not download the archive audio.');
        file = await res.blob();
        title = String(track.title || entry.metadata?.title || track.name);
        creator = String(entry.metadata?.creator || '');
      } else if (!upload.size) {
        throw new Error('Choose an audio file to pair with the source link.');
      }
      if (page && !archiveId && ['www.youtube.com', 'youtube.com', 'youtu.be', 'm.youtube.com'].includes(page.hostname)) {
        try {
          const res = await fetch('https://www.youtube.com/oembed?' + new URLSearchParams({url: page.href, format: 'json'}), { signal: AbortSignal.timeout(4000) });
          if (res.ok) {
            const meta = await res.json();
            artworkUrl = typeof meta.thumbnail_url === 'string' && meta.thumbnail_url.startsWith('https://') ? meta.thumbnail_url : undefined;
            creator = meta.author_name;
          }
        } catch { /* The video ID still supplies a thumbnail when oEmbed is offline. */ }
      }
      const decoded = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await file.arrayBuffer());
      const id = crypto.randomUUID();
      await saveAudio(id, file);
      const find: Find = { id, source: archiveId ? 'ia' : 'mine', title, creator, pageUrl: page?.href, artworkUrl,
        audioAssetId: id, tags: [], tracks: [{ title, duration: decoded.duration }], trackIndex: 0, seed: id.charCodeAt(0) };
      onSave(crateItem(find, undefined, true));
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not import this recording.'); setBusy(false); }
  }
  return <form className="cd-record-import" onSubmit={submit}>
    <label>Source link <input type="url" name="source" placeholder="Internet Archive, YouTube, or original page" /></label>
    <label>Audio file <input type="file" name="audio" accept="audio/*,.aif,.aiff,.flac,.wav,.m4a" /></label>
    <small>Internet Archive links can supply audio. For YouTube, attach your audio copy.</small>
    {error && <span role="alert">{error}</span>}
    <div><button disabled={busy}>{busy ? 'Importing…' : 'Keep in crate'}</button> <button disabled={busy} type="button" onClick={onCancel}>Cancel</button></div>
  </form>;
}
