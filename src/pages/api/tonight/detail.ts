// The record of one pick on /tonight: tagline, runtime and where to watch.
// The page calls it when the visitor moves on to the next pick.
import type { NextApiRequest, NextApiResponse } from 'next';
import { SLOW_PAGE_CACHE } from '@lib/cache';
import { fetchTonightDetail } from '@lib/tonightTitles';
import type { TonightPickDetail } from '@lib/tonightTypes';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<TonightPickDetail | { error: string }>,
) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');

    return res.status(405).json({ error: 'Method not allowed' });
  }

  const type = String(req.query.type ?? '');
  const idText = String(req.query.id ?? '');
  const id = Number(idText);

  if (type !== 'movie' && type !== 'tv') {
    return res.status(400).json({ error: 'Unknown type' });
  }

  if (!/^\d+$/.test(idText) || !Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Unknown id' });
  }

  const detail = await fetchTonightDetail(type, id);

  if (!detail) {
    return res.status(404).json({ error: 'Not found' });
  }

  // One CDN copy per title: the type and the id are in the URL.
  res.setHeader('Cache-Control', SLOW_PAGE_CACHE);

  return res.status(200).json(detail);
}
