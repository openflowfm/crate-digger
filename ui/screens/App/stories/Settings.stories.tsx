import { expect, userEvent } from 'storybook/test';
import { appMeta, type Story, results, ui, button } from './kit';

export default { ...appMeta, title: 'Crate-Digger/Settings' };

export const Settings: Story = { name: 'Settings', args: { initial: results({ settingsOpen: true }) } };

export const FreesoundKey: Story = {
  name: 'Freesound key',
  args: { initial: results() },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(c.getByText('Sources', { selector: 'summary' }));
    await expect(c.getByText('needs key')).toBeVisible();
    await userEvent.click(button(canvasElement, 'More room controls'));
    await userEvent.click(button(canvasElement, 'Settings'));
    await userEvent.type(await c.findByLabelText('Freesound API key'), 'demo-key-123');
    await userEvent.click(button(canvasElement, 'Save'));
    await userEvent.click(button(canvasElement, 'Dig'));
    await expect(await c.findByRole('heading', { name: '8 finds' })).toBeVisible();
  },
};
