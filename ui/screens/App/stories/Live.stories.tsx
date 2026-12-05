import { expect, userEvent } from 'storybook/test';
import { withCrate } from '../../../model/fixtures';
import { appMeta, type Story, album, ui, button, toast } from './kit';

export default { ...appMeta, title: 'Crate-Digger/Live' };

export const LiveDevice: Story = { name: 'Live device', args: { initial: withCrate({ live: true, openId: album.id }) } };

export const SendTheCrate: Story = {
  name: 'Send the crate', tags: ['trailer'],
  args: { initial: withCrate({ live: true }) },
  play: async ({ canvasElement }) => {
    await userEvent.click(button(canvasElement, 'Send 3 to Live'));
    await toast(canvasElement, '✓ Sent 3 to Live, in the next empty Session slot');
  },
};
