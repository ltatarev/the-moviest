import type { GetServerSidePropsContext } from 'next';
import { setPublicPageCache } from '@lib/cache';
import { getTitle, getYear } from '@lib/format';
import { moodsInSeason, type Mood } from '@lib/moods';
import { normalizeQuery } from '@lib/search';
import { searchTitles } from '@lib/studio/tmdb';
import type { SearchResult } from '@lib/studio/types';
import { fetchResults, getListEndpoint } from '@lib/tmdb';
import { HomeLayout } from '@modules/layout';
import { MoodPills } from '@modules/moods';
import { Navbar } from '@modules/navbar';
import {
  type InitialSearch,
  SearchField,
  SearchResults,
  SearchStatus,
  useTitleSearch,
} from '@modules/search';
import { Reveal, SectionHeader, Seo } from '@modules/ui';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

type DiscoverProps = {
  /** The `?q=` query, or an empty string. */
  query: string;
  /** Results the server found for `?q=`, so the page works without scripts. */
  initial: InitialSearch | null;
  failed: boolean;
  moods: Array<Mood>;
  popularShows: Array<SearchResult>;
};

/**
 * Discover is where you look for something: a title by name, or a mood.
 * The front page is for browsing what is on now.
 */
export default function Discover({
  query: initialQuery,
  initial,
  failed,
  moods,
  popularShows,
}: DiscoverProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const state = useTitleSearch(query, initial);
  const normalized = normalizeQuery(query);

  // Keep the query in the address, so Back returns to the same results.
  useEffect(() => {
    const current = typeof router.query.q === 'string' ? router.query.q : '';
    const next = normalized ?? '';

    if (current === next) {
      return;
    }

    const timer = window.setTimeout(() => {
      router.replace(
        next ? { pathname: '/discover', query: { q: next } } : '/discover',
        undefined,
        { shallow: true, scroll: false },
      );
    }, 400);

    return () => window.clearTimeout(timer);
  }, [normalized, router]);

  return (
    <HomeLayout>
      <Seo
        title="Discover"
        path="/discover"
        description="Find a film or show: where to watch it, how its episodes rate, or what fits your mood tonight."
        noIndex={Boolean(initialQuery)}
      />

      <Navbar />

      <Reveal
        as="header"
        className="mx-auto w-full max-w-[760px] pt-8 sm:pt-16"
      >
        <h1 className="font-display text-[40px] font-bold leading-[1.02] tracking-[-.035em] sm:text-6xl">
          Find something to watch
        </h1>
        <p className="mt-4 max-w-[560px] text-[17px] leading-relaxed text-dim">
          Look up a film or show for where to watch it and how its episodes
          rate. No title in mind? Start from a mood.
        </p>

        <SearchField value={query} onChange={setQuery} large className="mt-8" />

        <div className="mt-4">
          <SearchStatus state={state} />
          {/* Without scripts, the server's failure is the only answer. */}
          {failed && state.kind === 'idle' && (
            <p className="px-1 py-3 text-[14px] text-dim">
              Search is not available now. Try again in a moment.
            </p>
          )}
        </div>
      </Reveal>

      {state.kind === 'idle' && (
        <div className="mx-auto w-full max-w-[760px]">
          {moods.length > 0 && (
            <section className="mt-12">
              <Reveal>
                <SectionHeader title="Start from a mood" />
              </Reveal>
              <Reveal delay={60}>
                <MoodPills moods={moods} />
                <Link
                  href="/moods"
                  className="mt-4 inline-block text-[13px] font-semibold text-dim transition-colors duration-200 ease-silk hover:text-accent-soft"
                >
                  All moods, with pictures
                </Link>
              </Reveal>
            </section>
          )}

          {popularShows.length > 0 && (
            <section className="mt-12">
              <Reveal>
                <SectionHeader
                  tier="tail"
                  title="Episode ratings for popular shows"
                />
              </Reveal>
              <SearchResults results={popularShows} />
            </section>
          )}
        </div>
      )}
    </HomeLayout>
  );
}

export async function getServerSideProps({
  query,
  res,
}: GetServerSidePropsContext) {
  const now = new Date();
  const q = normalizeQuery(query.q);
  const [popular, search] = await Promise.all([
    fetchResults(getListEndpoint('tv', 'popular')),
    q
      ? searchTitles(q, 'multi').then(
          (results) => ({ results, failed: false }),
          (error) => {
            console.error('Search failed', error);

            return { results: null, failed: true };
          },
        )
      : null,
  ]);

  setPublicPageCache(res);

  const popularShows: Array<SearchResult> = popular.slice(0, 6).map((show) => ({
    id: Number(show.id),
    media: 'tv',
    title: getTitle(show),
    originalTitle: null,
    year: getYear(show) || null,
    posterPath: show.poster_path ?? null,
  }));

  return {
    props: {
      query: q ?? '',
      initial:
        q && search?.results ? { query: q, results: search.results } : null,
      failed: Boolean(search?.failed),
      moods: moodsInSeason(now),
      popularShows,
    },
  };
}
