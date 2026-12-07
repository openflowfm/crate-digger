import { createRoot } from 'react-dom/client';
import { ThemeScope } from '@satoramoto/zen';
import { resolveTheme } from '@satoramoto/zen/themes';
import '@satoramoto/zen/zen.css';
import { App } from '../../ui/screens/App/App';
import { initialState } from '../../ui/model/fixtures';

const { facets, pack } = resolveTheme({ theme: 'crate-digger' });
const canSwitchUi = location.pathname.startsWith('/new-ui/');

function saveSettings(key: string, newUi: boolean) {
  localStorage.setItem('freesoundKey', key.trim());
  if (newUi) {
    localStorage.setItem('crate-digger:new-ui', 'on');
  } else {
    localStorage.removeItem('crate-digger:new-ui');
    location.replace('/index.html');
  }
}

createRoot(document.getElementById('root')!).render(
  <ThemeScope facets={facets} principles={pack.principles} bleed mode="dark">
    <App
      initial={initialState({ freesoundKey: canSwitchUi ? localStorage.getItem('freesoundKey') || '' : '' })}
      persistCrates
      onSaveSettings={canSwitchUi ? saveSettings : undefined}
    />
  </ThemeScope>
);
