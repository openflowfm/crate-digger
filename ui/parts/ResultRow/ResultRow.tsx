import type { ReactNode } from 'react';
import { Surface, Text } from '@satoramoto/zen';
import { sourceName, trackOf } from '../../model/fixtures';
import { clock } from '../../model/store';
import type { Find } from '../../model/types';
import { CheckIcon, ChevronIcon, PlusIcon } from '../Icons/Icons';
import { PlayButton } from '../PlayButton/PlayButton';
import { LicenseTag } from '../LicenseTag/LicenseTag';
import { MiniWave } from '../Wave/Wave';
import './ResultRow.css';

/**
 * One result: play, the title with its license and where it's from, an overview of the whole
 * sound, its length and whether it's in the crate. Click it to open the trim panel below.
 */
export function ResultRow({ find, open, playing, progress, inCrate, wholeInCrate, onAddWhole, onOpen, onPlay, onSeek, children }: {
  find: Find;
  open?: boolean;
  playing?: boolean;
  /** 0–1 through what's playing. */
  progress?: number;
  inCrate?: boolean;
  wholeInCrate?: boolean;
  onAddWhole?: () => void;
  onOpen: () => void;
  onPlay: () => void;
  onSeek: (t: number) => void;
  /** The trim panel, when open. */
  children?: ReactNode;
}) {
  const t = trackOf(find);
  const meta = [find.source === 'mine' ? null : sourceName(find), find.creator, find.year, find.tracks.length > 1 ? `${find.tracks.length} tracks` : null].filter(Boolean).join(' · ');
  // An open row is a card lifted off the panel, with its trim panel inside.
  const Root = open ? Surface : 'div';
  return (
    <Root {...(open ? { layer: 'raised' as const, radius: 'card' as const } : {})} className="cd-row" data-open={open || undefined} data-playing={playing || undefined}>
      <div
        className="cd-rowmain"
        role="button"
        tabIndex={0}
        aria-expanded={!!open}
        aria-label={find.title}
        onClick={onOpen}
        onKeyDown={(e) => {
          if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onOpen();
          }
        }}
      >
        <PlayButton playing={playing} onPress={onPlay} />
        <div className="cd-rowinfo">
          <Text role="body" weight="strong" truncate>{find.title}</Text>
          <div className="cd-rowmeta">
            <LicenseTag license={find.license} />
            <Text role="caption" tone="muted" truncate>{meta || find.fileName}</Text>
          </div>
        </div>
        <MiniWave seed={find.seed} duration={t.duration} progress={progress} onSeek={onSeek} />
        <Text role="label" tone="muted" tabular className="cd-len">{clock(t.duration)}</Text>
        <span className="cd-incrate">
          {onAddWhole ? (
            <button
              type="button"
              className="cd-row-add"
              data-added={wholeInCrate || undefined}
              data-section={inCrate && !wholeInCrate || undefined}
              aria-label={`${wholeInCrate ? 'Remove whole sample from crate' : 'Add whole sample to crate'}: ${find.title}`}
              aria-description={inCrate && !wholeInCrate ? 'A section is already in the crate.' : undefined}
              title={wholeInCrate ? 'Remove whole sample from crate' : 'Add whole sample to crate'}
              onClick={(e) => { e.stopPropagation(); onAddWhole(); }}
            >
              {wholeInCrate ? <CheckIcon /> : <PlusIcon />}
            </button>
          ) : inCrate && <span className="cd-chip" role="img" aria-label="In crate" title="In crate"><CheckIcon /></span>}
        </span>
        <ChevronIcon open={open} tone="muted" />
      </div>
      {open && children}
    </Root>
  );
}
