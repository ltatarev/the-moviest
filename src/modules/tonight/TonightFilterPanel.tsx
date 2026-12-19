import type { Service } from '@lib/regional';
import {
  DEFAULT_TONIGHT_FILTERS,
  genresFor,
  lengthsFor,
  normalizeTonightFilters,
  TONIGHT_LABELS,
  TONIGHT_MEDIUMS,
  TONIGHT_MOODS,
  toTonightHref,
} from '@lib/tonight';
import { findTonightPreset, toTonightPresetPath } from '@lib/tonightPresets';
import type { TonightFilters } from '@lib/tonightTypes';
import { isWatchRegion, regionName, WATCH_REGIONS } from '@lib/watch';
import { RegionSelect } from '@modules/ui/RegionSelect';
import {
  savePreferredRegion,
  usePreferredRegion,
} from '@modules/ui/watchRegion';
import cn from 'classnames';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useId, type ReactNode } from 'react';
import { FilterOption } from './FilterOption';

type TonightFilterPanelProps = {
  filters: TonightFilters;
  /** The service chips of `filters.region`. */
  services: Array<Service>;
  /** The URL the router is loading, or null. */
  pending: string | null;
};

/**
 * The page that `next` opens, with every rule of the filters applied.
 * Filters that equal a landing page link to it directly, so the visitor and
 * the crawler skip the redirect from `/tonight?…`.
 */
export function hrefFor(next: TonightFilters): string {
  const filters = normalizeTonightFilters(next);
  const preset = findTonightPreset(filters);

  return preset ? toTonightPresetPath(preset) : toTonightHref(filters);
}

/** The defaults, in the visitor's region: clearing keeps the services' region. */
export function clearedHref(filters: TonightFilters): string {
  return hrefFor({ ...DEFAULT_TONIGHT_FILTERS, region: filters.region });
}

function toggle<T>(list: ReadonlyArray<T>, item: T): Array<T> {
  return list.includes(item)
    ? list.filter((value) => value !== item)
    : [...list, item];
}

type FilterGroupProps = {
  label: string;
  /** A short line under the label, for a rule the options follow. */
  hint?: string;
  children: ReactNode;
};

/** A row of options with a visible name, read as one group. */
function FilterGroup({ label, hint, children }: FilterGroupProps) {
  const id = useId();

  return (
    <div role="group" aria-labelledby={id}>
      <p id={id} className="mb-2.5 text-[13px] font-semibold text-chalk/90">
        {label}
        {hint && <span className="font-normal text-dim">{` · ${hint}`}</span>}
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

/**
 * The filters of the pick. Each choice is a link to its own URL, so the
 * filters live in the address, work without script and can be shared. A mood
 * and genres are one choice, as in the app: picking one clears the other.
 */
export function TonightFilterPanel({
  filters,
  services,
  pending,
}: TonightFilterPanelProps) {
  const router = useRouter();
  const preferred = usePreferredRegion();
  const cleared = clearedHref(filters);
  const isCleared = hrefFor(filters) === cleared;

  function option(next: TonightFilters) {
    const href = hrefFor(next);

    return { href, pending: pending === href };
  }

  function chooseRegion(next: string) {
    if (!isWatchRegion(next)) {
      return;
    }

    savePreferredRegion(next);
    void router.push(
      hrefFor({ ...filters, region: next, services: [] }),
      undefined,
      {
        scroll: false,
      },
    );
  }

  return (
    <section
      id="tonight-filters"
      aria-labelledby="tonight-filters-title"
      aria-busy={pending !== null}
      className="scroll-mt-24 rounded-card border border-white/10 bg-white/[.03] p-5 sm:p-6"
    >
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2
          id="tonight-filters-title"
          className="font-display text-lg font-bold tracking-[-.02em] text-chalk/90"
        >
          Change the filters
        </h2>
        {!isCleared && (
          <Link
            href={cleared}
            scroll={false}
            rel={cleared.includes('?') ? 'nofollow' : undefined}
            className="inline-flex min-h-11 items-center text-[13px] font-semibold text-accent-soft transition-colors duration-200 ease-silk hover:text-chalk"
          >
            Clear the filters
          </Link>
        )}
      </div>

      <div className="flex flex-col gap-6">
        <nav
          aria-label="Films or shows"
          className="flex w-full gap-0.5 rounded-full border border-white/10 bg-white/[.04] p-1 sm:w-fit"
        >
          {TONIGHT_MEDIUMS.map((medium) => {
            const { href, pending: loading } = option({ ...filters, medium });
            const selected = medium === filters.medium;

            return (
              <Link
                key={medium}
                href={href}
                scroll={false}
                rel={href.includes('?') ? 'nofollow' : undefined}
                aria-current={selected ? 'true' : undefined}
                className={cn(
                  'inline-flex min-h-11 flex-1 items-center justify-center rounded-full px-6 text-sm font-medium transition-colors duration-200 ease-silk sm:flex-none',
                  selected
                    ? 'bg-white/[.13] font-semibold text-chalk'
                    : 'text-dim hover:bg-white/[.06] hover:text-chalk',
                  loading && 'animate-pulse',
                )}
              >
                {TONIGHT_LABELS.medium[medium]}
              </Link>
            );
          })}
        </nav>

        <FilterGroup label="How long">
          {lengthsFor(filters.medium).map((length) => (
            <FilterOption
              key={length}
              {...option({ ...filters, length })}
              selected={length === filters.length}
            >
              {TONIGHT_LABELS.length[length]}
            </FilterOption>
          ))}
        </FilterGroup>

        {/* One choice in two rows: a mood clears the genres, and a genre
            clears the mood. */}
        <div
          role="group"
          aria-label="Mood or genre"
          className="flex flex-col gap-4"
        >
          <FilterGroup label="Mood" hint="or pick genres below">
            {TONIGHT_MOODS.map((mood) => {
              const selected = mood === filters.mood;

              return (
                <FilterOption
                  key={mood}
                  {...option({
                    ...filters,
                    mood: selected ? null : mood,
                    genres: [],
                  })}
                  selected={selected}
                >
                  {TONIGHT_LABELS.mood[mood]}
                </FilterOption>
              );
            })}
          </FilterGroup>

          <FilterGroup label="Genre" hint="any of them, clears the mood">
            {genresFor(filters.medium).map((genre) => (
              <FilterOption
                key={genre}
                {...option({
                  ...filters,
                  mood: null,
                  genres: toggle(filters.genres, genre),
                })}
                selected={filters.genres.includes(genre)}
                multiple
              >
                {TONIGHT_LABELS.genre[genre]}
              </FilterOption>
            ))}
          </FilterGroup>
        </div>

        <div role="group" aria-labelledby="tonight-services-title">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p
              id="tonight-services-title"
              className="text-[13px] font-semibold text-chalk/90"
            >
              On my services
            </p>
            <RegionSelect
              value={filters.region}
              regions={WATCH_REGIONS}
              onChange={chooseRegion}
            />
          </div>

          {preferred && preferred !== filters.region && (
            <button
              type="button"
              onClick={() => chooseRegion(preferred)}
              className="mb-3 inline-flex min-h-11 items-center text-[13px] font-semibold text-accent-soft transition-colors duration-200 ease-silk hover:text-chalk"
            >
              {`Use ${regionName(preferred)}`}
            </button>
          )}

          {services.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {services.map((service) => (
                <FilterOption
                  key={service.id}
                  {...option({
                    ...filters,
                    services: toggle(filters.services, service.id),
                  })}
                  selected={filters.services.includes(service.id)}
                  multiple
                >
                  {service.label}
                </FilterOption>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-dim">
              No services listed for this region right now.
            </p>
          )}

          <p className="mt-3 text-[12px] text-dimmer">
            None on means any service. Availability from JustWatch, through
            TMDB.
          </p>
        </div>
      </div>
    </section>
  );
}
