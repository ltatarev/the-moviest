import { describe, expect, it } from 'vitest';
import { DEFAULT_TONIGHT_FILTERS, parseTonightQuery } from './tonight';
import { isCanonicalTonightQuery } from './tonightUrl';

function check(search: string): boolean {
  return isCanonicalTonightQuery(
    search,
    parseTonightQuery(Object.fromEntries(new URLSearchParams(search))),
  );
}

describe('isCanonicalTonightQuery', () => {
  it('accepts the canonical query and the bare page', () => {
    expect(check('')).toBe(true);
    expect(check('type=tv&length=under30')).toBe(true);
    expect(check('?genres=comedy,drama&region=GB&services=8,337')).toBe(true);
  });

  it('ignores keys that are not filters', () => {
    expect(check('utm_source=news&type=tv')).toBe(true);
    expect(isCanonicalTonightQuery('fbclid=1', DEFAULT_TONIGHT_FILTERS)).toBe(
      true,
    );
  });

  it('compares values decoded', () => {
    expect(check('genres=comedy%2Cdrama')).toBe(true);
  });

  it('rejects defaults, other orders, other cases and invalid values', () => {
    expect(check('type=movie')).toBe(false);
    expect(check('length=under30&type=tv')).toBe(false);
    expect(check('region=gb')).toBe(false);
    expect(check('genres=drama,comedy')).toBe(false);
    expect(check('mood=nope')).toBe(false);
    expect(check('type=tv&type=movie')).toBe(false);
  });
});
