import { Surface } from '@satoramoto/zen';
import { PauseIcon, PlayIcon } from '../Icons/Icons';
import './PlayButton.css';

/** The round play key: a key at rest, and the gold lamp while its sound plays. */
export function PlayButton({ playing, big, onPress }: { playing?: boolean; big?: boolean; onPress: () => void }) {
  return (
    <Surface
      as="button"
      type="button"
      material="key"
      radius="circle"
      className="cd-play"
      data-playing={playing || undefined}
      data-big={big || undefined}
      title={playing ? 'Pause' : 'Play'}
      aria-label={playing ? 'Pause' : 'Play'}
      onClick={(e: { stopPropagation: () => void }) => (e.stopPropagation(), onPress())}
    >
      {playing ? <PauseIcon /> : <PlayIcon />}
    </Surface>
  );
}
