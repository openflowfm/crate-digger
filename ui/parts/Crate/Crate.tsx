import { Button, Select, Surface, Text } from '@satoramoto/zen';
import type { ReactNode } from 'react';
import { clock } from '../../model/store';
import type { AppState, CrateItem } from '../../model/types';
import { CloseIcon, PauseIcon, PlayIcon } from '../Icons/Icons';
import './Crate.css';

const where = (c: CrateItem) =>
  (c.local && !c.stem ? 'your file · ' : '') + (c.stem ? `${c.stem} stem · ` : '') + (c.whole ? clock(c.end - c.start) : `section ${clock(c.start)}–${clock(c.end)}`);

/** The crate: what you've grabbed, ready to export, separate or send to Live. */
export function Crate({ controlsOnly, name, items, picker, playingKey, onPreview, live, liveWhere, onRemove, onAddFiles, onStems, onExport, onLiveWhere, onLiveAll }: {
  controlsOnly?: boolean;
  name?: string;
  items: CrateItem[];
  picker?: ReactNode;
  playingKey?: string;
  onPreview?: (item: CrateItem) => void;
  live?: boolean;
  liveWhere?: AppState['liveWhere'];
  onRemove: (index: number) => void;
  onAddFiles: () => void;
  onStems: () => void;
  onExport: () => void;
  onLiveWhere?: (w: AppState['liveWhere']) => void;
  onLiveAll?: () => void;
}) {
  return (
    <Surface as="aside" layer="raised" radius="card" className="cd-crate" id="crate" aria-label={name ?? 'Your crate'}>
      {!controlsOnly && <Text role="heading" as="h2">{name ?? 'Your crate'}</Text>}
      {picker}
      {!controlsOnly && items.length === 0 && (
        <Text role="label" tone="muted">Empty. Add loops or grab sections of records and they land here. You can also drop audio files onto the window.</Text>
      )}
      {!controlsOnly && items.length > 0 && (
        <Surface as="ul" material="well" radius="input" className="cd-crateitems">
          {items.map((c, i) => (
            <li key={c.key} className="cd-crateitem" data-preview={!!onPreview || undefined}>
              {onPreview && <button type="button" className="cd-crate-preview" aria-label={`${playingKey === c.key ? 'Pause' : 'Preview'} ${c.title}`} onClick={() => onPreview(c)}>
                {playingKey === c.key ? <PauseIcon /> : <PlayIcon />}
              </button>}
              <div>
                <Text role="label" weight="strong" truncate>{c.title}</Text>
                <Text role="caption" tone="muted">{where(c)}</Text>
              </div>
              <Button size="icon" variant="quiet" title="Remove from crate" icon={<CloseIcon />} onPress={() => onRemove(i)} />
            </li>
          ))}
        </Surface>
      )}
      <div className="cd-cratebtns">
        {!controlsOnly && <Button variant="secondary" label="Add your own files…" onPress={onAddFiles} />}
        {live && (
          <Surface material="well" radius="input" className="cd-livebox">
            <Select label="Send to Live puts clips" items={['in the next empty Session slot', 'in the Arrangement, at the playhead']} index={liveWhere === 'arrangement' ? 1 : 0} onChange={(i) => onLiveWhere?.(i ? 'arrangement' : 'session')} />
            {items.length > 0 && <Button variant="secondary" label={`Send ${items.length} to Live`} onPress={() => onLiveAll?.()} />}
          </Surface>
        )}
        {items.some((c) => !c.stem) && <Button variant="secondary" label="Separate stems…" onPress={onStems} />}
        {items.length > 0 && <Button variant="primary" strong label={`Export ${items.length} sample${items.length > 1 ? 's' : ''}`} onPress={onExport} />}
      </div>
    </Surface>
  );
}
