import { getImageSrc } from '@lib/tmdb';
import type { TonightPick } from '@lib/tonightTypes';
import { ScoreRing } from '@modules/detail/ScoreRing';
import { WatchSummary } from '@modules/detail/WatchSummary';
import { BackdropImage } from '@modules/ui';
import { ArrowRight, Shuffle } from '@modules/ui/Icons';
import cn from 'classnames';
import Link from 'next/link';
import type { PickDetailState } from './usePickDetail';

type PickCardProps = {
  pick: TonightPick;
  detail: PickDetailState;
  /** Where the pick sits in the draw, from 0. */
  index: number;
  total: number;
  onNext: () => void;
  /** The first pick is the page's largest image, so it loads first. */
  priority: boolean;
};

/** "1h 47m", or "45m an episode" for a show. Empty until the record loads. */
function runtimeOf(pick: TonightPick, detail: PickDetailState): string {
  if (!detail?.length) {
    return '';
  }

  return pick.type === 'tv' ? `${detail.length} an episode` : detail.length;
}

/**
 * The answer: one title for tonight, with what a visitor checks before
 * pressing play. It shows at once with what the pick holds, then fills in
 * the runtime and the offers when the record arrives.
 */
export function PickCard({
  pick,
  detail,
  index,
  total,
  onNext,
  priority,
}: PickCardProps) {
  const href = `/${pick.type}/${pick.id}`;
  const runtime = runtimeOf(pick, detail);
  const meta = [pick.year, runtime, ...pick.genres.slice(0, 3)].filter(Boolean);
  const hasWatch = Boolean(detail && Object.keys(detail.watch).length > 0);

  return (
    <article className="overflow-hidden rounded-hero border border-white/[.14] bg-white/[.05] backdrop-blur-md">
      {/* Keyed by title, so a new pick fades in rather than swapping in
          place. The server's pick shows at once. */}
      <div
        key={`${pick.type}:${pick.id}`}
        className={cn(!priority && 'animate-fade-in')}
      >
        <div className="relative aspect-[16/9] sm:aspect-[2.1/1]">
          <BackdropImage
            src={getImageSrc(pick.backdropPath, 'w1280')}
            title={pick.title}
            priority={priority}
          />
          <span
            aria-hidden
            className="absolute inset-0 bg-gradient-to-t from-[#080410]/95 via-[#080410]/30 to-transparent"
          />

          <div className="absolute inset-x-5 bottom-4 sm:inset-x-7 sm:bottom-6">
            <h3 className="text-balance break-words font-display text-[28px] font-bold leading-[1.02] tracking-[-.035em] drop-shadow-text sm:text-[40px] lg:text-5xl">
              {pick.title}
            </h3>
            {meta.length > 0 && (
              <p className="mt-2 text-[13px] text-chalk/85 drop-shadow-text sm:text-[14px]">
                {meta.join(' · ')}
              </p>
            )}
          </div>
        </div>

        <div className="px-5 pb-5 pt-5 sm:px-7 sm:pb-7">
          {(pick.score !== null || pick.overview) && (
            <div className="flex items-start gap-4">
              {pick.score !== null && (
                <div className="flex flex-none flex-col items-center gap-1">
                  <ScoreRing score={pick.score} size="sm" />
                  <span className="text-[11px] text-dim">User score</span>
                </div>
              )}
              {pick.overview && (
                <p className="line-clamp-3 max-w-[66ch] text-[15px] leading-relaxed text-white/80">
                  {pick.overview}
                </p>
              )}
            </div>
          )}

          {detail === undefined && (
            <div
              aria-hidden
              className="mt-5 h-[66px] animate-pulse rounded-card bg-white/[.04]"
            />
          )}

          {detail && hasWatch && (
            <div className="mt-5 rounded-card border border-white/10 bg-white/[.04] px-4 py-4 sm:px-5">
              <WatchSummary
                watch={detail.watch}
                panelHref={`${href}#where-to-watch`}
              />
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-white/10 px-5 py-4 sm:px-7">
        <Link
          href={href}
          className="group inline-flex min-h-11 items-center gap-2.5 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white shadow-glow transition-all duration-200 ease-silk hover:-translate-y-0.5 hover:shadow-glow-strong"
        >
          {pick.type === 'tv' ? 'See the show' : 'See the film'}
          <ArrowRight
            width={16}
            height={16}
            className="transition-transform duration-300 ease-silk group-hover:translate-x-1"
          />
        </Link>

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={onNext}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-6 py-3 text-sm font-semibold text-chalk transition-colors duration-200 ease-silk hover:bg-white/[.18]"
            >
              <Shuffle width={16} height={16} />
              Not tonight
            </button>
            <span className="text-[13px] tabular-nums text-dimmer">
              {`${index + 1} of ${total}`}
            </span>
          </>
        )}
      </div>
    </article>
  );
}
