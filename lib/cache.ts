import type { ServerResponse } from 'node:http';

/**
 * Cache header for public server-rendered pages.
 * The Vercel CDN keeps a page for 5 minutes and serves a stale copy for up to
 * 1 day while it renders a new copy. Repeated requests do not run the function.
 */
export const PUBLIC_PAGE_CACHE =
  'public, max-age=0, s-maxage=300, stale-while-revalidate=86400';

export function setPublicPageCache(res: ServerResponse): void {
  res.setHeader('Cache-Control', PUBLIC_PAGE_CACHE);
}

/**
 * Cache header for pages that are slow to build and change slowly, such as
 * the episode ratings: up to 19 seasons in each request to TMDB. The CDN
 * keeps them for 6 hours.
 */
export const SLOW_PAGE_CACHE =
  'public, max-age=0, s-maxage=21600, stale-while-revalidate=86400';

export function setSlowPageCache(res: ServerResponse): void {
  res.setHeader('Cache-Control', SLOW_PAGE_CACHE);
}

/** The longest the CDN keeps a daily page, even early in the day. */
const DAILY_MAX_AGE = 3600;

/** The shortest, so a request just before midnight still gets a cached copy. */
const DAILY_MIN_AGE = 60;

/**
 * Cache header for a page that changes each UTC day, such as `/tonight`.
 * The CDN keeps it for up to 1 hour, and never past the next UTC midnight.
 * A stale copy is served for at most 10 minutes while a new one renders, so
 * yesterday's pick does not outlive midnight by more than that.
 */
export function getDailyPageCache(now: Date): string {
  const midnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
  );
  const untilMidnight = Math.floor((midnight - now.getTime()) / 1000);
  const maxAge = Math.min(
    DAILY_MAX_AGE,
    Math.max(DAILY_MIN_AGE, untilMidnight),
  );

  return `public, max-age=0, s-maxage=${maxAge}, stale-while-revalidate=600`;
}

export function setDailyPageCache(res: ServerResponse, now: Date): void {
  res.setHeader('Cache-Control', getDailyPageCache(now));
}

/**
 * Cache header for film and show pages. Their records change slowly and
 * crawlers visit a lot of them, so the CDN keeps each for 1 day.
 */
export const TITLE_PAGE_CACHE =
  'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800';

export function setTitlePageCache(res: ServerResponse): void {
  res.setHeader('Cache-Control', TITLE_PAGE_CACHE);
}
