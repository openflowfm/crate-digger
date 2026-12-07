import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { Button, Checkbox, Surface, Text } from '@satoramoto/zen';
import { searchCatalogue } from '../../model/search';
import { crateItem, isShort, SOURCE_NAMES, SOURCE_ORDER, trackOf } from '../../model/fixtures';
import { activeCrate, lastPreview, stemItems, useCrateDigger, type Action } from '../../model/store';
import type { AppState, CrateItem, Find, StemJob } from '../../model/types';
import { ExportDialog, SettingsDialog } from '../../parts/Dialogs/Dialogs';
import { PlayerBar } from '../../parts/PlayerBar/PlayerBar';
import { ResultRow } from '../../parts/ResultRow/ResultRow';
import { SearchBar } from '../../parts/SearchBar/SearchBar';
import { RoomControls, type NavId } from '../../parts/RoomControls/RoomControls';
import { useRecordSplit } from '../../parts/Stems/useRecordSplit';
import { StemsScreen, type JobControls } from '../../parts/Stems/Stems';
import { TrimPanel } from '../../parts/TrimPanel/TrimPanel';
import { CrateLibrary, CratePanel, DigHome } from './Digging';
import { pressing } from '../../parts/RecordBin/pressings';
import { LoopVoice } from '../../parts/CrateMedia/loopVoice';
import { sourceArtwork, usePreviewAudio } from '../../parts/CrateMedia/media';
import './App.css';

type Dispatch = (a: Action) => void;

function beep() {
  const ctx = new AudioContext(), osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.frequency.value = 440;
  gain.gain.value = 0.2;
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.6);
  osc.onended = () => ctx.close();
}

function Row({ f, s, d }: { f: Find; s: AppState; d: Dispatch }) {
  const open = s.openId === f.id;
  const playing = s.playingId === f.id;
  const d0 = trackOf(f).duration;
  const quickAdd = isShort(f) && f.license?.tier !== 'unclear';
  const wholeKey = crateItem(f, undefined, true).key;
  const { items } = activeCrate(s);
  const wholeInCrate = items.some((c) => c.key === wholeKey);
  return (
    <ResultRow
      find={f}
      open={open}
      playing={playing}
      progress={playing || s.lastPlayedId === f.id ? s.playhead / d0 : undefined}
      inCrate={items.some((c) => c.findId === f.id)}
      wholeInCrate={wholeInCrate}
      onAddWhole={quickAdd ? () => d({ type: 'add-whole', id: f.id }) : undefined}
      onOpen={() => d({ type: 'open', id: f.id })}
      onPlay={() => d({ type: 'play', id: f.id })}
      onSeek={(at) => d({ type: 'play', id: f.id, at })}
    >
      {open && s.sel[f.id] && (
        <TrimPanel
          find={f}
          sel={s.sel[f.id]}
          playhead={playing || s.lastPlayedId === f.id ? s.playhead : null}
          playing={playing}
          live={s.live}
          onSel={(which, value) => d({ type: 'sel', id: f.id, which, value })}
          onSeek={(at) => d({ type: 'play', id: f.id, at })}
          onPlay={(mode) => d({ type: 'play', id: f.id, mode })}
          onStop={() => d({ type: 'stop' })}
          onTrack={(index) => d({ type: 'track', id: f.id, index })}
          onAdd={() => d({ type: 'add-section', id: f.id })}
          onAddWhole={() => d({ type: 'add-whole', id: f.id })}
          wholeInCrate={wholeInCrate}
          onExport={() => d({ type: 'export-open', items: [crateItemOf(s, f)] })}
          onSeparate={() => d({ type: 'stem-queue', items: [crateItemOf(s, f)], go: true })}
          onLive={() => d({ type: 'live-send', items: [crateItemOf(s, f)] })}
        />
      )}
    </ResultRow>
  );
}
const crateItemOf = (s: AppState, f: Find) => crateItem(f, s.sel[f.id]);

function Results({ s, d }: { s: AppState; d: Dispatch }) {
  const [draft, setDraft] = useState(s.query);
  const visible = s.finds.filter((f) => f.source !== 'mine' && s.sourceOn[f.source]);
  const [pointedAt, setPointedAt] = useState<string | null>(null);
  const candidates = [...s.mine, ...visible];
  const front = candidates.find(find => find.id === s.playingId)
    ?? candidates.find(find => find.id === pointedAt)
    ?? candidates[0];
  const artwork = front && (sourceArtwork(front) || pressing(front.id)?.cover);
  const findCount = `${visible.length} ${visible.length === 1 ? 'find' : 'finds'}`;
  const row = (find: Find) => (
    <div key={find.id} onPointerEnter={() => setPointedAt(find.id)} onFocus={() => setPointedAt(find.id)}>
      <Row f={find} s={s} d={d} />
    </div>
  );
  return (
    <div className="cd-result-room">
      {front && <div className="cd-result-splash" aria-hidden="true">
        <div className="cd-result-vinyl" />
        {artwork && <img alt="" src={artwork} referrerPolicy="no-referrer" />}
      </div>}
      <SearchBar value={draft} matches={searchCatalogue(draft, !!s.freesoundKey)} onInput={setDraft}
        onDig={query => { setDraft(query); d({ type: 'dig', query }); }} />
      <div className="cd-results">
      <main className="cd-list">
        <details className="cd-source-options"><summary>Sources</summary>
          <fieldset className="cd-filters" aria-label="Sources">
          {SOURCE_ORDER.map((id) => {
            const needsKey = id === 'fs' && !s.freesoundKey;
            return (
              <div className="cd-filter" key={id}>
                <Checkbox checked={s.sourceOn[id]} disabled={needsKey} onChange={(on) => d({ type: 'source', id, on })}>
                  {SOURCE_NAMES[id]}
                </Checkbox>
                <Text role="caption" tone="muted" tabular>{needsKey ? 'needs key' : s.finds.filter((f) => f.source === id).length}</Text>
              </div>
            );
          })}
        </fieldset></details>
        {s.mine.length > 0 && (
          <>
            <div className="cd-listhead">
              <Text role="heading" as="h1">Your files</Text>
              <Text role="label" tone="muted">{s.mine.length} from your computer</Text>
              <Button variant="quiet" compact label="Add more…" onPress={() => d({ type: 'add-files' })} />
            </div>
            <div className="cd-rows">{s.mine.map(row)}</div>
          </>
        )}
        {(s.query || !s.mine.length) && (
          <div className="cd-listhead">
            <Text role="heading" as="h1">{s.digging ? 'Digging' : !s.query ? 'No search yet' : findCount}</Text>
            {s.query && <Text role="label" tone="muted">for “{s.query}”</Text>}
          </div>
        )}
        {s.errors.map((e) => <Text key={e} role="label" tone="danger">{e}</Text>)}
        {s.digging ? (
          <Text role="label" tone="muted">Digging…</Text>
        ) : !s.query ? (
          s.mine.length ? null : <Text role="label" tone="muted">Search above to dig for sounds.</Text>
        ) : visible.length ? (
          <div className="cd-rows">{visible.map(row)}</div>
        ) : (
          <Text role="label" tone="muted">Nothing found. Try fewer or simpler words, like “jazz piano”.</Text>
        )}
      </main>
      <details className="cd-result-crate" open={activeCrate(s).items.length > 0 || undefined}>
        <summary>{activeCrate(s).name} · {activeCrate(s).items.length}</summary>
        <CratePanel s={s} d={d} />
      </details>
      </div>
    </div>
  );
}

function Done({ s, d }: { s: AppState; d: Dispatch }) {
  const r = s.result!;
  return (
    <main className="cd-done">
      <Text role="display" as="h1">Crate exported</Text>
      <Text role="body" tone="muted">Saved into your export folder. The next export goes there too.</Text>
      <Surface material="screen" radius="card" className="cd-tree">
        <Text role="label" tone="accent" className="cd-mono">~/Music/{r.folder}/</Text>
        {r.written.map((w) => <Text key={w} role="label" className="cd-mono">{w}</Text>)}
        {r.credits && <Text role="label" tone="muted" className="cd-mono">credits.txt</Text>}
      </Surface>
      <div><Button variant="primary" strong label="New dig" onPress={() => d({ type: 'new-dig' })} /></div>
    </main>
  );
}

/** Crate-Digger's browsing workspace and persistent transport. */
export function App({ initial, persistCrates, onSaveSettings }: {
  initial: AppState;
  persistCrates?: boolean;
  onSaveSettings?: (key: string, newUi: boolean) => void;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const voice = useRef<LoopVoice | null>(null);
  useEffect(() => () => { voice.current?.dispose(); voice.current = null; }, []);
  const readMediaTime = useCallback(() => {
    if (voice.current?.position) return voice.current.position();
    const player = audio.current;
    return player?.getAttribute('src') ? player.currentTime : undefined;
  }, []);
  const { state: s, dispatch: d } = useCrateDigger(initial, persistCrates, readMediaTime);
  const main = useRef<HTMLDivElement>(null);
  useEffect(() => { main.current?.scrollTo(0, 0); }, [s.screen]);
  const crate = activeCrate(s);
  const [stemPlaying, setStemPlaying] = useState<{ job: string; stem: string } | null>(null);
  const playSource = (item: CrateItem, at?: number, withLoop = false) => { setStemPlaying(null); d({ type: 'play-crate', item, at, withLoop }); };
  const markLoop = (item: CrateItem, edge: 'in' | 'out', at: number) => {
    // WebKit needs the audio context resumed inside the marker gesture.
    voice.current ??= new LoopVoice();
    void voice.current.resume().catch(() => {});
    d({ type: 'mark-loop', item, edge, at });
  };
  const jobControls = (j: StemJob): JobControls => ({
    onModel: (model) => d({ type: 'stem-model', key: j.key, model }),
    onRun: () => d({ type: 'stem-run', keys: [j.key] }),
    onCancel: () => d({ type: 'stem-remove', key: j.key }),
    onRemove: () => d({ type: 'stem-remove', key: j.key }),
    onKeep: (stem, on) => d({ type: 'stem-keep', key: j.key, stem, on }),
    onPlay: (stem) => { d({ type: 'stop' }); setStemPlaying((p) => (p?.job === j.key && p.stem === stem ? null : { job: j.key, stem })); },
    onExport: () => d({ type: 'export-open', items: stemItems(j) }),
    onCrate: () => d({ type: 'stem-crate', key: j.key }),
    onLive: () => d({ type: 'live-send', items: stemItems(j) }),
  });
  const split = useRecordSplit(s, d, jobControls, stemPlaying, playSource);
  const nav: NavId = s.settingsOpen ? 'settings' : s.screen === 'stems' ? 'stems' : (s.screen === 'crates' || s.screen === 'done') ? 'crate' : 'home';
  const onNav = (id: NavId) => {
    if (id === 'home') {
      d({ type: 'stop' });
      d({ type: 'go', screen: 'home' });
    }
    if (id === 'stems') d({ type: 'go', screen: 'stems' });
    if (id === 'settings') d({ type: 'settings', open: true });
    if (id === 'crate') d({ type: 'go', screen: 'crates' });
  };
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k' || s.settingsOpen || s.exportOpen) return;
      event.preventDefault();
      if (s.screen !== 'home' && s.screen !== 'results') d({ type: 'go', screen: 'home' });
      requestAnimationFrame(() => {
        const input = main.current?.querySelector<HTMLInputElement>('.cd-thought-field input');
        input?.focus();
        input?.select();
      });
    };
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, [d, s.screen, s.settingsOpen, s.exportOpen]);
  const exportItems = s.exporting?.items ?? s.exportItems ?? crate.items;
  const exportTitle = s.exportItems?.[0]?.stem ? `Export ${exportItems.length} stem${exportItems.length === 1 ? '' : 's'}` : s.exportItems ? 'Export this section' : `Export ${exportItems.length} sample${exportItems.length === 1 ? '' : 's'}`;
  const last = lastPreview(s);
  const marks = s.loopKey && s.loopKey === s.previewItem?.key ? s.recordLoops[s.loopKey] : undefined;
  const sound = usePreviewAudio(s.previewItem?.stem ? null : last);
  const looping = marks?.end !== undefined;
  const loopRange = useEffectEvent(() => marks?.end !== undefined ? { start: marks.start, end: marks.end } : undefined);
  useEffect(() => {
    if (marks?.end !== undefined) voice.current?.setRange({ start: marks.start, end: marks.end });
  }, [marks]);
  useEffect(() => {
    const player = audio.current;
    if (!player || !sound) return;
    if (!s.playingId) {
      player.pause();
      return;
    }
    let current = true;
    const cue = s.cue?.at ?? 0;
    let playback: Promise<void>;
    const range = loopRange();
    if (range) {
      player.pause();
      voice.current ??= new LoopVoice();
      playback = voice.current.play(sound, range, cue);
    } else {
      player.currentTime = cue;
      playback = player.play();
    }
    void playback.catch((error: Error) => {
      if (!current || error.name === 'AbortError') return;
      d({ type: 'stop' });
      d({ type: 'toast', text: 'Audio preview could not play.' });
    });
    return () => { current = false; voice.current?.stop(); };
  }, [sound, s.cue, s.playingId, looping, d]);
  return (
    <Surface layer="ground" radius="none" className="cd-app" data-screen={s.screen}>
      <audio ref={audio} src={sound} preload="metadata" onEnded={(e) => d({ type: 'stop', at: s.previewItem?.end ?? e.currentTarget.duration })} hidden />
      <RoomControls on={nav} onNav={onNav} />
      <Surface layer="base" radius="none" className="cd-panel">
      <div ref={main} className="cd-main">
        {s.screen === 'home' && <DigHome s={s} d={d} split={split} readTime={readMediaTime} onMark={markLoop} />}
        {s.screen === 'crates' && <CrateLibrary s={s} d={d} split={split} readTime={readMediaTime} onMark={markLoop} />}
        {s.screen === 'results' && <Results s={s} d={d} />}
        {s.screen === 'done' && s.result && <Done s={s} d={d} />}
        {s.screen === 'stems' && (
          <StemsScreen
            sourcePlayingKey={s.playingId ? s.previewItem?.key : undefined}
            onSourcePlay={playSource}
            engineOk={s.stems.engine === 'ready'}
            crate={crate.items}
            jobs={s.stems.jobs}
            hasResults={s.finds.length > 0 || s.mine.length > 0}
            live={s.live}
            playing={stemPlaying}
            onBack={() => d({ type: 'go', screen: 'results' })}
            onQueue={(items) => d({ type: 'stem-queue', items })}
            onAddFiles={() => d({ type: 'add-files', to: 'stems' })}
            onRunAll={() => d({ type: 'stem-run', keys: s.stems.jobs.map((j) => j.key) })}
            onExportAll={() => d({ type: 'export-open', items: s.stems.jobs.filter((j) => j.state === 'done').flatMap(stemItems) })}
            job={jobControls}
          />
        )}
      </div>
      {s.playingId && s.screen !== 'home' && s.screen !== 'crates' && <PlayerBar
        find={last}
        item={s.previewItem}
        playing={!!s.playingId}
        playhead={s.playhead}
        onPlay={() => {
          if (s.previewItem) d({ type: 'play-crate', item: s.previewItem });
          else if (last) d({ type: 'play', id: last.id });
        }}
      />}
      </Surface>
      {s.exportOpen && (
        <ExportDialog
          title={exportTitle}
          folder={s.folder}
          format={s.format}
          credits={s.credits}
          exporting={s.exporting}
          onFolder={() => d({ type: 'folder', name: s.folder === 'Beats' ? 'Sample packs' : 'Beats' })}
          onFormat={(format) => d({ type: 'format', format })}
          onCredits={(on) => d({ type: 'credits', on })}
          onExport={() => d({ type: 'export' })}
          onClose={() => d({ type: 'export-close' })}
        />
      )}
      {s.settingsOpen && (
        <SettingsDialog
          freesoundKey={s.freesoundKey}
          showNewUiToggle={!!onSaveSettings}
          onSave={(key, newUi) => {
            onSaveSettings?.(key, newUi);
            d({ type: 'freesound-key', key });
          }}
          onClose={() => d({ type: 'settings', open: false })}
          onBeep={beep}
        />
      )}
      <Surface layer="top" className="cd-toast" role="status" data-show={!!s.toast || undefined}>{s.toast}</Surface>
    </Surface>
  );
}
