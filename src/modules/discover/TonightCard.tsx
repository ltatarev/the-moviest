import { ArrowRight } from '@modules/ui/Icons';
import Link from 'next/link';

/**
 * A small way into `/tonight`, under the moods: for a visitor who wants one
 * answer instead of a grid to browse.
 */
export function TonightCard() {
  return (
    <Link
      href="/tonight"
      className="group flex items-center justify-between gap-4 rounded-card border border-white/10 bg-white/[.04] px-5 py-4 transition-all duration-300 ease-silk hover:-translate-y-0.5 hover:border-accent/45 hover:bg-white/[.07]"
    >
      <span className="min-w-0">
        <b className="block font-display text-[17px] font-semibold tracking-[-.02em]">
          What to watch tonight
        </b>
        <span className="mt-0.5 block text-[13px] leading-relaxed text-dim">
          Set a length, a mood or a genre, and get one pick for tonight.
        </span>
      </span>
      <ArrowRight
        width={18}
        height={18}
        className="flex-none text-accent-soft transition-transform duration-300 ease-silk group-hover:translate-x-1"
      />
    </Link>
  );
}
