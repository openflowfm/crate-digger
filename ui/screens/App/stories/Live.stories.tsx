import { expect, userEvent } from 'storybook/test';
import { withCrate } from '../../../model/fixtures';
import { appMeta, type Story, album, ui, button } from './kit';

export default { ...appMeta, title: 'Crate-Digger/Live' };

export const LiveDevice: Story = { name: 'Live device', args: { initial: withCrate({ live: true, openId: album.id }) } };

export const SendTheCrate: Story = {
  name: 'Send the crate',
  args: { initial: withCrate({ live: true }) },
  play: async ({ canvasElement }) => {
    await userEvent.click(button(canvasElement, 'Send 3 to Live'));
    await expect(await ui(canvasElement).findByText('✓ Sent 3 to Live, in the next empty Session slot')).toBeVisible();
  },
};
