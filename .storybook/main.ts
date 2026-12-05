import type { StorybookConfig } from '@storybook/react-vite';

// Crate-Digger's Storybook. The app itself is plain HTML and JavaScript in `app/`, served
// as-is at /crate-digger/ (`staticDirs`), so the App story shows exactly what ships.
// The rebuild on zen lives in `ui/` (model, parts, screens, each with its stories); the
// Original story in `stories/` shows the shipping app beside it. Nothing here is in `app/`,
// so the Mac app and Live device builds (which copy `app/`) never pick a story up.
//
// With `ZEN_SOURCE` set to a zen checkout (`npm run dev:zen`), zen resolves to that
// checkout's source, hot-reloaded, and zen's own Storybook is composed in from
// `ZEN_STORYBOOK_URL` (http://localhost:6022 by default), as openflowfm/visuals does.
const zenSource = process.env.ZEN_SOURCE;
const zenStorybook = zenSource ? (process.env.ZEN_STORYBOOK_URL ?? 'http://localhost:6022') : null;

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: ['../stories/**/*.stories.@(ts|tsx)', '../ui/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs'],
  staticDirs: [{ from: '../app', to: '/crate-digger' }],
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  ...(zenStorybook ? { refs: { zen: { title: 'Zen', url: zenStorybook } } } : {}),
  viteFinal: (config) => ({
    ...config,
    resolve: {
      ...config.resolve,
      ...(zenSource ? { conditions: ['zen-source', 'module', 'browser', 'development|production'] } : {}),
      dedupe: ['react', 'react-dom'],
    },
    server: zenSource ? { ...config.server, fs: { ...config.server?.fs, allow: ['.', zenSource] } } : config.server,
    cacheDir: zenSource ? 'node_modules/.vite/storybook-zen' : 'node_modules/.vite/storybook',
  }),
};

export default config;
