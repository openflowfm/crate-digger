import { expect, userEvent } from 'storybook/test';
import { CATALOGUE, crateItem, initialState, withCrate } from '../../../model/fixtures';
import { appMeta, type Story, ui, button } from './kit';

export default { ...appMeta, title: 'Crate-Digger/Crate' };

export const Crate: Story = { name: 'Crate', args: { initial: withCrate() } };

export const Remove: Story = {
  name: 'Remove',
  args: { initial: withCrate() },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(c.getAllByRole('button', { name: 'Remove from crate' })[0]);
    await expect(c.getByRole('button', { name: 'Export 2 samples' })).toBeVisible();
  },
};

const demos = CATALOGUE.filter((find) => find.id.startsWith('fixture:')).map((find) => crateItem(find, undefined, true));
export const SleeveShelf: Story = {
  name: 'My crates',
  args: { initial: initialState({ screen: 'crates', activeCrateId: 'breakbeats', crates: [
    { id: 'breakbeats', name: 'Breakbeats', items: [demos[0], demos[1]] },
    { id: 'hip-hop', name: 'Hip-hop', items: [demos[1], demos[2]] },
  ] }) },
};

export const CutList: Story = {
  name: 'Crate list',
  args: SleeveShelf.args,
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(button(canvasElement, 'Show list'));
    const wave = await c.findByRole('button', { name: 'Audition Side Door Break from waveform' });
    await expect(wave.closest('li')).toHaveAttribute('draggable', 'true');
  },
};
