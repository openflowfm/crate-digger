import { Button, Surface, Text } from '@satoramoto/zen';
import { sourceName, trackOf } from '../../model/fixtures';
import { clock } from '../../model/store';
import type { Find } from '../../model/types';
import { PauseIcon, PlayIcon } from '../Icons/Icons';
import './PlayerBar.css';

/** The transport along the bottom: what you last played, and how far through it is. */
export function PlayerBar({ find, playing, playhead, onPlay }: { find: Find | null; playing: boolean; playhead: number; onPlay: () => void }) {
  if (!find) return <Surface as="footer" layer="raised" radius="card" className="cd-player"><Text role="caption" tone="muted">Press play on anything to hear it here.</Text></Surface>;
  const d = trackOf(find).duration;
  return (
    <Surface as="footer" layer="raised" radius="card" className="cd-player">
      <Button size="icon" variant="quiet" title={playing ? 'Pause' : 'Play'} icon={playing ? <PauseIcon /> : <PlayIcon />} onPress={onPlay} />
      <div className="cd-pinfo">
        <Text role="label" weight="strong" truncate>{find.tracks.length > 1 ? trackOf(find).title : find.title}</Text>
        <Text role="caption" tone="muted" truncate>{[find.source === 'mine' ? 'Your file' : sourceName(find), find.creator].filter(Boolean).join(' · ')}</Text>
      </div>
      <Text role="caption" tone="muted" className="cd-ptime">{clock(playhead)}</Text>
      <Surface material="well" radius="pill" className="cd-progress" role="progressbar" aria-valuemin={0} aria-valuemax={d} aria-valuenow={playhead}><div style={{ width: `${(playhead / d) * 100}%` }} /></Surface>
      <Text role="caption" tone="muted" className="cd-ptime">{clock(d)}</Text>
    </Surface>
  );
}
