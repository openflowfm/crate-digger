import { Checkbox, Surface, Text } from '@satoramoto/zen';
import { SOURCE_NAMES, SOURCE_ORDER } from '../../model/fixtures';
import type { SourceId } from '../../model/types';
import { LogoIcon } from '../Icons/Icons';
import './Sidebar.css';

export type NavId = 'home' | 'crate' | 'stems' | 'settings';
type Src = Exclude<SourceId, 'mine'>;

/** The library sidebar: where you are, what's in the crate and stems, and on results the sources. */
export function Sidebar({ on, crateCount, stemCount, sources, onNav, onSource }: {
  on: NavId | null;
  crateCount: number;
  stemCount: number;
  /** Shown on the results: each source, whether it's on, its count; null count means it needs a key. */
  sources?: { id: Src; on: boolean; count: number | null }[];
  onNav: (id: NavId) => void;
  onSource: (id: Src, on: boolean) => void;
}) {
  const item = (id: NavId, label: string, count?: number) => (
    <button className="cd-nav" data-on={on === id || undefined} aria-current={on === id ? 'page' : undefined} onClick={() => onNav(id)}>
      <span>{label}</span>
      {count ? <span className="cd-count">{count}</span> : null}
    </button>
  );
  return (
    <Surface as="nav" layer="base" radius="card" className="cd-side" aria-label="Crate-Digger">
      <button className="cd-brand" onClick={() => onNav('home')}>
        <LogoIcon size="heading" />
        <Text role="body" weight="strong">Crate-Digger</Text>
      </button>
      {item('home', 'Home')}
      {item('crate', 'Crate', crateCount)}
      {item('stems', 'Stem separation', stemCount)}
      {item('settings', 'Settings')}
      {sources && (
        <div className="cd-sources">
          <Text role="caption" tone="muted" className="cd-navlabel">Sources</Text>
          {SOURCE_ORDER.map((id) => {
            const s = sources.find((x) => x.id === id)!;
            return (
              <div className="cd-source" key={id}>
                <Checkbox checked={s.on} disabled={s.count == null} onChange={(c) => onSource(id, c)}>{SOURCE_NAMES[id]}</Checkbox>
                <Text role="caption" tone="muted" tabular>{s.count == null ? 'needs key' : s.count}</Text>
              </div>
            );
          })}
        </div>
      )}
    </Surface>
  );
}
