import { describeTonightFilters } from '@lib/tonight';
import type { TonightResult } from '@lib/tonightTypes';
import { Reveal, SectionHeader } from '@modules/ui';
import cn from 'classnames';
import { useEffect, useRef, useState } from 'react';
import { NothingFits, SaveForLater } from './AppPrompts';
import { RelatedLinks, TonightFaq } from './MoreForTonight';
import { PickCard } from './PickCard';
import { RunnerUpCard } from './RunnerUpCard';
import { clearedHref, TonightFilterPanel } from './TonightFilterPanel';
import { TonightHeader } from './TonightHeader';
import { usePendingRoute } from './usePendingRoute';
import { usePickDetail } from './usePickDetail';

export type TonightViewProps = {
  result: TonightResult;
  heading: { eyebrow: string; title: string; description: string };
  /** Shown as a visible FAQ at the end of the page. */
  faq?: Array<{ question: string; answer: string }>;
  /** Links to fixed landing pages, shown as "More ideas for tonight". */
  related?: Array<{ href: string; label: string }>;
};

/**
 * Everything between the navbar and the footer of `/tonight` and its landing
 * pages. The server draws the pick for the filters in the URL. "Not tonight"
 * steps through the draw in the browser only, and stores nothing.
 *
 * Phones get the pick first and the filters under it, so the server's answer
 * is the first thing on screen. From desktop width the filters sit beside it.
 */
export function TonightView({
  result,
  heading,
  faq = [],
  related = [],
}: TonightViewProps) {
  const { filters, picks, services } = result;
  const pending = usePendingRoute();
  const pickRef = useRef<HTMLElement>(null);

  // One draw is one set of filters and its titles. A new draw starts at its
  // first pick, with no effect needed to reset the position.
  const drawKey = picks.map((pick) => `${pick.type}:${pick.id}`).join(',');
  const [position, setPosition] = useState({ key: drawKey, index: 0 });
  const index =
    position.key === drawKey && position.index < picks.length
      ? position.index
      : 0;
  const pick = picks[index];
  const detail = usePickDetail(pick, result.detail);
  const describe = describeTonightFilters(filters);
  const clearHref = clearedHref(filters);
  const isPending = pending !== null;

  // After a change of filters, bring the new answer into view when the
  // visitor scrolled past it (on a phone the filters sit under the pick).
  const shownKey = useRef(drawKey);

  useEffect(() => {
    if (shownKey.current === drawKey) {
      return;
    }

    shownKey.current = drawKey;
    const node = pickRef.current;

    if (node && node.getBoundingClientRect().top < 0) {
      node.scrollIntoView({ block: 'start' });
    }
  }, [drawKey]);

  function showNext() {
    setPosition({ key: drawKey, index: (index + 1) % picks.length });
  }

  const runnersUp = picks.filter((_, i) => i !== index);

  return (
    <>
      <TonightHeader {...heading} />

      <div className="mt-6 grid items-start gap-8 sm:mt-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10">
        <section
          ref={pickRef}
          aria-labelledby="tonight-pick-title"
          aria-busy={isPending}
          className={cn(
            'min-w-0 scroll-mt-24 transition-opacity duration-300 ease-silk',
            isPending && 'opacity-60',
          )}
        >
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2
              id="tonight-pick-title"
              className="font-display text-lg font-bold tracking-[-.02em] text-chalk/90"
            >
              {"Tonight's pick"}
              <span className="font-sans text-[14px] font-normal tracking-normal text-dim">
                {` · ${describe}`}
              </span>
            </h2>
            {/* On a phone the filters are under the pick: a way straight there. */}
            <a
              href="#tonight-filters"
              className="inline-flex min-h-11 items-center text-[13px] font-semibold text-accent-soft transition-colors duration-200 ease-silk hover:text-chalk lg:hidden"
            >
              Change the filters
            </a>
          </div>

          {pick ? (
            <PickCard
              pick={pick}
              detail={detail}
              index={index}
              total={picks.length}
              onNext={showNext}
              priority={index === 0}
            />
          ) : (
            <NothingFits clearHref={clearHref} />
          )}

          {pick && (
            <div className="mt-5">
              <SaveForLater title={pick.title} />
            </div>
          )}

          {/* Read out when "Not tonight" or a new filter changes the pick. */}
          <p role="status" aria-live="polite" className="sr-only">
            {pick
              ? `${describe}: ${pick.title}, ${index + 1} of ${picks.length}.`
              : 'Nothing fits tonight.'}
          </p>
        </section>

        <TonightFilterPanel
          filters={filters}
          services={services}
          pending={pending}
        />
      </div>

      {runnersUp.length > 0 && (
        <section
          aria-busy={isPending}
          className={cn(
            'mt-14 transition-opacity duration-300 ease-silk',
            isPending && 'opacity-60',
          )}
        >
          <Reveal>
            <SectionHeader title="Also good tonight" />
          </Reveal>
          <div className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-4 lg:grid-cols-6">
            {runnersUp.map((item, i) => (
              <Reveal key={`${item.type}:${item.id}`} delay={(i % 6) * 70}>
                <RunnerUpCard pick={item} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <div className="mt-12">
          <RelatedLinks links={related} />
        </div>
      )}

      {faq.length > 0 && (
        <div className="mt-10">
          <TonightFaq items={faq} />
        </div>
      )}
    </>
  );
}
