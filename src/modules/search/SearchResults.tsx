import type { SearchResult } from '@lib/studio/types';
import { getImageSrc } from '@lib/tmdb';
import { PosterImage } from '@modules/ui/PosterImage';
import { ArrowRight } from '@modules/ui/Icons';
import cn from 'classnames';
import Link from 'next/link';

type SearchResultsProps = {
  results: Array<SearchResult>;
  /** Closes the dialog when a link is chosen. */
  onPick?: () => void;
  /** Two columns from desktop width, for a full-width page. */
  wide?: boolean;
};

/**
 * Films and shows that match a search. A show also links straight to its
 * episode ratings, the most common reason to look a show up.
 */
export function SearchResults({
  results,
  onPick,
  wide = false,
}: SearchResultsProps) {
  return (
    <ul className={cn(wide && 'lg:grid lg:grid-cols-2 lg:gap-x-12')}>
      {results.map((result) => {
        const href = `/${result.media}/${result.id}`;

        return (
          <li
            key={`${result.media}-${result.id}`}
            className="flex items-center gap-4 border-b border-white/[.08] py-3"
          >
            <Link
              href={href}
              onClick={onPick}
              className="group flex min-w-0 flex-1 items-center gap-4"
            >
              <span className="relative aspect-[2/3] w-11 flex-none overflow-hidden rounded-lg border border-white/10">
                <PosterImage
                  src={getImageSrc(result.posterPath, 'w92')}
                  title={result.title}
                  sizes="44px"
                  label={false}
                />
              </span>
              <span className="min-w-0">
                <b className="block truncate text-[15px] font-semibold transition-colors duration-200 ease-silk group-hover:text-accent-soft">
                  {result.title}
                </b>
                <span className="text-[13px] text-dim">
                  {[result.media === 'tv' ? 'Show' : 'Film', result.year]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
            </Link>

            {result.media === 'tv' && (
              <Link
                href={`${href}/episodes`}
                onClick={onPick}
                aria-label={`${result.title} episode ratings`}
                className="group inline-flex flex-none items-center gap-1 text-[13px] font-semibold text-accent-soft transition-colors duration-200 ease-silk hover:text-chalk"
              >
                Episode ratings
                <ArrowRight
                  width={13}
                  height={13}
                  className="transition-transform duration-300 ease-silk group-hover:translate-x-1"
                />
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
