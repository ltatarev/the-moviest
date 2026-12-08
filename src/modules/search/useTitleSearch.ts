import { normalizeQuery } from '@lib/search';
import type { SearchResult } from '@lib/studio/types';
import { useEffect, useRef, useState } from 'react';

/** Wait for a pause in typing before a request. */
const DEBOUNCE_MS = 250;

export type SearchState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'done'; query: string; results: Array<SearchResult> }
  | { kind: 'failed' };

/** Results the server already found, for example on `/discover?q=dune`. */
export type InitialSearch = { query: string; results: Array<SearchResult> };

/**
 * Searches films and shows as the visitor types. The last results stay on
 * screen while the next ones load. An empty or short query gives `idle`.
 */
export function useTitleSearch(
  query: string,
  initial?: InitialSearch | null,
): SearchState {
  const [state, setState] = useState<SearchState>(
    initial ? { kind: 'done', ...initial } : { kind: 'idle' },
  );
  // The server already answered this query: do not ask again.
  const answered = useRef(initial?.query ?? null);
  const normalized = normalizeQuery(query);

  useEffect(() => {
    if (!normalized || normalized === answered.current) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setState((last) => (last.kind === 'done' ? last : { kind: 'loading' }));

      try {
        const response = await fetch(
          `/api/search?q=${encodeURIComponent(normalized)}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error(`Search answered ${response.status}`);
        }

        answered.current = normalized;
        setState({
          kind: 'done',
          query: normalized,
          results: await response.json(),
        });
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error(error);
          setState({ kind: 'failed' });
        }
      }
    }, DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [normalized]);

  return normalized ? state : { kind: 'idle' };
}
