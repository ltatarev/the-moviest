import type { GetServerSidePropsContext } from 'next';
import { buildRobotsTxt } from '@lib/robots';

/** The rules change only with a deploy, so the CDN keeps them for 1 hour. */
const ROBOTS_CACHE =
  'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400';

export async function getServerSideProps({ res }: GetServerSidePropsContext) {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', ROBOTS_CACHE);
  res.write(buildRobotsTxt());
  res.end();

  return { props: {} };
}

/** The response is written in getServerSideProps. */
export default function Robots() {
  return null;
}
