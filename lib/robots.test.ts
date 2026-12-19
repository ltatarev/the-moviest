import { describe, expect, it } from 'vitest';
import { BLOCKED_AGENTS } from './blockedAgents';
import { buildRobotsTxt } from './robots';

describe('buildRobotsTxt', () => {
  const text = buildRobotsTxt('https://example.com');

  it('blocks every crawler that the proxy blocks', () => {
    for (const agent of BLOCKED_AGENTS) {
      expect(text).toContain(`User-agent: ${agent}\n`);
    }

    expect(text).toMatch(/User-agent: BLEXBot\nDisallow: \/\n/);
  });

  it('allows the site to everyone else, except the studio and the API', () => {
    expect(text).toContain(
      'User-agent: *\nAllow: /\nDisallow: /studio\nDisallow: /api/\nDisallow: /tonight?\n',
    );
  });

  it('names the sitemap on the given origin', () => {
    expect(text.trimEnd().split('\n').at(-1)).toBe(
      'Sitemap: https://example.com/sitemap.xml',
    );
  });
});
