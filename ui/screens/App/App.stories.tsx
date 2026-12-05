import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { CATALOGUE, MY_FILES, QUERY, dug, initialState, separated, stemJob, withCrate } from '../../model/fixtures';
import type { AppState } from '../../model/types';
import { App } from './App';

// Crate-Digger on zen: one story per feature (docs/features.md), each the whole app in a
// state, or played from one through the real controls. The fixture catalogue stands in for
// the archives, the export folder and mix[flow] (ui/model/fixtures.ts).

const meta: Meta<{ initial: AppState }> = {
  title: 'Crate-Digger/App',
  parameters: { layout: 'fullscreen' },
  render: ({ initial }) => <App initial={initial} />,
  args: { initial: initialState() },
};
export default meta;
type Story = StoryObj<typeof meta>;

const results = (over: Partial<AppState> = {}) => initialState({ screen: 'results', query: QUERY, finds: dug(), ...over });
const [album, chords, loop, tape, stab] = CATALOGUE;
const opened = (id: string, sel: { start: number; end: number }, over: Partial<AppState> = {}) => results({ openId: id, sel: { [id]: sel }, ...over });
const ui = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body);
const button = (c: HTMLElement, name: string | RegExp) => ui(c).getByRole('button', { name });

// ---- Searching ----
export const Home: Story = { name: 'Search / Home' };

export const Dig: Story = {
  name: 'Search / Dig',
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.type(c.getByLabelText('Describe a sound'), QUERY);
    await userEvent.click(button(canvasElement, 'Dig'));
    await expect(await c.findByRole('heading', { name: '7 finds' })).toBeVisible();
    await expect(c.getByText('Late Night Piano Sessions')).toBeVisible();
  },
};

export const LicenseTags: Story = {
  name: 'Search / License tags',
  args: { initial: results() },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    for (const tag of ['OK to release', 'OK with credit', 'Non-commercial', 'License unclear']) await expect(c.getAllByText(tag)[0]).toBeVisible();
  },
};

export const Sources: Story = {
  name: 'Search / Sources',
  args: { initial: results() },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(c.getByRole('checkbox', { name: 'Openverse' }));
    await expect(await c.findByRole('heading', { name: '4 finds' })).toBeVisible();
  },
};

export const NothingFound: Story = {
  name: 'Search / Nothing found',
  args: { initial: results({ query: 'kazoo orchestra', finds: [] }) },
};

export const SourceDown: Story = {
  name: 'Search / Source down',
  args: { initial: results({ finds: dug().filter((f) => f.source !== 'wm'), errors: ["Wikimedia Commons didn't answer (HTTP 503)."] }) },
};

export const SearchAgain: Story = {
  name: 'Search / Search again',
  args: { initial: results() },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    const box = c.getByLabelText('Search');
    await userEvent.clear(box);
    await userEvent.type(box, 'brush drums');
    await userEvent.click(button(canvasElement, 'Dig'));
    await expect(await c.findByText('for “brush drums”')).toBeVisible();
  },
};

// ---- Listening ----
export const PlayAResult: Story = {
  name: 'Listen / Play a result',
  args: { initial: results() },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(c.getAllByRole('button', { name: 'Play' })[1]);
    await waitFor(() => expect(c.getByRole('contentinfo')).toHaveTextContent('Jazz piano chords in D minor'));
  },
};

// ---- Trimming ----
export const TrimPanel: Story = { name: 'Trim / Open the trim panel', args: { initial: opened(album.id, { start: 41.2, end: 49.6 }) } };

export const OpenByClicking: Story = {
  name: 'Trim / Click a result',
  args: { initial: results() },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(c.getByRole('button', { name: 'Rhodes Practice Tapes' }));
    await expect(await c.findByText('Grab a section')).toBeVisible();
  },
};

export const ShortSound: Story = { name: 'Trim / Short sound', args: { initial: opened(chords.id, { start: 0, end: chords.tracks[0].duration }) } };

export const PickATrack: Story = { name: 'Trim / Pick a track', args: { initial: opened(album.id, { start: 0, end: 8 }) } };

export const Nudge: Story = {
  name: 'Trim / Nudge',
  args: { initial: opened(album.id, { start: 41.2, end: 49.6 }) },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(c.getByRole('button', { name: 'Move start +0.1 s' }));
    await userEvent.click(c.getByRole('button', { name: 'Move start +0.01 s' }));
    await expect(canvasElement.ownerDocument.querySelector('[data-point="start"]')).toHaveTextContent('0:41.310');
  },
};

export const KeyAndBpm: Story = { name: 'Trim / Key and BPM', args: { initial: opened(loop.id, { start: 0, end: loop.tracks[0].duration }) } };

export const NoSteadyBeat: Story = { name: 'Trim / No steady beat', args: { initial: opened(tape.id, { start: 312.5, end: 320.9 }) } };

export const AddToCrate: Story = {
  name: 'Trim / Add to crate',
  args: { initial: opened(album.id, { start: 41.2, end: 49.6 }) },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(button(canvasElement, 'Add section to crate'));
    await expect(await c.findByText('✓ Added 0:41–0:49 to your crate')).toBeVisible();
    await expect(c.getByRole('button', { name: 'Export 1 sample' })).toBeVisible();
  },
};

export const ExportASection: Story = {
  name: 'Trim / Export a section',
  args: { initial: opened(stab.id, { start: 0, end: stab.tracks[0].duration }, { folder: 'Beats' }) },
  play: async ({ canvasElement }) => {
    await userEvent.click(button(canvasElement, 'Export section'));
    await expect(await ui(canvasElement).findByRole('dialog', { name: 'Export this section' })).toBeVisible();
  },
};

// ---- Your own files ----
export const AddFiles: Story = {
  name: 'Your files / Add files',
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(button(canvasElement, 'Or add your own files'));
    await expect(await c.findByRole('heading', { name: 'Your files' })).toBeVisible();
    await expect(c.getByText('mpc-chop-04')).toBeVisible();
  },
};

export const AddWholeFile: Story = {
  name: 'Your files / Add whole file',
  args: { initial: initialState({ screen: 'results', mine: MY_FILES, openId: 'mine2', sel: { mine2: { start: 12, end: 18.5 } } }) },
  play: async ({ canvasElement }) => {
    await userEvent.click(button(canvasElement, 'Add whole file'));
    await expect(await ui(canvasElement).findByRole('button', { name: '✓ Whole file in crate' })).toBeVisible();
  },
};

export const AlreadyAdded: Story = {
  name: 'Your files / Already added',
  args: { initial: initialState({ screen: 'results', mine: MY_FILES }) },
  play: async ({ canvasElement }) => {
    await userEvent.click(button(canvasElement, 'Add more…'));
    await expect(await ui(canvasElement).findByText('Those are already in Your files.')).toBeVisible();
  },
};

// ---- The crate ----
export const Crate: Story = { name: 'Crate / Crate', args: { initial: withCrate() } };

export const Remove: Story = {
  name: 'Crate / Remove',
  args: { initial: withCrate() },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(c.getAllByRole('button', { name: 'Remove from crate' })[0]);
    await expect(c.getByRole('button', { name: 'Export 2 samples' })).toBeVisible();
  },
};

// ---- Exporting ----
export const ExportWindow: Story = { name: 'Export / Export window', args: { initial: withCrate({ exportOpen: true }) } };

export const ExportTheCrate: Story = {
  name: 'Export / Export the crate',
  args: { initial: withCrate() },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(button(canvasElement, 'Export 3 samples'));
    await userEvent.click(await c.findByRole('button', { name: 'Choose folder and export' }));
    await expect(await c.findByRole('heading', { name: 'Crate exported' }, { timeout: 4000 })).toBeVisible();
    await expect(c.getByText('01_blue-hour_0m41s-0m49s.wav')).toBeVisible();
  },
};

export const ChangeFolder: Story = {
  name: 'Export / Change folder',
  args: { initial: withCrate({ exportOpen: true, folder: 'Beats' }) },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(button(canvasElement, 'Change…'));
    await expect(c.getByText('~/Music/Sample packs')).toBeVisible();
  },
};

export const Done: Story = {
  name: 'Export / Done',
  args: {
    initial: withCrate({
      screen: 'done', folder: 'Beats',
      result: { folder: 'Beats', credits: true, written: ['01_blue-hour_0m41s-0m49s.wav', '02_jazz-piano-chords-in-d-minor.wav', '03_dusty-rhodes-loop-90bpm.wav'] },
    }),
  },
};

// ---- Stem separation ----
const crate3 = withCrate();
const job = (n: number, over = {}) => stemJob('s' + n, crate3.crate[n], over);

export const NoMixflow: Story = { name: 'Stems / No mix[flow]', args: { initial: withCrate({ screen: 'stems', stems: { engine: 'missing', jobs: [job(0)] } }) } };

export const FromTheCrate: Story = {
  name: 'Stems / From the crate',
  args: { initial: withCrate({ screen: 'stems' }) },
  play: async ({ canvasElement }) => {
    await userEvent.click(button(canvasElement, 'Add all 3'));
    await expect(await ui(canvasElement).findByRole('button', { name: 'Separate all 3' })).toBeVisible();
  },
};

export const Separate: Story = {
  name: 'Stems / Separate',
  args: { initial: withCrate({ screen: 'stems', stems: { engine: 'ready', jobs: [job(0)] } }) },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(button(canvasElement, 'Separate'));
    await expect(await c.findByRole('status')).toBeVisible();
    await expect(await c.findByText(/Separated with/, {}, { timeout: 4000 })).toBeVisible();
    await expect(c.getByRole('checkbox', { name: 'Keep vocals' })).not.toBeChecked();
  },
};

export const Separating: Story = { name: 'Stems / Separating', args: { initial: withCrate({ screen: 'stems', stems: { engine: 'ready', jobs: [job(0, { state: 'running', done: 0.42, stage: 'Separating' })] } }) } };

export const Separated: Story = {
  name: 'Stems / Separated',
  args: { initial: withCrate({ screen: 'stems', stems: { engine: 'ready', jobs: [job(0, { state: 'done', done: 1, stems: separated() }), job(1, { state: 'done', done: 1, stems: separated() }), job(2)] } }) },
};

export const StemsToCrate: Story = {
  name: 'Stems / Stems to crate',
  args: Separated.args,
  play: async ({ canvasElement }) => {
    await userEvent.click(ui(canvasElement).getAllByRole('button', { name: 'Add 3 to crate' })[0]);
    await expect(await ui(canvasElement).findByText('✓ Added 3 stems to your crate')).toBeVisible();
  },
};

// ---- In Ableton Live ----
export const LiveDevice: Story = { name: 'Live / Live device', args: { initial: withCrate({ live: true, openId: album.id }) } };

export const SendTheCrate: Story = {
  name: 'Live / Send the crate',
  args: { initial: withCrate({ live: true }) },
  play: async ({ canvasElement }) => {
    await userEvent.click(button(canvasElement, 'Send 3 to Live'));
    await expect(await ui(canvasElement).findByText('✓ Sent 3 to Live, in the next empty Session slot')).toBeVisible();
  },
};

// ---- Settings ----
export const Settings: Story = { name: 'Settings / Settings', args: { initial: results({ settingsOpen: true }) } };

export const FreesoundKey: Story = {
  name: 'Settings / Freesound key',
  args: { initial: results() },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await expect(c.getByText('needs key')).toBeVisible();
    await userEvent.click(button(canvasElement, 'Settings'));
    await userEvent.type(await c.findByLabelText('Freesound API key'), 'demo-key-123');
    await userEvent.click(button(canvasElement, 'Save'));
    await userEvent.click(button(canvasElement, 'Dig'));
    await expect(await c.findByRole('heading', { name: '8 finds' })).toBeVisible();
  },
};

