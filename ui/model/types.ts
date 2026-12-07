// What Crate-Digger's screens show, framework-free. The same shapes as the original app's
// (app/js/sources.js "finds", app.js crate items, stems.js jobs), named for the UI.

export type SourceId = 'ia' | 'wm' | 'ov' | 'fs' | 'mine';
export type LicenseTier = 'clear' | 'credit' | 'limited' | 'unclear';
export type Sure = 'high' | 'medium' | 'low';

export interface License {
  tier: LicenseTier;
  /** The license as the archive gives it, e.g. "CC BY 4.0". */
  text?: string;
}

export interface Track {
  title: string;
  /** Seconds. */
  duration: number;
}

export interface Analysis {
  key: { tonic: string; scale: string; notes: string[]; relative?: string; alt?: string; confidence: Sure };
  tempo: { bpm: number; confidence: Sure } | null;
}

/** A search result, or one of your own files. */
export interface Find {
  id: string;
  source: SourceId;
  title: string;
  creator?: string;
  year?: string;
  license?: License;
  tracks: Track[];
  trackIndex: number;
  /** Words a search matches it on. */
  tags: string[];
  /** The waveform's shape, drawn from this seed (fixtures only). */
  seed: number;
  analysis?: Analysis;
  pageUrl?: string;
  artworkUrl?: string;
  audioAssetId?: string;
  /** Your own file's name. */
  fileName?: string;
}

export interface Selection {
  start: number;
  end: number;
}

export interface LoopMarks {
  start: number;
  end?: number;
}

export interface CrateItem {
  key: string;
  findId: string;
  title: string;
  whole: boolean;
  start: number;
  end: number;
  local?: boolean;
  stem?: string;
  /** Snapshot of the source and selected track for previews after another dig. */
  find?: Find;
}

export interface NamedCrate {
  id: string;
  name: string;
  items: CrateItem[];
}

export interface StemModel {
  id: string;
  label: string;
  note: string;
  /** Times faster than real time. */
  speed: number;
  stems: string[];
}

export type StemJobState = 'ready' | 'running' | 'done' | 'failed';
export interface StemJob {
  key: string;
  item: CrateItem;
  model: string;
  state: StemJobState;
  /** 0–1 while running. */
  done: number;
  stage: string;
  stems: { name: string; keep: boolean; quiet: boolean }[];
  says?: string;
}

export type Screen = 'home' | 'results' | 'crates' | 'stems' | 'done';
export type ExportFormat = 'wav44' | 'wav48';

export interface ExportResult {
  folder: string;
  written: string[];
  credits: boolean;
}

export interface AppState {
  screen: Screen;
  query: string;
  /** Searched for, and still digging. */
  digging: boolean;
  finds: Find[];
  /** Sources that didn't answer. */
  errors: string[];
  sourceOn: Record<Exclude<SourceId, 'mine'>, boolean>;
  mine: Find[];
  openId: string | null;
  sel: Record<string, Selection>;
  crate: CrateItem[];
  crates: NamedCrate[];
  activeCrateId: string;
  previewItem: CrateItem | null;
  recordLoops: Record<string, LoopMarks>;
  loopKey?: string;
  playingId: string | null;
  lastPlayedId: string | null;
  /** Seconds into what's playing. */
  playhead: number;
  cue?: { at: number };
  stems: { engine: 'ready' | 'missing'; jobs: StemJob[] };
  exportOpen: boolean;
  /** Set when exporting a section or stems rather than the crate. */
  exportItems: CrateItem[] | null;
  exporting: { done: number; total: number; items: CrateItem[] } | null;
  folder: string | null;
  format: ExportFormat;
  credits: boolean;
  result: ExportResult | null;
  settingsOpen: boolean;
  freesoundKey: string;
  /** Inside the Live device. */
  live: boolean;
  liveWhere: 'session' | 'arrangement';
  toast: string | null;
}
