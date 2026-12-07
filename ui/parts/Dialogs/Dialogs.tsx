import { useState } from 'react';
import { Button, Checkbox, Modal, Radio, Stack, Surface, Text } from '@satoramoto/zen';
import type { ExportFormat } from '../../model/types';
import { FolderIcon } from '../Icons/Icons';
import './Dialogs.css';

const FORMATS: [ExportFormat, string, string?][] = [
  ['wav44', 'WAV · 44.1 kHz / 16-bit', 'works on MPCs and most samplers'],
  ['wav48', 'WAV · 48 kHz / 24-bit'],
];

/** Where the WAVs go, in what format, and whether credits.txt comes too. */
export function ExportDialog({ title, folder, format, credits, exporting, onFolder, onFormat, onCredits, onExport, onClose }: {
  title: string;
  folder: string | null;
  format: ExportFormat;
  credits: boolean;
  exporting: { done: number; total: number } | null;
  onFolder: () => void;
  onFormat: (f: ExportFormat) => void;
  onCredits: (on: boolean) => void;
  onExport: () => void;
  onClose: () => void;
}) {
  const busy = !!exporting;
  return (
    <Modal
      title={title}
      width={480}
      onClose={onClose}
      actions={
        <>
          <Button variant="secondary" label="Cancel" disabled={busy} onPress={onClose} />
          <Button variant="primary" strong label={busy ? 'Exporting…' : folder ? 'Export' : 'Choose folder and export'} disabled={busy} onPress={onExport} />
        </>
      }
    >
      <div className="cd-dialog">
        <div className="cd-field">
          <Text role="label" weight="strong">Save to</Text>
          <Surface material="well" radius="input" className="cd-saveto">
            <FolderIcon tone="muted" />
            <Text role="label" className="cd-mono" truncate>{folder ? `~/Music/${folder}` : 'No folder yet'}</Text>
            <Button variant="quiet" compact label={folder ? 'Change…' : 'Choose…'} disabled={busy} onPress={onFolder} />
          </Surface>
          <Text role="caption" tone="muted">
            {folder
              ? 'The files go straight into this folder, next to anything already there. It stays your export folder until you change it.'
              : "You'll pick a folder (it starts in your Music folder). Crate-Digger remembers it for next time."}
          </Text>
        </div>
        <fieldset className="cd-field">
          <Text role="label" weight="strong" as="legend">Format</Text>
          {FORMATS.map(([id, label, note]) => (
            <Radio key={id} name="cd-format" value={id} checked={format === id} onChange={(c) => c && onFormat(id)}>
              {label}
              {note && <Text role="caption" tone="muted" as="span"> ({note})</Text>}
            </Radio>
          ))}
        </fieldset>
        <Checkbox checked={credits} onChange={onCredits}>Include credits.txt (where each sample came from)</Checkbox>
        {exporting && (
          <div className="cd-exportprogress" role="status">
            <Surface material="well" radius="pill" className="cd-progress"><div style={{ width: `${(exporting.done / exporting.total) * 100}%` }} /></Surface>
            <Text role="caption" tone="muted">Saving {Math.min(exporting.done + 1, exporting.total)} of {exporting.total}</Text>
          </div>
        )}
      </div>
    </Modal>
  );
}

/** A Freesound key, and a sound check. */
export function SettingsDialog({ freesoundKey, showNewUiToggle, onSave, onClose, onBeep }: {
  freesoundKey: string;
  showNewUiToggle: boolean;
  onSave: (key: string, newUi: boolean) => void;
  onClose: () => void;
  onBeep: () => void;
}) {
  const [key, setKey] = useState(freesoundKey);
  const [newUi, setNewUi] = useState(true);
  return (
    <Modal
      title="Settings"
      width={480}
      onClose={onClose}
      actions={
        <>
          <Button variant="secondary" label="Cancel" onPress={onClose} />
          <Button variant="primary" strong label="Save" onPress={() => onSave(key, newUi)} />
        </>
      }
    >
      <div className="cd-dialog">
        <label className="cd-field">
          <Text role="label" weight="strong">Freesound API key</Text>
          <input className="cd-input" type="text" aria-label="Freesound API key" value={key} spellCheck={false} autoComplete="off" onChange={(e) => setKey(e.target.value)} />
          <Text role="caption" tone="muted">
            Freesound has thousands of free loops and one-shots. Make a free account at freesound.org, get a key at freesound.org/apiv2/apply and paste it here. It's saved only on this computer.
          </Text>
        </label>
        <div className="cd-field">
          <Text role="label" weight="strong">Sound check</Text>
          <Stack direction="row" gap={3} align="center">
            <Button variant="secondary" label="Play test beep" onPress={onBeep} />
            <Text role="caption" tone="muted">No beep? Check your Mac's volume, and that this tab isn't muted.</Text>
          </Stack>
        </div>
        {showNewUiToggle && <Checkbox checked={newUi} onChange={setNewUi}>New UI</Checkbox>}
      </div>
    </Modal>
  );
}
