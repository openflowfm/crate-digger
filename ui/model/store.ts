// The app's behaviour over its state: what each button does. Framework-free (`reduce`), with
// a React hook that runs the timed parts (playing, exporting, separating) on a clock. In the
// stories everything runs on the fixture catalogue; the audio, the archives and the helper
// come in when this UI replaces app/js.
import { useEffect, useMemo, useReducer } from 'react';
import { CATALOGUE, MY_FILES, STEM_MODELS, crateItem, findOf, isShort, separated, stemJob, trackOf } from './fixtures';
import { searchCatalogue } from './search';
import type { AppState, CrateItem, ExportFormat, NamedCrate, Screen, SourceId, StemJob } from './types';

export type Action =
  | { type: 'query'; text: string }
  | { type: 'dig'; query?: string }
  | { type: 'source'; id: Exclude<SourceId, 'mine'>; on: boolean }
  | { type: 'go'; screen: Screen }
  | { type: 'open'; id: string }
  | { type: 'track'; id: string; index: number }
  | { type: 'sel'; id: string; which: 'start' | 'end'; value: number }
  | { type: 'play'; id: string; at?: number; mode?: 'section' | 'end' }
  | { type: 'play-crate'; item: CrateItem; at?: number; withLoop?: boolean }
  | { type: 'mark-loop'; item: CrateItem; edge: 'in' | 'out'; at: number }
  | { type: 'clear-loop'; key: string }
  | { type: 'stop'; at?: number }
  | { type: 'tick'; dt: number; mediaTime?: number }
  | { type: 'add-section'; id: string }
  | { type: 'add-whole'; id: string }
  | { type: 'remove'; index: number }
  | { type: 'select-crate'; id: string }
  | { type: 'create-crate'; name: string }
  | { type: 'add-to-crate'; item: CrateItem; crateId?: string }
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

const inbox = (s: AppState): NamedCrate => ({ id: 'inbox', name: 'Inbox', items: s.crate });
export const allCrates = (s: AppState) => [inbox(s), ...s.crates];
export const activeCrate = (s: AppState) => s.crates.find((crate) => crate.id === s.activeCrateId) ?? inbox(s);

function setCrateItems(s: AppState, items: CrateItem[], id = activeCrate(s).id): AppState {
  return id === 'inbox'
    ? { ...s, crate: items }
    : { ...s, crates: s.crates.map((crate) => crate.id === id ? { ...crate, items } : crate) };
}

export function crateFind(s: AppState, item: CrateItem) {
  return item.find ?? findOf(s, item.findId) ?? [...CATALOGUE, ...MY_FILES].find((find) => find.id === item.findId) ?? null;
}

export const lastPreview = (s: AppState) => s.previewItem ? crateFind(s, s.previewItem) : findOf(s, s.lastPlayedId);

/** A stem job's items: the ticked stems, named like the section. */
export const stemItems = (job: StemJob): CrateItem[] =>
  job.stems.filter((s) => s.keep).map((s) => ({ ...job.item, key: `${job.item.key}|stem:${s.name}`, stem: s.name }));

export function reduce(s: AppState, a: Action): AppState {
  switch (a.type) {
    case 'query':
      return { ...s, query: a.text };
    case 'dig': {
      const query = (a.query ?? s.query).trim();
      if (!query) return s;
      const finds = searchCatalogue(query, !!s.freesoundKey);
      return { ...s, query, screen: 'results', digging: false, finds, errors: [], openId: null, playingId: s.previewItem ? s.playingId : null };
    }
    case 'source':
      return { ...s, sourceOn: { ...s.sourceOn, [a.id]: a.on } };
    case 'go':
      return { ...s, screen: a.screen, playingId: a.screen === 'home' && !s.previewItem ? null : s.playingId };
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
      if (!s.previewItem && s.playingId === a.id && a.at == null && !a.mode) return { ...s, playingId: null };
      const sel = s.sel[a.id];
      const at = a.mode === 'section' && sel ? sel.start : a.mode === 'end' && sel ? Math.max(sel.start, sel.end - 1) : (a.at ?? 0);
      return { ...s, cue: { at }, previewItem: null, playingId: a.id, lastPlayedId: a.id, playhead: at };
    }
    case 'clear-loop': {
      const recordLoops = { ...s.recordLoops };
      delete recordLoops[a.key];
      if (s.loopKey !== a.key || s.previewItem?.key !== a.key) return { ...s, recordLoops };
      return { ...s, recordLoops, loopKey: undefined, cue: { at: s.playhead } };
    }
    case 'mark-loop': {
      const { item } = a;
      if (!Number.isFinite(a.at) || item.end <= item.start) return s;
      const prev = s.recordLoops[item.key];
      const gap = Math.min(MIN_SECTION, item.end - item.start);
      const upper = prev?.end ?? item.end;
      const start = a.edge === 'in' ? Math.max(item.start, Math.min(a.at, upper - gap)) : prev?.start ?? item.start;
      const end = a.edge === 'out' ? Math.min(item.end, Math.max(start + gap, a.at)) : prev?.end;
      const recordLoops = { ...s.recordLoops, [item.key]: { start, end } };
      if (s.playingId && s.previewItem?.key === item.key && s.loopKey === item.key && prev?.end !== undefined) {
        return { ...s, recordLoops };
      }
      const at = end === undefined || a.edge === 'in' ? start : end - Math.min(.22, (end - start) / 2);
      return { ...s, recordLoops, loopKey: item.key,
        previewItem: item, playingId: item.findId, lastPlayedId: item.findId, playhead: at, cue: { at } };
    }
    case 'play-crate': {
      if (!crateFind(s, a.item)) return s;
      const same = s.previewItem?.key === a.item.key;
      if (same && s.playingId && a.at == null) return { ...s, playingId: null };
      const marks = a.withLoop && s.recordLoops[a.item.key];
      const start = marks && marks.end !== undefined ? marks.start : a.item.start;
      const end = marks && marks.end !== undefined ? marks.end : a.item.end;
      const { findId } = a.item;
      const resume = same && s.playhead < end ? s.playhead : start;
      const playhead = Math.max(start, Math.min(end, a.at ?? resume));
      return { ...s, cue: { at: playhead }, previewItem: a.item, loopKey: a.withLoop ? a.item.key : undefined, playingId: findId, lastPlayedId: findId, playhead };
    }
    case 'stop':
      return { ...s, playingId: null, playhead: a.at ?? s.playhead };
    case 'tick': {
      let next = s;
      if (s.playingId) {
        const f = lastPreview(s);
        if (f) {
          const sel = s.openId === f.id ? s.sel[f.id] : undefined;
          const end = s.previewItem?.end ?? sel?.end ?? trackOf(f).duration;
          const playhead = a.mediaTime ?? s.playhead + a.dt;
          next = playhead >= end ? { ...next, playingId: null, playhead: end } : { ...next, playhead };
        } else next = { ...next, playingId: null };
      }
      if (s.exporting) {
        const done = s.exporting.done + 1;
        const items = s.exporting.items;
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
      const { items, id, name } = activeCrate(s);
      const target = id === 'inbox' ? 'your crate' : name;
      if (items.some((c) => c.key === item.key)) return { ...s, toast: `That section is already in ${target}.` };
      return { ...setCrateItems(s, [...items, item]), toast: item.whole ? `✓ Added to ${target}` : `✓ Added ${clock(item.start)}–${clock(item.end)} to ${target}` };
    }
    case 'add-whole': {
      const f = findOf(s, a.id);
      if (!f) return s;
      const item = crateItem(f, undefined, true);
      const { items, name } = activeCrate(s);
      return items.some((c) => c.key === item.key)
        ? setCrateItems(s, items.filter((c) => c.key !== item.key))
        : { ...setCrateItems(s, [...items, item]), toast: `✓ Added the whole file to ${name}` };
    }
    case 'remove':
      return setCrateItems(s, activeCrate(s).items.filter((_, i) => i !== a.index));
    case 'select-crate':
      return allCrates(s).some((crate) => crate.id === a.id) ? { ...s, activeCrateId: a.id } : s;
    case 'create-crate': {
      const name = a.name.trim();
      if (!name) return s;
      if (allCrates(s).some((crate) => crate.name.toLowerCase() === name.toLowerCase())) return { ...s, toast: 'A crate already has that name.' };
      const id = `crate:${name}`;
      return { ...s, crates: [...s.crates, { id, name, items: [] }], activeCrateId: id };
    }
    case 'add-to-crate': {
      const target = a.crateId ? allCrates(s).find((crate) => crate.id === a.crateId) : activeCrate(s);
      if (!target) return s;
      const { items, name, id } = target;
      if (items.some((item) => item.key === a.item.key)) return s;
      return { ...setCrateItems(s, [...items, a.item], id), toast: `✓ Added to ${name}` };
    }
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
      const items = s.exportItems ?? activeCrate(s).items;
      return items.length ? { ...s, folder: s.folder ?? 'Beats', exporting: { done: 0, total: items.length, items } } : s;
    }
    case 'new-dig':
      return { ...s, screen: 'home', finds: [], result: null, query: '', openId: null, playingId: null };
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
      const crate = activeCrate(s);
      const items = job ? stemItems(job).filter((it) => !crate.items.some((c) => c.key === it.key)) : [];
      if (!items.length) return { ...s, toast: 'Those stems are already in your crate.' };
      return { ...setCrateItems(s, [...crate.items, ...items]), toast: `✓ Added ${items.length} stem${items.length > 1 ? 's' : ''} to ${crate.id === 'inbox' ? 'your crate' : crate.name}` };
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

const CRATE_STORAGE = 'crate-digger.v2.crates';
type SavedLibrary = Pick<AppState, 'crate' | 'crates' | 'activeCrateId'>;

function restoreLibrary(initial: AppState): AppState {
  try {
    const raw = localStorage.getItem(CRATE_STORAGE);
    if (!raw) return initial;
    const saved: Partial<SavedLibrary> = JSON.parse(raw);
    if (!Array.isArray(saved.crate) || !Array.isArray(saved.crates)) return initial;
    const state = { ...initial, crate: saved.crate, crates: saved.crates, activeCrateId: saved.activeCrateId ?? 'inbox' };
    return { ...state, activeCrateId: activeCrate(state).id };
  } catch {
    return initial;
  }
}

/** The state and its actions, with the clock running playing, exporting and separating. */
export function useCrateDigger(initial: AppState, persistCrates = false, readMediaTime?: () => number | undefined) {
  const [state, dispatch] = useReducer(reduce, initial, persistCrates ? restoreLibrary : (value) => value);
  const { crate, crates, activeCrateId } = state;
  useEffect(() => {
    if (!persistCrates) return;
    try {
      localStorage.setItem(CRATE_STORAGE, JSON.stringify({ crate, crates, activeCrateId } satisfies SavedLibrary));
    } catch {
      // The library is still usable for this session when storage is unavailable.
    }
  }, [persistCrates, crate, crates, activeCrateId]);
  const busy = !!state.playingId || !!state.exporting || state.stems.jobs.some((j) => j.state === 'running');
  useEffect(() => {
    if (!busy) return;
    const step = state.exporting ? 0.35 : 0.1;
    const id = setInterval(() => dispatch({ type: 'tick', dt: step, mediaTime: readMediaTime?.() }), step * 1000);
    return () => clearInterval(id);
  }, [busy, !!state.exporting, readMediaTime]);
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
