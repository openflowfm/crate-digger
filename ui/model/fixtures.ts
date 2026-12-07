// A fixed catalogue for the stories: what "dusty 1970s jazz piano chords" digs up, across
// the four archives, with every license tier, an album, short loops and long records.
import type { AppState, CrateItem, Find, StemJob, StemModel } from './types';

export const SOURCE_NAMES = { ia: 'Internet Archive', wm: 'Wikimedia Commons', ov: 'Openverse', fs: 'Freesound', mine: 'Your file' } as const;
export const SOURCE_ORDER = ['ia', 'wm', 'ov', 'fs'] as const;

export const LICENSE_TAGS = {
  clear: { label: 'OK to release', note: 'Public domain or CC0. Free to use.' },
  credit: { label: 'OK with credit', note: 'Free to use if you credit the creator.' },
  limited: { label: 'Non-commercial', note: 'Fine for practice. Ask the artist before releasing.' },
  unclear: { label: 'License unclear', note: 'No clear license. Preview only.' },
} as const;

export const STEM_MODELS: StemModel[] = [
  { id: 'htdemucs_ft', label: 'Best quality · 4 stems', note: 'Slowest. About 3× faster than real time.', speed: 3, stems: ['vocals', 'drums', 'bass', 'other'] },
  { id: 'htdemucs', label: 'Fast · 4 stems', note: 'About 9× faster than real time.', speed: 9, stems: ['vocals', 'drums', 'bass', 'other'] },
  { id: 'htdemucs_6s', label: '6 stems (adds guitar and piano)', note: 'Guitar and piano are rougher than the others.', speed: 3, stems: ['vocals', 'drums', 'bass', 'guitar', 'piano', 'other'] },
];
export const STEM_LABELS: Record<string, string> = { vocals: 'Vocals', drums: 'Drums', bass: 'Bass', guitar: 'Guitar', piano: 'Piano', other: 'Everything else' };

const jazz = ['jazz', 'piano', 'chords', 'dusty', 'keys', 'rhodes'];

export const CATALOGUE: Find[] = [
  {
    id: 'ia:late-night-piano-sessions', source: 'ia', title: 'Late Night Piano Sessions', creator: 'The Harlan Trio', year: '1974',
    license: { tier: 'credit', text: 'CC BY 4.0' }, tags: jazz, seed: 11, trackIndex: 0,
    tracks: [{ title: 'Blue Hour', duration: 222 }, { title: 'Rain on the Window', duration: 187 }, { title: 'Last Call', duration: 251 }],
    analysis: { key: { tonic: 'D', scale: 'Dorian', notes: ['D', 'E', 'F', 'G', 'A', 'B', 'C'], relative: 'C major', alt: 'D natural minor', confidence: 'medium' }, tempo: { bpm: 92.1, confidence: 'high' } },
  },
  {
    id: 'wm:101', source: 'wm', title: 'Jazz piano chords in D minor', creator: 'Mira Holm', year: '1976',
    license: { tier: 'credit', text: 'CC BY-SA 4.0' }, tags: jazz, seed: 23, trackIndex: 0, tracks: [{ title: 'Jazz piano chords in D minor', duration: 12.4 }],
    analysis: { key: { tonic: 'D', scale: 'Natural minor', notes: ['D', 'E', 'F', 'G', 'A', 'B♭', 'C'], relative: 'F major', confidence: 'high' }, tempo: { bpm: 88, confidence: 'medium' } },
  },
  {
    id: 'ov:dusty-rhodes-loop', source: 'ov', title: 'dusty rhodes loop 90bpm', creator: 'beatsmith', license: { tier: 'clear', text: 'CC0' },
    tags: [...jazz, 'loop'], seed: 37, trackIndex: 0, tracks: [{ title: 'dusty rhodes loop 90bpm', duration: 10.7 }],
    analysis: { key: { tonic: 'C', scale: 'Major', notes: ['C', 'D', 'E', 'F', 'G', 'A', 'B'], relative: 'A minor', confidence: 'high' }, tempo: { bpm: 90, confidence: 'high' } },
  },
  {
    id: 'ia:rhodes-practice-tapes', source: 'ia', title: 'Rhodes Practice Tapes', creator: 'Unknown', year: '1977',
    license: { tier: 'clear', text: 'Public Domain Mark' }, tags: jazz, seed: 41, trackIndex: 0, tracks: [{ title: 'Tape A', duration: 1384 }],
    analysis: { key: { tonic: 'F', scale: 'Mixolydian', notes: ['F', 'G', 'A', 'B♭', 'C', 'D', 'E♭'], alt: 'F major', confidence: 'low' }, tempo: null },
  },
  {
    id: 'ov:piano-stab-dm', source: 'ov', title: 'piano stab Dm', creator: 'kalimbakid', license: { tier: 'limited', text: 'CC BY-NC 3.0' },
    tags: [...jazz, 'stab'], seed: 53, trackIndex: 0, tracks: [{ title: 'piano stab Dm', duration: 2.1 }],
    analysis: { key: { tonic: 'D', scale: 'Natural minor', notes: ['D', 'F', 'A'], confidence: 'medium' }, tempo: null },
  },
  {
    id: 'ia:basement-jam-1978', source: 'ia', title: 'Basement Jam', creator: 'Southside Quartet', year: '1978', license: { tier: 'unclear' },
    tags: jazz, seed: 67, trackIndex: 0, tracks: [{ title: 'Basement Jam (side B)', duration: 1092 }],
    analysis: { key: { tonic: 'B♭', scale: 'Blues', notes: ['B♭', 'D♭', 'E♭', 'E', 'F', 'A♭'], confidence: 'low' }, tempo: { bpm: 112.4, confidence: 'low' } },
  },
  {
    id: 'ov:smoky-room', source: 'ov', title: 'Smoky Room', creator: 'Nadia Vell', license: { tier: 'credit', text: 'CC BY-SA 3.0' },
    tags: jazz, seed: 71, trackIndex: 0, tracks: [{ title: 'Smoky Room', duration: 214 }],
    analysis: { key: { tonic: 'G', scale: 'Natural minor', notes: ['G', 'A', 'B♭', 'C', 'D', 'E♭', 'F'], relative: 'B♭ major', confidence: 'high' }, tempo: { bpm: 74.5, confidence: 'medium' } },
  },
  {
    id: 'fs:501', source: 'fs', title: 'jazz brush groove 96bpm', creator: 'drumroom', license: { tier: 'clear', text: 'CC0' },
    tags: [...jazz, 'drums', 'brush'], seed: 83, trackIndex: 0, tracks: [{ title: 'jazz brush groove 96bpm', duration: 20 }],
    analysis: { key: { tonic: 'A', scale: 'Natural minor', notes: ['A', 'C', 'E'], confidence: 'low' }, tempo: { bpm: 96, confidence: 'high' } },
  },
  {
    id: 'fixture:side-door', source: 'ia', title: 'Side Door Break', creator: 'Room Tape', license: { tier: 'credit', text: 'CC BY 4.0' },
    tags: ['breakbeat', 'breaks', 'drums', 'loop', 'hip', 'hop'], seed: 109, trackIndex: 0, tracks: [{ title: 'Side Door Break', duration: 9.6 }],
  },
  {
    id: 'fixture:corner-dust', source: 'ov', title: 'Corner Dust', creator: 'Pocket Studies', license: { tier: 'clear', text: 'CC0' },
    tags: ['hip', 'hop', 'beat', 'loop'], seed: 127, trackIndex: 0, tracks: [{ title: 'Corner Dust', duration: 12.8 }],
  },
  {
    id: 'fixture:room-tone', source: 'wm', title: 'Room Tone No. 3', creator: 'Room Tape', license: { tier: 'clear', text: 'CC0' },
    tags: ['texture', 'ambient', 'room', 'field'], seed: 137, trackIndex: 0, tracks: [{ title: 'Room Tone No. 3', duration: 18.1 }],
  },
];

/** Your own files, as if dropped on the window. */
export const MY_FILES: Find[] = [
  {
    id: 'mine1', source: 'mine', title: 'mpc-chop-04', fileName: 'mpc-chop-04.wav', tags: [], seed: 97, trackIndex: 0, tracks: [{ title: 'mpc-chop-04', duration: 6.2 }],
    analysis: { key: { tonic: 'E♭', scale: 'Major', notes: ['E♭', 'F', 'G', 'A♭', 'B♭', 'C', 'D'], relative: 'C minor', confidence: 'medium' }, tempo: { bpm: 84, confidence: 'medium' } },
  },
  {
    id: 'mine2', source: 'mine', title: 'voice memo 2026-11-30', fileName: 'voice memo 2026-11-30.m4a', tags: [], seed: 101, trackIndex: 0, tracks: [{ title: 'voice memo 2026-11-30', duration: 74 }],
    analysis: { key: { tonic: 'A', scale: 'Natural minor', notes: ['A', 'B', 'C', 'D', 'E', 'F', 'G'], confidence: 'low' }, tempo: null },
  },
];

export const QUERY = 'dusty 1970s jazz piano chords';

export const findOf = (state: Pick<AppState, 'finds' | 'mine'>, id: string | null) => (id ? state.finds.find((f) => f.id === id) ?? state.mine.find((f) => f.id === id) ?? null : null);
export const trackOf = (f: Find) => f.tracks[f.trackIndex] ?? f.tracks[0];
export const SHORT_SECONDS = 30;
export const isShort = (f: Find) => trackOf(f).duration <= SHORT_SECONDS && f.tracks.length <= 1;
export const sourceName = (f: Find) => SOURCE_NAMES[f.source];

export function crateItem(f: Find, sel: { start: number; end: number } | undefined, whole = false): CrateItem {
  const d = trackOf(f).duration;
  const all = whole || !sel || (isShort(f) && sel.start < 0.01 && sel.end >= d - 0.01);
  const start = all ? 0 : sel!.start, end = all ? d : sel!.end;
  return {
    key: `${f.id}#${f.trackIndex}@${all ? 'all' : start.toFixed(3) + '-' + end.toFixed(3)}`,
    findId: f.id, title: f.tracks.length > 1 ? trackOf(f).title : f.title, whole: all, start, end, local: f.source === 'mine', find: f,
  };
}

export function stemJob(key: string, item: CrateItem, over: Partial<StemJob> = {}): StemJob {
  return { key, item, model: 'htdemucs_ft', state: 'ready', done: 0, stage: '', stems: [], ...over };
}
export const separated = (model = STEM_MODELS[0]) =>
  model.stems.map((name) => ({ name, keep: name !== 'vocals', quiet: name === 'vocals' }));

// ---- Waveforms: drawn from a seed, so each sound has its own shape every time ----
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
/** `n` peaks (0–1) for a sound: beats with a swell, sections and the odd quiet stretch. */
export function peaks(seed: number, n: number, seconds: number): Float32Array {
  const r = rng(seed), out = new Float32Array(n);
  const bpm = 70 + Math.floor(r() * 50), beat = 60 / bpm;
  const swell = 0.4 + r() * 0.4;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * seconds;
    const phase = (t % beat) / beat;
    const hit = Math.exp(-phase * 5);
    const section = 0.65 + 0.35 * Math.sin((t / seconds) * Math.PI * (2 + (seed % 3)));
    const quiet = seconds > 60 && Math.sin(t / 37 + seed) > 0.93 ? 0.15 : 1;
    out[i] = Math.min(1, (0.25 + 0.55 * hit + 0.2 * r()) * section * swell * quiet + 0.05);
  }
  return out;
}

const all = (f: Find) => ({ start: 0, end: trackOf(f).duration });

/** The state the app starts in. */
export function initialState(over: Partial<AppState> = {}): AppState {
  return {
    screen: 'home', query: '', digging: false, finds: [], errors: [], sourceOn: { ia: true, wm: true, ov: true, fs: true }, mine: [],
    openId: null, sel: {}, crate: [], activeCrateId: 'inbox', previewItem: null, recordLoops: {}, playingId: null, lastPlayedId: null, playhead: 0,
    crates: [{ id: 'hip-hop', name: 'Hip-hop', items: [] }, { id: 'breakbeats', name: 'Breakbeats', items: [] }],
    stems: { engine: 'ready', jobs: [] }, exportOpen: false, exportItems: null, exporting: null,
    folder: null, format: 'wav44', credits: true, result: null, settingsOpen: false, freesoundKey: '',
    live: false, liveWhere: 'session', toast: null,
    ...over,
  };
}

/** Results for the usual dig. Freesound only answers with a key. */
export const dug = (key = '') => CATALOGUE.filter((f) => f.tags.includes('jazz') && (f.source !== 'fs' || key));

/** After digging, with a few things in the crate. */
export function withCrate(over: Partial<AppState> = {}): AppState {
  const finds = dug();
  const [album, chords, loop] = finds;
  return initialState({
    screen: 'results', query: QUERY, finds,
    sel: { [album.id]: { start: 41.2, end: 49.6 }, [chords.id]: all(chords), [loop.id]: all(loop) },
    crate: [crateItem(album, { start: 41.2, end: 49.6 }), crateItem(chords, all(chords)), crateItem(loop, all(loop))],
    ...over,
  });
}
