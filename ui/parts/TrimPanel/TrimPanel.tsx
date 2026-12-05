import { useState } from 'react';
import { Button, Select, Stack, Surface, Text } from '@satoramoto/zen';
import { sourceName, trackOf } from '../../model/fixtures';
import { clock, clockMs } from '../../model/store';
import type { Analysis, Find, Selection } from '../../model/types';
import { PlayIcon } from '../Icons/Icons';
import { TrimWave } from '../Wave/Wave';
import './TrimPanel.css';

const SURE = { high: 'confident', medium: 'likely', low: 'unsure' } as const;
const scaleName = (n: string) => (/^(Major|Natural|Harmonic|Melodic|Minor|Blues)/.test(n) ? n[0].toLowerCase() + n.slice(1) : n);

/** Key and scale, the notes in it, and the BPM, each with how sure it is. */
export function AnalysisView({ analysis }: { analysis?: Analysis }) {
  if (!analysis) return <Text role="caption" tone="muted">Key and BPM appear once the waveform has loaded.</Text>;
  const { key: k, tempo: t } = analysis;
  return (
    <Surface material="screen" radius="card" className="cd-analysis">
      <Text role="caption" tone="muted" className="cd-plabel">Key</Text>
      <div>
        <Stack direction="row" gap={2} align="center" wrap>
          <Text role="body" weight="strong">{k.tonic} {scaleName(k.scale)}</Text>
          <span className="cd-sure" data-sure={k.confidence}>{SURE[k.confidence]}</span>
          <Text role="caption" tone="muted">{[k.relative && `relative: ${k.relative}`, k.confidence !== 'high' && k.alt && `or ${k.alt}`].filter(Boolean).join(' · ')}</Text>
        </Stack>
        <Text role="caption" tone="muted">Notes: <span className="cd-mono">{k.notes.join(' ')}</span></Text>
      </div>
      <Text role="caption" tone="muted" className="cd-plabel">BPM</Text>
      <div>
        {!t ? (
          <Text role="body" weight="strong">No steady beat <Text role="caption" tone="muted" as="span">free time or very loose</Text></Text>
        ) : (
          <>
            <Stack direction="row" gap={2} align="center">
              <Text role="body" weight="strong" className="cd-mono">{t.bpm.toFixed(1)}</Text>
              <span className="cd-sure" data-sure={t.confidence}>{SURE[t.confidence]}</span>
            </Stack>
            <Text role="caption" tone="muted">Could also feel like {(t.bpm / 2).toFixed(1)} (half time) or {(t.bpm * 2).toFixed(1)} (double time)</Text>
          </>
        )}
      </div>
    </Surface>
  );
}

const NUDGES = [['«', -0.1], ['‹', -0.01], ['›', 0.01], ['»', 0.1]] as const;

/**
 * Trimming, like an MPC: the whole sound, start and end bars to drag or nudge, zoom for
 * precision, audition from the start or just the tail, then add or export the section.
 */
export function TrimPanel({ find, sel, playhead, playing, live, onSel, onSeek, onPlay, onStop, onTrack, onAdd, onAddWhole, wholeInCrate, onExport, onSeparate, onLive }: {
  find: Find;
  sel: Selection;
  playhead: number | null;
  playing: boolean;
  live?: boolean;
  onSel: (which: 'start' | 'end', t: number) => void;
  onSeek: (t: number) => void;
  onPlay: (mode: 'section' | 'end') => void;
  onStop: () => void;
  onTrack: (index: number) => void;
  onAdd: () => void;
  onAddWhole: () => void;
  wholeInCrate?: boolean;
  onExport: () => void;
  onSeparate: () => void;
  onLive: () => void;
}) {
  const d = trackOf(find).duration;
  const [view, setView] = useState<Selection>({ start: 0, end: d });
  const [viewFor, setViewFor] = useState(`${find.id}#${find.trackIndex}`);
  if (viewFor !== `${find.id}#${find.trackIndex}`) (setViewFor(`${find.id}#${find.trackIndex}`), setView({ start: 0, end: d }));
  const fit = (a: number, b: number) => {
    const span = Math.max(0.05, Math.min(d, b - a));
    const start = Math.max(0, Math.min(d - span, a));
    setView({ start, end: start + span });
  };
  const span = view.end - view.start, mid = (view.start + view.end) / 2;
  const zooms: [string, () => void, string?][] = [
    ['Whole clip', () => fit(0, d)],
    ['Selection', () => { const pad = (sel.end - sel.start) * 0.15 + 0.05; fit(sel.start - pad, sel.end + pad); }],
    ['Start', () => fit(sel.start - 1, sel.start + 1)],
    ['End', () => fit(sel.end - 1, sel.end + 1)],
    ['−', () => fit(mid - span, mid + span), 'Zoom out'],
    ['+', () => fit(mid - span / 4, mid + span / 4), 'Zoom in'],
  ];
  const point = (which: 'start' | 'end') => (
    <div className="cd-point">
      <Text role="caption" tone="muted" className="cd-plabel">{which === 'start' ? 'Start' : 'End'}</Text>
      <Surface as="span" material="screen" className="cd-readout"><Text role="body" weight="strong" className="cd-mono" data-point={which}>{clockMs(sel[which])}</Text></Surface>
      <span className="cd-nudges">
        {NUDGES.map(([sym, by]) => (
          <Button key={sym} size="icon" variant="quiet" icon={<span aria-hidden="true">{sym}</span>} title={`Move ${which} ${by > 0 ? '+' : ''}${by} s`} onPress={() => onSel(which, sel[which] + by)} />
        ))}
      </span>
      <Button variant="quiet" compact label="Set to playhead" onPress={() => onSel(which, playhead ?? (which === 'start' ? 0 : d))} />
    </div>
  );
  return (
    <Surface layer="raised" radius="card" className="cd-trim">
      <div className="cd-trimhead">
        <Text role="label" weight="strong">Grab a section</Text>
        <Text role="caption" tone="muted">Drag the start bar (tab at top) and end bar (tab at bottom). Click to listen from any spot. Space plays from the start bar.</Text>
        <Text role="caption" tone="muted" className="cd-srclink">{find.source === 'mine' ? find.fileName : `View on ${sourceName(find)} ↗`}</Text>
      </div>
      {find.tracks.length > 1 && (
        <Select label="Track" items={find.tracks.map((t) => `${t.title} (${clock(t.duration)})`)} index={find.trackIndex} onChange={onTrack} />
      )}
      <TrimWave seed={find.seed + find.trackIndex * 7} duration={d} view={view} sel={sel} playhead={playhead} onSeek={onSeek} onSel={onSel} onView={setView} />
      <div className="cd-viewbar">
        <Text role="caption" tone="muted" className="cd-mono">{clockMs(view.start)}</Text>
        <Stack direction="row" gap={1} align="center">
          <Text role="caption" tone="muted">Zoom</Text>
          {zooms.map(([label, go, title]) => <Button key={label} variant="quiet" compact label={label} title={title} onPress={go} />)}
        </Stack>
        <Text role="caption" tone="muted" className="cd-mono">{clockMs(view.end)}</Text>
      </div>
      <div className="cd-points">
        {point('start')}
        {point('end')}
        <div className="cd-point">
          <Text role="caption" tone="muted" className="cd-plabel">Length</Text>
          <Surface as="span" material="screen" className="cd-readout"><Text role="body" weight="strong" className="cd-mono">{clockMs(sel.end - sel.start)}</Text></Surface>
          <Text role="caption" tone="muted">Playhead <span className="cd-mono">{clockMs(playhead ?? 0)}</span></Text>
        </div>
      </div>
      <AnalysisView analysis={find.analysis} />
      <div className="cd-trimactions">
        <Button variant="secondary" icon={<PlayIcon />} label={playing ? 'Playing…' : 'Play from start'} onPress={() => onPlay('section')} />
        <Button variant="secondary" icon={<PlayIcon />} label="Play end" onPress={() => onPlay('end')} />
        <Button variant="secondary" label="Stop" onPress={onStop} />
        <span className="cd-push" />
        <Button variant="secondary" label="Separate stems" title="Split this section into vocals, drums, bass and the rest, with mix[flow]" onPress={onSeparate} />
        {live && <Button variant="secondary" label="Send to Live" onPress={onLive} />}
        <Button variant="secondary" label="Export section" onPress={onExport} />
        {find.source === 'mine' && <Button variant="secondary" label={wholeInCrate ? '✓ Whole file in crate' : 'Add whole file'} onPress={onAddWhole} />}
        <Button variant="primary" label="Add section to crate" onPress={onAdd} />
      </div>
    </Surface>
  );
}
