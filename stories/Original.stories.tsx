import type { Meta, StoryObj } from '@storybook/react-vite';

// The whole app, exactly as it ships: `app/index.html` served at /crate-digger/ by
// Storybook (`.storybook/main.ts`). Searching the archives works, since the page asks them
// directly. The local helper's routes (/proxy for Jamendo, /api/export, /api/stems) aren't
// here, so Jamendo results, saving to the export folder and stem separation need the real app.
function Original() {
  return <iframe title="Crate-Digger" src="crate-digger/index.html" style={{ border: 0, width: '100vw', height: '100vh', display: 'block' }} />;
}

const meta = {
  title: 'Crate-Digger/Original',
  component: Original,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Original>;
export default meta;

export const App: StoryObj<typeof meta> = { name: 'The shipping app' };
