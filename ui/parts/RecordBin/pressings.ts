/// <reference types="vite/client" />
import levels from './media/waveforms.json';

const names: Record<string, keyof typeof levels> = {
  'fixture:side-door': 'side-door',
  'fixture:corner-dust': 'corner-dust',
  'fixture:room-tone': 'room-tone',
  'ov:dusty-rhodes-loop': 'rhodes',
  'ov:piano-stab-dm': 'stab',
};

const audio = import.meta.glob<string>('./media/*.m4a', { eager: true, query: '?url', import: 'default' });
const art = import.meta.glob<string>('./media/*.jpg', { eager: true, query: '?url', import: 'default' });

export function pressing(id: string) {
  const name = names[id];
  return name && { audio: audio[`./media/${name}.m4a`], cover: art[`./media/${name}.jpg`], levels: levels[name] };
}
