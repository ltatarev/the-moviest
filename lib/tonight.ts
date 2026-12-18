import { getTitle, getYear } from './format';
import { type MoodRequest, toDiscoverParams } from './moods';
import { getGenreNames } from './tmdb';
import type {
  TonightFilters,
  TonightGenre,
  TonightLength,
  TonightMedium,
  TonightMood,
  TonightPick,
} from './tonightTypes';
import type { ContentType, MovieType } from './types';
import { DEFAULT_WATCH_REGION, isWatchRegion } from './watch';

/**
 * Tonight's pick of the Moviest app, for the web: the "Something new" pool
 * only, which is the TMDB catalog asked with the visitor's filters.
 *
 * Copied from the app on 2026-12-18:
 * - `Moviest/src/modules/discover/const.ts` (`TONIGHT_*` tables and
 *   `DISCOVER_MIN_VOTE_COUNT`)
 * - `Moviest/src/modules/discover/utils/tonightPool.ts` (`toCatalogRequest`)
 * - `Moviest/src/modules/discover/utils/tonightFilters.ts` (the fit rules)
 * - `Moviest/src/modules/discover/utils/tonightDraw.ts` (the draw)
 * - `Moviest/src/modules/widgets/const.ts` (`PICK_CINEMA_RUN_DAYS`)
 * - `Moviest/src/modules/tmdb/const.ts` (`TMDB_GENRE_CATALOG`)
 * - `Moviest/i18n/en_EN.json` → `discover.sections.tonightsPick.tune` (labels)
 *
 * A filter name must mean the same titles on the web and in the app. When the
 * app changes a table, copy the change here and update `tonight.test.ts`.
 *
 * Not here: "Anything" as a medium (one request is one medium, so the web asks
 * the visitor), "Fits my evening" (it reads the reader's history), the
 * watchlist and shared lists, and "Not tonight".
 *
 * This file does no fetching, so the browser can import it.
 */

/** The vote floor of every catalog request, by medium. */
export const DISCOVER_MIN_VOTE_COUNT: Record<ContentType, number> = {
  movie: 300,
  tv: 100,
};

/**
 * Days a film plays only in cinemas after it opens. A catalog film younger
 * than this is not something to watch tonight, unless a service streams it.
 */
export const PICK_CINEMA_RUN_DAYS = 84;

/** TMDB genre names to ids, by medium, as the catalog request reads them. */
export const TMDB_GENRE_CATALOG: Record<
  ContentType,
  Readonly<Record<string, number>>
> = {
  movie: {
    Action: 28,
    Adventure: 12,
    Animation: 16,
    Comedy: 35,
    Crime: 80,
    Documentary: 99,
    Drama: 18,
    Family: 10751,
    Fantasy: 14,
    History: 36,
    Horror: 27,
    Music: 10402,
    Mystery: 9648,
    Romance: 10749,
    'Science Fiction': 878,
    Thriller: 53,
    'TV Movie': 10770,
    War: 10752,
    Western: 37,
  },
  tv: {
    'Action & Adventure': 10759,
    Animation: 16,
    Comedy: 35,
    Crime: 80,
    Documentary: 99,
    Drama: 18,
    Family: 10751,
    Kids: 10762,
    Mystery: 9648,
    News: 10763,
    Reality: 10764,
    'Sci-Fi & Fantasy': 10765,
    Soap: 10766,
    Talk: 10767,
    'War & Politics': 10768,
    Western: 37,
  },
};

export const TONIGHT_MEDIUMS: ReadonlyArray<TonightMedium> = ['movie', 'tv'];

/**
 * The lengths each medium offers, in order. A film is held to its runtime and
 * a show to one episode, so a film cap would let every show through.
 */
export const TONIGHT_LENGTH_ORDER: Record<
  TonightMedium,
  ReadonlyArray<TonightLength>
> = {
  movie: ['any', 'under100', 'under120'],
  tv: ['any', 'under30', 'under60'],
};

/** The most minutes each length lets through, inclusive. */
export const TONIGHT_LENGTH_MAX_MINUTES: Record<
  Exclude<TonightLength, 'any'>,
  number
> = {
  under100: 100,
  under120: 120,
  under30: 30,
  under60: 60,
};

export const TONIGHT_MOODS: ReadonlyArray<TonightMood> = [
  'light',
  'edge',
  'real',
  'feelings',
];

/**
 * How much each genre leans a title toward a mood, by TMDB genre name in
 * English. A genre not named here counts 0. Film and TV names differ, so both
 * are listed.
 *
 * Most titles carry two or three genres, so the sum decides, not one genre:
 * In Bruges (Comedy, Crime, Drama) sums to 0 for "Something light", and a
 * comedy drama sums to 1.5 and stays in.
 */
export const TONIGHT_MOOD_WEIGHTS: Record<
  TonightMood,
  Readonly<Record<string, number>>
> = {
  edge: {
    Action: 1.5,
    'Action & Adventure': 1.5,
    Adventure: 0.5,
    Animation: -2,
    Comedy: -1.5,
    Crime: 1.5,
    Documentary: -1,
    Family: -3,
    Horror: 2,
    Kids: -3,
    Music: -1.5,
    Mystery: 1.5,
    Romance: -1,
    'Sci-Fi & Fantasy': 0.5,
    'Science Fiction': 0.5,
    Thriller: 2,
    War: 0.5,
    Western: 0.5,
  },
  feelings: {
    Action: -1.5,
    'Action & Adventure': -1.5,
    Animation: -0.5,
    Crime: -0.5,
    Documentary: -0.5,
    Drama: 1.5,
    Family: 0.5,
    Horror: -3,
    Kids: -2,
    Music: 1,
    Romance: 2,
    'Science Fiction': -1,
    Soap: 1.5,
    Thriller: -1,
    War: 0.5,
  },
  light: {
    Adventure: 0.5,
    Animation: 1.5,
    Comedy: 2,
    Crime: -1.5,
    Documentary: -1,
    Drama: -0.5,
    Family: 1.5,
    Fantasy: 0.5,
    History: -1.5,
    Horror: -3,
    Kids: 1.5,
    Music: 1,
    Mystery: -0.5,
    Reality: 1,
    Romance: 1,
    Talk: 1,
    Thriller: -2,
    War: -3,
    'War & Politics': -3,
  },
  real: {
    Animation: -2,
    Comedy: -0.5,
    Documentary: 3,
    Drama: 0.5,
    Family: -2,
    Fantasy: -3,
    History: 2,
    Horror: -2,
    Kids: -2,
    News: 2,
    'Sci-Fi & Fantasy': -3,
    'Science Fiction': -3,
    War: 1,
    'War & Politics': 1,
  },
};

/** The sum a title needs to fit a mood. A lone drama is not "Something real". */
export const TONIGHT_MOOD_FIT = 1;

/**
 * The weights the catalog request reads. A genre at `CORE` or more is asked
 * for (any of them). A genre at `RULED_OUT` or less is left out. The sum then
 * decides on the page that comes back.
 */
export const TONIGHT_MOOD_CATALOG = {
  CORE: 1.5,
  RULED_OUT: -2,
} as const;

export const TONIGHT_GENRES: ReadonlyArray<TonightGenre> = [
  'action',
  'comedy',
  'drama',
  'scifi',
  'horror',
  'thriller',
  'romance',
  'crime',
  'mystery',
  'animation',
  'documentary',
  'family',
];

/** The TMDB genre names each genre takes, film and TV names both. */
export const TONIGHT_GENRE_NAMES: Record<
  TonightGenre,
  ReadonlyArray<string>
> = {
  action: ['Action', 'Action & Adventure'],
  animation: ['Animation'],
  comedy: ['Comedy'],
  crime: ['Crime'],
  documentary: ['Documentary'],
  drama: ['Drama'],
  family: ['Family', 'Kids'],
  horror: ['Horror'],
  mystery: ['Mystery'],
  romance: ['Romance'],
  scifi: ['Science Fiction', 'Fantasy', 'Sci-Fi & Fantasy'],
  thriller: ['Thriller'],
};

/**
 * How many of a title's first genres a genre filter reads. TMDB lists the
 * genre that leads first, so a horror film with a love story is a romance, but
 * an action film with one (Animation, Action, Romance) is not.
 */
export const TONIGHT_GENRE_LEAD = 2;

/**
 * TMDB genre names that rule a title out of a genre, even when the genre
 * leads. Someone who asks for romance does not want a horror film.
 */
export const TONIGHT_GENRE_RULED_OUT: Partial<
  Record<TonightGenre, ReadonlyArray<string>>
> = {
  animation: ['Horror'],
  comedy: ['Horror'],
  family: ['Crime', 'Horror', 'Thriller', 'War', 'War & Politics'],
  romance: ['Horror', 'Thriller', 'War'],
};

/**
 * The same genres as TMDB ids. TMDB has no TV genre for horror, thriller or
 * romance, so "Shows" does not offer them.
 */
export const TONIGHT_GENRE_IDS: Record<
  TonightMedium,
  Record<TonightGenre, ReadonlyArray<number>>
> = {
  movie: {
    action: [28],
    animation: [16],
    comedy: [35],
    crime: [80],
    documentary: [99],
    drama: [18],
    family: [10751],
    horror: [27],
    mystery: [9648],
    romance: [10749],
    scifi: [878, 14],
    thriller: [53],
  },
  tv: {
    action: [10759],
    animation: [16],
    comedy: [35],
    crime: [80],
    documentary: [99],
    drama: [18],
    family: [10751, 10762],
    horror: [],
    mystery: [9648],
    romance: [],
    scifi: [10765],
    thriller: [],
  },
};

/** The app's English labels. */
export const TONIGHT_LABELS: {
  medium: Record<TonightMedium, string>;
  length: Record<TonightLength, string>;
  mood: Record<TonightMood, string>;
  genre: Record<TonightGenre, string>;
} = {
  medium: { movie: 'Films', tv: 'Shows' },
  length: {
    any: 'Any length',
    under100: 'Under 100 min',
    under120: 'Under 2h',
    under30: 'Under 30 min',
    under60: 'Under 1h',
  },
  mood: {
    edge: 'Edge of your seat',
    feelings: 'Big feelings',
    light: 'Something light',
    real: 'Something real',
  },
  genre: {
    action: 'Action',
    animation: 'Animation',
    comedy: 'Comedy',
    crime: 'Crime',
    documentary: 'Documentary',
    drama: 'Drama',
    family: 'Family',
    horror: 'Horror',
    mystery: 'Mystery',
    romance: 'Romance',
    scifi: 'Sci-fi & fantasy',
    thriller: 'Thriller',
  },
};

/** The most services a request names. More would be every service anyway. */
const MAX_SERVICES = 8;

export const DEFAULT_TONIGHT_FILTERS: TonightFilters = {
  medium: 'movie',
  length: 'any',
  mood: null,
  genres: [],
  region: DEFAULT_WATCH_REGION,
  services: [],
};

export function lengthsFor(medium: TonightMedium): Array<TonightLength> {
  return [...TONIGHT_LENGTH_ORDER[medium]];
}

/** The genres `medium` offers. A show has no TMDB genre for some of them. */
export function genresFor(medium: TonightMedium): Array<TonightGenre> {
  return TONIGHT_GENRES.filter(
    (genre) => TONIGHT_GENRE_IDS[medium][genre].length > 0,
  );
}

function isMedium(value: unknown): value is TonightMedium {
  return TONIGHT_MEDIUMS.includes(value as TonightMedium);
}

function isMood(value: unknown): value is TonightMood {
  return TONIGHT_MOODS.includes(value as TonightMood);
}

/** Positive integers, once each, smallest first, at most `MAX_SERVICES`. */
function toServices(values: ReadonlyArray<unknown>): Array<number> {
  const ids = values
    .map((value) =>
      typeof value === 'string' && /^\d+$/.test(value.trim())
        ? Number(value)
        : value,
    )
    .filter(
      (value): value is number =>
        typeof value === 'number' && Number.isSafeInteger(value) && value > 0,
    );

  return [...new Set(ids)].sort((a, b) => a - b).slice(0, MAX_SERVICES);
}

/**
 * The filters with every rule applied: the length is one the medium offers,
 * a mood clears the genres, the genres are ones the medium offers, once each
 * and in order, and the services are clean ids. The interface calls it after
 * each change, for example when a new medium no longer offers the length.
 */
export function normalizeTonightFilters(
  filters: TonightFilters,
): TonightFilters {
  const medium = isMedium(filters.medium)
    ? filters.medium
    : DEFAULT_TONIGHT_FILTERS.medium;
  const length = lengthsFor(medium).includes(filters.length)
    ? filters.length
    : DEFAULT_TONIGHT_FILTERS.length;
  const mood = isMood(filters.mood) ? filters.mood : null;
  // A mood wins over the genres: the two are one choice.
  const genres = mood
    ? []
    : genresFor(medium).filter((genre) =>
        (filters.genres ?? []).includes(genre),
      );
  const region = isWatchRegion(filters.region)
    ? filters.region
    : DEFAULT_WATCH_REGION;

  return {
    medium,
    length,
    mood,
    genres,
    region,
    services: toServices(filters.services ?? []),
  };
}

function first(value: string | Array<string> | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? '';
}

function toList(value: string): Array<string> {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * The filters in a URL query. An unknown or invalid value falls back to the
 * default, so any link opens a page.
 */
export function parseTonightQuery(
  query: Record<string, string | Array<string> | undefined>,
): TonightFilters {
  const medium = first(query.type);
  const length = first(query.length);
  const mood = first(query.mood);

  return normalizeTonightFilters({
    medium: medium as TonightMedium,
    length: length as TonightLength,
    mood: (mood || null) as TonightMood | null,
    genres: toList(first(query.genres)) as Array<TonightGenre>,
    region: first(query.region).toUpperCase() as TonightFilters['region'],
    services: toServices(toList(first(query.services))),
  });
}

/**
 * The canonical query string: the keys in one order, the defaults left out,
 * no leading `?`. Empty for the default filters. One set of filters has one
 * URL, so search engines see one page for it.
 */
export function toTonightQuery(filters: TonightFilters): string {
  const clean = normalizeTonightFilters(filters);
  const defaults = DEFAULT_TONIGHT_FILTERS;
  const entries: Array<[string, string]> = [
    ['type', clean.medium === defaults.medium ? '' : clean.medium],
    ['length', clean.length === defaults.length ? '' : clean.length],
    ['mood', clean.mood ?? ''],
    ['genres', clean.genres.join(',')],
    ['region', clean.region === defaults.region ? '' : clean.region],
    ['services', clean.services.join(',')],
  ];

  // Every value comes from a fixed list or is digits, so nothing needs escaping.
  return entries
    .filter(([, value]) => value !== '')
    .map(([key, value]) => `${key}=${value}`)
    .join('&');
}

export function toTonightHref(filters: TonightFilters): string {
  const query = toTonightQuery(filters);

  return query ? `/tonight?${query}` : '/tonight';
}

export function isDefaultTonightFilters(filters: TonightFilters): boolean {
  return toTonightQuery(filters) === '';
}

/** How a mood reads before "films" or "shows". */
const MOOD_WORDS: Record<TonightMood, string> = {
  edge: 'edge-of-your-seat',
  feelings: 'heartfelt',
  light: 'light',
  real: 'true-to-life',
};

/** How a genre reads before "films" or "shows". */
const GENRE_WORDS: Record<TonightGenre, string> = {
  action: 'action',
  animation: 'animated',
  comedy: 'comedy',
  crime: 'crime',
  documentary: 'documentary',
  drama: 'drama',
  family: 'family',
  horror: 'horror',
  mystery: 'mystery',
  romance: 'romance',
  scifi: 'sci-fi & fantasy',
  thriller: 'thriller',
};

/** How a length reads after "films" or "shows". */
const LENGTH_WORDS: Record<TonightLength, string> = {
  any: '',
  under100: 'under 100 minutes',
  under120: 'under 2 hours',
  under30: 'under 30 minutes',
  under60: 'under an hour',
};

/** "a", "a or b", "a, b or c". */
function joinOr(words: Array<string>): string {
  return words.length <= 1
    ? words.join('')
    : `${words.slice(0, -1).join(', ')} or ${words[words.length - 1]}`;
}

/**
 * A short noun phrase for headings and descriptions, for example "Films",
 * "Comedy films under 100 minutes" or "Light shows under 30 minutes". It
 * names no region and no services.
 */
export function describeTonightFilters(filters: TonightFilters): string {
  const clean = normalizeTonightFilters(filters);
  const lead = clean.mood
    ? MOOD_WORDS[clean.mood]
    : joinOr(clean.genres.map((genre) => GENRE_WORDS[genre]));
  const phrase = [
    lead,
    clean.medium === 'tv' ? 'shows' : 'films',
    LENGTH_WORDS[clean.length],
  ]
    .filter(Boolean)
    .join(' ');

  return phrase.charAt(0).toUpperCase() + phrase.slice(1);
}

/**
 * How well genres fit a mood: the sum of each genre's lean toward it. A title
 * fits at `TONIGHT_MOOD_FIT` or more, and fits better the higher it is.
 */
export function toMoodScore(
  genres: ReadonlyArray<string>,
  mood: TonightMood,
): number {
  const weights = TONIGHT_MOOD_WEIGHTS[mood];

  return genres.reduce((sum, genre) => sum + (weights[genre] ?? 0), 0);
}

export function matchesMood(
  genres: ReadonlyArray<string>,
  mood: TonightMood,
): boolean {
  return toMoodScore(genres, mood) >= TONIGHT_MOOD_FIT;
}

/**
 * True when `genre` leads the title (one of its first `TONIGHT_GENRE_LEAD`
 * genres) and no genre the title carries rules it out.
 */
export function matchesGenre(
  genres: ReadonlyArray<string>,
  genre: TonightGenre,
): boolean {
  const wanted = TONIGHT_GENRE_NAMES[genre];
  const ruledOut = TONIGHT_GENRE_RULED_OUT[genre] ?? [];

  return (
    genres.slice(0, TONIGHT_GENRE_LEAD).some((name) => wanted.includes(name)) &&
    !genres.some((name) => ruledOut.includes(name))
  );
}

/** True when the title matches any of `wanted`, or none is wanted. */
export function matchesAnyGenre(
  genres: ReadonlyArray<string>,
  wanted: ReadonlyArray<TonightGenre>,
): boolean {
  return (
    wanted.length === 0 || wanted.some((genre) => matchesGenre(genres, genre))
  );
}

/** The most minutes `length` lets through, or undefined for any length. */
export function toLengthCap(length: TonightLength): number | undefined {
  return length === 'any' ? undefined : TONIGHT_LENGTH_MAX_MINUTES[length];
}

/**
 * A number from 0 up to 1 for `text`, the same each time. FNV-1a, then a
 * final mix so that strings that differ by one character land far apart.
 */
export function toUnit(text: string): number {
  let hash = 0x811c9dc5;

  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }

  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35);
  hash ^= hash >>> 16;

  return (hash >>> 0) / 4294967296;
}

/** The weight a title with no fit at all still gets, so it can come up. */
const MIN_WEIGHT = 0.01;

/**
 * The items in a weighted random order that `seed` fixes: the same seed gives
 * the same order, and a heavier item comes first more often.
 *
 * Each item draws its own number from the seed and its id (weighted sampling
 * by Efraimidis and Spirakis), so one title more or less does not move the
 * others.
 */
export function drawOrder<T>(
  items: ReadonlyArray<T>,
  idOf: (item: T) => string,
  weightOf: (item: T) => number,
  seed: string,
): Array<T> {
  return items
    .map((item) => {
      const id = idOf(item);
      const weight = Math.max(MIN_WEIGHT, weightOf(item));

      return { id, item, key: Math.log(toUnit(`${seed}|${id}`)) / weight };
    })
    .sort((a, b) => b.key - a.key || (a.id < b.id ? -1 : 1))
    .map(({ item }) => item);
}

/** The ids of `medium` whose lean toward `mood` passes `test`. */
function toMoodGenreIds(
  medium: TonightMedium,
  mood: TonightMood,
  test: (weight: number) => boolean,
): Array<number> {
  const catalog = TMDB_GENRE_CATALOG[medium];

  return Object.entries(TONIGHT_MOOD_WEIGHTS[mood]).flatMap(([name, weight]) =>
    test(weight) && catalog[name] !== undefined ? [catalog[name]] : [],
  );
}

/**
 * The genre names that rule a title out of every one of `genres`. A name that
 * only some of them rule out can still fit another: "Horror or Romance" must
 * not leave out horror.
 */
function toRuledOutByAll(
  genres: ReadonlyArray<TonightGenre>,
): ReadonlyArray<string> {
  const [head, ...rest] = genres.map(
    (genre) => TONIGHT_GENRE_RULED_OUT[genre] ?? [],
  );

  return (head ?? []).filter((name) =>
    rest.every((names) => names.includes(name)),
  );
}

/**
 * The catalog request for the filters, as the app's `toCatalogRequest` builds
 * it. A mood asks for its core genres and leaves out the genres that rule a
 * title out; genres ask for any of their ids. The page then decides by the
 * mood's sum or the genre's lead (see `drawTonight`).
 */
export function toTonightRequest(filters: TonightFilters): MoodRequest {
  const { medium, mood, genres, length, region, services } =
    normalizeTonightFilters(filters);
  const catalog = TMDB_GENRE_CATALOG[medium];
  const anyGenreIds = mood
    ? toMoodGenreIds(
        medium,
        mood,
        (weight) => weight >= TONIGHT_MOOD_CATALOG.CORE,
      )
    : genres.flatMap((genre) => [...TONIGHT_GENRE_IDS[medium][genre]]);
  const withoutGenreIds = mood
    ? toMoodGenreIds(
        medium,
        mood,
        (weight) => weight <= TONIGHT_MOOD_CATALOG.RULED_OUT,
      )
    : toRuledOutByAll(genres).flatMap((name) =>
        catalog[name] === undefined ? [] : [catalog[name]],
      );

  return {
    mediaType: medium,
    sortBy: 'popularity.desc',
    anyGenreIds: anyGenreIds.length > 0 ? anyGenreIds : undefined,
    withoutGenreIds: withoutGenreIds.length > 0 ? withoutGenreIds : undefined,
    maxRuntimeMinutes: toLengthCap(length),
    minVoteCount: DISCOVER_MIN_VOTE_COUNT[medium],
    ...(services.length > 0
      ? { watchProviderIds: services, watchRegion: region }
      : {}),
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The TMDB discover parameters of the filters. Only what is out already: a
 * film is held to `PICK_CINEMA_RUN_DAYS` before `today`, so a film still only
 * in cinemas is not the answer for tonight. The app drops those from the page
 * by date; asking TMDB for them not to come keeps the page full. A request by
 * service gets only titles that stream, so it takes the latest films too.
 */
export function toTonightDiscoverParams(
  filters: TonightFilters,
  today: Date,
  page = 1,
): URLSearchParams {
  const request = toTonightRequest(filters);
  const releasedBy =
    request.mediaType === 'movie' && !request.watchProviderIds
      ? new Date(today.getTime() - PICK_CINEMA_RUN_DAYS * DAY_MS)
      : today;

  return toDiscoverParams(request, releasedBy, page);
}

/** "2026-12-18", the UTC day. */
function toUtcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * The seed of the draw: the UTC day and the filters. The pick holds for a day
 * and changes the next, and two sets of filters do not answer alike.
 */
export function toTonightSeed(filters: TonightFilters, today: Date): string {
  return `${toUtcDay(today)}|${toTonightQuery(filters)}`;
}

function toPick(title: MovieType, type: ContentType): TonightPick {
  return {
    id: Number(title.id),
    type,
    title: getTitle(title),
    year: getYear(title),
    overview: title.overview ?? '',
    posterPath: title.poster_path || null,
    backdropPath: title.backdrop_path || null,
    genres: getGenreNames(title.genre_ids, Number.POSITIVE_INFINITY),
    score: title.vote_average ? Math.round(title.vote_average * 10) : null,
  };
}

/**
 * The weight of a pick in the draw. Under a mood it is the mood's sum (1 or
 * more, since only fitting titles are drawn); otherwise 1. Then the TMDB
 * score scales it gently, from ×0.5 at no score to ×1.5 at 100%: a title at
 * 80% is about 1.2 times as likely as one at 60%. A better title has a larger
 * chance, not the first place, so the most popular title is not the answer
 * every night.
 */
function toWeight(pick: TonightPick, mood: TonightMood | null): number {
  const fit = mood ? toMoodScore(pick.genres, mood) : 1;

  return fit * (0.5 + (pick.score ?? 0) / 100);
}

/**
 * The titles of a discover page as picks, in the drawn order. A title fits by
 * the mood's sum or by a leading genre, as in the app; one with no poster is
 * left out, since the page has nothing to show for it.
 */
export function drawTonight(
  titles: Array<MovieType>,
  filters: TonightFilters,
  today: Date,
): Array<TonightPick> {
  const clean = normalizeTonightFilters(filters);
  const seen = new Set<number>();
  const picks = titles
    .map((title) => toPick(title, clean.medium))
    .filter((pick) => {
      if (!pick.posterPath || !Number.isFinite(pick.id) || seen.has(pick.id)) {
        return false;
      }

      seen.add(pick.id);

      return (
        (!clean.mood || matchesMood(pick.genres, clean.mood)) &&
        matchesAnyGenre(pick.genres, clean.genres)
      );
    });

  return drawOrder(
    picks,
    (pick) => `${pick.type}:${pick.id}`,
    (pick) => toWeight(pick, clean.mood),
    toTonightSeed(clean, today),
  );
}
