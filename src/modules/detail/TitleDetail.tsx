import cn from 'classnames';
import { formatCount, formatRuntime } from '@lib/format';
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
    runtimeMinutes,
    seasons,
    episodes,
    genres,
    score,
    votes,
    cast,
    crew,
    facts,
    similar,
    watch,
  } = detail;

  const isTv = type === 'tv';
  const genreLine = genres.slice(0, 3).join(' · ');
  // The facts a visitor checks at a glance. A fact TMDB has no value for is
  // left out, so the line never shows an empty slot.
  const glance = [
    { label: isTv ? 'First aired' : 'Released', value: year },
    {
      label: seasons === 1 ? 'Season' : 'Seasons',
      value: seasons ? String(seasons) : '',
    },
    {
      label: episodes === 1 ? 'Episode' : 'Episodes',
      value: episodes ? String(episodes) : '',
    },
    {
      label: isTv ? 'Per episode' : 'Runtime',
      value: formatRuntime(runtimeMinutes ?? undefined),
    },
  ].filter((fact) => fact.value);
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

  const actions = (
    <div className="flex flex-wrap items-center gap-3">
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
  );

  return (
    <>
      <TitleBackdrop path={backdropPath} title={title} />

      <div className="pt-24 sm:pt-[180px] lg:pt-[220px]">
        <Breadcrumb
          items={[{ label: 'Home', href: '/home' }, { label: title }]}
        />
      </div>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-14">
        {/* On phones the poster sits small beside the title, so the answer
            below the title stays above the fold. */}
        <Reveal className="hidden lg:block">{poster('280px')}</Reveal>

        <Reveal delay={80} className="max-w-[720px]">
          {/* Identity: who this is, in one block. */}
          <div className="flex items-end gap-4 sm:gap-6">
            <div className="w-[84px] flex-none sm:w-[120px] lg:hidden">
              {poster('120px')}
            </div>

            <div className="min-w-0">
              <h1 className="text-balance font-display text-[32px] font-bold leading-[1.02] tracking-[-.035em] sm:text-5xl lg:text-[68px]">
                {title}
              </h1>
              {genreLine && (
                <p className="mt-3 text-[14px] text-chalk/80 sm:text-[15px]">
                  {genreLine}
                </p>
              )}
            </div>
          </div>

          {/* The glance line: the score first, then the plain facts. */}
          {(score !== null || glance.length > 0) && (
            <dl className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4 sm:gap-x-9">
              {score !== null && (
                <div className="grid basis-full grid-cols-[auto_1fr] items-center gap-x-3 sm:basis-auto">
                  <dt className="col-start-2 row-start-1 self-end text-[15px] font-semibold leading-tight text-chalk">
                    User score
                  </dt>
                  <dd className="col-start-1 row-span-2 row-start-1">
                    <ScoreRing score={score} size="sm" />
                  </dd>
                  <dd className="col-start-2 mt-0.5 self-start text-[12px] tabular-nums text-dim">
                    {votes > 0
                      ? `${formatCount(votes)} ${votes === 1 ? 'rating' : 'ratings'} on TMDB`
                      : 'Not rated yet'}
                  </dd>
                </div>
              )}
              {glance.map((fact, index) => (
                <div
                  key={fact.label}
                  className={cn(
                    'flex flex-col-reverse sm:border-white/[.12]',
                    (index > 0 || score !== null) && 'sm:border-l sm:pl-9',
                  )}
                >
                  <dt className="mt-0.5 text-[12px] text-dim">{fact.label}</dt>
                  <dd className="font-display text-[19px] font-semibold leading-tight tabular-nums text-chalk">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {/* The answer and what to do next, in one panel. */}
          {hasWatch ? (
            <div className="mt-7 rounded-card border border-white/[.14] bg-white/[.06] backdrop-blur-md">
              <div className="px-5 pb-5 pt-4 sm:px-6">
                <WatchSummary watch={watch} panelHref="#where-to-watch" />
              </div>
              <div className="border-t border-white/10 px-5 py-4 sm:px-6">
                {actions}
              </div>
            </div>
          ) : (
            <div className="mt-7">{actions}</div>
          )}

          {(tagline || overview) && (
            <div className="mt-9">
              {tagline && (
                <p className="font-display text-xl font-semibold tracking-[-.015em] text-chalk">
                  {tagline}
                </p>
              )}
              {overview && (
                <p className="mt-3 max-w-[66ch] text-base leading-[1.75] text-white/80">
                  {overview}
                </p>
              )}
            </div>
          )}

          {crew.length > 0 && (
            <dl className="mt-9 grid gap-5 border-t border-white/10 pt-7 sm:grid-cols-3">
              {crew.map((credit) => (
                <div key={credit.role}>
                  <dt className="mb-1 text-[13px] text-dimmer">
                    {credit.role}
                  </dt>
                  <dd className="text-sm font-semibold">{credit.name}</dd>
                </div>
              ))}
            </dl>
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
