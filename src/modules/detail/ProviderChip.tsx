import type { WatchProvider } from '@lib/watch';
import { getImageSrc } from '@lib/tmdb';
import Image from 'next/image';

/** One streaming service: its logo and its name, in a pill. */
export function ProviderChip({ provider }: { provider: WatchProvider }) {
  const logo = getImageSrc(provider.logoPath, 'w92');

  return (
    <li className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[.05] py-1 pl-1 pr-3.5 text-[13px] font-medium">
      {logo ? (
        <Image
          src={logo}
          alt=""
          width={26}
          height={26}
          className="rounded-full"
        />
      ) : (
        <span className="h-[26px] w-[26px] rounded-full bg-white/10" />
      )}
      {provider.name}
    </li>
  );
}
