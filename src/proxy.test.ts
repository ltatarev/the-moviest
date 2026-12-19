import { BLOCKED_AGENTS } from '@lib/blockedAgents';
import { describe, expect, it } from 'vitest';
import { config } from './proxy';

describe('the proxy matcher', () => {
  it('names every blocked crawler', () => {
    const pattern = config.matcher
      .flatMap((item) => (typeof item === 'string' ? [] : [item]))
      .find((item) => item.source !== '/tonight')?.has[0].value;

    expect(pattern).toBe(`.*(${BLOCKED_AGENTS.join('|')}).*`);
  });
});
