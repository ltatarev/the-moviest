import { toTonightQuery } from './tonight';
import type { TonightFilters } from './tonightTypes';

/** The query keys that `parseTonightQuery` reads. Any other key is ignored. */
export const TONIGHT_QUERY_KEYS: ReadonlyArray<string> = [
  'type',
  'length',
  'mood',
  'genres',
  'region',
  'services',
];

function toEntries(search: string): Array<string> {
  return [...new URLSearchParams(search)]
    .filter(([key]) => TONIGHT_QUERY_KEYS.includes(key))
    .map(([key, value]) => `${key}=${value}`);
}

/**
 * True when the filter keys of `search` (a query string, with or without
 * `?`) are already the canonical query of `filters`: the same keys, in the
 * same order, with the same values. Other keys, such as `utm_source`, do not
 * count. Values are compared decoded, so `%2C` and `,` are the same.
 */
export function isCanonicalTonightQuery(
  search: string,
  filters: TonightFilters,
): boolean {
  const asked = toEntries(search);
  const canonical = toEntries(toTonightQuery(filters));

  return (
    asked.length === canonical.length &&
    asked.every((entry, i) => entry === canonical[i])
  );
}
