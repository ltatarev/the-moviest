import type { GetServerSidePropsContext } from 'next';
import { normalizeQuery } from '@lib/search';
import { searchTitles } from '@lib/studio/tmdb';
import type { SearchResult } from '@lib/studio/types';
import { HomeLayout } from '@modules/layout';
import { Navbar } from '@modules/navbar';
import { SearchField, SearchResults } from '@modules/search';
import { Seo } from '@modules/ui';
import Link from 'next/link';

type SearchPageProps = {
  query: string;
  results: Array<SearchResult> | null;
  failed: boolean;
};

/**
 * The search results as a page. The navbar search shows results as you type;
 * this page is where Enter goes, and it also works without JavaScript.
 */
export default function SearchPage({
  query,
  results,
  failed,
}: SearchPageProps) {
  return (
    <HomeLayout>
      <Seo
        title={query ? `Search: ${query}` : 'Search'}
        path="/search"
        noIndex
      />

      <Navbar />

      <header className="mt-6 max-w-[680px]">
        <h1 className="font-display text-[34px] font-bold leading-[1.05] tracking-[-.035em] sm:text-5xl">
          Search
        </h1>
        <SearchField
          key={query}
          defaultValue={query}
          autoFocus={!query}
          className="mt-6"
        />
      </header>

      <section aria-live="polite" className="mt-8 max-w-[680px]">
        {failed && (
          <p className="text-[15px] text-dim">
            Search is not available now. Try again in a moment.
          </p>
        )}
        {results && results.length > 0 && <SearchResults results={results} />}
        {results && results.length === 0 && (
          <p className="text-[15px] text-dim">
            {`No films or shows match “${query}”. Check the spelling, or `}
            <Link href="/moods" className="text-accent-soft hover:text-chalk">
              browse by mood
            </Link>
            .
          </p>
        )}
      </section>
    </HomeLayout>
  );
}

export async function getServerSideProps({
  query,
  res,
}: GetServerSidePropsContext) {
  const normalized = normalizeQuery(query.q);

  if (!normalized) {
    return { props: { query: '', results: null, failed: false } };
  }

  try {
    const results = await searchTitles(normalized, 'multi');
    res.setHeader(
      'Cache-Control',
      'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    );

    return { props: { query: normalized, results, failed: false } };
  } catch (error) {
    console.error('Search failed', error);

    return { props: { query: normalized, results: null, failed: true } };
  }
}
