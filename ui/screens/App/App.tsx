import { useState } from 'react';
import { Button, Surface, Text } from '@satoramoto/zen';
import logo from '../../../app/img/logo.svg';
import { crateItem, findOf, SOURCE_ORDER, trackOf } from '../../model/fixtures';
import { stemItems, useCrateDigger, type Action } from '../../model/store';
import type { AppState, Find } from '../../model/types';
import { Crate } from '../../parts/Crate/Crate';
import { ExportDialog, SettingsDialog } from '../../parts/Dialogs/Dialogs';
import { PlayerBar } from '../../parts/PlayerBar/PlayerBar';
import { ResultRow } from '../../parts/ResultRow/ResultRow';
import { SearchBar } from '../../parts/SearchBar/SearchBar';
import { Sidebar, type NavId } from '../../parts/Sidebar/Sidebar';
import { StemsScreen } from '../../parts/Stems/Stems';
import { TrimPanel } from '../../parts/TrimPanel/TrimPanel';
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

function Home({ s, d }: { s: AppState; d: Dispatch }) {
  return (
    <main className="cd-home">
      <img src={logo} alt="" width={300} height={190} />
      <Text role="display" as="h1" className="cd-wordmark">Crate-Digger</Text>
      <Text role="body" tone="muted" className="cd-tagline">Describe a sound. Dig the free archives. Keep the part you want.</Text>
      <Surface layer="float" radius="card" className="cd-composer">
        <SearchBar big value={s.query} onInput={(text) => d({ type: 'query', text })} onDig={() => d({ type: 'dig' })} />
        <div className="cd-homefoot">
          <Text role="caption" tone="muted"><kbd className="cd-kbd">↵</kbd> to dig</Text>
          <Button variant="quiet" compact label="Or add your own files" onPress={() => d({ type: 'add-files' })} />
        </div>
      </Surface>
    </main>
  );
}

function Row({ f, s, d }: { f: Find; s: AppState; d: Dispatch }) {
  const open = s.openId === f.id;
  const playing = s.playingId === f.id;
  const d0 = trackOf(f).duration;
  return (
    <ResultRow
      find={f}
      open={open}
      playing={playing}
      progress={playing || s.lastPlayedId === f.id ? s.playhead / d0 : undefined}
      inCrate={s.crate.some((c) => c.findId === f.id)}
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
          wholeInCrate={s.crate.some((c) => c.findId === f.id && c.whole)}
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
  const visible = s.finds.filter((f) => f.source !== 'mine' && s.sourceOn[f.source]);
  return (
    <div className="cd-results">
      <main className="cd-list">
        {s.mine.length > 0 && (
          <>
            <div className="cd-listhead">
              <Text role="heading" as="h1">Your files</Text>
              <Text role="label" tone="muted">{s.mine.length} from your computer</Text>
              <Button variant="quiet" compact label="Add more…" onPress={() => d({ type: 'add-files' })} />
            </div>
            <div className="cd-rows">{s.mine.map((f) => <Row key={f.id} f={f} s={s} d={d} />)}</div>
          </>
        )}
        {(s.query || !s.mine.length) && (
          <div className="cd-listhead">
            <Text role="heading" as="h1">{s.digging ? 'Digging' : !s.query ? 'No search yet' : `${visible.length} finds`}</Text>
            {s.query && <Text role="label" tone="muted">for “{s.query}”</Text>}
          </div>
        )}
        {s.errors.map((e) => <Text key={e} role="label" tone="danger">{e}</Text>)}
        {s.digging ? (
          <Text role="label" tone="muted">Digging…</Text>
        ) : !s.query ? (
          s.mine.length ? null : <Text role="label" tone="muted">Search above to dig for sounds.</Text>
        ) : visible.length ? (
          <div className="cd-rows">{visible.map((f) => <Row key={f.id} f={f} s={s} d={d} />)}</div>
        ) : (
          <Text role="label" tone="muted">Nothing found. Try fewer or simpler words, like “jazz piano”.</Text>
        )}
      </main>
      <Crate
        items={s.crate}
        live={s.live}
        liveWhere={s.liveWhere}
        onRemove={(index) => d({ type: 'remove', index })}
        onAddFiles={() => d({ type: 'add-files' })}
        onStems={() => d({ type: 'go', screen: 'stems' })}
        onExport={() => d({ type: 'export-open', items: null })}
        onLiveWhere={(where) => d({ type: 'live-where', where })}
        onLiveAll={() => d({ type: 'live-send', items: s.crate })}
      />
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

/** Crate-Digger, on zen: the sidebar on the ground, and one panel holding the screen you're on, with the player floating over its foot. */
export function App({ initial }: { initial: AppState }) {
  const { state: s, dispatch: d } = useCrateDigger(initial);
  const [stemPlaying, setStemPlaying] = useState<{ job: string; stem: string } | null>(null);
  const counts = (id: (typeof SOURCE_ORDER)[number]) => (id === 'fs' && !s.freesoundKey ? null : s.finds.filter((f) => f.source === id).length);
  const nav: NavId | null = s.settingsOpen ? 'settings' : s.screen === 'home' ? 'home' : s.screen === 'stems' ? 'stems' : null;
  const onNav = (id: NavId) => {
    if (id === 'home') d({ type: 'go', screen: 'home' });
    if (id === 'stems') d({ type: 'go', screen: 'stems' });
    if (id === 'settings') d({ type: 'settings', open: true });
    if (id === 'crate') {
      d({ type: 'go', screen: 'results' });
      requestAnimationFrame(() => document.getElementById('crate')?.scrollIntoView({ behavior: 'smooth' }));
    }
  };
  const exportItems = s.exportItems ?? s.crate;
  const exportTitle = s.exportItems?.[0]?.stem ? `Export ${exportItems.length} stem${exportItems.length === 1 ? '' : 's'}` : s.exportItems ? 'Export this section' : `Export ${exportItems.length} sample${exportItems.length === 1 ? '' : 's'}`;
  const last = findOf(s, s.lastPlayedId);
  return (
    <Surface layer="ground" radius="none" className="cd-app">
      <Sidebar
        on={nav}
        crateCount={s.crate.length}
        stemCount={s.stems.jobs.length}
        sources={s.screen === 'results' ? SOURCE_ORDER.map((id) => ({ id, on: s.sourceOn[id], count: counts(id) })) : undefined}
        onNav={onNav}
        onSource={(id, on) => d({ type: 'source', id, on })}
      />
      <Surface layer="base" radius="card" className="cd-panel">
        {s.screen !== 'home' && (
          <header className="cd-top">
            <SearchBar value={s.query} onInput={(text) => d({ type: 'query', text })} onDig={() => d({ type: 'dig' })} />
          </header>
        )}
      <div className="cd-main">
        {s.screen === 'home' && <Home s={s} d={d} />}
        {s.screen === 'results' && <Results s={s} d={d} />}
        {s.screen === 'done' && s.result && <Done s={s} d={d} />}
        {s.screen === 'stems' && (
          <StemsScreen
            engineOk={s.stems.engine === 'ready'}
            crate={s.crate}
            jobs={s.stems.jobs}
            hasResults={s.finds.length > 0 || s.mine.length > 0}
            live={s.live}
            playing={stemPlaying}
            onBack={() => d({ type: 'go', screen: 'results' })}
            onQueue={(items) => d({ type: 'stem-queue', items })}
            onAddFiles={() => d({ type: 'add-files', to: 'stems' })}
            onRunAll={() => d({ type: 'stem-run', keys: s.stems.jobs.map((j) => j.key) })}
            onExportAll={() => d({ type: 'export-open', items: s.stems.jobs.filter((j) => j.state === 'done').flatMap(stemItems) })}
            job={(j) => ({
              onModel: (model) => d({ type: 'stem-model', key: j.key, model }),
              onRun: () => d({ type: 'stem-run', keys: [j.key] }),
              onCancel: () => d({ type: 'stem-remove', key: j.key }),
              onRemove: () => d({ type: 'stem-remove', key: j.key }),
              onKeep: (stem, on) => d({ type: 'stem-keep', key: j.key, stem, on }),
              onPlay: (stem) => setStemPlaying((p) => (p?.job === j.key && p.stem === stem ? null : { job: j.key, stem })),
              onExport: () => d({ type: 'export-open', items: stemItems(j) }),
              onCrate: () => d({ type: 'stem-crate', key: j.key }),
              onLive: () => d({ type: 'live-send', items: stemItems(j) }),
            })}
          />
        )}
      </div>
      <PlayerBar find={last} playing={!!s.playingId && s.playingId === s.lastPlayedId} playhead={s.playhead} onPlay={() => last && d({ type: 'play', id: last.id })} />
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
      {s.settingsOpen && <SettingsDialog freesoundKey={s.freesoundKey} onSave={(key) => d({ type: 'freesound-key', key })} onClose={() => d({ type: 'settings', open: false })} onBeep={beep} />}
      <Surface layer="top" className="cd-toast" role="status" data-show={!!s.toast || undefined}>{s.toast}</Surface>
    </Surface>
  );
}
