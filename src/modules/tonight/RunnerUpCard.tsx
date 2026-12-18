import { getImageSrc } from '@lib/tmdb';
import type { TonightPick } from '@lib/tonightTypes';
import { PosterImage } from '@modules/ui';
import { Star } from '@modules/ui/Icons';
import Link from 'next/link';

/**
 * A runner-up: its poster, title, year and score, linking to its page. The
 * shape of `PosterCard`, for a `TonightPick` rather than a TMDB record.
 */
export function RunnerUpCard({ pick }: { pick: TonightPick }) {
  const meta = [pick.year, ...pick.genres.slice(0, 2)].filter(Boolean);

  return (
    <Link
      href={`/${pick.type}/${pick.id}`}
      className="group block transition-transform duration-300 ease-silk hover:-translate-y-1.5"
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-card border border-white/10 transition-all duration-300 ease-silk group-hover:border-accent/45 group-hover:shadow-lift">
        <PosterImage
          src={getImageSrc(pick.posterPath, 'w342')}
          title={pick.title}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 18vw"
          imageClassName="transition-transform duration-500 ease-silk group-hover:scale-[1.06]"
        />
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-2.5">
        <h3 className="truncate text-[15px] font-semibold tracking-[-.01em] transition-colors duration-200 group-hover:text-accent-soft">
          {pick.title}
        </h3>
        {pick.score !== null && (
          <span className="flex flex-none items-center gap-1 text-[13px] tabular-nums text-dimmer">
            <Star width={12} height={12} className="text-accent-soft" />
            <span className="sr-only">User score </span>
            {`${pick.score}%`}
          </span>
        )}
      </div>

      {meta.length > 0 && (
        <p className="mt-1 truncate text-[13px] text-dim">{meta.join(' · ')}</p>
      )}
    </Link>
  );
}
