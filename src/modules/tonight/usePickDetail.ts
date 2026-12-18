import type { TonightPick, TonightPickDetail } from '@lib/tonightTypes';
import { useEffect, useState } from 'react';

/** A record, null when the request failed, undefined while it loads. */
export type PickDetailState = TonightPickDetail | null | undefined;

function keyOf(pick: TonightPick): string {
  return `${pick.type}:${pick.id}`;
}

async function load(
  pick: TonightPick,
  signal: AbortSignal,
): Promise<TonightPickDetail | null> {
  const params = new URLSearchParams({
    type: pick.type,
    id: String(pick.id),
  });
  const response = await fetch(`/api/tonight/detail?${params}`, { signal });

  // 404 means TMDB has no record. The card then shows what the pick holds.
  return response.ok ? response.json() : null;
}

/**
 * The record of the pick on show: runtime and offers. The server sends the
 * first one. The others load when "Not tonight" reaches them, once each.
 * A failed request leaves the card as it is, with no error shown.
 */
export function usePickDetail(
  pick: TonightPick | undefined,
  initial: TonightPickDetail | null,
): PickDetailState {
  const [details, setDetails] = useState<
    Record<string, TonightPickDetail | null>
  >({});
  const key = pick ? keyOf(pick) : '';
  // The server's record, for the first pick of the filters on show.
  const sent =
    initial && `${initial.type}:${initial.id}` === key ? initial : null;
  const known = !pick || sent !== null || key in details;

  useEffect(() => {
    if (!pick || known) {
      return;
    }

    const controller = new AbortController();

    load(pick, controller.signal)
      .then((detail) => setDetails((all) => ({ ...all, [key]: detail })))
      .catch((error: unknown) => {
        if ((error as Error).name !== 'AbortError') {
          setDetails((all) => ({ ...all, [key]: null }));
        }
      });

    return () => controller.abort();
  }, [pick, key, known]);

  if (!pick) {
    return null;
  }

  return sent ?? details[key];
}
