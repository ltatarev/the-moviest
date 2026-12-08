import {
  DEFAULT_WATCH_REGION,
  isWatchRegion,
  WATCH_REGIONS,
  type WatchRegion,
  type WatchRegions,
} from '@lib/watch';
import { useSyncExternalStore } from 'react';

/**
 * The viewer's watch region, shared by the title page and Discover. One
 * setting controls the whole site.
 */
const STORAGE_KEY = 'moviest.watchRegion';
const EVENT = 'moviest:watch-region';

/** The saved region, else the region of the browser language, else null. */
function readPreferredRegion(): WatchRegion | null {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);

    if (isWatchRegion(saved)) {
      return saved;
    }
  } catch {
    // Storage can be blocked. The browser language still works.
  }

  for (const language of navigator.languages ?? [navigator.language]) {
    const region = language.split('-')[1]?.toUpperCase();

    if (isWatchRegion(region)) {
      return region;
    }
  }

  return null;
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);

  return () => window.removeEventListener(EVENT, onChange);
}

/**
 * Null on the server and in the first browser render, so hydration matches.
 * Then the saved or language region.
 */
export function usePreferredRegion(): WatchRegion | null {
  return useSyncExternalStore(subscribe, readPreferredRegion, () => null);
}

export function savePreferredRegion(region: WatchRegion): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, region);
  } catch {
    // The choice then lasts for this page only.
  }

  window.dispatchEvent(new Event(EVENT));
}

/**
 * The region to show for a title: the viewer's region when it has offers,
 * else the default region, else the first region with offers. Null when the
 * title has no offers. The server and the first browser render skip the
 * viewer's region, so hydration matches.
 */
export function useWatchRegion(watch: WatchRegions): WatchRegion | null {
  const preferred = usePreferredRegion();

  if (preferred && watch[preferred]) {
    return preferred;
  }

  if (watch[DEFAULT_WATCH_REGION]) {
    return DEFAULT_WATCH_REGION;
  }

  return WATCH_REGIONS.find((region) => watch[region]) ?? null;
}
