import { useState } from 'react';
import type { Action } from '../../model/store';
import type { AppState, CrateItem, StemJob } from '../../model/types';
import { StemsIcon } from '../Icons/Icons';
import { StemJobCard, type JobControls } from './Stems';

export function useRecordSplit(state: AppState, dispatch: (action: Action) => void, controls: (job: StemJob) => JobControls,
  playing: { job: string; stem: string } | null, playSource: (item: CrateItem, at?: number, withLoop?: boolean) => void) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const findJob = (item: CrateItem) => state.stems.jobs.find(job => job.item.key === item.key);
  function button(item: CrateItem) {
    if (item.stem) return null;
    const job = findJob(item);
    const open = !!job && openKey === item.key;
    let title = 'Split stems';
    if (open) title = 'Close stems';
    else if (job?.state === 'done') title = `${job.stems.length} stems`;
    else if (job?.state === 'running') title = `Splitting · ${Math.round(job.done * 100)}%`;
    return <button type="button" className="cd-split-key" aria-expanded={open} title={title}
      onClick={() => {
        if (!job) dispatch({ type: 'stem-queue', items: [item] });
        setOpenKey(open ? null : item.key);
      }}><StemsIcon />{title}</button>;
  }
  function stage(item: CrateItem) {
    if (item.key !== openKey) return null;
    const job = findJob(item);
    if (!job) return null;
    return <div className="cd-stems cd-stems-inline">
      <StemJobCard inline key={job.key} job={job} live={state.live} engineOk={state.stems.engine === 'ready'}
        playing={playing?.job === job.key ? playing.stem : null}
        sourcePlaying={!!state.playingId && state.previewItem?.key === item.key} onSourcePlay={() => playSource(item)} {...controls(job)} />
    </div>;
  }
  return { button, stage, playSource };
}
