import { normalizeQuery } from '@lib/search';
import type { SearchResult } from '@lib/studio/types';
import { Close, Search } from '@modules/ui/Icons';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SearchField } from './SearchField';
import { SearchResults } from './SearchResults';

/** Wait for a pause in typing before a request. */
const DEBOUNCE_MS = 250;

type State =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'done'; results: Array<SearchResult> }
  | { kind: 'failed' };

/**
 * The search button in the navbar and the search it opens. A native dialog
 * keeps the focus inside and closes on Escape. Press "/" to open it.
 */
export function SearchDialog() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [state, setState] = useState<State>({ kind: 'idle' });

  const open = useCallback(() => {
    dialog.current?.showModal();
    input.current?.focus();
  }, []);

  const close = useCallback(() => dialog.current?.close(), []);

  // Leave the dialog when a result or the search page opens.
  useEffect(() => {
    router.events.on('routeChangeStart', close);

    return () => router.events.off('routeChangeStart', close);
  }, [router, close]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === '/' && event.target === document.body) {
        event.preventDefault();
        open();
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const normalized = normalizeQuery(query);

  useEffect(() => {
    if (!normalized) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      // Keep the last results on screen while the next ones load.
      setState((last) => (last.kind === 'done' ? last : { kind: 'loading' }));

      try {
        const response = await fetch(
          `/api/search?q=${encodeURIComponent(normalized)}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error(`Search answered ${response.status}`);
        }

        setState({ kind: 'done', results: await response.json() });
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

  // An empty or short query shows the hint, whatever the last request said.
  const shown: State = normalized ? state : { kind: 'idle' };

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label="Search films and shows"
        aria-haspopup="dialog"
        className="grid h-10 w-10 flex-none place-items-center rounded-full border border-white/10 bg-white/[.05] text-chalk transition-colors duration-200 ease-silk hover:bg-white/[.12]"
      >
        <Search width={18} height={18} />
      </button>

      <dialog
        ref={dialog}
        aria-label="Search"
        onClick={(event) => {
          // A click on the dimmed area outside the panel closes the dialog.
          if (event.target === dialog.current) {
            close();
          }
        }}
        className="m-0 h-full max-h-none w-full max-w-none border-0 bg-transparent p-0 text-chalk backdrop:bg-ink/70 backdrop:backdrop-blur-sm sm:mx-auto sm:mt-[12vh] sm:h-auto sm:max-w-[640px]"
      >
        <div className="flex h-full flex-col bg-ink-deep/95 px-5 pb-6 pt-5 backdrop-blur-2xl sm:h-auto sm:max-h-[72vh] sm:rounded-hero sm:border sm:border-white/15 sm:px-6">
          <div className="flex items-center gap-3">
            <SearchField
              value={query}
              onChange={setQuery}
              inputRef={input}
              className="flex-1"
            />
            <button
              type="button"
              onClick={close}
              aria-label="Close search"
              className="grid h-10 w-10 flex-none place-items-center rounded-full text-dim transition-colors duration-200 ease-silk hover:bg-white/[.12] hover:text-chalk"
            >
              <Close width={20} height={20} />
            </button>
          </div>

          <div aria-live="polite" className="mt-4 min-h-0 overflow-y-auto">
            {shown.kind === 'idle' && (
              <p className="px-1 py-3 text-[14px] text-dim">
                Type a film or show name.
              </p>
            )}
            {shown.kind === 'loading' && (
              <p className="px-1 py-3 text-[14px] text-dim">Searching…</p>
            )}
            {shown.kind === 'failed' && (
              <p className="px-1 py-3 text-[14px] text-dim">
                Search is not available now. Try again in a moment.
              </p>
            )}
            {shown.kind === 'done' &&
              (shown.results.length > 0 ? (
                <SearchResults results={shown.results} onPick={close} />
              ) : (
                <p className="px-1 py-3 text-[14px] text-dim">
                  {`No films or shows match “${normalized}”.`}
                </p>
              ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
