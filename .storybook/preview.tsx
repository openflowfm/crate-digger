import type { Preview } from '@storybook/react-vite';
import { libraryGlobalTypes, libraryInitialGlobals, withLibraryTheme, withStoryFrame } from '@satoramoto/zen/storybook';
import '@satoramoto/zen/zen.css';

// Zen's theme toolbar (pack, mode and facets) and decorators, so every part drawn with
// zen here can be checked under any pack. The Original story is the shipping app, with its own CSS.
const preview: Preview = {
  globalTypes: libraryGlobalTypes,
  // Crate-Digger's own pack (zen's `crate-digger`) by default; the toolbar still switches.
  initialGlobals: { ...libraryInitialGlobals, theme: 'crate-digger' },
  decorators: [withStoryFrame, withLibraryTheme],
  parameters: {
    layout: 'fullscreen',
    // The app's features in the order you'd use them, after the shipping app.
    options: { storySort: { order: ['Crate-Digger', ['Original', 'Search', 'Listen', 'Trim', 'Your files', 'Crate', 'Export', 'Stems', 'Live', 'Settings'], 'Zen'] } },
  },
};

export default preview;
