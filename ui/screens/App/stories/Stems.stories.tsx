import { expect, userEvent } from 'storybook/test';
import { separated, withCrate } from '../../../model/fixtures';
import { appMeta, type Story, ui, button, stemJobAt, toast } from './kit';

export default { ...appMeta, title: 'Crate-Digger/Stems' };


export const NoMixflow: Story = { name: 'No mix[flow]', args: { initial: withCrate({ screen: 'stems', stems: { engine: 'missing', jobs: [stemJobAt(0)] } }) } };

export const FromTheCrate: Story = {
  name: 'From the crate',
  args: { initial: withCrate({ screen: 'stems' }) },
  play: async ({ canvasElement }) => {
    await userEvent.click(button(canvasElement, 'Add all 3'));
    await expect(await ui(canvasElement).findByRole('button', { name: 'Separate all 3' })).toBeVisible();
  },
};

export const Separate: Story = {
  name: 'Separate', tags: ['trailer'],
  args: { initial: withCrate({ screen: 'stems', stems: { engine: 'ready', jobs: [stemJobAt(0)] } }) },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(c.getAllByRole('button', { name: 'Separate' }).at(-1)!);
    await expect(await c.findByText(/ · \d+%$/)).toBeVisible();
    await expect(await c.findByText(/Separated with/, {}, { timeout: 4000 })).toBeVisible();
    await expect(c.getByRole('checkbox', { name: 'Keep vocals' })).not.toBeChecked();
  },
};

export const Separating: Story = { name: 'Separating', args: { initial: withCrate({ screen: 'stems', stems: { engine: 'ready', jobs: [stemJobAt(0, { state: 'running', done: 0.42, stage: 'Separating' })] } }) } };

export const Separated: Story = {
  name: 'Separated',
  args: { initial: withCrate({ screen: 'stems', stems: { engine: 'ready', jobs: [stemJobAt(0, { state: 'done', done: 1, stems: separated() }), stemJobAt(1, { state: 'done', done: 1, stems: separated() }), stemJobAt(2)] } }) },
};

export const StemsToCrate: Story = {
  name: 'Stems to crate',
  args: Separated.args,
  play: async ({ canvasElement }) => {
    await userEvent.click(ui(canvasElement).getAllByRole('button', { name: 'Add 3 to crate' })[0]);
    await toast(canvasElement, '✓ Added 3 stems to your crate');
  },
};
