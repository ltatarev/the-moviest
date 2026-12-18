import type { GetServerSidePropsContext } from 'next';
import { setPublicPageCache, setSlowPageCache } from '@lib/cache';
import { getTitle, getYear } from '@lib/format';
import { fetchMoodTitles } from '@lib/moodTitles';
import { moodMediaTypes, moodsInSeason, type Mood } from '@lib/moods';
import { normalizeQuery } from '@lib/search';
import { searchTitles } from '@lib/studio/tmdb';
import type { SearchResult } from '@lib/studio/types';
import { fetchResults, getImageSrc, getListEndpoint } from '@lib/tmdb';
import { TonightCard } from '@modules/discover';
import { HomeLayout } from '@modules/layout';
import { MoodCard } from '@modules/moods';
import { Navbar } from '@modules/navbar';
import {
  type InitialSearch,
  SearchField,
  SearchStatus,
  useTitleSearch,
} from '@modules/search';
import { PosterImage, Reveal, SectionHeader, Seo } from '@modules/ui';
import { ArrowRight } from '@modules/ui/Icons';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

/** The most moods the Discover grid shows. The rest are on /moods. */
const MOOD_LIMIT = 12;

type DiscoverProps = {
  /** The `?q=` query, or an empty string. */
  query: string;
  /** Results the server found for `?q=`, so the page works without scripts. */
  initial: InitialSearch | null;
  failed: boolean;
  moods: Array<{ mood: Mood; backdropPath: string | null }>;
  popularShows: Array<SearchResult>;
};

/** A show poster that opens its episode ratings: the fastest way in. */
function EpisodeShortcut({ show }: { show: SearchResult }) {
  return (
    <Link
      href={`/tv/${show.id}/episodes`}
      aria-label={`${show.title} episode ratings`}
      className="group block"
    >
      <span className="relative block aspect-[2/3] overflow-hidden rounded-card border border-white/10 transition-all duration-300 ease-silk group-hover:-translate-y-1 group-hover:border-accent/45 group-hover:shadow-lift">
        <PosterImage
          src={getImageSrc(show.posterPath, 'w342')}
          title={show.title}
          sizes="(max-width: 640px) 33vw, 16vw"
          label={false}
          imageClassName="transition-transform duration-500 ease-silk group-hover:scale-[1.05]"
        />
      </span>
      <b className="mt-3 block truncate text-[14px] font-semibold sm:text-[15px]">
        {show.title}
      </b>
      <span className="mt-0.5 inline-flex items-center gap-1 text-[13px] font-semibold text-accent-soft transition-colors duration-200 ease-silk group-hover:text-chalk">
        Episode ratings
        <ArrowRight
          width={13}
          height={13}
          className="transition-transform duration-300 ease-silk group-hover:translate-x-1"
        />
      </span>
    </Link>
  );
}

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

      <Reveal as="header" className="pt-10 sm:pt-16 lg:pt-20">
        <h1 className="max-w-[900px] text-balance font-display text-[44px] font-bold leading-[1.02] tracking-[-.035em] sm:text-6xl lg:text-[84px]">
          Find something to watch
        </h1>
        <p className="mt-5 max-w-[600px] text-[17px] leading-relaxed text-dim">
          Look up a film or show for where to watch it and how its episodes
          rate. No title in mind? Start from a mood.
        </p>

        <SearchField
          value={query}
          onChange={setQuery}
          large
          className="mt-9 max-w-[880px]"
        />

        <div className="mt-4">
          <SearchStatus state={state} wide />
          {/* Without scripts, the server's failure is the only answer. */}
          {failed && state.kind === 'idle' && (
            <p className="px-1 py-3 text-[14px] text-dim">
              Search is not available now. Try again in a moment.
            </p>
          )}
        </div>
      </Reveal>

      {state.kind === 'idle' && (
        <>
          {moods.length > 0 && (
            <section className="mt-14 sm:mt-20">
              <Reveal>
                <SectionHeader
                  title="Start from a mood"
                  moreLabel="All moods"
                  moreHref="/moods"
                />
              </Reveal>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
                {moods.map(({ mood, backdropPath }, i) => (
                  <Reveal key={mood.slug} delay={(i % 4) * 60}>
                    <MoodCard mood={mood} backdropPath={backdropPath} compact />
                  </Reveal>
                ))}
              </div>
              <Reveal className="mt-5 max-w-[560px]">
                <TonightCard />
              </Reveal>
            </section>
          )}

          {popularShows.length > 0 && (
            <section className="mt-[72px]">
              <Reveal>
                <SectionHeader title="Episode ratings for popular shows" />
              </Reveal>
              <div className="grid grid-cols-3 gap-x-3 gap-y-7 sm:grid-cols-6 sm:gap-x-5">
                {popularShows.map((show, i) => (
                  <Reveal key={show.id} delay={(i % 6) * 50}>
                    <EpisodeShortcut show={show} />
                  </Reveal>
                ))}
              </div>
            </section>
          )}
        </>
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
  // Twelve fills the 2, 3 and 4 column grids with no card left alone.
  const inSeason = moodsInSeason(now).slice(0, MOOD_LIMIT);
  const [popular, search, moods] = await Promise.all([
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
    // A query hides the moods, so their stills are only fetched without one.
    Promise.all(
      inSeason.map(async (mood) => {
        if (q) {
          return { mood, backdropPath: null };
        }

        const [first] = await fetchMoodTitles(
          mood,
          moodMediaTypes(mood)[0],
          now,
        );

        return { mood, backdropPath: first?.backdrop_path ?? null };
      }),
    ),
  ]);

  // The mood stills change slowly; a search result can be fresher.
  if (q) {
    setPublicPageCache(res);
  } else {
    setSlowPageCache(res);
  }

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
      moods,
      popularShows,
    },
  };
}
