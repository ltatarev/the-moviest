import { DEFAULT_TONIGHT_FILTERS, toTonightQuery } from './tonight';
import type { TonightFilters } from './tonightTypes';

/**
 * Fixed `/tonight/[slug]` pages, one for each search people make, such as
 * "comedy movies under 100 minutes". Each is a set of filters with its own
 * title and heading, so it can be indexed on its own.
 *
 * Slugs and titles say "movies", the word people search for. Headings and
 * descriptions say "films", as the rest of the site does.
 */
export type TonightPreset = {
  slug: string;
  filters: TonightFilters;
  /** The page title, without the site name. */
  title: string;
  /** The h1. */
  heading: string;
  /** The meta description, and the line under the heading. */
  description: string;
  /** A short name for a link pill. */
  label: string;
};

function filtersOf(changes: Partial<TonightFilters>): TonightFilters {
  return { ...DEFAULT_TONIGHT_FILTERS, ...changes };
}

/** "One comedy film … tonight, with runners-up and where to stream them." */
function describe(what: string): string {
  return `One ${what} to watch tonight, from The Movie Database's catalog, with runners-up and where to stream them. A new pick each day.`;
}

export const TONIGHT_PRESETS: ReadonlyArray<TonightPreset> = [
  {
    slug: 'comedy-movies-under-100-minutes',
    filters: filtersOf({ genres: ['comedy'], length: 'under100' }),
    title: 'Comedy movies under 100 minutes to watch tonight',
    heading: 'Comedy films under 100 minutes',
    description: describe('comedy film under 100 minutes'),
    label: 'Short comedies',
  },
  {
    slug: 'feel-good-movies',
    filters: filtersOf({ mood: 'light' }),
    title: 'Feel-good movies to watch tonight',
    heading: 'Something light for tonight',
    description: describe('light, feel-good film'),
    label: 'Something light',
  },
  {
    slug: 'thriller-movies',
    filters: filtersOf({ genres: ['thriller'] }),
    title: 'Thriller movies to watch tonight',
    heading: 'Thriller films',
    description: describe('thriller'),
    label: 'Thrillers',
  },
  {
    slug: 'edge-of-your-seat-movies',
    filters: filtersOf({ mood: 'edge' }),
    title: 'Edge-of-your-seat movies to watch tonight',
    heading: 'Edge-of-your-seat films',
    description: describe('edge-of-your-seat film'),
    label: 'Edge of your seat',
  },
  {
    slug: 'horror-movies',
    filters: filtersOf({ genres: ['horror'] }),
    title: 'Horror movies to watch tonight',
    heading: 'Horror films',
    description: describe('horror film'),
    label: 'Horror',
  },
  {
    slug: 'romance-movies',
    filters: filtersOf({ genres: ['romance'] }),
    title: 'Romance movies to watch tonight',
    heading: 'Romance films',
    description: describe('romance film'),
    label: 'Romance',
  },
  {
    slug: 'family-movies',
    filters: filtersOf({ genres: ['family'] }),
    title: 'Family movies to watch tonight',
    heading: 'Family films',
    description: describe('family film'),
    label: 'Family',
  },
  {
    slug: 'animated-movies',
    filters: filtersOf({ genres: ['animation'] }),
    title: 'Animated movies to watch tonight',
    heading: 'Animated films',
    description: describe('animated film'),
    label: 'Animation',
  },
  {
    slug: 'sci-fi-and-fantasy-movies',
    filters: filtersOf({ genres: ['scifi'] }),
    title: 'Sci-fi and fantasy movies to watch tonight',
    heading: 'Sci-fi and fantasy films',
    description: describe('sci-fi or fantasy film'),
    label: 'Sci-fi & fantasy',
  },
  {
    slug: 'drama-movies',
    filters: filtersOf({ genres: ['drama'] }),
    title: 'Drama movies to watch tonight',
    heading: 'Drama films',
    description: describe('drama'),
    label: 'Drama',
  },
  {
    slug: 'documentaries',
    filters: filtersOf({ genres: ['documentary'] }),
    title: 'Documentaries to watch tonight',
    heading: 'Documentaries',
    description: describe('documentary'),
    label: 'Documentaries',
  },
  {
    slug: 'short-tv-shows-under-30-minutes',
    filters: filtersOf({ medium: 'tv', length: 'under30' }),
    title: 'Short TV shows under 30 minutes to watch tonight',
    heading: 'Shows with episodes under 30 minutes',
    description: describe('show with episodes under 30 minutes'),
    label: 'Short shows',
  },
  {
    slug: 'comedy-shows',
    filters: filtersOf({ medium: 'tv', genres: ['comedy'] }),
    title: 'Comedy TV shows to watch tonight',
    heading: 'Comedy shows',
    description: describe('comedy show'),
    label: 'Comedy shows',
  },
  {
    slug: 'crime-shows',
    filters: filtersOf({ medium: 'tv', genres: ['crime'] }),
    title: 'Crime TV shows to watch tonight',
    heading: 'Crime shows',
    description: describe('crime show'),
    label: 'Crime shows',
  },
];

export function getTonightPreset(slug: string): TonightPreset | undefined {
  return TONIGHT_PRESETS.find((preset) => preset.slug === slug);
}

/** The preset with exactly these filters, so its URL can stand in for them. */
export function findTonightPreset(
  filters: TonightFilters,
): TonightPreset | undefined {
  const query = toTonightQuery(filters);

  return TONIGHT_PRESETS.find(
    (preset) => toTonightQuery(preset.filters) === query,
  );
}

/** The path of a preset page. */
export function toTonightPresetPath(preset: TonightPreset): string {
  return `/tonight/${preset.slug}`;
}

/**
 * Other presets to link from a preset page: the same medium first, in list
 * order, then the rest.
 */
export function getSiblingPresets(
  preset: TonightPreset,
  count = 5,
): Array<TonightPreset> {
  const others = TONIGHT_PRESETS.filter((item) => item.slug !== preset.slug);
  const sameMedium = others.filter(
    (item) => item.filters.medium === preset.filters.medium,
  );
  const otherMedium = others.filter(
    (item) => item.filters.medium !== preset.filters.medium,
  );

  return [...sameMedium.slice(0, count - 1), ...otherMedium].slice(0, count);
}
