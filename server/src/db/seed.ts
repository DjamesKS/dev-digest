import 'dotenv/config';
import { createDb, type Db } from './client.js';
import * as t from './schema.js';
import { eq, and } from 'drizzle-orm';
import {
  GENERAL_REVIEWER_PROMPT,
  SECURITY_REVIEWER_PROMPT,
  PERFORMANCE_REVIEWER_PROMPT,
  TEST_QUALITY_REVIEWER_PROMPT,
  API_CONTRACT_REVIEWER_PROMPT,
} from './seed-prompts.js';
import { TEST_QUALITY_RUBRIC_SKILL, API_CONTRACT_GUARD_SKILL } from './seed-skills.js';

/** Default provider/model for the built-in reviewer agents. */
const DEFAULT_PROVIDER = 'openrouter' as const;
const DEFAULT_MODEL = 'deepseek/deepseek-v4-flash';

/**
 * Seed the starter's demo data. Idempotent: re-running upserts the default
 * workspace/user and the demo fixtures.
 *
 * Seeds: default workspace + system user + membership, default settings,
 * demo repo (acme/payments-api), PR #482 with files/commits, a sample review
 * with a few findings, and the three built-in agents (General + Security +
 * Performance), all on the default openrouter/deepseek-v4-flash provider+model.
 *
 * Also seeds the "Skills" demo: two reusable skills (test-quality-rubric,
 * api-contract-guard) each snapshotted into `skill_versions` v1, two agents
 * that use them (Test Quality Reviewer, API Contract Reviewer) linked via
 * `agent_skills`, and two demo PRs (#501, #502) designed to visibly benefit
 * from those skills when reviewed — deliberately left WITHOUT a seeded
 * review/findings row so a human can run the agent live, with vs without the
 * skill attached, and see the difference.
 *
 * Course lessons populate the other tables (conventions, memory, eval, …) once
 * their features are built — they start empty here.
 */

export const DEFAULT_WORKSPACE_NAME = 'default';
export const SYSTEM_USER_EMAIL = 'you@local';

export async function seed(db: Db): Promise<{ workspaceId: string; userId: string }> {
  // ---- workspace + user (no-auth defaults) ----
  let [ws] = await db
    .select()
    .from(t.workspaces)
    .where(eq(t.workspaces.name, DEFAULT_WORKSPACE_NAME));
  if (!ws) {
    [ws] = await db
      .insert(t.workspaces)
      .values({ name: DEFAULT_WORKSPACE_NAME })
      .returning();
  }
  const workspaceId = ws!.id;

  let [user] = await db.select().from(t.users).where(eq(t.users.email, SYSTEM_USER_EMAIL));
  if (!user) {
    [user] = await db
      .insert(t.users)
      .values({ email: SYSTEM_USER_EMAIL, name: 'You' })
      .returning();
  }
  const userId = user!.id;

  await db
    .insert(t.workspaceMembers)
    .values({ workspaceId, userId, role: 'owner' })
    .onConflictDoNothing();

  // ---- default settings ----
  const defaultSettings: Record<string, unknown> = {
    polling_interval_min: 5,
    theme: 'dark',
    density: 'regular',
    sync_to_folder: true,
  };
  for (const [key, value] of Object.entries(defaultSettings)) {
    await db
      .insert(t.settings)
      .values({ workspaceId, userId, key, value })
      .onConflictDoNothing();
  }

  // ---- demo repo (acme/payments-api) ----
  let [repo] = await db
    .select()
    .from(t.repos)
    .where(and(eq(t.repos.workspaceId, workspaceId), eq(t.repos.fullName, 'acme/payments-api')));
  if (!repo) {
    [repo] = await db
      .insert(t.repos)
      .values({
        workspaceId,
        owner: 'acme',
        name: 'payments-api',
        fullName: 'acme/payments-api',
        defaultBranch: 'main',
        clonePath: null,
        createdBy: userId,
      })
      .returning();
  }
  const repoId = repo!.id;

  // ---- PR #482 (rate limiting) ----
  let [pr] = await db
    .select()
    .from(t.pullRequests)
    .where(and(eq(t.pullRequests.repoId, repoId), eq(t.pullRequests.number, 482)));
  if (!pr) {
    [pr] = await db
      .insert(t.pullRequests)
      .values({
        workspaceId,
        repoId,
        number: 482,
        title: 'Add rate limiting to public API endpoints',
        author: 'marisa.koch',
        branch: 'feat/rate-limit-public',
        base: 'main',
        headSha: 'a1b2c3d4e5f6',
        additions: 247,
        deletions: 38,
        filesCount: 9,
        status: 'needs_review',
        body: 'Add rate limiting to public API endpoints to prevent abuse from unauthenticated clients.',
      })
      .returning();

    // pr_files (subset)
    await db.insert(t.prFiles).values([
      { prId: pr!.id, path: 'src/middleware/ratelimit.ts', additions: 84, deletions: 0 },
      { prId: pr!.id, path: 'src/api/public/webhooks.ts', additions: 31, deletions: 6 },
      { prId: pr!.id, path: 'src/config.ts', additions: 4, deletions: 0 },
      { prId: pr!.id, path: 'src/api/users.ts', additions: 7, deletions: 2 },
    ]);

    // pr_commits
    await db.insert(t.prCommits).values({
      prId: pr!.id,
      sha: 'a1b2c3d4e5f6',
      message: 'Add token-bucket rate limiter',
      author: 'marisa.koch',
    });

    // a sample review + findings so the PR shows results before the first run
    const [review] = await db
      .insert(t.reviews)
      .values({
        workspaceId,
        prId: pr!.id,
        kind: 'review',
        verdict: 'request_changes',
        summary:
          'Solid middleware approach, but a Stripe secret key is committed in plaintext and the user-list endpoint introduces an N+1 query under the new limiter.',
        score: 61,
        model: 'seed',
      })
      .returning();

    await db.insert(t.findings).values([
      {
        reviewId: review!.id,
        file: 'src/config.ts',
        startLine: 12,
        endLine: 12,
        severity: 'CRITICAL',
        category: 'security',
        title: 'Hardcoded Stripe secret key in commit',
        rationale: 'Line 12 contains a literal `sk_live_` Stripe secret key.',
        suggestion: 'Move to env var and rotate the key immediately.',
        confidence: 0.98,
      },
      {
        reviewId: review!.id,
        file: 'src/api/users.ts',
        startLine: 45,
        endLine: 52,
        severity: 'WARNING',
        category: 'perf',
        title: 'N+1 query in user list endpoint',
        rationale: 'Loop issues one query per user → N+1.',
        suggestion: 'Use a single IN query and group in memory.',
        confidence: 0.86,
      },
    ]);
  }

  // ---- built-in agents (the three starter presets) ----
  // Prompt bodies live in ./seed-prompts.ts (mirrored in docs/agent-prompts/*.md).
  const seedAgents: Array<typeof t.agents.$inferInsert> = [
    {
      workspaceId,
      name: 'General Reviewer',
      description: 'Reviews a PR diff for bugs, correctness, and clarity.',
      provider: DEFAULT_PROVIDER,
      model: DEFAULT_MODEL,
      systemPrompt: GENERAL_REVIEWER_PROMPT,
      enabled: true,
      version: 1,
      createdBy: userId,
    },
    {
      workspaceId,
      name: 'Security Reviewer',
      description: 'Flags secrets, injection, SSRF and the lethal trifecta before merge.',
      provider: DEFAULT_PROVIDER,
      model: DEFAULT_MODEL,
      systemPrompt: SECURITY_REVIEWER_PROMPT,
      enabled: true,
      version: 1,
      createdBy: userId,
    },
    {
      workspaceId,
      name: 'Performance Reviewer',
      description: 'Catches N+1 queries, missing indexes, and hot-path allocations.',
      provider: DEFAULT_PROVIDER,
      model: DEFAULT_MODEL,
      systemPrompt: PERFORMANCE_REVIEWER_PROMPT,
      enabled: true,
      version: 1,
      createdBy: userId,
    },
  ];
  for (const a of seedAgents) {
    const [existing] = await db
      .select()
      .from(t.agents)
      .where(and(eq(t.agents.workspaceId, workspaceId), eq(t.agents.name, a.name)));
    if (!existing) await db.insert(t.agents).values(a);
  }

  // ---- Skills demo: two reusable skills ----
  // Skill bodies live in ./seed-skills.ts (mirrored in docs/agent-prompts/skills/*.md).
  let [testQualitySkill] = await db
    .select()
    .from(t.skills)
    .where(and(eq(t.skills.workspaceId, workspaceId), eq(t.skills.name, 'test-quality-rubric')));
  if (!testQualitySkill) {
    [testQualitySkill] = await db
      .insert(t.skills)
      .values({
        workspaceId,
        name: 'test-quality-rubric',
        description:
          'Flags uncovered branches, missing corner cases, and over-mocked or flaky tests.',
        type: 'rubric',
        source: 'manual',
        body: TEST_QUALITY_RUBRIC_SKILL,
        enabled: true,
        version: 1,
      })
      .returning();

    // Snapshot version 1 into skill_versions, exactly like the repository's
    // insert() would — we bypass that layer here, so `GET /skills/:id/versions`
    // still has something to show for a freshly seeded skill.
    await db.insert(t.skillVersions).values({
      skillId: testQualitySkill!.id,
      version: 1,
      body: TEST_QUALITY_RUBRIC_SKILL,
    });
  }
  const testQualitySkillId = testQualitySkill!.id;

  let [apiContractSkill] = await db
    .select()
    .from(t.skills)
    .where(and(eq(t.skills.workspaceId, workspaceId), eq(t.skills.name, 'api-contract-guard')));
  if (!apiContractSkill) {
    [apiContractSkill] = await db
      .insert(t.skills)
      .values({
        workspaceId,
        name: 'api-contract-guard',
        description: "Flags breaking changes to a route's request/response contract.",
        type: 'convention',
        source: 'manual',
        body: API_CONTRACT_GUARD_SKILL,
        enabled: true,
        version: 1,
      })
      .returning();

    await db.insert(t.skillVersions).values({
      skillId: apiContractSkill!.id,
      version: 1,
      body: API_CONTRACT_GUARD_SKILL,
    });
  }
  const apiContractSkillId = apiContractSkill!.id;

  // ---- Skills demo: two agents that use them ----
  let [testQualityAgent] = await db
    .select()
    .from(t.agents)
    .where(and(eq(t.agents.workspaceId, workspaceId), eq(t.agents.name, 'Test Quality Reviewer')));
  if (!testQualityAgent) {
    [testQualityAgent] = await db
      .insert(t.agents)
      .values({
        workspaceId,
        name: 'Test Quality Reviewer',
        description:
          'Flags uncovered branches, missing corner cases, and over-mocked or flaky tests.',
        provider: DEFAULT_PROVIDER,
        model: DEFAULT_MODEL,
        systemPrompt: TEST_QUALITY_REVIEWER_PROMPT,
        enabled: true,
        version: 1,
        createdBy: userId,
      })
      .returning();
  }
  const testQualityAgentId = testQualityAgent!.id;

  let [apiContractAgent] = await db
    .select()
    .from(t.agents)
    .where(and(eq(t.agents.workspaceId, workspaceId), eq(t.agents.name, 'API Contract Reviewer')));
  if (!apiContractAgent) {
    [apiContractAgent] = await db
      .insert(t.agents)
      .values({
        workspaceId,
        name: 'API Contract Reviewer',
        description: "Flags breaking changes to a route's request/response contract.",
        provider: DEFAULT_PROVIDER,
        model: DEFAULT_MODEL,
        systemPrompt: API_CONTRACT_REVIEWER_PROMPT,
        enabled: true,
        version: 1,
        createdBy: userId,
      })
      .returning();
  }
  const apiContractAgentId = apiContractAgent!.id;

  // ---- Skills demo: link each agent to its skill ----
  await db
    .insert(t.agentSkills)
    .values({ agentId: testQualityAgentId, skillId: testQualitySkillId, order: 0 })
    .onConflictDoNothing();
  await db
    .insert(t.agentSkills)
    .values({ agentId: apiContractAgentId, skillId: apiContractSkillId, order: 0 })
    .onConflictDoNothing();

  // ---- Skills demo: two demo PRs on acme/payments-api ----
  // Unlike PR #482, these leave `patch` populated with real unified-diff hunk
  // text: the fabricated repo has no real clone, so diff-loader.ts falls back
  // to reconstructing the diff from pr_files.patch (see diff-loader.ts /
  // diffFromPrFiles) — without it there would be nothing to review.
  // No reviews/findings are seeded for either: the point is to run the new
  // agent live, with vs without its skill attached, and see the difference.

  // PR #501 — happy-path-only test addition (Test Quality Rubric should flag
  // the missing corner cases: over-refund, invalid paymentId, double refund,
  // negative amount).
  let [prA] = await db
    .select()
    .from(t.pullRequests)
    .where(and(eq(t.pullRequests.repoId, repoId), eq(t.pullRequests.number, 501)));
  if (!prA) {
    [prA] = await db
      .insert(t.pullRequests)
      .values({
        workspaceId,
        repoId,
        number: 501,
        title: 'Add tests for refund creation',
        author: 'jamie.ruiz',
        branch: 'test/refund-creation',
        base: 'main',
        headSha: 'b2c3d4e5f6a7',
        additions: 10,
        deletions: 0,
        filesCount: 1,
        status: 'needs_review',
        body: 'Adds a unit test covering the happy-path refund creation flow.',
      })
      .returning();

    await db.insert(t.prFiles).values({
      prId: prA!.id,
      path: 'src/api/refunds.test.ts',
      additions: 10,
      deletions: 0,
      patch: `@@ -0,0 +1,10 @@
+import { describe, it, expect } from 'vitest';
+import { createRefund } from './refunds';
+
+describe('createRefund', () => {
+  it('creates a refund for a valid payment', async () => {
+    const refund = await createRefund({ paymentId: 'pay_123', amount: 500 });
+    expect(refund.status).toBe('succeeded');
+    expect(refund.amount).toBe(500);
+  });
+});`,
    });

    await db.insert(t.prCommits).values({
      prId: prA!.id,
      sha: 'b2c3d4e5f6a7',
      message: 'Add happy-path test for createRefund',
      author: 'jamie.ruiz',
    });
  }

  // PR #502 — refund handler response-shape simplification, dropping `amount`
  // and renaming `status` -> `state` (API Contract Guard should flag this as a
  // breaking change for existing callers).
  let [prB] = await db
    .select()
    .from(t.pullRequests)
    .where(and(eq(t.pullRequests.repoId, repoId), eq(t.pullRequests.number, 502)));
  if (!prB) {
    [prB] = await db
      .insert(t.pullRequests)
      .values({
        workspaceId,
        repoId,
        number: 502,
        title: 'Refund handler: simplify response shape',
        author: 'marisa.koch',
        branch: 'refactor/refund-response',
        base: 'main',
        headSha: 'c3d4e5f6a7b8',
        additions: 5,
        deletions: 6,
        filesCount: 1,
        status: 'needs_review',
        body:
          "Simplifies the refund handler's response payload down to { id, state } " +
          'to match the refund-state model used elsewhere.',
      })
      .returning();

    await db.insert(t.prFiles).values({
      prId: prB!.id,
      path: 'src/api/refunds.ts',
      additions: 5,
      deletions: 6,
      patch: `@@ -18,12 +18,11 @@ export async function refundHandler(req: RefundRequest, reply: FastifyReply) {
   const { paymentId, amount } = req.body;
   const payment = await getPayment(paymentId);
   if (!payment) {
     return reply.status(404).send({ error: 'payment_not_found' });
   }
-  const refund = await processRefund(payment, amount);
-  return reply.status(200).send({
-    id: refund.id,
-    status: refund.status,
-    amount: refund.amount,
-  });
+  const refund = await processRefund(payment, amount);
+  return reply.status(200).send({
+    id: refund.id,
+    state: refund.status,
+  });
 }`,
    });

    await db.insert(t.prCommits).values({
      prId: prB!.id,
      sha: 'c3d4e5f6a7b8',
      message: 'Simplify refund response shape',
      author: 'marisa.koch',
    });
  }

  return { workspaceId, userId };
}

// CLI entrypoint
if (import.meta.url === `file://${process.argv[1]}`) {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('DATABASE_URL is required');
    process.exit(1);
  }
  const handle = createDb(url);
  seed(handle.db)
    .then(async (r) => {
      console.log('✓ seeded', r);
      await handle.close();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('✗ seed failed:', err);
      await handle.close();
      process.exit(1);
    });
}
