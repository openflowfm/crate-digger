import type { Meta, StoryObj } from '@storybook/react-vite';
import { ThemeInspector, resolveTheme, useSystemMode, type ModeChoice, type ThemeChoice } from '@satoramoto/zen';

// Zen, drawn inside Crate-Digger's Storybook: the theme in force under the toolbar's pack,
// mode and facets. It proves the package and its stylesheet load here; Crate-Digger's own
// parts built on zen go beside it under Crate-Digger/.
function Inspect({ globals }: { globals: ThemeChoice & { mode?: ModeChoice } }) {
  const system = useSystemMode();
  const { pack, facets } = resolveTheme(globals);
  const choice = globals.mode ?? 'system';
  return <ThemeInspector pack={pack} facets={facets} mode={choice === 'system' ? system : choice} />;
}

const meta: Meta = {
  title: 'Zen/Theme',
  render: (_args, { globals }) => <Inspect globals={globals as ThemeChoice & { mode?: ModeChoice }} />,
};
export default meta;

export const Inspector: StoryObj = {};
