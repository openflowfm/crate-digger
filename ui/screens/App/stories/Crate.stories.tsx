import { expect, userEvent } from 'storybook/test';
import { withCrate } from '../../../model/fixtures';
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
