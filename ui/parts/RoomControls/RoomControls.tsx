import { useEffect, useRef, useState } from 'react';
import { CrateIcon, MoreIcon, SearchIcon, SettingsIcon, StemsIcon } from '../Icons/Icons';
import './RoomControls.css';

export type NavId = 'home' | 'crate' | 'stems' | 'settings';

export function RoomControls({ on, onNav }: { on: NavId; onNav: (id: NavId) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [fullscreen, setFullscreen] = useState(!!document.fullscreenElement);
  const [screenError, setScreenError] = useState('');
  useEffect(() => {
    const sync = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      setScreenError('');
      setExpanded(false);
      trigger.current?.focus();
    } catch { setScreenError('Full screen is unavailable in this window.'); }
  }
  const nav = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const visit = (id: NavId) => { setExpanded(false); onNav(id); };
  useEffect(() => {
    if (!expanded) return;
    const close = (event: PointerEvent) => { if (!nav.current?.contains(event.target as Node)) setExpanded(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [expanded]);
  return (
    <nav className="cd-room-controls" aria-label="Listening room controls" ref={nav}
      onKeyDown={event => { if (event.key === 'Escape') { setExpanded(false); trigger.current?.focus(); } }}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false); }}>
      {on === 'home'
        ? <button aria-label="My crates" title="My crates" onClick={() => visit('crate')}><CrateIcon /></button>
        : <button aria-label="Go dig" title="Go dig (⌘K / Ctrl K)" onClick={() => visit('home')}><SearchIcon /></button>}
      <button ref={trigger} aria-label="More room controls" title="More" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}><MoreIcon /></button>
      {expanded && <div className="cd-room-options">
        {on !== 'crate' && on !== 'home' && <button onClick={() => visit('crate')}><CrateIcon />My crates</button>}
        {on === 'home' && <button onClick={() => visit('home')}><SearchIcon />Go dig</button>}
        <button onClick={() => visit('stems')}><StemsIcon />Stem separation</button>
        {document.fullscreenEnabled && <button onClick={toggleFullscreen}><span aria-hidden="true">⛶</span>{fullscreen ? 'Leave full screen' : 'Full screen'}</button>}
        {screenError && <small role="status">{screenError}</small>}
        <button onClick={() => visit('settings')}><SettingsIcon />Settings</button>
      </div>}
    </nav>
  );
}
