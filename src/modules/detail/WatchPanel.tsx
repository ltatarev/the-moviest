import {
  getWatchSentence,
  isWatchRegion,
  OFFER_KINDS,
  OFFER_LABELS,
  WATCH_REGIONS,
  type WatchRegion,
  type WatchRegions,
} from '@lib/watch';
import { ArrowRight } from '@modules/ui/Icons';
import { RegionSelect } from '@modules/ui/RegionSelect';
import { savePreferredRegion, useWatchRegion } from '@modules/ui/watchRegion';
import { useState } from 'react';
import { ProviderChip } from './ProviderChip';

type WatchPanelProps = {
  watch: WatchRegions;
};

/**
 * Where to watch, by region. The server renders the default region, so the
 * text that crawlers read is the same each time. The browser then changes to
 * the region of the viewer when that region has offers.
 */
export function WatchPanel({ watch }: WatchPanelProps) {
  const available = WATCH_REGIONS.filter((region) => watch[region]);
  // The chosen region holds when storage is blocked and the saved region
  // cannot change.
  const shown = useWatchRegion(watch);
  const [chosen, setChosen] = useState<WatchRegion | null>(null);
  const region = chosen ?? shown;

  if (!region) {
    return null;
  }

  const offers = watch[region];
  const sentence = getWatchSentence(offers, region);

  function choose(next: string) {
    if (!isWatchRegion(next)) {
      return;
    }

    setChosen(next);
    savePreferredRegion(next);
  }

  return (
    <div className="rounded-card border border-white/10 bg-white/[.05] px-6 py-6 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {sentence && (
          <p className="max-w-[640px] text-[15px] leading-relaxed text-chalk/90">
            {sentence}
          </p>
        )}

        {available.length > 1 && (
          <RegionSelect value={region} regions={available} onChange={choose} />
        )}
      </div>

      <dl className="mt-6 grid gap-5 sm:grid-cols-2">
        {OFFER_KINDS.filter((kind) => offers && offers[kind].length > 0).map(
          (kind) => (
            <div key={kind}>
              <dt className="mb-2.5 text-xs font-semibold uppercase tracking-[.1em] text-dimmer">
                {OFFER_LABELS[kind]}
              </dt>
              <dd>
                <ul className="flex flex-wrap gap-2">
                  {offers?.[kind].map((provider) => (
                    <ProviderChip key={provider.id} provider={provider} />
                  ))}
                </ul>
              </dd>
            </div>
          ),
        )}
      </dl>

      <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-5 text-[12px] text-dimmer">
        <span>Offers from JustWatch, through TMDB. They can change.</span>
        {offers?.link && (
          <a
            href={offers.link}
            target="_blank"
            rel="noreferrer"
            className="group inline-flex items-center gap-1 font-semibold text-accent-soft transition-colors duration-200 ease-silk hover:text-chalk"
          >
            All offers and prices
            <ArrowRight
              width={13}
              height={13}
              className="transition-transform duration-300 ease-silk group-hover:translate-x-1"
            />
          </a>
        )}
      </p>
    </div>
  );
}
