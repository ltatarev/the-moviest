import { SectionHeader } from '@modules/ui';
import { ChevronRight } from '@modules/ui/Icons';
import Link from 'next/link';

type RelatedLinksProps = {
  links: Array<{ href: string; label: string }>;
};

/** Fixed landing pages for other evenings, as pills. */
export function RelatedLinks({ links }: RelatedLinksProps) {
  return (
    <nav aria-labelledby="tonight-related-title">
      <h2
        id="tonight-related-title"
        className="mb-4 font-display text-lg font-bold tracking-[-.02em] text-chalk/90"
      >
        More ideas for tonight
      </h2>
      <ul className="flex flex-wrap gap-2.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="inline-flex min-h-11 items-center rounded-full border border-white/10 bg-white/[.05] px-5 py-2.5 text-sm font-medium text-chalk transition-all duration-200 ease-silk hover:border-white/20 hover:bg-white/[.1]"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

type TonightFaqProps = {
  items: Array<{ question: string; answer: string }>;
};

/**
 * The questions about the page, folded as on the episode ratings page. The
 * answers stay in the page for crawlers and screen readers.
 */
export function TonightFaq({ items }: TonightFaqProps) {
  return (
    <section className="max-w-[760px]">
      <SectionHeader tier="tail" title="Questions" />
      <div className="divide-y divide-white/[.08] rounded-card border border-white/10 bg-white/[.03]">
        {items.map((item) => (
          <details key={item.question} className="group px-5 py-4">
            <summary className="cursor-pointer list-none text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
              <ChevronRight
                width={14}
                height={14}
                className="mr-2 inline-block -translate-y-px text-dimmer transition-transform duration-200 ease-silk group-open:rotate-90"
              />
              {item.question}
            </summary>
            <p className="mt-2 text-[14px] leading-relaxed text-dim">
              {item.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
