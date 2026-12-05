import { Button, Checkbox, Select, Stack, Surface, Text } from '@satoramoto/zen';
import { STEM_LABELS, STEM_MODELS } from '../../model/fixtures';
import { clock, stemItems } from '../../model/store';
import type { CrateItem, StemJob } from '../../model/types';
import { CloseIcon, PlayIcon } from '../Icons/Icons';
import { MiniWave } from '../Wave/Wave';
import './Stems.css';

const where = (c: CrateItem) => (c.local ? 'your file · ' : '') + (c.whole ? clock(c.end - c.start) : `section ${clock(c.start)}–${clock(c.end)}`);
const seedOf = (s: string) => [...s].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);

/** Your crate, ready to send in: nothing is exported first. */
function FromCrate({ crate, jobs, onQueue, onAddFiles }: { crate: CrateItem[]; jobs: StemJob[]; onQueue: (items: CrateItem[]) => void; onAddFiles: () => void }) {
  const items = crate.filter((c) => !c.stem);
  const jobFor = (c: CrateItem) => jobs.find((j) => j.item.key === c.key);
  const waiting = items.filter((c) => !jobFor(c));
  return (
    <Surface as="section" layer="raised" radius="card" className="cd-card">
      <div className="cd-cardhead">
        <div>
          <Text role="label" weight="strong">From your crate</Text>
          <Text role="caption" tone="muted">{items.length ? "Send sounds straight from your crate. Nothing is exported until you're done." : 'Your crate is empty. Dig for sounds and add them, or add audio files from your computer.'}</Text>
        </div>
        <Stack direction="row" gap={2}>
          <Button variant="secondary" label="Add your own files…" onPress={onAddFiles} />
          {waiting.length > 1 && <Button variant="secondary" label={`Add all ${waiting.length}`} onPress={() => onQueue(waiting)} />}
        </Stack>
      </div>
      {items.length > 0 && (
        <ul className="cd-stemlist">
          {items.map((c) => {
            const j = jobFor(c);
            return (
              <li key={c.key} className="cd-cratefrom">
                <Text role="label" truncate>{c.title}</Text>
                <Text role="caption" tone="muted">{where(c)}</Text>
                {j ? (
                  <Text role="caption" tone={j.state === 'done' ? 'success' : 'muted'}>{j.state === 'done' ? '✓ Separated' : j.state === 'ready' ? 'Added below' : j.state === 'failed' ? "Didn't finish" : 'Separating…'}</Text>
                ) : (
                  <Button variant="quiet" compact label="Separate" onPress={() => onQueue([c])} />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Surface>
  );
}

/** One section being separated: pick a model, watch it run, then keep the stems you want. */
export function StemJobCard({ job, engineOk, live, playing, onModel, onRun, onCancel, onRemove, onKeep, onPlay, onExport, onCrate, onLive }: {
  job: StemJob;
  engineOk: boolean;
  live?: boolean;
  /** The stem playing, if it's one of this job's. */
  playing?: string | null;
  onModel: (model: string) => void;
  onRun: () => void;
  onCancel: () => void;
  onRemove: () => void;
  onKeep: (stem: string, on: boolean) => void;
  onPlay: (stem: string) => void;
  onExport: () => void;
  onCrate: () => void;
  onLive: () => void;
}) {
  const it = job.item, len = it.end - it.start;
  const mi = Math.max(0, STEM_MODELS.findIndex((m) => m.id === job.model));
  const model = STEM_MODELS[mi];
  const kept = stemItems(job).length;
  const secs = Math.max(5, Math.round(len / model.speed + 6));
  return (
    <Surface as="section" layer="raised" radius="card" className="cd-card" data-state={job.state}>
      <div className="cd-cardhead">
        <div>
          <Text role="label" weight="strong">{it.title}</Text>
          <Text role="caption" tone="muted">{where(it)}{it.whole ? '' : ` (${clock(len)})`}</Text>
        </div>
        <Button size="icon" variant="quiet" title="Remove" icon={<CloseIcon />} onPress={onRemove} />
      </div>
      {job.state === 'ready' && (
        <div className="cd-stemsetup">
          <Select label="Model" items={STEM_MODELS.map((m) => m.label)} index={mi} onChange={(i) => onModel(STEM_MODELS[i].id)} />
          <Text role="caption" tone="muted">{model.note} This one should take about {secs < 90 ? `${secs} seconds` : `${Math.round(secs / 60)} minutes`}.</Text>
          <Button variant="primary" strong label="Separate" disabled={!engineOk} onPress={onRun} />
        </div>
      )}
      {job.state === 'running' && (
        <div className="cd-stemrun" role="status">
          <Surface material="well" radius="pill" className="cd-bar"><div style={{ width: `${Math.round(job.done * 100)}%` }} /></Surface>
          <Text role="caption" tone="muted">{job.stage} · {Math.round(job.done * 100)}%</Text>
          <Button variant="quiet" compact label="Cancel" onPress={onCancel} />
        </div>
      )}
      {job.state === 'failed' && <Text role="label" tone="danger">Separation didn't finish: {job.says}</Text>}
      {job.state === 'done' && (
        <>
          <Text role="caption" tone="muted">Separated with {model.label}. Tick the stems you want, then export them or add them to your crate.</Text>
          <ul className="cd-stemlist">
            {job.stems.map((s) => (
              <li key={s.name} className="cd-stem" data-off={!s.keep || undefined}>
                <Checkbox aria-label={`Keep ${s.name}`} checked={s.keep} onChange={(c) => onKeep(s.name, c)} />
                <Button size="icon" variant="quiet" title={`Play ${s.name}`} icon={<PlayIcon />} on={playing === s.name} onPress={() => onPlay(s.name)} />
                <Text role="label" weight="strong">
                  {STEM_LABELS[s.name] ?? s.name}
                  {s.quiet && <Text role="caption" tone="muted" as="span"> almost silent</Text>}
                </Text>
                <Surface material="well" className="cd-stemwave" data-quiet={s.quiet || undefined}><MiniWave seed={seedOf(job.key + s.name)} duration={len} /></Surface>
              </li>
            ))}
          </ul>
          <div className="cd-stembtns">
            {live && <Button variant="secondary" label={`Send ${kept} to Live`} disabled={!kept} onPress={onLive} />}
            <Button variant="secondary" label={`Add ${kept} to crate`} disabled={!kept} onPress={onCrate} />
            <Button variant="primary" strong label={`Export ${kept} stem${kept === 1 ? '' : 's'}`} disabled={!kept} onPress={onExport} />
          </div>
        </>
      )}
    </Surface>
  );
}

/** The Stem separation screen, with mix[flow]'s engine. */
export function StemsScreen({ engineOk, crate, jobs, hasResults, live, playing, onBack, onQueue, onAddFiles, onRunAll, onExportAll, job }: {
  engineOk: boolean;
  crate: CrateItem[];
  jobs: StemJob[];
  hasResults: boolean;
  live?: boolean;
  playing?: { job: string; stem: string } | null;
  onBack: () => void;
  onQueue: (items: CrateItem[]) => void;
  onAddFiles: () => void;
  onRunAll: () => void;
  onExportAll: () => void;
  /** Each job's handlers. */
  job: (j: StemJob) => Omit<Parameters<typeof StemJobCard>[0], 'job' | 'engineOk' | 'live' | 'playing'>;
}) {
  const ready = jobs.filter((j) => j.state === 'ready').length;
  const doneN = jobs.filter((j) => j.state === 'done').length;
  const kept = jobs.filter((j) => j.state === 'done').reduce((n, j) => n + stemItems(j).length, 0);
  return (
    <main className="cd-stems">
      <div className="cd-listhead">
        <Text role="heading" as="h1">Stem separation</Text>
        <Text role="label" tone="muted">with mix[flow]</Text>
        {hasResults && <Button variant="quiet" compact label="← Back to results" onPress={onBack} />}
      </div>
      {!engineOk && (
        <div className="cd-notice" role="note">
          <Text role="label" tone="warning">Stem separation uses the mix[flow] app, and it isn't installed on this Mac. Everything else works as usual.</Text>
        </div>
      )}
      <FromCrate crate={crate} jobs={jobs} onQueue={onQueue} onAddFiles={onAddFiles} />
      {(jobs.length > 1 || doneN > 1) && (
        <div className="cd-stemall">
          <Text role="caption" tone="muted">{jobs.length} section{jobs.length === 1 ? '' : 's'}{ready ? ` · ${ready} waiting` : ''}{doneN ? ` · ${doneN} separated` : ''}</Text>
          <span className="cd-push" />
          {ready > 0 && <Button variant="secondary" label={`Separate all ${ready}`} disabled={!engineOk} onPress={onRunAll} />}
          {kept > 0 && <Button variant="primary" strong label={`Export all ${kept} stems`} onPress={onExportAll} />}
        </div>
      )}
      {jobs.length ? (
        jobs.map((j) => <StemJobCard key={j.key} job={j} engineOk={engineOk} live={live} playing={playing?.job === j.key ? playing.stem : null} {...job(j)} />)
      ) : (
        <Text role="label" tone="muted">
          Pick sounds from your crate above, add or drop audio files, or open a result, set the start and end bars, and press Separate stems. Then choose a model and split them into vocals, drums, bass and the rest.
        </Text>
      )}
    </main>
  );
}
