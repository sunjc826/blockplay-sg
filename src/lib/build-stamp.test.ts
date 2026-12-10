import { describe, expect, it } from 'vitest';
import { describeBuild } from './build-stamp';

describe('describeBuild', () => {
  const now = Date.parse('2026-12-11T12:00:00Z');
  it('shortens the commit and gives the age of the build', () => {
    expect(describeBuild({ sha: 'a78655a0123456789', depth: 812, builtAt: '2026-12-11T09:00:00Z' }, now)?.label).toBe('a78655a · 3 h ago');
    expect(describeBuild({ sha: 'a78655a0123456789', builtAt: '2026-12-11T11:48:00Z' }, now)?.label).toBe('a78655a · 12 min ago');
    expect(describeBuild({ sha: 'a78655a0123456789', builtAt: '2026-12-08T12:00:00Z' }, now)?.label).toBe('a78655a · 3 d ago');
  });
  it('marks a build made from uncommitted changes', () => {
    const stamp = describeBuild({ sha: 'a78655a0123456789', dirty: true, builtAt: '2026-12-11T12:00:00Z' }, now)!;
    expect(stamp.label).toBe('a78655a* · just now');
    expect(stamp.detail).toContain('uncommitted changes');
  });
  it('has nothing to say without a commit, and survives a missing date', () => {
    expect(describeBuild({}, now)).toBeNull();
    expect(describeBuild({ sha: 'a78655a0123456789' }, now)?.label).toBe('a78655a');
  });
});
