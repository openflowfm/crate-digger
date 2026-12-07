import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { CATALOGUE, QUERY, dug, initialState, stemJob, withCrate } from '../../../model/fixtures';
import type { AppState } from '../../../model/types';
import { App } from '../App';

// The shared setup for the feature stories (docs/features.md): each story is the whole
// app in a state, or played from one through the real controls, on the fixture world
// (ui/model/fixtures.ts) in place of the archives, the export folder and mix[flow].

/** Spread into every feature file's default export, next to its own literal title. */
export const appMeta = {
  parameters: { layout: 'fullscreen' },
  render: ({ initial, persistCrates }) => <App initial={initial} persistCrates={persistCrates} />,
  args: { initial: initialState() },
} satisfies Meta<{ initial: AppState; persistCrates?: boolean }>;
export type Story = StoryObj<Meta<{ initial: AppState; persistCrates?: boolean }>>;

export const results = (over: Partial<AppState> = {}) => initialState({ screen: 'results', query: QUERY, finds: dug(), ...over });
export const [album, chords, loop, tape, stab] = CATALOGUE;
export const opened = (id: string, sel: { start: number; end: number }, over: Partial<AppState> = {}) => results({ openId: id, sel: { [id]: sel }, ...over });
export const ui = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body);
export const button = (c: HTMLElement, name: string | RegExp) => ui(c).getByRole('button', { name });
/** Waits for a toast to say `text` and finish fading in. */
export const toast = (c: HTMLElement, text: string) => waitFor(() => expect(ui(c).getByText(text)).toBeVisible(), { timeout: 2000 });
export const crate3 = withCrate();
export const stemJobAt = (n: number, over = {}) => stemJob('s' + n, crate3.crate[n], over);
