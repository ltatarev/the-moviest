import cn from 'classnames';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { SearchDialog } from '@modules/search';
import { NavLink } from './NavLink';

const ROUTES = [
  { title: 'Discover', route: '/discover' },
  { title: 'Moods', route: '/moods' },
];

export function Navbar() {
  const router = useRouter();
  // Discover is the search page, so the search button would repeat it.
  const isDiscover = router.pathname === '/discover';
  const [scrolled, setScrolled] = useState(false);

  // Condense the bar into a floating glass pill once the page starts moving.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'sticky top-0 z-50 flex items-center justify-between gap-3 transition-all duration-300 ease-silk sm:gap-6',
        scrolled ? 'py-3' : 'py-6',
      )}
    >
      {/* The bar sits inside the centred content column, so its glass has to
          be painted by a separate layer that reaches both viewport edges. */}
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-y-0 left-1/2 -z-10 w-screen -translate-x-1/2 border-b transition-colors duration-300 ease-silk',
          scrolled
            ? 'border-white/10 bg-ink/70 backdrop-blur-xl'
            : 'border-transparent',
        )}
      />

      <Link
        href="/home"
        aria-label="The Moviest — home"
        className="group flex flex-none items-center"
      >
        <Image
          src="/assets/logo.png"
          height={90}
          width={210}
          alt="The Moviest"
          priority
          className="h-8 w-auto transition-opacity duration-200 group-hover:opacity-80 sm:h-10"
        />
      </Link>

      {/* Two links fit on a phone, so they stay in view: no menu to open. */}
      <div className="flex items-center gap-2 sm:gap-3">
        <nav className="flex items-center gap-0.5 rounded-full border border-white/10 bg-white/[.05] p-1 backdrop-blur-md">
          {ROUTES.map((item) => (
            <NavLink key={item.route} {...item} />
          ))}
        </nav>
        {!isDiscover && <SearchDialog />}
      </div>
    </header>
  );
}
