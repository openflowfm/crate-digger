import { expect, userEvent } from 'storybook/test';
import { MY_FILES, initialState } from '../../../model/fixtures';
import { appMeta, type Story, results, ui, button } from './kit';

export default { ...appMeta, title: 'Crate-Digger/Your files' };

export const AddFiles: Story = {
  name: 'Add files',
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(button(canvasElement, 'Or add your own files'));
    await expect(await c.findByRole('heading', { name: 'Your files' })).toBeVisible();
    await expect(c.getByText('mpc-chop-04')).toBeVisible();
  },
};

export const AddWholeFile: Story = {
  name: 'Add whole file',
  args: { initial: initialState({ screen: 'results', mine: MY_FILES, openId: 'mine2', sel: { mine2: { start: 12, end: 18.5 } } }) },
  play: async ({ canvasElement }) => {
    await userEvent.click(button(canvasElement, 'Add whole file'));
    await expect(await ui(canvasElement).findByRole('button', { name: '✓ Whole file in crate' })).toBeVisible();
  },
};

export const AlreadyAdded: Story = {
  name: 'Already added',
  args: { initial: initialState({ screen: 'results', mine: MY_FILES }) },
  play: async ({ canvasElement }) => {
    await userEvent.click(button(canvasElement, 'Add more…'));
    await expect(await ui(canvasElement).findByText('Those are already in Your files.')).toBeVisible();
  },
};
