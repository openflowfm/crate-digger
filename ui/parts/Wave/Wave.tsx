// The two waveforms: the small overview in a result row, and the trim panel's, with the
// selection, the start and end bars and the playhead. Drawn on a canvas in the theme's own
// colours (read from the contract variables, so a pack or mode change redraws them).
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react';
import { peaks } from '../../model/fixtures';
import type { Selection } from '../../model/types';
import './Wave.css';

function useCanvas(draw: (g: CanvasRenderingContext2D, w: number, h: number, css: (name: string) => string, dpr: number) => void, deps: unknown[]) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState(0);
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ro = new ResizeObserver(() => setSize((n) => n + 1));
    ro.observe(c);
    // A theme change restyles the scope above; redraw with its colours.
    const mo = new MutationObserver(() => setSize((n) => n + 1));
    for (let el: HTMLElement | null = c; el; el = el.parentElement) mo.observe(el, { attributes: true, attributeFilter: ['style', 'class', 'data-scheme'] });
    return () => (ro.disconnect(), mo.disconnect());
  }, []);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(c.clientWidth * dpr)), h = Math.max(1, Math.round(c.clientHeight * dpr));
    if (c.width !== w || c.height !== h) (c.width = w), (c.height = h);
    const style = getComputedStyle(c);
    const g = c.getContext('2d')!;
    g.clearRect(0, 0, w, h);
    draw(g, w, h, (name) => style.getPropertyValue(name).trim() || '#888', dpr);
  }, [size, ...deps]);
  return ref;
}

/** A result's overview: bars across the whole sound, filled as it plays. Click to play from a spot. */
export function MiniWave({ seed, duration, progress, onSeek }: { seed: number; duration: number; progress?: number; onSeek?: (t: number) => void }) {
  const ref = useCanvas(
    (g, w, h, css, dpr) => {
      const bars = 64, p = peaks(seed, bars, duration), slot = w / bars, bw = Math.max(dpr, slot * 0.6);
      const played = progress == null ? -1 : progress * bars;
      for (let i = 0; i < bars; i++) {
        const bh = Math.max(dpr, p[i] * (h - 2));
        g.fillStyle = i < played ? css('--action') : css('--text-4');
        g.fillRect(Math.round(i * slot), Math.round(h / 2 - bh / 2), Math.round(bw), Math.round(bh));
      }
    },
    [seed, duration, progress],
  );
  return (
    <canvas
      ref={ref}
      className="cd-mini"
      title="Click to play from here"
      onClick={(e) => {
        e.stopPropagation();
        const r = e.currentTarget.getBoundingClientRect();
        onSeek?.(((e.clientX - r.left) / r.width) * duration);
      }}
    />
  );
}

const GRAB_PX = 10;

/**
 * The trim waveform: the zoomed view of the sound, the selection between the start bar (tab
 * at the top) and the end bar (tab at the bottom), and the playhead. Drag a bar to move it;
 * click anywhere else to listen from there; scroll to zoom, sideways or Shift to move along.
 */
export function TrimWave({ seed, duration, view, sel, playhead, onSeek, onSel, onView }: {
  seed: number;
  duration: number;
  view: Selection;
  sel: Selection;
  playhead: number | null;
  onSeek: (t: number) => void;
  onSel: (which: 'start' | 'end', t: number) => void;
  onView: (v: Selection) => void;
}) {
  const N = 1600; // peaks across the whole sound
  const all = useRef<{ seed: number; data: Float32Array } | null>(null);
  if (!all.current || all.current.seed !== seed) all.current = { seed, data: peaks(seed, N, duration) };
  const drag = useRef<'start' | 'end' | null>(null);

  const ref = useCanvas(
    (g, w, h, css, dpr) => {
      const span = view.end - view.start;
      const x = (t: number) => ((t - view.start) / span) * w;
      const data = all.current!.data;
      g.fillStyle = css('--surface-1');
      g.fillRect(0, 0, w, h);
      const sx = x(sel.start), ex = x(sel.end);
      g.fillStyle = css('--selected');
      g.fillRect(sx, 0, ex - sx, h);
      const mid = h / 2, cols = Math.floor(w / dpr);
      for (let c = 0; c < cols; c++) {
        const t = view.start + (c / cols) * span;
        const v = data[Math.min(N - 1, Math.floor((t / duration) * N))] ?? 0;
        const bh = Math.max(dpr, v * (h - 8 * dpr));
        const inside = t >= sel.start && t <= sel.end;
        g.fillStyle = inside ? css('--action') : css('--text-4');
        g.fillRect(c * dpr, mid - bh / 2, Math.max(1, dpr * 0.8), bh);
      }
      const bar = (px: number, top: boolean) => {
        g.fillStyle = css('--action');
        g.fillRect(px - dpr, 0, 2 * dpr, h);
        const tw = 10 * dpr, th = 12 * dpr;
        g.fillRect(top ? px - dpr : px - tw + dpr, top ? 0 : h - th, tw, th);
      };
      if (sel.start >= view.start && sel.start <= view.end) bar(sx, true);
      if (sel.end >= view.start && sel.end <= view.end) bar(ex, false);
      if (playhead != null && playhead >= view.start && playhead <= view.end) {
        g.fillStyle = css('--text-1');
        g.fillRect(x(playhead) - dpr / 2, 0, dpr, h);
      }
    },
    [seed, duration, view.start, view.end, sel.start, sel.end, playhead],
  );

  const timeAt = (e: { clientX: number; currentTarget: HTMLCanvasElement }) => {
    const r = e.currentTarget.getBoundingClientRect();
    return view.start + ((e.clientX - r.left) / r.width) * (view.end - view.start);
  };
  const near = (e: PointerEvent<HTMLCanvasElement>): 'start' | 'end' | null => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (t: number) => r.left + ((t - view.start) / (view.end - view.start)) * r.width;
    if (Math.abs(e.clientX - px(sel.start)) <= GRAB_PX) return 'start';
    if (Math.abs(e.clientX - px(sel.end)) <= GRAB_PX) return 'end';
    return null;
  };
  const onWheel = (e: WheelEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const span = view.end - view.start;
    const sideways = e.shiftKey ? e.deltaY : e.deltaX;
    const fit = (a: number, b: number) => {
      const s = Math.max(0.05, Math.min(duration, b - a));
      const start = Math.max(0, Math.min(duration - s, a));
      onView({ start, end: start + s });
    };
    if (e.shiftKey || Math.abs(sideways) > Math.abs(e.deltaY)) return fit(view.start + (sideways / r.width) * span, view.end + (sideways / r.width) * span);
    const at = view.start + frac * span, next = span * Math.exp(e.deltaY * 0.0025);
    fit(at - frac * next, at - frac * next + next);
  };

  return (
    <canvas
      ref={ref}
      className="cd-trimwave"
      aria-label="Waveform. Drag the start and end bars; click to play from that point."
      onPointerDown={(e) => {
        drag.current = near(e);
        if (drag.current) e.currentTarget.setPointerCapture(e.pointerId);
        else onSeek(timeAt(e));
      }}
      onPointerMove={(e) => {
        if (drag.current) onSel(drag.current, timeAt(e));
        else e.currentTarget.style.cursor = near(e) ? 'ew-resize' : 'pointer';
      }}
      onPointerUp={() => (drag.current = null)}
      onWheel={onWheel}
    />
  );
}
