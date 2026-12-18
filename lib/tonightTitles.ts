import { formatRuntime } from './format';
import { fetchServices, type Service } from './regional';
import { API_BASE_URL, fetchResults, getDiscoverEndpoint } from './tmdb';
import {
  drawTonight,
  normalizeTonightFilters,
  toTonightDiscoverParams,
} from './tonight';
import type {
  TonightFilters,
  TonightPickDetail,
  TonightResult,
} from './tonightTypes';
import { getEnvString } from './env';
import type { ContentType, MovieType, TitleResponseType } from './types';
import { toWatchRegions } from './watch';

/**
 * The server side of `/tonight`: the catalog pages, the draw, and the record
 * of the pick. A failed TMDB request gives fewer titles, never an error.
 */

/** How many picks the page holds: the pick and its runners-up. */
export const TONIGHT_PICK_COUNT = 12;

/** Two discover pages give the draw room without a slow page. */
const PAGES = [1, 2];

/** The discover pages of the filters, joined, each title once. */
async function fetchCatalog(
  filters: TonightFilters,
  today: Date,
): Promise<Array<MovieType>> {
  const lists = await Promise.all(
    PAGES.map((page) =>
      fetchResults(
        getDiscoverEndpoint(
          filters.medium,
          toTonightDiscoverParams(filters, today, page),
        ),
      ),
    ),
  );
  const seen = new Set<string>();

  return lists.flat().filter((title) => {
    const key = String(title.id);

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);

    return true;
  });
}

/** The filters with only the services that the region has. */
function withRegionServices(
  filters: TonightFilters,
  services: Array<Service>,
): TonightFilters {
  const known = new Set(services.map((service) => service.id));

  return {
    ...filters,
    services: filters.services.filter((id) => known.has(id)),
  };
}

/**
 * Everything the page renders for one set of filters. Services the region
 * does not have are dropped before the catalog is asked, so the request and
 * the returned filters agree. Without services the chips and the catalog are
 * asked together; with them, the chips come first.
 */
export async function fetchTonight(
  asked: TonightFilters,
  today: Date,
): Promise<TonightResult> {
  const filters = normalizeTonightFilters(asked);
  let checked: TonightFilters;
  let services: Array<Service>;
  let titles: Array<MovieType>;

  if (filters.services.length === 0) {
    checked = filters;
    [services, titles] = await Promise.all([
      fetchServices(filters.region),
      fetchCatalog(filters, today),
    ]);
  } else {
    services = await fetchServices(filters.region);
    checked = withRegionServices(filters, services);
    titles = await fetchCatalog(checked, today);
  }

  const picks = drawTonight(titles, checked, today).slice(
    0,
    TONIGHT_PICK_COUNT,
  );
  const detail = picks[0]
    ? await fetchTonightDetail(picks[0].type, picks[0].id)
    : null;

  return { filters: checked, picks, detail, services };
}

/** A show's record, with the runtime of its last episode. */
type TonightTitleResponse = TitleResponseType & {
  last_episode_to_air?: { runtime?: number | null } | null;
};

/**
 * Minutes for one sitting: a film's runtime, or a show's episode runtime.
 * TMDB often leaves `episode_run_time` empty now, so the last episode stands
 * in for it.
 */
function toRuntimeMinutes(
  title: TonightTitleResponse,
  type: ContentType,
): number | null {
  const minutes =
    type === 'tv'
      ? title.episode_run_time?.[0] || title.last_episode_to_air?.runtime
      : title.runtime;

  return minutes || null;
}

/**
 * What only the title's own record holds: the tagline, the runtime and the
 * offers by region. Null when the request fails.
 */
export async function fetchTonightDetail(
  type: ContentType,
  id: number,
): Promise<TonightPickDetail | null> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/${type}/${id}?api_key=${getEnvString('TMDB_KEY')}` +
        '&language=en-US&append_to_response=watch/providers',
    );

    if (!response.ok) {
      console.error(`TMDB title failed: ${response.status}`);

      return null;
    }

    const title = (await response.json()) as TonightTitleResponse;
    const runtimeMinutes = toRuntimeMinutes(title, type);

    return {
      id,
      type,
      tagline: title.tagline ?? '',
      runtimeMinutes,
      length: formatRuntime(runtimeMinutes ?? undefined),
      watch: toWatchRegions(title['watch/providers']),
    };
  } catch (error) {
    console.error('TMDB title failed', error);

    return null;
  }
}
