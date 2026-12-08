import { formatCount } from '@lib/format';
import { getImageSrc } from '@lib/tmdb';
import { TitleDetailType } from '@lib/types';
import {
  Breadcrumb,
  PosterImage,
  Rail,
  Reveal,
  SectionHeader,
  TrackInAppButton,
} from '@modules/ui';
import { ArrowRight } from '@modules/ui/Icons';
import Link from 'next/link';
import { CastGrid } from './CastGrid';
import { FactsPanel } from './FactsPanel';
import { ScoreRing } from './ScoreRing';
import { TitleBackdrop } from './TitleBackdrop';
import { WatchPanel } from './WatchPanel';
import { WatchSummary } from './WatchSummary';

/**
 * A movie or a show, rendered from the same view model. Every block below the
 * masthead is optional: TMDB's coverage varies wildly between titles, so a
 * section with nothing behind it is left out rather than shown empty.
 */
export function TitleDetail({ detail }: { detail: TitleDetailType }) {
  const {
    type,
    title,
    tagline,
    overview,
    posterPath,
    backdropPath,
    year,
    length,
    genres,
    score,
    votes,
    cast,
    crew,
    facts,
    similar,
    watch,
  } = detail;

  const factline = [year, length].filter(Boolean).join(' · ');
  const hasWatch = Object.keys(watch).length > 0;
  const poster = (sizes: string) => (
    <div className="relative aspect-[2/3] overflow-hidden rounded-card border border-white/[.14] shadow-[0_40px_80px_-30px_rgba(0,0,0,.9)]">
      <PosterImage
        src={getImageSrc(posterPath, 'w500')}
        title={title}
        sizes={sizes}
        priority
      />
    </div>
  );

  return (
    <>
      <TitleBackdrop path={backdropPath} title={title} />

      <div className="pt-24 sm:pt-[200px] lg:pt-[280px]">
        <Breadcrumb
          items={[
            { label: 'Discover', href: '/discover' },
            {
              label: type === 'tv' ? 'TV shows' : 'Movies',
              href: '/discover',
            },
            { label: title },
          ]}
        />
      </div>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12">
        {/* On phones the poster sits small beside the title, so the answer
            below the title stays above the fold. */}
        <Reveal className="hidden lg:block">{poster('300px')}</Reveal>

        <Reveal delay={80}>
          <div className="flex items-end gap-4 sm:gap-6">
            <div className="w-[84px] flex-none sm:w-[120px] lg:hidden">
              {poster('120px')}
            </div>

            <div className="min-w-0">
              <h1 className="font-display text-[30px] font-bold leading-[1.03] tracking-[-.035em] sm:text-5xl lg:text-[64px]">
                {title}
              </h1>

              {factline && (
                <p className="mt-3 text-sm text-chalk/85">{factline}</p>
              )}
            </div>
          </div>

          {tagline && (
            <p className="mt-4 text-lg font-medium text-accent-soft">
              {tagline}
            </p>
          )}

          {hasWatch && (
            <WatchSummary watch={watch} panelHref="#where-to-watch" />
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {type === 'tv' && (
              <Link
                href={`/tv/${detail.id}/episodes`}
                className="group inline-flex items-center gap-2.5 rounded-full bg-accent px-7 py-3.5 text-sm font-semibold text-white shadow-glow transition-all duration-200 ease-silk hover:-translate-y-0.5 hover:shadow-glow-strong"
              >
                Episode ratings
                <ArrowRight
                  width={16}
                  height={16}
                  className="transition-transform duration-300 ease-silk group-hover:translate-x-1"
                />
              </Link>
            )}
            {/* The app is the next step, not the answer: it takes the coral
                button only when the page has no answer to give first. */}
            <TrackInAppButton
              variant={type === 'tv' || hasWatch ? 'ghost' : 'primary'}
              title={title}
            />
          </div>

          {score !== null && (
            <div className="mt-7 flex w-fit items-center gap-6 rounded-card border border-white/10 bg-white/[.05] px-6 py-5">
              <ScoreRing score={score} />
              <div className="text-[13px] leading-relaxed text-dim">
                <b className="block text-sm font-semibold text-chalk">
                  User score
                </b>
                {votes > 0
                  ? `${formatCount(votes)} ${votes === 1 ? 'rating' : 'ratings'}`
                  : 'Not rated yet'}
              </div>
            </div>
          )}

          {genres.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2">
              {genres.map((genre) => (
                <li
                  key={genre}
                  className="rounded-full border border-white/10 bg-white/[.05] px-4 py-2 text-[13px] font-medium"
                >
                  {genre}
                </li>
              ))}
            </ul>
          )}

          {overview && (
            <p className="mt-7 max-w-[680px] text-base leading-[1.75] text-white/80">
              {overview}
            </p>
          )}

          {crew.length > 0 && (
            <div className="mt-9 grid max-w-[680px] gap-5 border-t border-white/10 pt-7 sm:grid-cols-3">
              {crew.map((credit) => (
                <div key={credit.role}>
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-[.1em] text-dimmer">
                    {credit.role}
                  </span>
                  <b className="text-sm font-semibold">{credit.name}</b>
                </div>
              ))}
            </div>
          )}
        </Reveal>
      </div>

      {hasWatch && (
        <section id="where-to-watch" className="mt-[72px] scroll-mt-24">
          <Reveal>
            <SectionHeader title={`Where to watch ${title}`} />
          </Reveal>
          <Reveal delay={80}>
            <WatchPanel watch={watch} />
          </Reveal>
        </section>
      )}

      {similar.length > 0 && (
        <section className="mt-[72px]">
          <Reveal>
            <SectionHeader title="More like this" />
          </Reveal>
          <Rail items={similar} type={type} />
        </section>
      )}

      {cast.length > 0 && (
        <section className="mt-[72px]">
          <Reveal>
            <SectionHeader title="Cast" />
          </Reveal>
          <CastGrid cast={cast} />
        </section>
      )}

      {facts.length > 0 && (
        <section className="mt-10">
          <Reveal>
            <SectionHeader
              tier="tail"
              title={type === 'tv' ? 'Show details' : 'Film details'}
            />
          </Reveal>
          <Reveal delay={80}>
            <FactsPanel facts={facts} />
          </Reveal>
        </section>
      )}
    </>
  );
}
