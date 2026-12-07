import { useState, type RefObject } from 'react';
import type { LoopMarks } from '../../model/types';

type Edge = 'in' | 'out';
export function RecordWaveform({ path, start, end, elapsed, marks, playing, head, onMark, onPlay, currentTime }: {
  path?: string; start: number; end: number; elapsed: number; marks?: LoopMarks; playing: boolean;
  head: RefObject<HTMLElement | null>; onMark: (edge: Edge, at: number) => void; onPlay: (at: number) => void; currentTime: () => number;
}) {
  const [hover, setHover] = useState<number>();
  const scale = (at: number) => Math.max(0, Math.min(1, (at - start) / (end - start)));
  const time = (at: number) => (at - start).toFixed(3) + 's';
  function edgeAt(at: number): Edge {
    if (!marks || at < marks.start) return 'in';
    if (marks.end === undefined) return 'out';
    return at - marks.start < Math.abs(marks.end - at) ? 'in' : 'out';
  }
  function atX(x: number, node: HTMLElement) {
    const rect = node.getBoundingClientRect();
    return start + Math.max(0, Math.min(1, (x - rect.left) / rect.width)) * (end - start);
  }
  const left = marks ? scale(marks.start) * 100 : 0;
  const right = marks?.end !== undefined ? scale(marks.end) * 100 : 100;
  const status = marks?.end !== undefined ? (playing ? 'Looping' : 'Loop') + ' · ' + (marks.end - marks.start).toFixed(3) + 's'
    : marks ? 'Click waveform to set OUT' : 'Click waveform to set IN';
  const marker = (edge: Edge, at: number) =>
    <button type="button" className="cd-wave-flag" data-wheel={edge} style={{ left: scale(at) * 100 + '%' }}
      aria-label={'Audition loop ' + edge} title={'Scroll to tune ' + edge.toUpperCase() + ' by 25 ms'}
      onClick={() => onPlay(edge === 'in' ? at : Math.max(marks?.start ?? start, at - .35))}>
      <span style={{ translate: -scale(at) * 100 + '% 0' }}>{edge.toUpperCase()} {time(at)}</span>
    </button>;
  return <div className="cd-record-wave">
    <div className="cd-wave-status" role="status">{path === '' ? 'Waveform unavailable' : status}</div>
    <div className="cd-wave-field">
      <button type="button" className="cd-wave-surface" data-wheel="cue" aria-label="Place loop marker on waveform"
        onPointerMove={e => setHover(atX(e.clientX, e.currentTarget))} onPointerLeave={() => setHover(undefined)}
        onClick={e => { const at = e.detail ? atX(e.clientX, e.currentTarget) : currentTime(); onMark(edgeAt(at), at); }}>
        <svg viewBox="0 0 640 50" preserveAspectRatio="none" aria-hidden="true">
          {path && <path d={path} />}
        </svg>
        {marks && <i className="cd-wave-selection" style={{ left: left + '%', right: (100 - right) + '%' }} />}
        {marks?.end !== undefined && path && <svg className="cd-wave-selected" viewBox="0 0 640 50" preserveAspectRatio="none"
          style={{ clipPath: 'inset(0 ' + (100 - right) + '% 0 ' + left + '%)' }} aria-hidden="true"><path d={path} /></svg>}
        <i ref={head} className="cd-wave-head" style={{ left: scale(start + elapsed) * 100 + '%' }} />
        {hover !== undefined && <i className="cd-wave-hover" style={{ left: scale(hover) * 100 + '%' }}>
          <span style={{ translate: -scale(hover) * 100 + '% 0' }}>{edgeAt(hover).toUpperCase()} {time(hover)}</span></i>}
      </button>
      {marks && marker('in', marks.start)}
      {marks?.end !== undefined && marker('out', marks.end)}
    </div>
  </div>;
}
