import { useState } from 'react';
import { STEM_MODELS } from '../../model/fixtures';
import { clock, stemItems } from '../../model/store';
import type { CrateItem, StemJob } from '../../model/types';
import { CloseIcon, PlusIcon } from '../Icons/Icons';
import { StemSplit } from './StemSplit';
import './Stems.css';

const where = (item: CrateItem) => item.whole ? clock(item.end - item.start) : `${clock(item.start)}–${clock(item.end)}`;

function FromCrate({ crate, jobs, onQueue, onAddFiles }: {
  crate: CrateItem[]; jobs: StemJob[]; onQueue: (items: CrateItem[]) => void; onAddFiles: () => void;
}) {
  const waiting = crate.filter((item) => !item.stem && !jobs.some((job) => job.item.key === item.key));
  return (
    <section className="cd-stem-sources" aria-label="From your crate">
      <div className="cd-stem-sourcehead">
        <h2>From your crate</h2>
        <button type="button" onClick={onAddFiles}><PlusIcon />Add your own files…</button>
        {waiting.length > 1 && <button type="button" onClick={() => onQueue(waiting)}>Add all {waiting.length}</button>}
      </div>
      {waiting.length > 0 && <ul>{waiting.map(item => <li key={item.key}>
        <button type="button" aria-label={`Load ${item.title}`} onClick={() => onQueue([item])}>
          <span>{item.title}</span><small>{where(item)}</small><PlusIcon />
        </button>
      </li>)}</ul>}
    </section>
  );
}

export interface JobControls {
  onModel: (model: string) => void;
  onRun: () => void;
  onCancel: () => void;
  onRemove: () => void;
  onKeep: (stem: string, on: boolean) => void;
  onPlay: (stem: string) => void;
  onExport: () => void;
  onCrate: () => void;
  onLive: () => void;
}

export function StemJobCard({ job, engineOk, live, playing, sourcePlaying, onSourcePlay, inline = false,
  onModel, onRun, onCancel, onRemove, onKeep, onPlay, onExport, onCrate, onLive }: JobControls & {
  job: StemJob; engineOk: boolean; live?: boolean; playing?: string | null; sourcePlaying?: boolean; onSourcePlay?: () => void; inline?: boolean;
}) {
  const item = job.item;
  const model = STEM_MODELS.find((m) => m.id === job.model) ?? STEM_MODELS[0];
  const kept = stemItems(job).length;
  const branches = job.state === 'done' ? job.stems : model.stems.map(name => ({ name }));
  return (
    <section className="cd-stem-session" aria-label={inline ? `Stems for ${item.title}` : item.title}>
      {!inline && <div className="cd-stem-heading">
        <div><h1>{item.title}</h1><p>{[item.find?.creator, where(item)].filter(Boolean).join(' · ')}</p></div>
        <button className="cd-stem-remove" type="button" title="Remove" aria-label="Remove" onClick={onRemove}><CloseIcon /></button>
      </div>}
      {inline && !engineOk && <p className="cd-stem-notice" role="note">Install mix[flow] to separate stems.</p>}
      <StemSplit item={item} state={job.state} branches={branches} progress={job.done} playing={playing}
        sourcePlaying={sourcePlaying} onSourcePlay={onSourcePlay} onKeep={onKeep} onPlay={onPlay} />
      <div className="cd-stem-desk">
        {job.state === 'ready' && <>
          <label className="cd-stem-model">Model
            <select value={model.id} onChange={(e) => onModel(e.target.value)}>{STEM_MODELS.map((option) =>
              <option key={option.id} value={option.id}>{option.label}</option>)}</select>
          </label>
          <button type="button" className="cd-stem-primary" disabled={!engineOk} onClick={onRun}>Separate</button>
        </>}
        {job.state === 'running' && <>
          <p role="status">{job.stage} · {Math.round(job.done * 100)}%</p>
          <button type="button" onClick={onCancel}>Cancel</button>
        </>}
        {job.state === 'failed' && <p role="alert">{job.says || 'Separation could not finish.'}</p>}
        {job.state === 'done' && <>
          <p>Separated with {model.label}</p>
          <div className="cd-stem-actions">
            {live && <button type="button" disabled={!kept} onClick={onLive}>Send {kept} to Live</button>}
            <button type="button" disabled={!kept} onClick={onCrate}>Add {kept} to crate</button>
            <button type="button" className="cd-stem-primary" disabled={!kept} onClick={onExport}>Export {kept} stem{kept === 1 ? '' : 's'}</button>
          </div>
        </>}
      </div>
    </section>
  );
}

export function StemsScreen({ engineOk, crate, jobs, hasResults, live, playing, sourcePlayingKey, onSourcePlay,
  onBack, onQueue, onAddFiles, onRunAll, onExportAll, job }: {
  engineOk: boolean; crate: CrateItem[]; jobs: StemJob[]; hasResults: boolean; live?: boolean;
  playing?: { job: string; stem: string } | null;
  sourcePlayingKey?: string;
  onSourcePlay?: (item: CrateItem) => void;
  onBack: () => void;
  onQueue: (items: CrateItem[]) => void;
  onAddFiles: () => void;
  onRunAll: () => void;
  onExportAll: () => void;
  job: (j: StemJob) => JobControls;
}) {
  const [focused, setFocused] = useState<string>();
  const current = jobs.find(j => j.item.key === focused) ?? jobs[0];
  const ready = jobs.filter(j => j.state === 'ready').length;
  const kept = jobs.filter(j => j.state === 'done').reduce((n, j) => n + stemItems(j).length, 0);
  const queue = (items: CrateItem[]) => {
    setFocused(items[0]?.key);
    onQueue(items);
  };
  return (
    <main className="cd-stems" aria-label="Stem separation">
      {hasResults && <button type="button" className="cd-stem-back" aria-label="Back to results" title="Back to results" onClick={onBack}>←</button>}
      {!engineOk && <p className="cd-stem-notice" role="note">Install mix[flow] to separate stems on this Mac.</p>}
      {current ? <StemJobCard key={current.key} job={current} engineOk={engineOk} live={live}
        playing={playing?.job === current.key ? playing.stem : null}
        sourcePlaying={sourcePlayingKey === current.item.key} onSourcePlay={onSourcePlay && (() => onSourcePlay(current.item))} {...job(current)} /> :
        <section className="cd-stem-session" aria-label="Choose a source">
          <div className="cd-stem-heading"><h1>Pick a record.</h1></div>
          <StemSplit state="empty" branches={STEM_MODELS[0].stems.map(name => ({ name }))} progress={0} />
        </section>}
      {jobs.length > 1 && <section className="cd-stem-queue" aria-label="Separation queue">
        <div className="cd-stem-sourcehead"><h2>Queue</h2>
          {ready > 0 && <button type="button" disabled={!engineOk} onClick={onRunAll}>{ready === 1 ? 'Separate remaining cut' : `Separate all ${ready}`}</button>}
          {kept > 0 && <button type="button" onClick={onExportAll}>Export all {kept} stems</button>}
        </div>
        <ul>{jobs.map(entry => <li key={entry.key}>
          <button type="button" aria-pressed={entry === current} onClick={() => setFocused(entry.item.key)}>
            <span>{entry.item.title}</span><small>{entry.state === 'running' ? `${Math.round(entry.done * 100)}%` :
              entry.state === 'done' ? `${entry.stems.length} stems` : entry.state === 'ready' ? 'Ready' : 'Failed'}</small>
          </button>
        </li>)}</ul>
      </section>}
      <FromCrate crate={crate} jobs={jobs} onQueue={queue} onAddFiles={onAddFiles} />
    </main>
  );
}
