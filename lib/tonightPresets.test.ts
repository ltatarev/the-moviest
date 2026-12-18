import { describe, expect, it } from 'vitest';
import { DESCRIPTION_LIMIT } from './seo';
import {
  DEFAULT_TONIGHT_FILTERS,
  isDefaultTonightFilters,
  normalizeTonightFilters,
  parseTonightQuery,
  toTonightQuery,
} from './tonight';
import {
  findTonightPreset,
  getSiblingPresets,
  getTonightPreset,
  TONIGHT_PRESETS,
} from './tonightPresets';

function toQueryObject(query: string): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(query));
}

describe('TONIGHT_PRESETS', () => {
  it('has unique slugs that read like a URL', () => {
    const slugs = TONIGHT_PRESETS.map((preset) => preset.slug);

    expect(new Set(slugs).size).toBe(slugs.length);

    for (const slug of slugs) {
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
  });

  it('keeps each set of filters through the URL unchanged', () => {
    for (const preset of TONIGHT_PRESETS) {
      const query = toTonightQuery(preset.filters);

      expect(preset.filters).toEqual(normalizeTonightFilters(preset.filters));
      expect(parseTonightQuery(toQueryObject(query))).toEqual(preset.filters);
    }
  });

  it('never equals the default filters or another preset', () => {
    const queries = TONIGHT_PRESETS.map((preset) =>
      toTonightQuery(preset.filters),
    );

    expect(new Set(queries).size).toBe(queries.length);

    for (const preset of TONIGHT_PRESETS) {
      expect(isDefaultTonightFilters(preset.filters)).toBe(false);
    }
  });

  it('writes descriptions that search engines show whole', () => {
    for (const preset of TONIGHT_PRESETS) {
      expect(preset.description.length).toBeLessThanOrEqual(DESCRIPTION_LIMIT);
    }
  });
});

describe('getTonightPreset', () => {
  it('finds a preset by slug', () => {
    expect(getTonightPreset('horror-movies')?.filters.genres).toEqual([
      'horror',
    ]);
    expect(getTonightPreset('nope')).toBeUndefined();
  });
});

describe('findTonightPreset', () => {
  it('finds the preset with the same filters', () => {
    expect(
      findTonightPreset({
        ...DEFAULT_TONIGHT_FILTERS,
        length: 'under100',
        genres: ['comedy'],
      })?.slug,
    ).toBe('comedy-movies-under-100-minutes');
  });

  it('finds none for the defaults or other filters', () => {
    expect(findTonightPreset(DEFAULT_TONIGHT_FILTERS)).toBeUndefined();
    expect(
      findTonightPreset({
        ...DEFAULT_TONIGHT_FILTERS,
        genres: ['horror'],
        region: 'GB',
      }),
    ).toBeUndefined();
  });
});

describe('getSiblingPresets', () => {
  it('links other presets, the same medium first', () => {
    const preset = getTonightPreset('crime-shows')!;
    const siblings = getSiblingPresets(preset, 4);

    expect(siblings).toHaveLength(4);
    expect(siblings.map((item) => item.slug)).not.toContain('crime-shows');
    expect(siblings[0].filters.medium).toBe('tv');
    expect(siblings.some((item) => item.filters.medium === 'movie')).toBe(true);
  });
});
