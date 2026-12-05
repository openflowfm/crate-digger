import { expect, userEvent, waitFor } from 'storybook/test';
import { appMeta, type Story, results, chords, ui, button } from './kit';

export default { ...appMeta, title: 'Crate-Digger/Listen' };

export const PlayAResult: Story = {
  name: 'Play a result', tags: ['guide'],
  args: { initial: results() },
  play: async ({ canvasElement }) => {
    const c = ui(canvasElement);
    await userEvent.click(c.getAllByRole('button', { name: 'Play' })[1]);
    await waitFor(() => expect(c.getByRole('contentinfo')).toHaveTextContent('Jazz piano chords in D minor'));
  },
};
