import { useId, useState, type CSSProperties } from 'react';
import type { CrateItem, StemJob } from '../../model/types';
import { STEM_LABELS } from '../../model/fixtures';
import { sourceArtwork } from '../CrateMedia/media';
import { CheckIcon, PauseIcon, PlayIcon } from '../Icons/Icons';
import { pressing } from '../RecordBin/pressings';

const colors: Record<string, string> = {
  vocals: '#ffaaaf', drums: '#ffd195', bass: '#82e7cf', guitar: '#d8b2fa', piano: '#b4d9a1', other: '#9fb7fa',
};

type Branch = { name: string; keep?: boolean; quiet?: boolean };

/** Each filament travels out of the same groove and terminates at one named output. */
function Fiber({ index, count, lit, name, running, progress, muted }: {
  index: number; count: number; lit: boolean; name: string; running: boolean; progress: number; muted: boolean;
}) {
  const id = useId();
  const y = (index + 0.5) * 300 / count;
  const spread = (y - 150) / 150;
  const strands = [-2, -1, 0, 1, 2];
  const path = (strand: number) => `M 125 ${150 + strand} C 234 ${150 + strand * 8}, 253 ${150 - spread * 34 - strand * 14}, 330 ${150 + spread * 28 - strand * 2} S 459 ${y + strand * 12}, 600 ${y}`;
  return (
    <g className="cd-stem-fiber" data-lit={lit || undefined} data-muted={muted || undefined}>
      <defs><linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#f4dfc3" /><stop offset=".48" stopColor={colors[name] ?? '#bcbeeb'} />
        <stop offset="1" stopColor={colors[name] ?? '#bcbeeb'} />
      </linearGradient></defs>
      <path className="cd-stem-bloom" d={path(0)} stroke={colors[name]} vectorEffect="non-scaling-stroke" />
      {strands.map((strand) => {
        const d = path(strand);
        return <g key={strand}>
          <path className="cd-stem-trace" d={d} stroke={`url(#${id})`} vectorEffect="non-scaling-stroke" />
          {running && strand === 0 && <path d={d} stroke={colors[name]} strokeWidth="2" pathLength="1"
            strokeDasharray={`${progress} 1`} vectorEffect="non-scaling-stroke" />}
        </g>;
      })}
    </g>
  );
}

export function StemSplit({ item, state, branches, progress, playing, sourcePlaying, onSourcePlay, onKeep, onPlay }: {
  item?: CrateItem; state: StemJob['state'] | 'empty'; branches: Branch[]; progress: number;
  playing?: string | null; sourcePlaying?: boolean; onSourcePlay?: () => void;
  onKeep?: (stem: string, on: boolean) => void; onPlay?: (stem: string) => void;
}) {
  const [hot, setHot] = useState<string | null>(null);
  const [failedImage, setFailedImage] = useState<string>();
  const artwork = item && (sourceArtwork(item.find) || pressing(item.findId)?.cover);
  const auditionable = !!(onSourcePlay && item && (item.find?.audioAssetId || pressing(item.findId)));
  const hasOutput = state === 'done';
  const current = hot || playing;
  const disc = <>
    <span className="cd-stem-platter" aria-hidden="true">
      <span className="cd-stem-label">
        {artwork && artwork !== failedImage ? <img alt="" src={artwork} referrerPolicy="no-referrer" onError={() => setFailedImage(artwork)} />
          : <span>{item?.title.slice(0, 1) || '◎'}</span>}
      </span>
    </span>
    {auditionable && <span className="cd-stem-needle">{sourcePlaying ? <PauseIcon /> : <PlayIcon />}</span>}
  </>;
  return (
    <div className="cd-stem-split" data-state={state} style={{ '--branches': branches.length } as CSSProperties}>
      <div className="cd-stem-field">
        <svg className="cd-stem-fibers" viewBox="0 0 600 300" preserveAspectRatio="none" fill="none" aria-hidden="true">
          {branches.map((branch, index) => <Fiber key={branch.name} index={index} count={branches.length}
            name={branch.name} running={state === 'running'} progress={progress} lit={current === branch.name}
            muted={hasOutput && !branch.keep} />)}
        </svg>
        {auditionable ? <button type="button" className="cd-stem-record" data-spin={sourcePlaying || state === 'running' || undefined}
          aria-label={`${sourcePlaying ? 'Pause' : 'Play'} source record`} title={sourcePlaying ? 'Pause source' : 'Play source'}
          onClick={onSourcePlay}>{disc}</button> :
          <div className="cd-stem-record" data-spin={state === 'running' || undefined} aria-hidden="true">{disc}</div>}
      </div>
      <ul className="cd-stem-outputs" aria-label={hasOutput ? 'Separated stems' : 'Model outputs'}>
        {branches.map(({ name, keep, quiet }) => (
          <li key={name} data-off={hasOutput && !keep || undefined} data-listening={playing === name || undefined}
            style={{ '--strand': colors[name] ?? '#bcbeeb' } as CSSProperties}
            onMouseEnter={() => setHot(name)} onMouseLeave={() => setHot(null)}
            onFocus={() => setHot(name)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHot(null); }}>
            {hasOutput ? <>
              <button type="button" className="cd-stem-audition" aria-label={`${playing === name ? 'Pause' : 'Play'} ${name}`}
                aria-pressed={playing === name} onClick={() => onPlay?.(name)}>
                <span className="cd-stem-pin">{playing === name ? <PauseIcon /> : <PlayIcon />}</span>
                <span>{STEM_LABELS[name] ?? name}{quiet && <small>Almost silent</small>}</span>
              </button>
              <label className="cd-stem-keep" title={`Keep ${name}`}>
                <input type="checkbox" aria-label={`Keep ${name}`} checked={!!keep} onChange={(e) => onKeep?.(name, e.target.checked)} />
                <span aria-hidden="true"><CheckIcon /></span>
              </label>
            </> : <span className="cd-stem-forecast"><i />{STEM_LABELS[name] ?? name}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
