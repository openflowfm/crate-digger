import { Text } from '@satoramoto/zen';
import { sourceName, trackOf } from '../../model/fixtures';
import { clock } from '../../model/store';
import type { CrateItem, Find } from '../../model/types';
import { PlayIcon, PauseIcon } from '../Icons/Icons';
import './PlayerBar.css';

/** The transport shows the active preview and its position. */
export function PlayerBar({ find, item, playing, playhead, onPlay }: { find: Find | null; item?: CrateItem | null; playing: boolean; playhead: number; onPlay: () => void }) {
  if (!find) return null;
  const start = item?.start ?? 0;
  const d = (item?.end ?? trackOf(find).duration) - start;
  const time = Math.min(d, Math.max(0, playhead - start));
  return (
    <footer className="cd-player">
      <button type="button" className="cd-float-play" aria-label={playing ? 'Pause' : 'Play'} onClick={onPlay}>{playing ? <PauseIcon /> : <PlayIcon />}</button>
      <div className="cd-pinfo">
        <Text role="label" weight="strong" truncate>{item?.title ?? (find.tracks.length > 1 ? trackOf(find).title : find.title)}</Text>
        <Text role="caption" tone="muted" truncate>{[find.source === 'mine' ? 'Your file' : sourceName(find), find.creator].filter(Boolean).join(' · ')}</Text>
      </div>
      <Text role="caption" tone="muted" className="cd-ptime">{clock(time)}</Text>
      <div className="cd-progress" role="progressbar" aria-label="Preview progress" aria-valuemin={0} aria-valuemax={d} aria-valuenow={time}><div style={{ width: `${(d ? time / d : 0) * 100}%` }} /></div>
      <Text role="caption" tone="muted" className="cd-ptime">{clock(d)}</Text>
    </footer>
  );
}
