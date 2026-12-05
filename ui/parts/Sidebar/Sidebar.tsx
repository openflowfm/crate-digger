import { Checkbox, Surface, Text } from '@satoramoto/zen';
import { SOURCE_NAMES, SOURCE_ORDER } from '../../model/fixtures';
import type { SourceId } from '../../model/types';
import { CrateIcon, HomeIcon, LogoIcon, SettingsIcon, StemsIcon } from '../Icons/Icons';
import type { ReactNode } from 'react';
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
  const item = (id: NavId, label: string, icon: ReactNode, count?: number) => (
    <button className="cd-nav" data-on={on === id || undefined} aria-current={on === id ? 'page' : undefined} onClick={() => onNav(id)}>
      {icon}
      <span>{label}</span>
      {count ? <span className="cd-count">{count}</span> : null}
    </button>
  );
  return (
    <Surface as="nav" layer="ground" radius="none" className="cd-side" aria-label="Crate-Digger">
      <button className="cd-brand" onClick={() => onNav('home')}>
        <LogoIcon size="heading" />
        <Text role="body" weight="strong">Crate-Digger</Text>
      </button>
      {item('home', 'Home', <HomeIcon />)}
      <Text role="caption" tone="muted" className="cd-navlabel">Library</Text>
      {item('crate', 'Crate', <CrateIcon />, crateCount)}
      {item('stems', 'Stem separation', <StemsIcon />, stemCount)}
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
      <div className="cd-sidefoot">{item('settings', 'Settings', <SettingsIcon />)}</div>
    </Surface>
  );
}
