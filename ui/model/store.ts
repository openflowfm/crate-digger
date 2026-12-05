// The app's behaviour over its state: what each button does. Framework-free (`reduce`), with
// a React hook that runs the timed parts (playing, exporting, separating) on a clock. In the
// stories everything runs on the fixture catalogue; the audio, the archives and the helper
// come in when this UI replaces app/js.
import { useEffect, useMemo, useReducer } from 'react';
import { CATALOGUE, MY_FILES, STEM_MODELS, crateItem, findOf, isShort, separated, stemJob, trackOf } from './fixtures';
import type { AppState, CrateItem, ExportFormat, Screen, SourceId, StemJob } from './types';

export type Action =
  | { type: 'query'; text: string }
  | { type: 'dig' }
  | { type: 'source'; id: Exclude<SourceId, 'mine'>; on: boolean }
  | { type: 'go'; screen: Screen }
  | { type: 'open'; id: string }
  | { type: 'track'; id: string; index: number }
  | { type: 'sel'; id: string; which: 'start' | 'end'; value: number }
  | { type: 'play'; id: string; at?: number; mode?: 'section' | 'end' }
  | { type: 'stop' }
  | { type: 'tick'; dt: number }
  | { type: 'add-section'; id: string }
  | { type: 'add-whole'; id: string }
  | { type: 'remove'; index: number }
  | { type: 'add-files'; ids?: string[]; to?: 'crate' | 'stems' }
  | { type: 'export-open'; items: CrateItem[] | null }
  | { type: 'export-close' }
  | { type: 'format'; format: ExportFormat }
  | { type: 'credits'; on: boolean }
  | { type: 'folder'; name: string }
  | { type: 'export' }
  | { type: 'new-dig' }
  | { type: 'settings'; open: boolean }
  | { type: 'freesound-key'; key: string }
  | { type: 'stem-queue'; items: CrateItem[]; go?: boolean }
  | { type: 'stem-model'; key: string; model: string }
  | { type: 'stem-run'; keys: string[] }
  | { type: 'stem-keep'; key: string; stem: string; on: boolean }
  | { type: 'stem-remove'; key: string }
  | { type: 'stem-crate'; key: string }
  | { type: 'live-where'; where: AppState['liveWhere'] }
  | { type: 'live-send'; items: CrateItem[] }
  | { type: 'toast'; text: string | null };

const MIN_SECTION = 0.05;
let jobCount = 0;

/** A stem job's items: the ticked stems, named like the section. */
export const stemItems = (job: StemJob): CrateItem[] =>
  job.stems.filter((s) => s.keep).map((s) => ({ ...job.item, key: `${job.item.key}|stem:${s.name}`, stem: s.name }));

export function reduce(s: AppState, a: Action): AppState {
  switch (a.type) {
    case 'query':
      return { ...s, query: a.text };
    case 'dig': {
      const words = s.query.toLowerCase().split(/\W+/).filter(Boolean);
      if (!words.length) return s;
      const finds = CATALOGUE.filter((f) => (f.source !== 'fs' || s.freesoundKey) && words.some((w) => f.tags.includes(w)));
      return { ...s, screen: 'results', digging: false, finds, errors: [], openId: null, playingId: null };
    }
    case 'source':
      return { ...s, sourceOn: { ...s.sourceOn, [a.id]: a.on } };
    case 'go':
      return { ...s, screen: a.screen, playingId: a.screen === 'home' ? null : s.playingId };
    case 'open': {
      if (s.openId === a.id) return { ...s, openId: null };
      const f = findOf(s, a.id);
      if (!f) return s;
      const d = trackOf(f).duration;
      const sel = s.sel[a.id] ?? { start: 0, end: isShort(f) ? d : Math.min(d, 8) };
      return { ...s, openId: a.id, sel: { ...s.sel, [a.id]: sel } };
    }
    case 'track': {
      const swap = (list: AppState['finds']) => list.map((f) => (f.id === a.id ? { ...f, trackIndex: a.index } : f));
      const sel = { ...s.sel };
      delete sel[a.id];
      const f = findOf(s, a.id)!;
      const d = f.tracks[a.index].duration;
      sel[a.id] = { start: 0, end: Math.min(d, 8) };
      return { ...s, finds: swap(s.finds), mine: swap(s.mine), sel, playingId: s.playingId === a.id ? null : s.playingId };
    }
    case 'sel': {
      const f = findOf(s, a.id), cur = s.sel[a.id];
      if (!f || !cur) return s;
      const v = Math.max(0, Math.min(trackOf(f).duration, a.value));
      const next = a.which === 'start' ? { ...cur, start: Math.min(v, cur.end - MIN_SECTION) } : { ...cur, end: Math.max(v, cur.start + MIN_SECTION) };
      return { ...s, sel: { ...s.sel, [a.id]: next } };
    }
    case 'play': {
      if (s.playingId === a.id && a.at == null && !a.mode) return { ...s, playingId: null };
      const sel = s.sel[a.id];
      const at = a.mode === 'section' && sel ? sel.start : a.mode === 'end' && sel ? Math.max(sel.start, sel.end - 1) : (a.at ?? 0);
      return { ...s, playingId: a.id, lastPlayedId: a.id, playhead: at };
    }
    case 'stop':
      return { ...s, playingId: null };
    case 'tick': {
      let next = s;
      if (s.playingId) {
        const f = findOf(s, s.playingId)!;
        const sel = s.openId === f.id ? s.sel[f.id] : undefined;
        const end = sel ? sel.end : trackOf(f).duration;
        const playhead = s.playhead + a.dt;
        next = playhead >= end ? { ...next, playingId: null, playhead: end } : { ...next, playhead };
      }
      if (s.exporting) {
        const done = s.exporting.done + 1;
        const items = s.exportItems ?? s.crate;
        if (done < s.exporting.total) next = { ...next, exporting: { ...s.exporting, done } };
        else {
          const written = items.map((it, i) => fileName(i, it, items.length));
          const folder = s.folder ?? 'Beats';
          next = s.exportItems
            ? { ...next, exporting: null, exportOpen: false, exportItems: null, toast: written.length > 1 ? `✓ Saved ${written.length} files in ${folder}` : `✓ Saved ${written[0]} in ${folder}` }
            : { ...next, exporting: null, exportOpen: false, screen: 'done', result: { folder, written, credits: s.credits } };
        }
      }
      if (s.stems.jobs.some((j) => j.state === 'running')) {
        const jobs = s.stems.jobs.map((j): StemJob => {
          if (j.state !== 'running') return j;
          const done = Math.min(1, j.done + a.dt * 0.6);
          if (done < 1) return { ...j, done, stage: done < 0.15 ? 'Cutting the section' : done < 0.3 ? 'Handing it to mix[flow]' : 'Separating' };
          return { ...j, state: 'done', done: 1, stage: '', stems: separated(STEM_MODELS.find((m) => m.id === j.model)) };
        });
        next = { ...next, stems: { ...next.stems, jobs } };
      }
      return next;
    }
    case 'add-section': {
      const f = findOf(s, a.id);
      if (!f) return s;
      const item = crateItem(f, s.sel[a.id]);
      if (s.crate.some((c) => c.key === item.key)) return { ...s, toast: 'That section is already in your crate.' };
      return { ...s, crate: [...s.crate, item], toast: item.whole ? '✓ Added to your crate' : `✓ Added ${clock(item.start)}–${clock(item.end)} to your crate` };
    }
    case 'add-whole': {
      const f = findOf(s, a.id);
      if (!f) return s;
      const item = crateItem(f, undefined, true);
      const i = s.crate.findIndex((c) => c.key === item.key);
      return i >= 0 ? { ...s, crate: s.crate.filter((_, n) => n !== i) } : { ...s, crate: [...s.crate, item], toast: '✓ Added the whole file to your crate' };
    }
    case 'remove':
      return { ...s, crate: s.crate.filter((_, i) => i !== a.index) };
    case 'add-files': {
      const want = MY_FILES.filter((f) => !a.ids || a.ids.includes(f.id));
      const fresh = want.filter((f) => !s.mine.some((m) => m.id === f.id));
      if (!fresh.length) return { ...s, toast: want.length > 1 ? 'Those are already in Your files.' : 'That one is already in Your files.' };
      const mine = [...s.mine, ...fresh];
      if (a.to === 'stems') {
        const jobs = [...s.stems.jobs, ...fresh.map((f) => stemJob('j' + ++jobCount, crateItem(f, undefined, true)))];
        return { ...s, mine, stems: { ...s.stems, jobs }, toast: `✓ Added ${fresh.length > 1 ? fresh.length + ' files' : '“' + fresh[0].title + '”'} to Stem separation.` };
      }
      return { ...s, mine, screen: 'results', toast: `✓ Added ${fresh.length > 1 ? fresh.length + ' files' : '“' + fresh[0].title + '”'} to Your files.` };
    }
    case 'export-open':
      return { ...s, exportOpen: true, exportItems: a.items };
    case 'export-close':
      return { ...s, exportOpen: false, exportItems: null, exporting: null };
    case 'format':
      return { ...s, format: a.format };
    case 'credits':
      return { ...s, credits: a.on };
    case 'folder':
      return { ...s, folder: a.name };
    case 'export': {
      const items = s.exportItems ?? s.crate;
      return { ...s, folder: s.folder ?? 'Beats', exporting: { done: 0, total: items.length } };
    }
    case 'new-dig':
      return { ...s, screen: 'home', crate: [], finds: [], result: null, query: '', openId: null };
    case 'settings':
      return { ...s, settingsOpen: a.open };
    case 'freesound-key':
      return { ...s, freesoundKey: a.key.trim(), settingsOpen: false };
    case 'stem-queue': {
      const fresh = a.items.filter((it) => !it.stem && !s.stems.jobs.some((j) => j.item.key === it.key));
      const jobs = [...s.stems.jobs, ...fresh.map((it) => stemJob('j' + ++jobCount, it))];
      const toast = !fresh.length ? 'That section is already in Stem separation.' : null;
      return { ...s, stems: { ...s.stems, jobs }, screen: a.go ? 'stems' : s.screen, playingId: a.go ? null : s.playingId, toast };
    }
    case 'stem-model':
      return { ...s, stems: { ...s.stems, jobs: s.stems.jobs.map((j) => (j.key === a.key ? { ...j, model: a.model } : j)) } };
    case 'stem-run':
      if (s.stems.engine !== 'ready') return s;
      return { ...s, stems: { ...s.stems, jobs: s.stems.jobs.map((j) => (a.keys.includes(j.key) && j.state === 'ready' ? { ...j, state: 'running', done: 0, stage: 'Cutting the section' } : j)) } };
    case 'stem-keep':
      return { ...s, stems: { ...s.stems, jobs: s.stems.jobs.map((j) => (j.key === a.key ? { ...j, stems: j.stems.map((x) => (x.name === a.stem ? { ...x, keep: a.on } : x)) } : j)) } };
    case 'stem-remove':
      return { ...s, stems: { ...s.stems, jobs: s.stems.jobs.filter((j) => j.key !== a.key) } };
    case 'stem-crate': {
      const job = s.stems.jobs.find((j) => j.key === a.key);
      const items = job ? stemItems(job).filter((it) => !s.crate.some((c) => c.key === it.key)) : [];
      if (!items.length) return { ...s, toast: 'Those stems are already in your crate.' };
      return { ...s, crate: [...s.crate, ...items], toast: `✓ Added ${items.length} stem${items.length > 1 ? 's' : ''} to your crate` };
    }
    case 'live-where':
      return { ...s, liveWhere: a.where };
    case 'live-send': {
      const where = s.liveWhere === 'session' ? 'in the next empty Session slot' : 'in the Arrangement, at the playhead';
      return { ...s, toast: a.items.length > 1 ? `✓ Sent ${a.items.length} to Live, ${where}` : `✓ ${a.items[0].title}: put ${where}` };
    }
    case 'toast':
      return { ...s, toast: a.text };
  }
}

/** The state and its actions, with the clock running playing, exporting and separating. */
export function useCrateDigger(initial: AppState) {
  const [state, dispatch] = useReducer(reduce, initial);
  const busy = !!state.playingId || !!state.exporting || state.stems.jobs.some((j) => j.state === 'running');
  useEffect(() => {
    if (!busy) return;
    const step = state.exporting ? 0.35 : 0.1;
    const id = setInterval(() => dispatch({ type: 'tick', dt: step }), step * 1000);
    return () => clearInterval(id);
  }, [busy, !!state.exporting]);
  useEffect(() => {
    if (!state.toast) return;
    const id = setTimeout(() => dispatch({ type: 'toast', text: null }), 2600);
    return () => clearTimeout(id);
  }, [state.toast]);
  return useMemo(() => ({ state, dispatch }), [state]);
}

// ---- Names and times, as the original writes them (app/js/export.js) ----
export function clock(t: number) {
  t = Math.max(0, t || 0);
  return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
}
export function clockMs(t: number) {
  t = Math.max(0, t || 0);
  const m = Math.floor(t / 60);
  return m + ':' + (t - m * 60).toFixed(3).padStart(6, '0');
}
export const safeName = (s: string, max = 40) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, max) || 'sample';
export function fileName(i: number, item: CrateItem, total = 2) {
  const tag = item.stem ? '_STEM-' + safeName(item.stem) : '';
  const times = item.whole ? '' : '_' + clock(item.start).replace(':', 'm') + 's-' + clock(item.end).replace(':', 'm') + 's';
  return (total > 1 ? String(i + 1).padStart(2, '0') + '_' : '') + safeName(item.title) + tag + times + '.wav';
}
