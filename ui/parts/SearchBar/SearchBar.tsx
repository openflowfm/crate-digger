import { useRef } from 'react';
import { FolderIcon } from '../Icons/Icons';
import type { Find } from '../../model/types';
import './SearchBar.css';

const startingPoints = ['Dusty keys', 'Drum breaks', 'Room tone', 'Hip hop'];

export function SearchBar({ value, big = false, matches, onInput, onDig, onAddFiles }: {
  value: string; big?: boolean; matches: Find[];
  onInput: (value: string) => void; onDig: (query: string) => void; onAddFiles?: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const text = value.trim().toLowerCase();
  const suggestions = text ? matches.slice(0, 3).map(find => find.title) : startingPoints;
  const completion = text && suggestions.find(s => s.toLowerCase().startsWith(value.toLowerCase()) && s.length > value.length);
  return (
    <form className="cd-search" data-big={big || undefined} role="search" onSubmit={event => { event.preventDefault(); if (text) onDig(value); }}>
      <div className="cd-thought-line">
        <span className="cd-glass-lens" aria-hidden="true" />
        <div className="cd-thought-field">
          <input ref={input} type="text" aria-label={big ? 'Describe a sound' : 'Search'} placeholder="Hear it in your head?"
            value={value} autoComplete="off" spellCheck={false} enterKeyHint="search"
            onChange={event => onInput(event.target.value)} onKeyDown={event => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === 'ArrowRight' && completion && input.current?.selectionStart === value.length) {
                event.preventDefault(); onInput(completion);
              }
              if (event.key === 'Escape') { onInput(''); input.current?.focus(); }
            }} />
          {completion && <span className="cd-completion" aria-hidden="true"><span>{value}</span>{completion.slice(value.length)}</span>}
        </div>
        <button className="cd-send-thought" aria-label="Dig" title="Dig" disabled={!text}>↵</button>
      </div>
      <div className="cd-thought-hints">
        <div role="group" aria-label="Suggested searches" className="cd-thought-phrases">
          {suggestions.map(suggestion => <button key={suggestion} type="button" onClick={() => onDig(suggestion)}>{suggestion}</button>)}
        </div>
        {onAddFiles && <button className="cd-file-key" type="button" aria-label="Or add your own files" title="Add your own files" onClick={onAddFiles}><FolderIcon /></button>}
      </div>
    </form>
  );
}
