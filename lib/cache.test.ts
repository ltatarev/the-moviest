import { describe, expect, it } from 'vitest';
import { getDailyPageCache } from './cache';

describe('getDailyPageCache', () => {
  it('keeps a page for 1 hour early in the day', () => {
    expect(getDailyPageCache(new Date('2026-12-18T09:00:00Z'))).toBe(
      'public, max-age=0, s-maxage=3600, stale-while-revalidate=600',
    );
  });

  it('never keeps a page past the next UTC midnight', () => {
    expect(getDailyPageCache(new Date('2026-12-18T23:50:00Z'))).toContain(
      's-maxage=600,',
    );
  });

  it('keeps a page for 1 minute in the last minute of the day', () => {
    expect(getDailyPageCache(new Date('2026-12-18T23:59:30Z'))).toContain(
      's-maxage=60,',
    );
  });
});
