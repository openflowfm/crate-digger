import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Find, LoopMarks } from '../../model/types';
import { RecordPlayer } from './RecordPlayer';
import { pressing } from './pressings';
import './RecordBin.css';

type Sleeve = { key: string; title: string; detail: string; color: number; findId: string; start: number; end: number; artwork?: string; stem?: string; find?: Find };
const colors = ['#e87b50', '#749ab6', '#a4bc70', '#d1a283', '#c9a8ce'];

export function Jacket({ sleeve }: { sleeve: Pick<Sleeve, 'title' | 'color' | 'findId' | 'artwork'> }) {
  const [broken, setBroken] = useState<string>();
  const cover = sleeve.artwork && broken !== sleeve.artwork ? sleeve.artwork : pressing(sleeve.findId)?.cover;
  return cover && cover !== broken ? <img draggable={false} alt="" referrerPolicy="no-referrer" src={cover} onError={() => setBroken(cover)} /> : (
    <span className="cd-jacket-print" style={{ backgroundColor: colors[sleeve.color % colors.length] }}>
      <strong>{sleeve.title}</strong>
    </span>
  );
}

export function RecordBin<T extends Sleeve>({ records, label, playingKey, previewKey, playhead, onPlay, actions, stageContent, onChangeStack, loops, readTime, onMark, onClear }: {
  records: T[]; label: string; playingKey?: string; previewKey?: string; playhead: number;
  loops: Record<string, LoopMarks>; readTime: () => number | undefined;
  onMark: (record: T, edge: 'in' | 'out', at: number) => void; onClear: (record: T) => void;
  onChangeStack?: (step: number) => void;
  onPlay: (record: T, at?: number) => void; actions?: (record: T) => ReactNode; stageContent?: (record: T) => ReactNode;
}) {
  const [position, setPosition] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const positionRef = useRef(0);
  const drag = useRef<{ x: number; y: number; step: number; axis?: 'x' | 'y' } | null>(null);
  const swiped = useRef(false);
  const index = Math.min(position, records.length - 1);
  const record = records[index];
  function flip(step: number) {
    if (records.length < 2) return;
    const current = Math.min(positionRef.current, records.length - 1);
    const next = ((current + step) % records.length + records.length) % records.length;
    if (current === next) return;
    positionRef.current = next;
    setPosition(next);
    if (playingKey && records.some(item => item.key === playingKey)) onPlay(records[next], records[next].start);
  }
  const wheelFlip = useEffectEvent(flip);
  const canFlip = records.length > 1;
  useEffect(() => {
    const node = stage.current;
    if (!node || !canFlip) return;
    let carry = 0;
    let last = 0;
    function wheel(event: WheelEvent) {
      if (event.target instanceof Element && event.target.closest('select, input, [data-wheel]')) return;
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;
      event.preventDefault();
      const dy = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1);
      if (event.timeStamp - last > 150 || Math.sign(dy) !== Math.sign(carry)) carry = 0;
      last = event.timeStamp;
      carry += Math.sign(dy) * Math.min(Math.abs(dy), 52);
      if (Math.abs(carry) >= 48) { wheelFlip(Math.sign(carry)); carry %= 48; }
    }
    node.addEventListener('wheel', wheel, { passive: false });
    return () => node.removeEventListener('wheel', wheel);
  }, [canFlip]);
  if (!record) return null;
  const playing = playingKey === record.key;
  const duration = record.end - record.start;
  const elapsed = previewKey === record.key ? Math.max(0, Math.min(duration, playhead - record.start)) : 0;
  const media = pressing(record.findId);
  const levels = media?.levels;
  const trackDuration = record.find?.tracks[record.find.trackIndex]?.duration;
  const cutLevels = levels && trackDuration ? levels.slice(Math.floor(levels.length * record.start / trackDuration), Math.ceil(levels.length * record.end / trackDuration)) : levels;
  const cover = record.artwork ?? media?.cover;
  const content = stageContent?.(record);
  return (
    <section data-alternate-stage={!!content || undefined} className="cd-record-bin" aria-label={label} style={{ '--sleeve-light': colors[record.color % colors.length] } as CSSProperties}
      onKeyDown={(event) => {
        if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
        if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
        event.preventDefault();
        flip(event.key === 'ArrowDown' ? 1 : -1);
      }}>
      {content && cover && <img className="cd-split-echo" aria-hidden="true" draggable={false} alt="" referrerPolicy="no-referrer" src={cover} />}
      <div ref={stage} className="cd-listening-stage">
        {!content && cover && <img className="cd-cover-echo" aria-hidden="true" draggable={false} alt="" referrerPolicy="no-referrer" src={cover} />}
        {content || <>{records.slice(1, 4).map((_, i) => {
          const depth = i + 1;
          const behind = records[(index + depth) % records.length];
          return <div className="cd-back-sleeve" key={depth} aria-hidden="true"
            style={{ '--depth': depth, zIndex: 4 - depth } as CSSProperties}><Jacket sleeve={behind} /></div>;
        })}
        <button type="button" className="cd-jacket" data-playing={playing || undefined}
          title="Click to audition · Scroll or drag vertically to flip"
          aria-label={`${playing ? 'Pause' : 'Audition'} ${record.title}`}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return;
            swiped.current = false;
            drag.current = { x: event.clientX, y: event.clientY, step: 0 };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            const gesture = drag.current;
            if (!gesture) return;
            const distance = gesture.y - event.clientY;
            const dx = event.clientX - gesture.x;
            if (!gesture.axis && Math.max(Math.abs(dx), Math.abs(distance)) > 7) {
              gesture.axis = onChangeStack && Math.abs(dx) > Math.abs(distance) ? 'x' : 'y';
              swiped.current = true;
            }
            if (gesture.axis !== 'y' || records.length < 2) return;
            const step = Math.trunc(distance / 38);
            if (step !== gesture.step) { flip(step - gesture.step); gesture.step = step; }
          }}
          onPointerCancel={() => { drag.current = null; swiped.current = true; }}
          onPointerUp={event => {
            const gesture = drag.current;
            drag.current = null;
            if (gesture?.axis === 'x' && Math.abs(event.clientX - gesture.x) >= 40) onChangeStack?.(event.clientX < gesture.x ? 1 : -1);
          }}
          onClick={(event) => { if (!swiped.current || event.detail === 0) onPlay(record); swiped.current = false; }}>
          <span className="cd-jacket-face" key={record.key}><Jacket sleeve={record} /></span>
        </button>
        <RecordPlayer key={record.key} start={record.start} end={record.end} playing={playing} elapsed={elapsed} cover={cover}
          asset={record.find?.audioAssetId} source={media?.audio} levels={cutLevels} marks={loops[record.key]} canLoop={!record.stem && !!(media || record.find?.audioAssetId)}
          onPlay={at => onPlay(record, at)} onMark={(edge, at) => onMark(record, edge, at)} onClear={() => onClear(record)}
          currentTime={() => previewKey === record.key ? (playing ? readTime() ?? playhead : playhead) : record.start} /></>}
      </div>
      <div className="cd-deck-strip">
        <div className="cd-trackline" aria-live="polite">
          <div><h2>{record.title}</h2><span>{record.detail}</span></div>
          <div className="cd-bin-index">{canFlip && <button type="button" aria-label="Previous sleeve" title="Previous sleeve (↑)" onClick={() => flip(-1)}>↑</button>}
          <small>{String(index + 1).padStart(2, '0')} / {String(records.length).padStart(2, '0')}</small>
          {canFlip && <button type="button" aria-label="Next sleeve" title="Next sleeve (↓)" onClick={() => flip(1)}>↓</button>}</div>
        </div>
        {actions && <div className="cd-deck-collect">{actions(record)}</div>}
      </div>
    </section>
  );
}
