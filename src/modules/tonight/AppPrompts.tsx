import { APP_STORE_URL } from '@lib/site';
import { TrackInAppButton } from '@modules/ui';
import { ArrowRight } from '@modules/ui/Icons';
import Link from 'next/link';

/**
 * The step into the app after a pick: one quiet block, never in the way of
 * the answer. Every app claim here is cleared against the App Store listing.
 */
export function SaveForLater({ title }: { title: string }) {
  return (
    <aside
      aria-labelledby="tonight-save-title"
      className="flex flex-col gap-4 rounded-card border border-white/10 bg-white/[.03] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <div>
        <h2
          id="tonight-save-title"
          className="font-display text-lg font-bold tracking-[-.02em] text-chalk/90"
        >
          Save it for later
        </h2>
        <p className="mt-1 max-w-[520px] text-[14px] leading-relaxed text-dim">
          In the app, Tonight&rsquo;s pick chooses from your own watchlist. Part
          of Moviest Plus.
        </p>
      </div>
      <span className="flex-none">
        <TrackInAppButton title={title} />
      </span>
    </aside>
  );
}

/**
 * The answer when nothing fits: say so, offer the way back, and name what
 * the app does with a watchlist. The filters stay on the page.
 */
export function NothingFits({ clearHref }: { clearHref: string }) {
  return (
    <div className="rounded-hero border border-white/[.14] bg-white/[.05] px-5 py-8 backdrop-blur-md sm:px-8 sm:py-10">
      <h3 className="font-display text-[28px] font-bold leading-[1.05] tracking-[-.03em] sm:text-[36px]">
        Nothing fits tonight.
      </h3>
      <p className="mt-3 max-w-[520px] text-[15px] leading-relaxed text-dim">
        Nothing came back for all of these filters together. Fewer filters will
        find more.
      </p>

      <Link
        href={clearHref}
        scroll={false}
        className="mt-6 inline-flex min-h-11 items-center gap-2.5 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white shadow-glow transition-all duration-200 ease-silk hover:-translate-y-0.5 hover:shadow-glow-strong"
      >
        Clear the filters
      </Link>

      <div className="mt-8 border-t border-white/10 pt-6">
        <p className="max-w-[520px] text-[14px] leading-relaxed text-dim">
          In the app, Tonight&rsquo;s pick starts from your watchlist and what
          you watched lately. Part of Moviest Plus.
        </p>
        <a
          href={APP_STORE_URL}
          target="_blank"
          rel="noreferrer"
          className="group mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent-soft transition-colors duration-200 ease-silk hover:text-chalk"
        >
          Get Moviest on the App Store
          <ArrowRight
            width={15}
            height={15}
            className="transition-transform duration-300 ease-silk group-hover:translate-x-1"
          />
        </a>
      </div>
    </div>
  );
}
