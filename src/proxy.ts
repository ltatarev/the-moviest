import { NextResponse, type NextRequest } from 'next/server';
import {
  getStudioConfig,
  STUDIO_COOKIE,
  verifySession,
} from '@lib/studio/session';

import { isBlockedAgent, isCrawler } from '@lib/blockedAgents';

/**
 * 1. Block AI training crawlers and SEO crawlers on all pages (403).
 * 2. Send crawlers from a filtered `/tonight` to the plain page.
 * 3. Gate the private `/studio` section behind a session.
 * The matcher skips static build files, so they do not pass through here.
 */

const PUBLIC_PATHS = new Set(['/studio/login', '/api/studio/login']);

function isStudioPath(pathname: string): boolean {
  return (
    pathname === '/studio' ||
    pathname.startsWith('/studio/') ||
    pathname.startsWith('/api/studio/')
  );
}

function withNoIndex(response: NextResponse): NextResponse {
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');

  return response;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (
    pathname !== '/robots.txt' &&
    isBlockedAgent(request.headers.get('user-agent'))
  ) {
    return new NextResponse('Forbidden', {
      status: 403,
      headers: { 'Content-Type': 'text/plain' },
    });
  }

  // Each set of /tonight filters is a new URL that the CDN has not cached, so
  // a crawler that follows the filter links renders every one. Send it to the
  // cached page. Visitors keep the filters.
  if (
    pathname === '/tonight' &&
    search &&
    isCrawler(request.headers.get('user-agent'))
  ) {
    const tonightUrl = request.nextUrl.clone();
    tonightUrl.search = '';

    return NextResponse.redirect(tonightUrl);
  }

  if (!isStudioPath(pathname)) {
    return NextResponse.next();
  }

  const isApi = pathname.startsWith('/api/');
  const config = getStudioConfig();

  if (!config) {
    return withNoIndex(
      new NextResponse(
        'Studio not configured. Set STUDIO_PASSWORD_HASH and STUDIO_SESSION_SECRET.',
        { status: 503, headers: { 'Content-Type': 'text/plain' } },
      ),
    );
  }

  if (PUBLIC_PATHS.has(pathname)) {
    return withNoIndex(NextResponse.next());
  }

  const token = request.cookies.get(STUDIO_COOKIE)?.value;

  if (verifySession(token, config.secret, config.version)) {
    return withNoIndex(NextResponse.next());
  }

  if (isApi) {
    return withNoIndex(
      NextResponse.json({ error: 'Not signed in' }, { status: 401 }),
    );
  }

  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = '/studio/login';
  loginUrl.search = '';
  loginUrl.searchParams.set('next', `${pathname}${search}`);

  return withNoIndex(NextResponse.redirect(loginUrl));
}

/**
 * Each run of the proxy counts as a function invocation, so it runs only where
 * it has work to do: the studio, crawlers on a filtered `/tonight`, and the
 * blocked crawlers. Visitors on public pages do not pass through it.
 * Next reads this object at build time, so the values must be literals.
 * `proxy.test.ts` checks that the agents here match `BLOCKED_AGENTS`.
 */
export const config = {
  matcher: [
    '/studio/:path*',
    '/api/studio/:path*',
    {
      source: '/tonight',
      has: [
        {
          type: 'header',
          key: 'user-agent',
          value:
            '.*([Bb]ot|[Cc]rawl|[Ss]pider|[Ss]lurp|[Ii]ndexer|external(hit|agent)).*',
        },
      ],
    },
    {
      source: '/((?!_next/static|_next/image|favicon).*)',
      has: [
        {
          type: 'header',
          key: 'user-agent',
          value:
            '.*(GPTBot|ClaudeBot|anthropic-ai|Google-Extended|Applebot-Extended|CCBot|Bytespider|meta-externalagent|Amazonbot|cohere-ai|SemrushBot|SiteAuditBot|SplitSignalBot|AhrefsBot|AhrefsSiteAudit|MJ12bot|DotBot|DataForSeoBot|BLEXBot).*',
        },
      ],
    },
  ],
};
