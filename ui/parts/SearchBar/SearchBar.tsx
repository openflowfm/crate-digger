import { Button, SearchField } from '@satoramoto/zen';
import './SearchBar.css';

/** Describe a sound in plain words and dig. `big` on the home screen, the top bar elsewhere. */
export function SearchBar({ value, big, onInput, onDig }: { value: string; big?: boolean; onInput: (v: string) => void; onDig: () => void }) {
  return (
    <form className="cd-search" data-big={big || undefined} role="search" onSubmit={(e) => (e.preventDefault(), onDig())}>
      <SearchField label={big ? 'Describe a sound' : 'Search'} placeholder={big ? 'dusty 1970s jazz piano chords' : 'Search free archives'} value={value} onInput={onInput} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), onDig())} />
      <Button variant="primary" strong label="Dig" onPress={onDig} />
    </form>
  );
}
