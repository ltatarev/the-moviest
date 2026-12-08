import type { GetServerSidePropsContext } from 'next';
import { setPublicPageCache } from '@lib/cache';
import { getSiteJsonLd } from '@lib/jsonLd';
import { fetchResults, getTrendingEndpoint } from '@lib/tmdb';
import { MovieType } from '@lib/types';
import { HomeLayout } from '@modules/layout';
import { Navbar } from '@modules/navbar';
import { discoverMoods, type Mood } from '@lib/moods';
import { MoodPills } from '@modules/moods';
import { SearchField } from '@modules/search';
import {
  AppPitch,
  JsonLd,
  Rail,
  Reveal,
  SectionHeader,
  Seo,
} from '@modules/ui';
import Link from 'next/link';

interface HomeProps {
  trendingMovies: Array<MovieType>;
  /** Read on the server, so the season is the same in the browser. */
  moods: Array<Mood>;
}

/**
 * The front page. Tier 1 is the way in: a mood or a title name. Then what
 * is trending, then the app. The full browse lives on Discover.
 */
export default function Home({ trendingMovies, moods }: HomeProps) {
  return (
    <HomeLayout>
      <Seo path="/home" />
      <JsonLd id="site" data={getSiteJsonLd()} />
      <Navbar />

      <Reveal as="header" className="pt-10 sm:pt-20">
        <h1 className="max-w-[860px] font-display text-[40px] font-bold leading-[1.02] tracking-[-.035em] sm:text-6xl lg:text-[84px]">
          What do you feel like tonight?
        </h1>
        <p className="mt-5 max-w-[560px] text-[17px] leading-relaxed text-dim">
          Start from a mood, or look up a film or show for where to watch it and
          how its episodes rate.
        </p>

        <div className="mt-9">
          <MoodPills moods={moods} />
          <Link
            href="/moods"
            className="mt-4 inline-block text-[13px] font-semibold text-dim transition-colors duration-200 ease-silk hover:text-accent-soft"
          >
            All moods
          </Link>
        </div>

        <SearchField className="mt-8 max-w-[560px]" />
      </Reveal>

      <section className="mt-20">
        <Reveal>
          <SectionHeader
            title="Trending this week"
            moreLabel="More on Discover"
            moreHref="/discover"
          />
        </Reveal>
        <Rail items={trendingMovies} type="movie" ranked />
      </section>

      <section className="mt-20">
        <Reveal>
          <AppPitch />
        </Reveal>
      </section>
    </HomeLayout>
  );
}

export async function getServerSideProps({ res }: GetServerSidePropsContext) {
  setPublicPageCache(res);
  const trendingMovies = await fetchResults(getTrendingEndpoint('movie'));

  return {
    props: {
      trendingMovies: trendingMovies.slice(0, 10),
      moods: discoverMoods(new Date()),
    },
  };
}
