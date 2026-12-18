import type { Service } from './regional';
import type { ContentType } from './types';
import type { WatchRegion, WatchRegions } from './watch';

/**
 * The shared types of `/tonight`, the public "what to watch tonight" page.
 *
 * It is the app's Tonight's pick with the "Something new" pool only: the
 * TMDB catalog, no library, nothing stored about the visitor.
 */

/** Films or shows. One request is one medium, as in the app. */
export type TonightMedium = ContentType;

/** A film is held to its runtime and a show to one episode. */
export type TonightLength =
  'any' | 'under100' | 'under120' | 'under30' | 'under60';

export type TonightMood = 'edge' | 'feelings' | 'light' | 'real';

export type TonightGenre =
  | 'action'
  | 'animation'
  | 'comedy'
  | 'crime'
  | 'documentary'
  | 'drama'
  | 'family'
  | 'horror'
  | 'mystery'
  | 'romance'
  | 'scifi'
  | 'thriller';

/**
 * What the visitor asked for. It lives in the URL query, already checked:
 * the length is one the medium offers, a mood and genres are never both
 * set, and the services belong to the region.
 */
export type TonightFilters = {
  medium: TonightMedium;
  length: TonightLength;
  mood: TonightMood | null;
  /** A union: a title that matches any one of them fits. */
  genres: Array<TonightGenre>;
  region: WatchRegion;
  /** TMDB provider ids in `region`. Empty means any service. */
  services: Array<number>;
};

/** One title the page can offer, from a discover page. */
export type TonightPick = {
  id: number;
  type: ContentType;
  title: string;
  /** "2024", or empty when TMDB has no date. */
  year: string;
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
  /** English genre names, in TMDB's order. */
  genres: Array<string>;
  /** Percentage, 0–100. Null when nobody has voted yet. */
  score: number | null;
};

/** What only the title's own record holds. Asked for one pick at a time. */
export type TonightPickDetail = {
  id: number;
  type: ContentType;
  tagline: string;
  /** Film runtime or episode runtime, in minutes. */
  runtimeMinutes: number | null;
  /** The runtime as the detail page writes it, for example "1h 47m". */
  length: string;
  /** Offers by region. The browser chooses the region to show. */
  watch: WatchRegions;
};

/** Everything the page renders for one set of filters. */
export type TonightResult = {
  filters: TonightFilters;
  /** The drawn order: the pick first, then the runners-up. Empty when nothing fits. */
  picks: Array<TonightPick>;
  /** The record of `picks[0]`. Null when there is no pick or the request failed. */
  detail: TonightPickDetail | null;
  /** The service chips of `filters.region`. */
  services: Array<Service>;
};
