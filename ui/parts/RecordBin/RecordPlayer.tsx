import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useRecordEnvelope } from '../CrateMedia/recording';
import { RecordWaveform } from './RecordWaveform';
import type { LoopMarks } from '../../model/types';
import { clock } from '../../model/store';
import { PauseIcon, PlayIcon } from '../Icons/Icons';

type Edge = 'in' | 'out';
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const turn = 2 * Math.PI;

// Twelve o'clock is the start of the cut. Both tabs and the needle share this scale.
function groovePoint(fraction: number, radius: number) {
  return { x: 50 + radius * Math.sin(turn * fraction), y: 50 - radius * Math.cos(turn * fraction) };
}

export function RecordPlayer({ start, end, elapsed, playing, cover, levels, asset, source, marks, canLoop, onPlay, onMark, onClear, currentTime }: {
  start: number; end: number; elapsed: number; playing: boolean; cover?: string; levels?: number[]; asset?: string; source?: string;
  marks?: LoopMarks; canLoop: boolean; onPlay: (at?: number) => void;
  onMark: (edge: Edge, at: number) => void; onClear: () => void; currentTime: () => number;
}) {
  const disc = useRef<HTMLDivElement>(null);
  const waveHead = useRef<HTMLElement>(null);
  const path = useRecordEnvelope(canLoop ? asset : undefined, canLoop ? source : undefined, start, end);
  const needle = useRef<SVGGElement>(null);
  const [tuning, setTuning] = useState<Edge | null>(null);
  const duration = Math.max(end - start, .001);
  const fraction = (at: number) => clamp((at - start) / duration);
  const readClock = useEffectEvent(currentTime);

  useEffect(() => {
    if (!playing) return;
    const platter = needle.current?.closest('.cd-platter');
    let frame = 0, previous = -1, litUntil = 0;
    const draw = (now: number) => {
      const at = readClock();
      if (waveHead.current) waveHead.current.style.left = 100 * clamp((at - start) / duration) + '%';
      needle.current?.setAttribute('transform', 'rotate(' + 360 * clamp((at - start) / duration) + ' 50 50)');
      if (marks?.end !== undefined && at < previous) litUntil = now + 140;
      platter?.toggleAttribute('data-loop-hit', now < litUntil);
      previous = at;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); platter?.removeAttribute('data-loop-hit'); };
  }, [playing, start, duration, marks]);

  const nudge = useEffectEvent((part: string, direction: number) => {
    if (part === 'cue') onPlay(Math.max(start, Math.min(end, currentTime() + direction * .25)));
    if (part === 'in' || part === 'out') {
      const at = part === 'in' ? marks?.start ?? currentTime() : marks?.end ?? (playing ? currentTime() : end);
      onMark(part, at + direction * .025);
    }
  });

  useEffect(() => {
    const node = disc.current;
    if (!node) return;
    let carry = 0, last = 0, target = '';
    // Keep the wheel on the chosen tab as that tab moves out from under the mouse.
    let anchor: { x: number; y: number; edge: Edge } | undefined;
    const release = () => { anchor = undefined; setTuning(null); };
    const moved = (e: PointerEvent) => {
      if (anchor && Math.hypot(e.clientX - anchor.x, e.clientY - anchor.y) > 6) release();
    };
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.shiftKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const control = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-wheel]') : null;
      const part = anchor?.edge ?? control?.dataset.wheel;
      if (!part || (!anchor && control?.matches(':disabled'))) return;
      event.preventDefault();
      event.stopPropagation();
      const first = target !== part || event.timeStamp - last > 160;
      if (first || Math.sign(carry) !== Math.sign(event.deltaY)) carry = 0;
      last = event.timeStamp;
      target = part;
      carry += Math.sign(event.deltaY) * Math.min(48, Math.abs(event.deltaY) * (event.deltaMode ? 16 : 1));
      if (!first && Math.abs(carry) < 24) return;
      if (part === 'in' || part === 'out') {
        anchor ??= { x: event.clientX, y: event.clientY, edge: part };
        setTuning(part);
      }
      nudge(part, Math.sign(carry));
      carry = 0;
    };
    node.addEventListener('wheel', wheel, { passive: false });
    node.addEventListener('pointermove', moved);
    node.addEventListener('pointerleave', release);
    node.addEventListener('pointerdown', release);
    return () => {
      node.removeEventListener('wheel', wheel);
      node.removeEventListener('pointermove', moved);
      node.removeEventListener('pointerleave', release);
      node.removeEventListener('pointerdown', release);
    };
  }, []);

  const inPos = marks ? fraction(marks.start) : .88;
  const outPos = marks?.end !== undefined ? fraction(marks.end) : .12;
  const tab = (edge: Edge, pos: number, radius: number, at?: number) => {
    const { x, y } = groovePoint(pos, radius);
    return <button type="button" className="cd-cue-tab" data-wheel={edge} data-tuning={tuning === edge || undefined}
      data-marked={at !== undefined || undefined} aria-label={'Set loop ' + edge}
      title={'Mark loop ' + edge + ' at the needle · Scroll to adjust by 25 ms'}
      style={{ left: x + '%', top: y + '%' }} onClick={() => { const at = currentTime(); onMark(edge, edge === 'out' && !playing && at <= start ? end : at); }}>
      <span>{edge.toUpperCase()}</span>{at !== undefined && <small>{(at - start).toFixed(3)}s</small>}
    </button>;
  };
  const progress = clamp(elapsed / duration);
  return <div ref={disc} className="cd-record-instrument">
    <div className="cd-platter" data-playing={playing || undefined}>
      <div className="cd-grooves" aria-hidden="true" />
      <svg className="cd-groove-map" viewBox="0 0 100 100" aria-hidden="true">
        <circle className="cd-groove-rail" cx="50" cy="50" r="36" />
        {levels?.map((v, i) => <path key={i} className="cd-groove-ridge" transform={'rotate(' + i / levels.length * 360 + ' 50 50)'}
          d={'M50 15v' + (1 + v * .041)} />)}
        {marks?.end !== undefined && <circle className="cd-loop-arc" cx="50" cy="50" r="36" pathLength="1"
          transform={'rotate(' + (inPos * 360 - 90) + ' 50 50)'} strokeDasharray={(outPos - inPos) + ' 1'} />}
        {canLoop && ([['in', inPos, 30], ['out', outPos, 42]] as const).map(([edge, pos, radius]) =>
          <g key={edge} className={'cd-groove-pin cd-pin-' + edge} transform={'rotate(' + pos * 360 + ' 50 50)'}>
            <path d={'M50 14V' + (50 - radius)} /><circle cx="50" cy="14" r=".7" />
          </g>)}
        <g ref={needle} className="cd-groove-needle" transform={'rotate(' + progress * 360 + ' 50 50)'}>
          <path d="M50 28V14" /><circle cx="50" cy="14" r="1.05" />
        </g>
        <circle className="cd-groove-hit" cx="50" cy="50" r="34" data-wheel="cue" onClick={event => {
          const rect = event.currentTarget.ownerSVGElement!.getBoundingClientRect();
          const angle = Math.atan2(event.clientX - rect.left - rect.width / 2, rect.top + rect.height / 2 - event.clientY);
          onPlay(start + (angle / turn + 1) % 1 * duration);
        }}><title>Click a groove to cue · Scroll to listen</title></circle>
      </svg>
      <input className="cd-groove-slider" type="range" aria-label="Cue preview" min={0} max={duration}
        step={.025} value={elapsed} onChange={e => onPlay(start + Number(e.target.value))} />
      <button type="button" className="cd-spindle" aria-label={playing ? 'Pause preview' : 'Play preview'} onClick={() => onPlay()}>
        {cover && <img alt="" draggable={false} src={cover} referrerPolicy="no-referrer" />}
        {playing ? <PauseIcon /> : <PlayIcon />}<small>{clock(elapsed)}</small>
      </button>
      {canLoop && tab('in', inPos, 30, marks?.start)}
      {canLoop && tab('out', outPos, 42, marks?.end)}
      {marks && <button type="button" className="cd-release-loop" aria-label="Clear loop markers" title="Clear loop markers" onClick={onClear}>×</button>}
    </div>
    {canLoop && <RecordWaveform path={path} start={start} end={end} elapsed={elapsed} marks={marks} playing={playing}
      head={waveHead} onMark={onMark} onPlay={onPlay} currentTime={currentTime} />}
  </div>;
}
