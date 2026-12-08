import {
  OFFER_KINDS,
  OFFER_LABELS,
  regionInSentence,
  type WatchRegions,
} from '@lib/watch';
import { ArrowRight } from '@modules/ui/Icons';
import { useWatchRegion } from '@modules/ui/watchRegion';
import { ProviderChip } from './ProviderChip';

/** Services in the summary. The full panel lower on the page shows all. */
const SHOWN = 3;

type WatchSummaryProps = {
  watch: WatchRegions;
  /** The anchor of the full panel, for example "#where-to-watch". */
  panelHref: string;
};

/**
 * The short answer to "where can I watch this", in the masthead. It shows the
 * first way to watch (stream before rent and buy) and its first services. It
 * uses the same region as the full panel and follows a change there.
 */
export function WatchSummary({ watch, panelHref }: WatchSummaryProps) {
  const region = useWatchRegion(watch);
  const offers = region ? watch[region] : undefined;
  const kind = OFFER_KINDS.find((item) => offers && offers[item].length > 0);

  if (!region || !offers || !kind) {
    return null;
  }

  const providers = offers[kind];

  return (
    <div className="mt-6 w-fit max-w-full rounded-card border border-white/[.14] bg-white/[.07] px-5 py-4">
      <p className="text-[13px] text-dim">
        <b className="font-semibold text-chalk">{OFFER_LABELS[kind]}</b>
        {` in ${regionInSentence(region)}`}
        <span className="text-dimmer"> · data from JustWatch</span>
      </p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {providers.slice(0, SHOWN).map((provider) => (
          <ProviderChip key={provider.id} provider={provider} />
        ))}
      </ul>
      <a
        href={panelHref}
        className="group mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent-soft transition-colors duration-200 ease-silk hover:text-chalk"
      >
        All offers and regions
        <ArrowRight
          width={13}
          height={13}
          className="transition-transform duration-300 ease-silk group-hover:translate-x-1"
        />
      </a>
    </div>
  );
}
