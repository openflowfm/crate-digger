import { expect, userEvent } from 'storybook/test';
import { QUERY, dug } from '../../../model/fixtures';
import { appMeta, type Story, results, ui, button } from './kit';

export default { ...appMeta, title: 'Crate-Digger/Search' };

export const Home: Story = { name: 'Home', tags: ['guide'], args: { persistCrates: true } };

export const Dig: Story = {
  name: 'Dig', tags: ['trailer', 'guide'],
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.type(c.getByLabelText('Describe a sound'), QUERY);
    await userEvent.click(button(canvasElement, 'Dig'));
    await expect(await c.findByRole('heading', { name: '7 finds' })).toBeVisible();
    await expect(c.getByText('Late Night Piano Sessions')).toBeVisible();
  },
};

export const LicenseTags: Story = {
  name: 'License tags',
  args: { initial: results() },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    for (const tag of ['OK to release', 'OK with credit', 'Non-commercial', 'License unclear']) await expect(c.getAllByText(tag)[0]).toBeVisible();
  },
};

export const Sources: Story = {
  name: 'Sources', tags: ['trailer'],
  args: { initial: results() },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(c.getByText('Sources', { selector: 'summary' }));
    await userEvent.click(c.getByRole('checkbox', { name: 'Openverse' }));
    await expect(await c.findByRole('heading', { name: '4 finds' })).toBeVisible();
  },
};

export const NothingFound: Story = {
  name: 'Nothing found',
  args: { initial: results({ query: 'kazoo orchestra', finds: [] }) },
};

export const SourceDown: Story = {
  name: 'Source down',
  args: { initial: results({ finds: dug().filter((f) => f.source !== 'wm'), errors: ["Wikimedia Commons didn't answer (HTTP 503)."] }) },
};

export const SearchAgain: Story = {
  name: 'Search again',
  args: { initial: results() },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    const box = c.getByLabelText('Search');
    await userEvent.clear(box);
    await userEvent.type(box, 'brush drums');
    await userEvent.click(button(canvasElement, 'Dig'));
    await expect(await c.findByText('for “brush drums”')).toBeVisible();
  },
};
