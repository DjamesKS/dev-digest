import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { eq } from 'drizzle-orm';
import { startPg, dockerAvailable, type PgFixture } from './helpers/pg.js';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/platform/config.js';
import { seed } from '../src/db/seed.js';
import * as t from '../src/db/schema.js';
import { MockGitClient, MockGitHubClient } from '../src/adapters/mocks.js';
import { SkillsService } from '../src/modules/skills/service.js';
import { SkillsRepository } from '../src/modules/skills/repository.js';
import type { Container } from '../src/platform/container.js';

const hasDocker = await dockerAvailable();
const d = hasDocker ? describe : describe.skip;

if (!hasDocker) {
  // eslint-disable-next-line no-console
  console.warn('[skills] Docker not available — skipping integration tests.');
}

/**
 * A1 — skills module: CRUD, body-version history (skill_versions), and the
 * agent_skills link surface (agent_count, /skills/:id/agents, and the
 * cross-module link-validation added to AgentsService).
 */
d('skills module', () => {
  let pg: PgFixture;

  beforeAll(async () => {
    pg = await startPg();
    await seed(pg.handle.db);
  });
  afterAll(async () => {
    await pg?.stop();
  });

  function makeApp() {
    const config = loadConfig({ ...process.env, NODE_ENV: 'test' } as NodeJS.ProcessEnv);
    return buildApp({
      config,
      db: pg.handle.db,
      overrides: { git: new MockGitClient(), github: new MockGitHubClient() },
    });
  }

  const createSkillBody = {
    name: 'No console.log in production code',
    description: 'Flags debug logging left in production code.',
    type: 'convention' as const,
    body: 'Do not leave console.log statements in production code.',
  };

  const createAgentBody = {
    name: 'Skill-linked Agent',
    provider: 'openai' as const,
    model: 'gpt-4o-mini',
    system_prompt: 'Review the diff.',
  };

  it('POST /skills creates a skill with version 1', async () => {
    const app = await makeApp();
    const res = await app.inject({ method: 'POST', url: '/skills', payload: createSkillBody });
    expect(res.statusCode).toBe(201);
    const skill = res.json();
    expect(skill).toMatchObject({
      name: createSkillBody.name,
      description: createSkillBody.description,
      type: 'convention',
      source: 'manual',
      body: createSkillBody.body,
      enabled: true,
      version: 1,
    });
    await app.close();
  });

  it('editing body via PUT bumps version to 2 and snapshots both versions', async () => {
    const app = await makeApp();
    const skillId = (
      await app.inject({ method: 'POST', url: '/skills', payload: createSkillBody })
    ).json().id as string;

    const updated = await app.inject({
      method: 'PUT',
      url: `/skills/${skillId}`,
      payload: { body: 'Use the shared logger instead of console.log.' },
    });
    expect(updated.statusCode).toBe(200);
    expect(updated.json().version).toBe(2);

    const versions = (
      await app.inject({ method: 'GET', url: `/skills/${skillId}/versions` })
    ).json();
    expect(versions.map((v: { version: number }) => v.version)).toEqual([2, 1]);
    expect(versions[0]).toMatchObject({
      skill_id: skillId,
      version: 2,
      body: 'Use the shared logger instead of console.log.',
    });
    expect(versions[1]).toMatchObject({
      skill_id: skillId,
      version: 1,
      body: createSkillBody.body,
    });
    await app.close();
  });

  it('toggling enabled (no body change) does NOT bump the version', async () => {
    const app = await makeApp();
    const skillId = (
      await app.inject({ method: 'POST', url: '/skills', payload: createSkillBody })
    ).json().id as string;

    const updated = await app.inject({
      method: 'PUT',
      url: `/skills/${skillId}`,
      payload: { enabled: false },
    });
    expect(updated.statusCode).toBe(200);
    expect(updated.json().version).toBe(1);
    expect(updated.json().enabled).toBe(false);

    const versions = (
      await app.inject({ method: 'GET', url: `/skills/${skillId}/versions` })
    ).json();
    expect(versions).toHaveLength(1);
    await app.close();
  });

  it('GET /skills/:id/versions/:version returns one snapshot; non-numeric :version is 422', async () => {
    const app = await makeApp();
    const skillId = (
      await app.inject({ method: 'POST', url: '/skills', payload: createSkillBody })
    ).json().id as string;
    await app.inject({
      method: 'PUT',
      url: `/skills/${skillId}`,
      payload: { body: 'Use the shared logger instead of console.log.' },
    });

    const v1 = await app.inject({ method: 'GET', url: `/skills/${skillId}/versions/1` });
    expect(v1.statusCode).toBe(200);
    expect(v1.json()).toMatchObject({ version: 1, body: createSkillBody.body });

    const badVersion = await app.inject({ method: 'GET', url: `/skills/${skillId}/versions/abc` });
    expect(badVersion.statusCode).toBe(422);
    await app.close();
  });

  it('linking a skill to an agent updates agent_count and GET /skills/:id/agents', async () => {
    const app = await makeApp();
    const skillId = (
      await app.inject({ method: 'POST', url: '/skills', payload: createSkillBody })
    ).json().id as string;
    const agentId = (
      await app.inject({ method: 'POST', url: '/agents', payload: createAgentBody })
    ).json().id as string;

    const link = await app.inject({
      method: 'POST',
      url: `/agents/${agentId}/skills`,
      payload: { skill_ids: [skillId] },
    });
    expect(link.statusCode).toBe(200);

    const list = (await app.inject({ method: 'GET', url: '/skills' })).json();
    const found = list.find((s: { id: string }) => s.id === skillId);
    expect(found).toBeDefined();
    expect(found.agent_count).toBe(1);

    const agentsUsing = (
      await app.inject({ method: 'GET', url: `/skills/${skillId}/agents` })
    ).json();
    expect(agentsUsing).toEqual([{ id: agentId, name: createAgentBody.name, enabled: true }]);
    await app.close();
  });

  it('"restore": PUT with an old body creates a NEW version (not literally id 1 again)', async () => {
    const app = await makeApp();
    const skillId = (
      await app.inject({ method: 'POST', url: '/skills', payload: createSkillBody })
    ).json().id as string;
    // v2
    await app.inject({
      method: 'PUT',
      url: `/skills/${skillId}`,
      payload: { body: 'Use the shared logger instead of console.log.' },
    });
    // "restore" v1's body -> a brand new v3, not a rewind to v1
    const restored = await app.inject({
      method: 'PUT',
      url: `/skills/${skillId}`,
      payload: { body: createSkillBody.body },
    });
    expect(restored.statusCode).toBe(200);
    expect(restored.json().version).toBe(3);
    expect(restored.json().body).toBe(createSkillBody.body);

    const versions = (
      await app.inject({ method: 'GET', url: `/skills/${skillId}/versions` })
    ).json();
    expect(versions.map((v: { version: number }) => v.version)).toEqual([3, 2, 1]);
    expect(versions[0].body).toBe(createSkillBody.body);
    await app.close();
  });

  it('404s for an unknown skill and for versions of an unknown skill', async () => {
    const app = await makeApp();
    const ghost = '00000000-0000-0000-0000-000000000000';

    expect((await app.inject({ method: 'GET', url: `/skills/${ghost}` })).statusCode).toBe(404);
    expect(
      (await app.inject({ method: 'GET', url: `/skills/${ghost}/versions` })).statusCode,
    ).toBe(404);
    expect(
      (await app.inject({ method: 'GET', url: `/skills/${ghost}/versions/1` })).statusCode,
    ).toBe(404);
    expect(
      (await app.inject({ method: 'GET', url: `/skills/${ghost}/agents` })).statusCode,
    ).toBe(404);

    // A valid skill but an unrecorded version number -> also 404.
    const skillId = (
      await app.inject({ method: 'POST', url: '/skills', payload: createSkillBody })
    ).json().id as string;
    expect(
      (await app.inject({ method: 'GET', url: `/skills/${skillId}/versions/99` })).statusCode,
    ).toBe(404);
    await app.close();
  });

  it('422s for a malformed (non-uuid) :id', async () => {
    const app = await makeApp();
    const res = await app.inject({ method: 'GET', url: '/skills/not-a-uuid' });
    expect(res.statusCode).toBe(422);
    await app.close();
  });

  it('is workspace-scoped at the service level: another tenant cannot read it', async () => {
    const { db } = pg.handle;
    const [otherWs] = await db.insert(t.workspaces).values({ name: 'other-skills-ws' }).returning();
    const repo = new SkillsRepository(db);
    const foreign = await repo.insert({
      workspaceId: otherWs!.id,
      name: 'Foreign skill',
      description: 'x',
      type: 'convention',
      source: 'manual',
      body: 'x',
    });

    const service = new SkillsService({ db } as unknown as Container);
    const [{ id: defaultWs }] = await db
      .select({ id: t.workspaces.id })
      .from(t.workspaces)
      .where(eq(t.workspaces.name, 'default'));

    expect(await service.get(otherWs!.id, foreign.id)).toBeDefined();
    expect(await service.get(defaultWs!, foreign.id)).toBeUndefined();
  });

  it('rejects linking a skill id from a DIFFERENT workspace (422)', async () => {
    const { db } = pg.handle;
    const [otherWs] = await db
      .insert(t.workspaces)
      .values({ name: 'other-link-validation-ws' })
      .returning();
    const repo = new SkillsRepository(db);
    const foreign = await repo.insert({
      workspaceId: otherWs!.id,
      name: 'Foreign link-validation skill',
      description: 'x',
      type: 'convention',
      source: 'manual',
      body: 'x',
    });

    const app = await makeApp();
    const agentId = (
      await app.inject({ method: 'POST', url: '/agents', payload: createAgentBody })
    ).json().id as string;

    const res = await app.inject({
      method: 'POST',
      url: `/agents/${agentId}/skills`,
      payload: { skill_ids: [foreign.id] },
    });
    expect(res.statusCode).toBe(422);
    await app.close();
  });
});
