import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TONIGHT_FILTERS,
  describeTonightFilters,
  drawOrder,
  drawTonight,
  genresFor,
  isDefaultTonightFilters,
  lengthsFor,
  matchesAnyGenre,
  matchesGenre,
  matchesMood,
  normalizeTonightFilters,
  parseTonightQuery,
  toLengthCap,
  toMoodScore,
  toTonightDiscoverParams,
  toTonightHref,
  toTonightQuery,
  toTonightSeed,
  toUnit,
} from './tonight';
import type { TonightFilters } from './tonightTypes';
import type { MovieType } from './types';

/**
 * These tests pin the copy of the app's Tonight's pick. When one fails after
 * an edit, check the change against the app (see the header of `tonight.ts`).
 */

const TODAY = new Date('2026-12-18T20:00:00Z');
const TOMORROW = new Date('2026-12-19T20:00:00Z');

function filters(overrides: Partial<TonightFilters> = {}): TonightFilters {
  return { ...DEFAULT_TONIGHT_FILTERS, ...overrides };
}

function params(value: TonightFilters, today = TODAY) {
  return Object.fromEntries(toTonightDiscoverParams(value, today));
}

describe('parseTonightQuery', () => {
  it('gives the defaults for an empty or unknown query', () => {
    expect(parseTonightQuery({})).toEqual(DEFAULT_TONIGHT_FILTERS);
    expect(
      parseTonightQuery({
        type: 'anything',
        length: 'forever',
        mood: 'grumpy',
        genres: 'western',
        region: 'ZZ',
        services: 'netflix,-3,0',
      }),
    ).toEqual(DEFAULT_TONIGHT_FILTERS);
  });

  it('reads every key', () => {
    expect(
      parseTonightQuery({
        type: 'tv',
        length: 'under30',
        genres: 'comedy,drama',
        region: 'gb',
        services: '337,8',
      }),
    ).toEqual({
      medium: 'tv',
      length: 'under30',
      mood: null,
      genres: ['comedy', 'drama'],
      region: 'GB',
      services: [8, 337],
    });
  });

  it('takes the first value of a repeated key', () => {
    expect(parseTonightQuery({ type: ['tv', 'movie'] }).medium).toBe('tv');
  });

  it('keeps only a length the medium offers', () => {
    expect(parseTonightQuery({ length: 'under30' }).length).toBe('any');
    expect(parseTonightQuery({ type: 'tv', length: 'under100' }).length).toBe(
      'any',
    );
    expect(parseTonightQuery({ length: 'under120' }).length).toBe('under120');
  });

  it('lets a mood win over genres', () => {
    const parsed = parseTonightQuery({ mood: 'light', genres: 'comedy' });

    expect(parsed.mood).toBe('light');
    expect(parsed.genres).toEqual([]);
  });

  it('keeps genres the medium offers, once each, in the canonical order', () => {
    expect(
      parseTonightQuery({ genres: 'family,horror,action,horror,nope' }).genres,
    ).toEqual(['action', 'horror', 'family']);
    expect(
      parseTonightQuery({ type: 'tv', genres: 'horror,romance,comedy' }).genres,
    ).toEqual(['comedy']);
  });

  it('keeps services as positive integers, once each, sorted, at most 8', () => {
    expect(
      parseTonightQuery({ services: '9,2,x,2,1.5,10,3,4,5,6,7,8,1' }).services,
    ).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});

describe('toTonightQuery', () => {
  it('is empty for the defaults', () => {
    expect(toTonightQuery(DEFAULT_TONIGHT_FILTERS)).toBe('');
    expect(toTonightHref(DEFAULT_TONIGHT_FILTERS)).toBe('/tonight');
    expect(isDefaultTonightFilters(DEFAULT_TONIGHT_FILTERS)).toBe(true);
  });

  it('writes the keys in one order and leaves the defaults out', () => {
    const value = filters({
      services: [337, 8],
      region: 'DE',
      genres: ['drama', 'comedy'],
      length: 'under60',
      medium: 'tv',
    });

    expect(toTonightQuery(value)).toBe(
      'type=tv&length=under60&genres=comedy,drama&region=DE&services=8,337',
    );
    expect(toTonightHref(filters({ mood: 'edge' }))).toBe('/tonight?mood=edge');
    expect(isDefaultTonightFilters(filters({ mood: 'edge' }))).toBe(false);
  });

  it('round-trips through parseTonightQuery', () => {
    const cases: Array<TonightFilters> = [
      DEFAULT_TONIGHT_FILTERS,
      filters({ medium: 'tv', length: 'under30', mood: 'light' }),
      filters({ genres: ['horror', 'thriller'], region: 'HR' }),
      filters({ length: 'under100', services: [8, 9, 337] }),
    ];

    for (const value of cases) {
      const query = Object.fromEntries(
        new URLSearchParams(toTonightQuery(value)),
      );

      expect(parseTonightQuery(query)).toEqual(value);
    }
  });
});

describe('normalizeTonightFilters', () => {
  it('drops a length and genres the new medium does not offer', () => {
    expect(
      normalizeTonightFilters(
        filters({
          medium: 'tv',
          length: 'under100',
          genres: ['horror', 'comedy'],
        }),
      ),
    ).toEqual(filters({ medium: 'tv', genres: ['comedy'] }));
  });
});

describe('lengthsFor and genresFor', () => {
  it('offers film lengths for films and episode lengths for shows', () => {
    expect(lengthsFor('movie')).toEqual(['any', 'under100', 'under120']);
    expect(lengthsFor('tv')).toEqual(['any', 'under30', 'under60']);
    expect(toLengthCap('any')).toBeUndefined();
    expect(toLengthCap('under60')).toBe(60);
  });

  it('hides the genres TMDB has no TV genre for', () => {
    expect(genresFor('movie')).toHaveLength(12);
    expect(genresFor('tv')).not.toContain('horror');
    expect(genresFor('tv')).not.toContain('thriller');
    expect(genresFor('tv')).not.toContain('romance');
    expect(genresFor('tv')).toHaveLength(9);
  });
});

describe('moods', () => {
  it('sums the genres, as in the ADR', () => {
    expect(toMoodScore(['Comedy', 'Crime', 'Drama'], 'light')).toBe(0);
    expect(matchesMood(['Comedy', 'Crime', 'Drama'], 'light')).toBe(false);
    expect(toMoodScore(['Comedy', 'Drama'], 'light')).toBe(1.5);
    expect(matchesMood(['Comedy', 'Drama'], 'light')).toBe(true);
  });

  it('does not let a lone drama be something real', () => {
    expect(matchesMood(['Drama'], 'real')).toBe(false);
    expect(matchesMood(['Documentary'], 'real')).toBe(true);
  });
});

describe('genres', () => {
  it('reads only the leading genres', () => {
    expect(matchesGenre(['Horror', 'Romance'], 'horror')).toBe(true);
    expect(matchesGenre(['Animation', 'Action', 'Romance'], 'romance')).toBe(
      false,
    );
  });

  it('rules a title out by any of its genres', () => {
    expect(matchesGenre(['Romance', 'Drama', 'Horror'], 'romance')).toBe(false);
    expect(matchesGenre(['Family', 'Crime'], 'family')).toBe(false);
  });

  it('takes TV names for the same genre', () => {
    expect(matchesGenre(['Action & Adventure'], 'action')).toBe(true);
    expect(matchesGenre(['Sci-Fi & Fantasy'], 'scifi')).toBe(true);
    expect(matchesGenre(['Kids'], 'family')).toBe(true);
  });

  it('is a union, each genre with its own rules', () => {
    expect(matchesAnyGenre(['Horror', 'Romance'], ['horror', 'romance'])).toBe(
      true,
    );
    expect(matchesAnyGenre(['Western'], [])).toBe(true);
    expect(matchesAnyGenre(['Western'], ['comedy'])).toBe(false);
  });
});

describe('toTonightDiscoverParams', () => {
  it('asks for released, well-voted films, held past their cinema run', () => {
    expect(params(DEFAULT_TONIGHT_FILTERS)).toEqual({
      include_adult: 'false',
      language: 'en-US',
      page: '1',
      sort_by: 'popularity.desc',
      'primary_release_date.lte': '2026-09-25',
      'vote_count.gte': '300',
    });
  });

  it('asks shows up to today, with their own vote floor', () => {
    const result = params(filters({ medium: 'tv', length: 'under30' }));

    expect(result['first_air_date.lte']).toBe('2026-12-18');
    expect(result['vote_count.gte']).toBe('100');
    expect(result['with_runtime.lte']).toBe('30');
  });

  it('asks a mood for its core genres without the ruled-out ones', () => {
    const films = params(filters({ mood: 'light' }));
    const shows = params(filters({ medium: 'tv', mood: 'light' }));

    expect(films.with_genres).toBe('16|35|10751');
    expect(films.without_genres).toBe('27,53,10752');
    expect(shows.with_genres).toBe('16|35|10751|10762');
    expect(shows.without_genres).toBe('10768');
  });

  it('asks genres as a union, without what every genre rules out', () => {
    const horrorRomance = params(filters({ genres: ['horror', 'romance'] }));
    const comedyRomance = params(filters({ genres: ['comedy', 'romance'] }));
    const scifi = params(filters({ genres: ['scifi'], length: 'under100' }));

    expect(horrorRomance.with_genres).toBe('27|10749');
    expect(horrorRomance.without_genres).toBeUndefined();
    expect(comedyRomance.with_genres).toBe('35|10749');
    expect(comedyRomance.without_genres).toBe('27');
    expect(scifi.with_genres).toBe('878|14');
    expect(scifi['with_runtime.lte']).toBe('100');
  });

  it('asks by service in the region, streaming only, latest films too', () => {
    const result = params(filters({ region: 'GB', services: [337, 8] }));

    expect(result.with_watch_providers).toBe('8|337');
    expect(result.watch_region).toBe('GB');
    expect(result.with_watch_monetization_types).toBe('flatrate');
    expect(result['primary_release_date.lte']).toBe('2026-12-18');
  });

  it('sets the page', () => {
    expect(params(DEFAULT_TONIGHT_FILTERS).page).toBe('1');
    expect(
      toTonightDiscoverParams(DEFAULT_TONIGHT_FILTERS, TODAY, 2).get('page'),
    ).toBe('2');
  });
});

/** A discover result. Genre ids: 35 Comedy, 18 Drama, 80 Crime, 27 Horror. */
function title(
  id: number,
  genreIds: Array<number>,
  extra: Partial<MovieType> = {},
): MovieType {
  return {
    id: String(id),
    title: `Film ${id}`,
    overview: '',
    tagline: '',
    poster_path: `/p${id}.jpg`,
    backdrop_path: `/b${id}.jpg`,
    genre_ids: genreIds,
    vote_average: 7,
    release_date: '2020-05-01',
    ...extra,
  };
}

const PAGE = Array.from({ length: 20 }, (_, index) =>
  title(index + 1, index % 2 ? [35, 18] : [18, 35]),
);

describe('drawTonight', () => {
  it('maps a discover result to a pick', () => {
    const [pick] = drawTonight(
      [title(7, [35, 18], { vote_average: 7.46 })],
      DEFAULT_TONIGHT_FILTERS,
      TODAY,
    );

    expect(pick).toEqual({
      id: 7,
      type: 'movie',
      title: 'Film 7',
      year: '2020',
      overview: '',
      posterPath: '/p7.jpg',
      backdropPath: '/b7.jpg',
      genres: ['Comedy', 'Drama'],
      score: 75,
    });
  });

  it('keeps what fits the mood, with a poster, once each', () => {
    const picks = drawTonight(
      [
        title(1, [35, 80, 18]),
        title(2, [35, 18]),
        title(3, [35], { poster_path: '' }),
        title(2, [35, 18]),
        title(4, [27]),
      ],
      filters({ mood: 'light' }),
      TODAY,
    );

    expect(picks.map((pick) => pick.id)).toEqual([2]);
  });

  it('keeps what a genre leads', () => {
    const picks = drawTonight(
      [title(1, [18, 80, 35]), title(2, [35, 18]), title(3, [35, 27])],
      filters({ genres: ['comedy'] }),
      TODAY,
    );

    expect(picks.map((pick) => pick.id)).toEqual([2]);
  });

  it('draws the same order for one day and filters', () => {
    const first = drawTonight(PAGE, DEFAULT_TONIGHT_FILTERS, TODAY);
    const again = drawTonight(
      [...PAGE].reverse(),
      DEFAULT_TONIGHT_FILTERS,
      new Date('2026-12-18T01:00:00Z'),
    );

    expect(first).toHaveLength(20);
    expect(again.map((pick) => pick.id)).toEqual(first.map((pick) => pick.id));
  });

  it('draws another order the next day, and for other filters', () => {
    const today = drawTonight(PAGE, DEFAULT_TONIGHT_FILTERS, TODAY);
    const tomorrow = drawTonight(PAGE, DEFAULT_TONIGHT_FILTERS, TOMORROW);
    const shorter = drawTonight(PAGE, filters({ length: 'under120' }), TODAY);

    expect(tomorrow.map((pick) => pick.id)).not.toEqual(
      today.map((pick) => pick.id),
    );
    expect(shorter.map((pick) => pick.id)).not.toEqual(
      today.map((pick) => pick.id),
    );
  });

  it('gives a better score a larger chance, not the first place', () => {
    const page = [
      title(1, [35], { vote_average: 9 }),
      title(2, [35], { vote_average: 5 }),
    ];
    let firsts = 0;
    let days = 0;

    for (let day = 1; day <= 28; day += 1) {
      const date = new Date(Date.UTC(2026, 1, day));
      const [pick] = drawTonight(page, DEFAULT_TONIGHT_FILTERS, date);

      days += 1;
      firsts += pick.id === 1 ? 1 : 0;
    }

    expect(firsts).toBeGreaterThan(days / 2);
    expect(firsts).toBeLessThan(days);
  });
});

describe('the draw helpers', () => {
  it('toUnit stays in [0, 1) and is stable', () => {
    expect(toUnit('a')).toBe(toUnit('a'));
    expect(toUnit('a')).not.toBe(toUnit('b'));
    expect(toUnit('a')).toBeGreaterThanOrEqual(0);
    expect(toUnit('a')).toBeLessThan(1);
  });

  it('drawOrder does not move the others when an item leaves', () => {
    const items = ['a', 'b', 'c', 'd', 'e'];
    const order = drawOrder(items, String, () => 1, 'seed');
    const without = drawOrder(
      items.filter((item) => item !== 'c'),
      String,
      () => 1,
      'seed',
    );

    expect(without).toEqual(order.filter((item) => item !== 'c'));
  });

  it('toTonightSeed is the UTC day and the query', () => {
    expect(toTonightSeed(filters({ mood: 'edge' }), TODAY)).toBe(
      '2026-12-18|mood=edge',
    );
  });
});

describe('describeTonightFilters', () => {
  it('names the filters in a short phrase', () => {
    expect(describeTonightFilters(DEFAULT_TONIGHT_FILTERS)).toBe('Films');
    expect(
      describeTonightFilters(
        filters({ genres: ['comedy'], length: 'under100' }),
      ),
    ).toBe('Comedy films under 100 minutes');
    expect(
      describeTonightFilters(
        filters({ medium: 'tv', mood: 'light', length: 'under30' }),
      ),
    ).toBe('Light shows under 30 minutes');
    expect(
      describeTonightFilters(filters({ genres: ['horror', 'thriller'] })),
    ).toBe('Horror or thriller films');
    expect(
      describeTonightFilters(
        filters({ genres: ['action', 'comedy', 'animation'] }),
      ),
    ).toBe('Action, comedy or animated films');
  });

  it('names no region and no services', () => {
    expect(
      describeTonightFilters(filters({ region: 'DE', services: [8] })),
    ).toBe('Films');
  });
});
