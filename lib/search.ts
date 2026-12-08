/** Shorter queries match too much to be useful. */
export const MIN_QUERY = 2;
export const MAX_QUERY = 100;

/** The trimmed query, or null when it is too short, too long or missing. */
export function normalizeQuery(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const query = value.trim();

  return query.length >= MIN_QUERY && query.length <= MAX_QUERY ? query : null;
}
