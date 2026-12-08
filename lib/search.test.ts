import { describe, expect, it } from 'vitest';
import { MAX_QUERY, normalizeQuery } from './search';

describe('normalizeQuery', () => {
  it('trims the query', () => {
    expect(normalizeQuery('  dune ')).toBe('dune');
  });

  it('rejects a missing, short or long query', () => {
    expect(normalizeQuery(undefined)).toBeNull();
    expect(normalizeQuery(['dune'])).toBeNull();
    expect(normalizeQuery(' a ')).toBeNull();
    expect(normalizeQuery('a'.repeat(MAX_QUERY + 1))).toBeNull();
  });
});
