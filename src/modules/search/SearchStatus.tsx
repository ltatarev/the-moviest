import { SearchResults } from './SearchResults';
import type { SearchState } from './useTitleSearch';

type SearchStatusProps = {
  state: SearchState;
  /** The text for an empty query. Leave it out to show nothing. */
  hint?: string;
  onPick?: () => void;
  wide?: boolean;
};

/** What a search shows: a hint, progress, an error, or the results. */
export function SearchStatus({ state, hint, onPick, wide }: SearchStatusProps) {
  const message = (text: string) => (
    <p className="px-1 py-3 text-[14px] text-dim">{text}</p>
  );

  return (
    <div aria-live="polite">
      {state.kind === 'idle' && hint && message(hint)}
      {state.kind === 'loading' && message('Searching…')}
      {state.kind === 'failed' &&
        message('Search is not available now. Try again in a moment.')}
      {state.kind === 'done' &&
        (state.results.length > 0 ? (
          <SearchResults results={state.results} onPick={onPick} wide={wide} />
        ) : (
          message(`No films or shows match “${state.query}”.`)
        ))}
    </div>
  );
}
