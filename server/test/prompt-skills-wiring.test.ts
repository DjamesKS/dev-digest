import { describe, it, expect } from 'vitest';
import { resolveSkillBodies } from '../src/modules/reviews/helpers.js';
import type { LinkedSkillRow } from '../src/modules/agents/repository.js';
import type { SkillRow } from '../src/db/rows.js';

/**
 * Plain unit test (no DB) for the missing prompt wire: an agent's linked
 * skills → prompt-ready bodies. Covers the 3 cases from the plan: enabled
 * manual skill passes through raw; enabled non-manual skill is wrapped as
 * untrusted; disabled skill is dropped entirely.
 */

function fakeSkillRow(overrides: Partial<SkillRow>): SkillRow {
  return {
    id: 'skill-id',
    workspaceId: 'ws-1',
    name: 'Fake skill',
    description: 'desc',
    type: 'convention',
    source: 'manual',
    body: 'body',
    enabled: true,
    version: 1,
    evidenceFiles: null,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  } as SkillRow;
}

function link(skill: Partial<SkillRow>, order = 0): LinkedSkillRow {
  return { skill: fakeSkillRow(skill), order };
}

describe('resolveSkillBodies', () => {
  it('passes an enabled manual skill body through unwrapped', () => {
    const bodies = resolveSkillBodies([
      link({ id: 'm1', source: 'manual', enabled: true, body: 'Always use camelCase.' }),
    ]);
    expect(bodies).toEqual(['Always use camelCase.']);
  });

  it('wraps an enabled non-manual skill body as untrusted', () => {
    const bodies = resolveSkillBodies([
      link({ id: 'e1', source: 'extracted', enabled: true, body: 'Prefer early returns.' }),
    ]);
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toContain('<untrusted source="skill-e1">');
    expect(bodies[0]).toContain('Prefer early returns.');
  });

  it('drops a disabled skill entirely', () => {
    const bodies = resolveSkillBodies([
      link({ id: 'd1', source: 'manual', enabled: false, body: 'Should never appear.' }),
    ]);
    expect(bodies).toEqual([]);
  });

  it('mixes all three in one call, preserving order of the enabled ones', () => {
    const bodies = resolveSkillBodies([
      link({ id: 'm1', source: 'manual', enabled: true, body: 'Manual body' }, 0),
      link({ id: 'd1', source: 'manual', enabled: false, body: 'Disabled body' }, 1),
      link({ id: 'e1', source: 'community', enabled: true, body: 'Community body' }, 2),
    ]);
    expect(bodies).toHaveLength(2);
    expect(bodies[0]).toBe('Manual body');
    expect(bodies[1]).toContain('<untrusted source="skill-e1">');
    expect(bodies[1]).toContain('Community body');
  });
});
