import type { NextApiRequest, NextApiResponse } from 'next';
import { searchTitles, TmdbError } from '@lib/studio/tmdb';
import { normalizeQuery } from '@lib/search';

/**
 * Public title search for the site search. Films and shows only, at most 8.
 * The CDN keeps a result for an hour: titles do not change that fast.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');

    return res.status(405).json({ error: 'Method not allowed' });
  }

  const query = normalizeQuery(req.query.q);

  if (!query) {
    return res.status(200).json([]);
  }

  try {
    const results = await searchTitles(query, 'multi');
    res.setHeader(
      'Cache-Control',
      'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
    );

    return res.status(200).json(results);
  } catch (error) {
    if (error instanceof TmdbError) {
      return res.status(502).json({ error: `TMDB answered ${error.status}` });
    }

    console.error('Search failed', error);

    return res.status(500).json({ error: 'Something went wrong' });
  }
}
