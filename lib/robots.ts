import { BLOCKED_AGENTS } from './blockedAgents';
import { SITE_URL } from './site';

/**
 * The robots.txt of the site. The blocked crawlers are the same list as the
 * proxy blocks, so the two never drift apart. The sitemap line follows
 * SITE_URL, so it moves with the domain.
 */
export function buildRobotsTxt(siteUrl: string = SITE_URL): string {
  return [
    '# AI training crawlers and SEO tools: blocked.',
    '# AI search crawlers and user-triggered fetchers (OAI-SearchBot, ChatGPT-User,',
    '# Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User) use the rules',
    '# under "*", so AI answers can cite and link to this site.',
    ...BLOCKED_AGENTS.map((agent) => `User-agent: ${agent}`),
    'Disallow: /',
    '',
    'User-agent: *',
    'Allow: /',
    'Disallow: /studio',
    'Disallow: /api/',
    // Each set of filters is its own URL: hundreds of thousands of pages.
    'Disallow: /tonight?',
    '',
    `Sitemap: ${siteUrl}/sitemap.xml`,
    '',
  ].join('\n');
}
