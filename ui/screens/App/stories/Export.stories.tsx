import { expect, userEvent } from 'storybook/test';
import { withCrate } from '../../../model/fixtures';
import { appMeta, type Story, chords, loop, ui, button } from './kit';

export default { ...appMeta, title: 'Crate-Digger/Export' };

export const ExportWindow: Story = { name: 'Export window', args: { initial: withCrate({ exportOpen: true }) } };

export const ExportTheCrate: Story = {
  name: 'Export the crate', tags: ['trailer', 'guide'],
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
  name: 'Change folder',
  args: { initial: withCrate({ exportOpen: true, folder: 'Beats' }) },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(button(canvasElement, 'Change…'));
    await expect(c.getByText('~/Music/Sample packs')).toBeVisible();
  },
};

export const Done: Story = {
  name: 'Done',
  args: {
    initial: withCrate({
      screen: 'done', folder: 'Beats',
      result: { folder: 'Beats', credits: true, written: ['01_blue-hour_0m41s-0m49s.wav', '02_jazz-piano-chords-in-d-minor.wav', '03_dusty-rhodes-loop-90bpm.wav'] },
    }),
  },
};
