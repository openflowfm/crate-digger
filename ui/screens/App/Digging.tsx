import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react';

import { searchCatalogue } from '../../model/search';
import { CATALOGUE, crateItem } from '../../model/fixtures';
import { activeCrate, allCrates, clock, crateFind, type Action } from '../../model/store';
import type { AppState, CrateItem, LoopMarks } from '../../model/types';
import type { useRecordSplit } from '../../parts/Stems/useRecordSplit';
import { Crate } from '../../parts/Crate/Crate';
import { CheckIcon, CloseIcon, ListIcon, MoreIcon, PauseIcon, PlusIcon, SearchIcon, SleevesIcon } from '../../parts/Icons/Icons';
import { SearchBar } from '../../parts/SearchBar/SearchBar';
import { Jacket, RecordBin } from '../../parts/RecordBin/RecordBin';
import { WavHandle, useCutWav } from '../../parts/CrateMedia/WavHandle';
import { ImportRecording } from '../../parts/CrateMedia/ImportRecording';
import { sourceArtwork } from '../../parts/CrateMedia/media';
import { pressing } from '../../parts/RecordBin/pressings';
import './Digging.css';

type Dispatch = (action: Action) => void;

const arrivals = CATALOGUE.filter((find) => ['fixture:side-door', 'fixture:corner-dust', 'fixture:room-tone', 'ov:dusty-rhodes-loop', 'ov:piano-stab-dm'].includes(find.id))
  .sort((a, b) => Number(b.id.startsWith('fixture:')) - Number(a.id.startsWith('fixture:')))
  .map((find, color) => {
    const sample = crateItem(find, undefined, true);
    return { ...sample, sample, color, detail: [find.creator, 'Demo pressing'].join(' · ') };
  });

export function CrateTarget({ s, d }: { s: AppState; d: Dispatch }) {
  return (
    <label className="cd-crate-target">
      <span>Save to</span>
      <select aria-label="Save to crate" value={activeCrate(s).id} onChange={(e) => d({ type: 'select-crate', id: e.target.value })}>
        {allCrates(s).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
}

function markedCut(item: CrateItem, marks?: LoopMarks) {
  if (marks?.end === undefined || !item.find) return item;
  return crateItem(item.find, { start: marks.start, end: marks.end });
}

type DeckProps = { onMark: (item: CrateItem, edge: 'in' | 'out', at: number) => void; readTime: () => number | undefined; s: AppState; d: Dispatch; split: ReturnType<typeof useRecordSplit> };

export function DigHome({ s, d, split, readTime, onMark }: DeckProps) {
  const crate = activeCrate(s);
  const [draft, setDraft] = useState(s.query);
  const matches = searchCatalogue(draft, !!s.freesoundKey);
  const featured = draft.trim()
    ? matches.flatMap(find => arrivals.filter(record => record.findId === find.id))
    : arrivals;
  function changeDraft(value: string) {
    setDraft(value);
    if (s.playingId) d({ type: 'stop' });
  }
  return (
    <main className="cd-dig-home" aria-label="Listening room">
      <SearchBar big value={draft} matches={matches} onInput={changeDraft} onDig={query => d({ type: 'dig', query })}
        onAddFiles={() => d({ type: 'add-files' })} />
      {!featured.length && <div className="cd-search-rest" role="status">{matches.length ? 'Press Return to explore these finds.' : 'No matching records. Try another sound.'}</div>}
      <RecordBin key={featured.map(item => item.key).join('|')} records={featured} label="Listening deck"
        playingKey={s.playingId ? s.previewItem?.key : undefined} previewKey={s.previewItem?.key} playhead={s.playhead}
        loops={s.recordLoops} readTime={readTime}
        onMark={(item, edge, at) => onMark(item.sample, edge, at)}
        onClear={item => d({ type: 'clear-loop', key: item.key })}
        stageContent={item => split.stage(item.sample)}
        onPlay={(item, at) => split.playSource(item.sample, at, true)}
        actions={(item) => {
          const cut = markedCut(item.sample, s.recordLoops[item.key]);
          const saved = crate.items.some((entry) => entry.key === cut.key);
          return <>
            {split.button(item.sample)}
            <CrateTarget s={s} d={d} />
            <button type="button" className="cd-keep-cut" disabled={saved} onClick={() => d({ type: 'add-to-crate', item: cut })}>{saved ? <CheckIcon /> : <PlusIcon />}{saved ? 'Saved' : cut.key !== item.key ? 'Keep loop' : 'Keep sample'}</button>
          </>;
        }} />
    </main>
  );
}

export function CratePanel({ s, d, library = false }: { s: AppState; d: Dispatch; library?: boolean }) {
  const crate = activeCrate(s);
  return (
    <Crate
      controlsOnly={library}
      name={crate.id === 'inbox' ? undefined : crate.name}
      items={crate.items}
      picker={library ? undefined : <CrateTarget s={s} d={d} />}
      live={s.live}
      liveWhere={s.liveWhere}
      onPreview={library ? (item) => d({ type: 'play-crate', item }) : undefined}
      playingKey={s.playingId ? s.previewItem?.key : undefined}
      onRemove={(index) => d({ type: 'remove', index })}
      onAddFiles={() => d({ type: 'add-files' })}
      onStems={() => d({ type: 'go', screen: 'stems' })}
      onExport={() => d({ type: 'export-open', items: null })}
      onLiveWhere={(where) => d({ type: 'live-where', where })}
      onLiveAll={() => d({ type: 'live-send', items: crate.items })}
    />
  );
}

export function CrateLibrary({ s, d, split, readTime, onMark }: DeckProps) {
  const [name, setName] = useState('');
  const [view, setView] = useState<'Sleeves' | 'List'>('Sleeves');
  const [tool, setTool] = useState<'import' | 'actions' | 'create' | null>(null);
  const room = useRef<HTMLElement>(null);
  const direction = useRef(0);
  const crate = activeCrate(s);
  const crates = allCrates(s);
  const duplicate = crates.some((entry) => entry.name.toLowerCase() === name.trim().toLowerCase());
  const records = crate.items.map((item, index) => {
    const find = crateFind(s, item);
    return { ...item, find: find ?? undefined, artwork: sourceArtwork(find ?? undefined), color: index, detail: [item.stem, find?.creator, clock(item.end - item.start)].filter(Boolean).join(' · ') };
  });
  const index = crates.findIndex(entry => entry.id === crate.id);
  function chooseStack(next: number) {
    if (!crates[next] || next === index) return;
    direction.current = Math.sign(next - index);
    setTool(null);
    d({ type: 'select-crate', id: crates[next].id });
  }
  const turnStack = (step: number) => chooseStack(index + step);
  const wheelTurn = useEffectEvent(turnStack);
  useEffect(() => {
    const node = room.current;
    if (!node) return;
    let travel = 0, last = -Infinity, switched = false;
    function wheel(event: WheelEvent) {
      if (event.ctrlKey || (event.target instanceof Element && event.target.closest('input, select, form'))) return;
      const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (!horizontal && !event.shiftKey) return;
      const dx = (horizontal ? event.deltaX : event.deltaY) * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 80 : 1);
      if (!dx) return;
      event.preventDefault();
      if (event.timeStamp - last > 160 || Math.sign(dx) !== Math.sign(travel)) { travel = 0; switched = false; }
      last = event.timeStamp;
      travel += dx;
      if (!switched && Math.abs(travel) >= 45) { switched = true; wheelTurn(Math.sign(travel)); }
    }
    node.addEventListener('wheel', wheel, { passive: false });
    return () => node.removeEventListener('wheel', wheel);
  }, []);
  const switchLabel = view === 'Sleeves' ? 'Show list' : 'Show sleeves';
  return (
    <main className="cd-crate-library" aria-label="My crates" ref={room} tabIndex={-1}
      onKeyDown={event => {
        if (event.target instanceof Element && event.target.closest('input, select, textarea, form')) return;
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault(); room.current?.focus({ preventScroll: true });
        turnStack(event.key === 'ArrowRight' ? 1 : -1);
      }}>
      <section className="cd-crate-open" aria-label={crate.name} aria-roledescription="carousel"
        data-view={view} style={{ '--stack-entry': direction.current * 11 + 'vw' } as CSSProperties}>
        <div className="cd-stack-selector">
          <button title="Previous stack" aria-label="Previous stack" disabled={index === 0} onClick={() => turnStack(-1)}>‹</button>
          <select aria-label="Current crate" value={crate.id}
            onChange={event => chooseStack(crates.findIndex(entry => entry.id === event.target.value))}>
            {crates.map(entry => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
          </select>
          <button title="Next stack" aria-label="Next stack" disabled={index === crates.length - 1} onClick={() => turnStack(1)}>›</button>
        </div>
        {view === 'Sleeves' && [-1, 1].map(step => {
          const peer = crates[index + step];
          if (!peer) return null;
          return <button key={peer.id} className="cd-neighbor-stack" data-side={step} title={peer.name}
            aria-label={`Browse ${peer.name}, ${peer.items.length} samples`} onClick={() => turnStack(step)}>
            <span className="cd-stack-covers" aria-hidden="true">
              {peer.items.slice(0, 3).map((item, depth) => <span key={item.key} style={{ '--depth': depth, zIndex: 3 - depth } as CSSProperties}>
                <Jacket sleeve={{ ...item, color: depth, artwork: sourceArtwork(crateFind(s, item) ?? undefined) }} />
              </span>)}
            </span><span className="cd-stack-caption">{peer.name}</span>
          </button>;
        })}
        <div className="cd-crate-tools" role="group" aria-label="Crate controls">
          {s.playingId && <button className="cd-instrument-key" aria-label="Stop playback" title="Stop playback" onClick={() => d({ type: 'stop' })}><PauseIcon /></button>}
          {records.length > 0 && <button className="cd-instrument-key" aria-label={switchLabel} title={switchLabel}
            onClick={() => setView(view === 'Sleeves' ? 'List' : 'Sleeves')}>{view === 'Sleeves' ? <ListIcon /> : <SleevesIcon />}</button>}
          <button className="cd-instrument-key" aria-label="Add recording" title="Add recording" aria-expanded={tool === 'import'}
            onClick={() => setTool(tool === 'import' ? null : 'import')}><PlusIcon /></button>
          <button className="cd-instrument-key" aria-label="Crate actions" title="Crate actions" aria-expanded={tool === 'actions'}
            onClick={() => setTool(tool === 'actions' ? null : 'actions')}><MoreIcon /></button>
        </div>
        {tool === 'actions' && <div className="cd-tool-panel">
          <button className="cd-create-action" onClick={() => setTool('create')}><PlusIcon />New crate</button>
          {!!records.length && <CratePanel s={s} d={d} library />}
        </div>}
        {tool === 'create' && <form className="cd-tool-panel cd-create-crate" onSubmit={event => {
          event.preventDefault();
          if (!name.trim() || duplicate) return;
          d({ type: 'create-crate', name }); setName(''); setTool(null);
        }} onKeyDown={event => { if (event.key === 'Escape') setTool(null); }}>
          <input aria-label="Crate name" autoFocus maxLength={40} value={name} onChange={event => setName(event.target.value)} placeholder="Crate name" />
          <button type="submit" aria-label="Create crate" disabled={!name.trim() || duplicate}><CheckIcon /></button>
          <button type="button" aria-label="Cancel" onClick={() => setTool(null)}><CloseIcon /></button>
          {duplicate && <span role="status">That crate name is taken.</span>}
        </form>}
        {tool === 'import' && <div className="cd-tool-panel"><ImportRecording key={crate.id} onCancel={() => setTool(null)} onSave={(item) => {
          d({ type: 'add-to-crate', item, crateId: crate.id }); setTool(null);
        }} /></div>}
        {!records.length && <div className="cd-empty-crate"><div aria-hidden="true" className="cd-empty-sleeve" />
          <h2>{crate.name}</h2><button type="button" className="cd-empty-dig" onClick={() => d({ type: 'go', screen: 'home' })}><SearchIcon />Go dig</button></div>}
        {records.length > 0 && (view === 'Sleeves' ?
          <RecordBin key={crate.id} records={records} label={`${crate.name} record bin`}
            playingKey={s.playingId ? s.previewItem?.key : undefined} previewKey={s.previewItem?.key} playhead={s.playhead}
            loops={s.recordLoops} readTime={readTime}
            onMark={onMark}
            onClear={item => d({ type: 'clear-loop', key: item.key })}
            stageContent={split.stage} onPlay={(item, at) => split.playSource(item, at, true)} onChangeStack={turnStack}
            actions={item => {
              const cut = markedCut(item, s.recordLoops[item.key]);
              const saved = crate.items.some(entry => entry.key === cut.key);
              return <>{split.button(item)}<SourceLink item={item} />
                {cut.key !== item.key && <button className="cd-keep-cut" disabled={saved} onClick={() => d({ type: 'add-to-crate', item: cut })}>{saved ? 'Saved' : 'Keep loop'}</button>}
                <WavHandle key={cut.key} item={cut} /></>;
            }} /> :
          <ul className="cd-cut-list">{records.map((item, index) => <CutRow key={item.key} item={item}
            playing={!!s.playingId && s.previewItem?.key === item.key}
            progress={s.previewItem?.key === item.key ? (s.playhead - item.start) / (item.end - item.start) : 0}
            onPreview={at => split.playSource(item, at)} onRemove={() => d({ type: 'remove', index })} />)}</ul>)}
      </section>
    </main>
  );
}

function CutRow({ item, playing, progress, onPreview, onRemove }: {
  item: CrateItem & { color: number; artwork?: string }; playing: boolean; progress: number;
  onPreview: (at?: number) => void; onRemove: () => void;
}) {
  const { wav, available, failed, retry, dragWav } = useCutWav(item);
  const duration = item.end - item.start;
  return <li draggable={!!wav} onDragStart={dragWav} data-playing={playing || undefined}
    title={wav ? 'Drag this row to export the cut as a WAV' : undefined}
    onClick={event => {
      if (event.target instanceof Element && !event.target.closest('button, a')) onPreview();
    }}>
    <button className="cd-cut-art" aria-label={`${playing ? 'Pause' : 'Preview'} ${item.title}`} onClick={() => onPreview()}>
      <Jacket sleeve={item} /><span>{playing ? 'Ⅱ' : '▶'}</span>
    </button>
    <div className="cd-cut-info"><strong>{item.title}</strong><SourceLink item={item} /></div>
    {wav ? <button className="cd-cut-wave" aria-label={`Audition ${item.title} from waveform`}
      onClick={event => {
        const rect = event.currentTarget.getBoundingClientRect();
        const fraction = event.detail ? Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)) : 0;
        onPreview(item.start + duration * fraction);
      }}>
      <svg viewBox="0 0 96 32" preserveAspectRatio="none" aria-hidden="true">
        <path d={wav.waveform} />
        <path className="cd-cut-elapsed" d={wav.waveform} style={{ clipPath: `inset(0 ${100 - Math.max(0, Math.min(1, progress)) * 100}% 0 0)` }} />
      </svg>
    </button> : failed ? <button onClick={retry}>Retry WAV</button>
      : <small className="cd-cut-status">{available ? 'Preparing audio…' : 'Audio unavailable'}</small>}
    <small className="cd-cut-length">{clock(duration)}</small>
    <button aria-label={`Remove ${item.title} from crate`} onClick={onRemove}>×</button>
  </li>;
}

function SourceLink({item}: {item: CrateItem}) {
  const url = item.find?.pageUrl;
  return url ? <a draggable={false} className="cd-source-link" href={url} target="_blank" rel="noreferrer">{new URL(url).hostname.replace(/^www\./, '')} ↗</a>
    : <small>{pressing(item.findId) ? 'Demo pressing' : item.find?.creator || item.find?.fileName || 'Saved sample'}</small>;
}
