import { expect, userEvent } from 'storybook/test';
import { CATALOGUE, crateItem, separated, stemJob, withCrate } from '../../../model/fixtures';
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
    await userEvent.selectOptions(c.getByRole('combobox', { name: 'Model' }), 'htdemucs_6s');
    await expect(c.getByText('Guitar')).toBeVisible();
    await userEvent.click(c.getByRole('button', { name: 'Separate' }));
    await expect(await c.findByText(/ · \d+%$/)).toBeVisible();
    await expect(await c.findByText(/Separated with/, {}, { timeout: 4000 })).toBeVisible();
    await expect(c.getByRole('checkbox', { name: 'Keep vocals' })).not.toBeChecked();
    await expect(c.getByRole('checkbox', { name: 'Keep guitar' })).toBeChecked();
  },
};

export const Separating: Story = { name: 'Separating', args: { initial: withCrate({ screen: 'stems', stems: { engine: 'ready', jobs: [stemJobAt(0, { state: 'running', done: 0.42, stage: 'Separating' })] } }) } };

const sideDoor = crateItem(CATALOGUE.find((find) => find.id === 'fixture:side-door')!, undefined, true);

export const Separated: Story = {
  name: 'Separated',
  args: { initial: withCrate({ screen: 'stems', stems: { engine: 'ready', jobs: [stemJob('side-door', sideDoor, { state: 'done', done: 1, stems: separated() }), stemJobAt(1, { state: 'done', done: 1, stems: separated() }), stemJobAt(2)] } }) },
};

export const StemsToCrate: Story = {
  name: 'Stems to crate',
  args: Separated.args,
  play: async ({ canvasElement }) => {
    await userEvent.click(ui(canvasElement).getAllByRole('button', { name: 'Add 3 to crate' })[0]);
    await toast(canvasElement, '✓ Added 3 stems to your crate');
  },
};

export const SplitOnRecord: Story = {
  name: 'Split on the record',
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(button(canvasElement, 'Split stems'));
    await userEvent.click(button(canvasElement, 'Separate'));
    await userEvent.click(button(canvasElement, 'Next sleeve'));
    await expect(c.getByRole('heading', { name: 'Corner Dust' })).toBeVisible();
    await userEvent.click(button(canvasElement, 'Previous sleeve'));
    await expect(await c.findByRole('checkbox', { name: 'Keep drums' }, { timeout: 4000 })).toBeChecked();
    await expect(c.getByRole('region', { name: 'Listening deck' })).toBeVisible();
  },
};
