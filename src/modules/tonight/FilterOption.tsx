import { Check } from '@modules/ui/Icons';
import cn from 'classnames';
import Link from 'next/link';
import type { ReactNode } from 'react';

type FilterOptionProps = {
  /** The page these filters open. A real URL, so it works without script. */
  href: string;
  selected: boolean;
  /** The router is loading this option's page. */
  pending: boolean;
  /** Several can be on at once: draws a check when on. */
  multiple?: boolean;
  children: ReactNode;
};

/**
 * One filter choice, as a link to the page it opens. The page keeps its
 * scroll position, and the server draws the pick again.
 */
export function FilterOption({
  href,
  selected,
  pending,
  multiple = false,
  children,
}: FilterOptionProps) {
  return (
    <Link
      href={href}
      scroll={false}
      rel={href.includes('?') ? 'nofollow' : undefined}
      aria-current={selected ? 'true' : undefined}
      className={cn(
        'inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-all duration-200 ease-silk',
        selected
          ? 'border-accent/50 bg-accent/15 text-chalk'
          : 'border-white/10 bg-white/[.05] text-chalk/90 hover:border-white/20 hover:bg-white/[.1]',
        pending && 'animate-pulse',
      )}
    >
      {multiple && selected && (
        <Check width={14} height={14} className="-ml-1 text-accent-soft" />
      )}
      {children}
    </Link>
  );
}
