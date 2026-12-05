import { expect, userEvent } from 'storybook/test';
import { appMeta, type Story, results, album, chords, loop, tape, stab, opened, ui, button, toast } from './kit';

export default { ...appMeta, title: 'Crate-Digger/Trim' };

export const TrimPanel: Story = { name: 'Open the trim panel', tags: ['guide'], args: { initial: opened(album.id, { start: 41.2, end: 49.6 }) } };

export const OpenByClicking: Story = {
  name: 'Click a result',
  args: { initial: results() },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(c.getByRole('button', { name: 'Rhodes Practice Tapes' }));
    await expect(await c.findByText('Grab a section')).toBeVisible();
  },
};

export const ShortSound: Story = { name: 'Short sound', args: { initial: opened(chords.id, { start: 0, end: chords.tracks[0].duration }) } };

export const PickATrack: Story = { name: 'Pick a track', args: { initial: opened(album.id, { start: 0, end: 8 }) } };

export const Nudge: Story = {
  name: 'Nudge', tags: ['trailer', 'guide'],
  args: { initial: opened(album.id, { start: 41.2, end: 49.6 }) },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(c.getByRole('button', { name: 'Move start +0.1 s' }));
    await userEvent.click(c.getByRole('button', { name: 'Move start +0.01 s' }));
    await expect(canvasElement.ownerDocument.querySelector('[data-point="start"]')).toHaveTextContent('0:41.310');
  },
};

export const KeyAndBpm: Story = { name: 'Key and BPM', args: { initial: opened(loop.id, { start: 0, end: loop.tracks[0].duration }) } };

export const NoSteadyBeat: Story = { name: 'No steady beat', args: { initial: opened(tape.id, { start: 312.5, end: 320.9 }) } };

export const AddToCrate: Story = {
  name: 'Add to crate', tags: ['trailer', 'guide'],
  args: { initial: opened(album.id, { start: 41.2, end: 49.6 }) },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(button(canvasElement, 'Add section to crate'));
    await toast(canvasElement, '✓ Added 0:41–0:49 to your crate');
    await expect(c.getByRole('button', { name: 'Export 1 sample' })).toBeVisible();
  },
};

export const ExportASection: Story = {
  name: 'Export a section',
  args: { initial: opened(stab.id, { start: 0, end: stab.tracks[0].duration }, { folder: 'Beats' }) },
  play: async ({ canvasElement }) => {
    await userEvent.click(button(canvasElement, 'Export section'));
    await expect(await ui(canvasElement).findByRole('dialog', { name: 'Export this section' })).toBeVisible();
  },
};
