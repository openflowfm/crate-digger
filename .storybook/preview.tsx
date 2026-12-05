import type { Preview } from '@storybook/react-vite';
import { libraryGlobalTypes, libraryInitialGlobals, withLibraryTheme, withStoryFrame } from '@satoramoto/zen/storybook';
import '@satoramoto/zen/zen.css';

// Zen's theme toolbar (pack, mode and facets) and decorators, so every part drawn with
// zen here can be checked under any pack. The App story opts out: the app has its own CSS.
const preview: Preview = {
  globalTypes: libraryGlobalTypes,
  initialGlobals: libraryInitialGlobals,
  decorators: [withStoryFrame, withLibraryTheme],
  parameters: { layout: 'fullscreen' },
};

export default preview;
