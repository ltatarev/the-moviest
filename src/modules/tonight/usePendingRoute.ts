import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

/**
 * The URL the router is moving to, while a change of filters loads. Null at
 * rest. The server draws the new pick, so the page shows that it is waiting.
 */
export function usePendingRoute(): string | null {
  const { events } = useRouter();
  const [pending, setPending] = useState<string | null>(null);

  useEffect(() => {
    const start = (url: string) => setPending(url);
    const end = () => setPending(null);

    events.on('routeChangeStart', start);
    events.on('routeChangeComplete', end);
    events.on('routeChangeError', end);

    return () => {
      events.off('routeChangeStart', start);
      events.off('routeChangeComplete', end);
      events.off('routeChangeError', end);
    };
  }, [events]);

  return pending;
}
