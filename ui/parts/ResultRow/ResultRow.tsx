import type { ReactNode } from 'react';
import { Button, Text } from '@satoramoto/zen';
import { sourceName, trackOf } from '../../model/fixtures';
import { clock } from '../../model/store';
import type { Find } from '../../model/types';
import { ChevronIcon, PauseIcon, PlayIcon } from '../Icons/Icons';
import { LicenseTag } from '../LicenseTag/LicenseTag';
import { MiniWave } from '../Wave/Wave';
import './ResultRow.css';

/**
 * One result: play, the title with its license and where it's from, an overview of the whole
 * sound, its length and whether it's in the crate. Click it to open the trim panel below.
 */
export function ResultRow({ find, open, playing, progress, inCrate, onOpen, onPlay, onSeek, children }: {
  find: Find;
  open?: boolean;
  playing?: boolean;
  /** 0–1 through what's playing. */
  progress?: number;
  inCrate?: boolean;
  onOpen: () => void;
  onPlay: () => void;
  onSeek: (t: number) => void;
  /** The trim panel, when open. */
  children?: ReactNode;
}) {
  const t = trackOf(find);
  const meta = [find.source === 'mine' ? null : sourceName(find), find.creator, find.year, find.tracks.length > 1 ? `${find.tracks.length} tracks` : null].filter(Boolean).join(' · ');
  return (
    <div className="cd-row" data-open={open || undefined}>
      <div
        className="cd-rowmain"
        role="button"
        tabIndex={0}
        aria-expanded={!!open}
        aria-label={find.title}
        onClick={onOpen}
        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), onOpen())}
      >
        <span onClick={(e) => e.stopPropagation()}>
          <Button size="icon" variant="quiet" title={playing ? 'Pause' : 'Play'} icon={playing ? <PauseIcon /> : <PlayIcon />} onPress={onPlay} />
        </span>
        <div className="cd-rowinfo">
          <Text role="body" weight="strong" truncate>{find.title}</Text>
          <div className="cd-rowmeta">
            <LicenseTag license={find.license} />
            <Text role="caption" tone="muted" truncate>{meta || find.fileName}</Text>
          </div>
        </div>
        <MiniWave seed={find.seed} duration={t.duration} progress={progress} onSeek={onSeek} />
        <Text role="label" tone="muted" tabular className="cd-len">{clock(t.duration)}</Text>
        <Text role="caption" tone="accent" className="cd-incrate">{inCrate ? '✓ In crate' : ''}</Text>
        <ChevronIcon open={open} tone="muted" />
      </div>
      {open && children}
    </div>
  );
}
