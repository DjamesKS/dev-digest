import type { Container } from '../../platform/container.js';
import type { Skill, SkillVersion, SkillType, SkillSource } from '@devdigest/shared';
import { SkillsRepository, type AgentUsingSkill } from './repository.js';
import { toSkillDto, toSkillVersionDto } from './helpers.js';

/**
 * A1 — skills service. Business logic for the Skills library (list/create/
 * edit/delete, version history, which agents use a skill). A Skill = name +
 * description + type + source + body + enabled; body edits are versioned via
 * `skill_versions` (repository).
 */

export interface CreateSkillInput {
  name: string;
  description: string;
  type: SkillType;
  body: string;
  source?: SkillSource;
  enabled?: boolean;
}

export interface UpdateSkillInput {
  name?: string;
  description?: string;
  type?: SkillType;
  body?: string;
  source?: SkillSource;
  enabled?: boolean;
}

export interface SkillWithCount extends Skill {
  agent_count: number;
}

export class SkillsService {
  private repo: SkillsRepository;

  constructor(private container: Container) {
    this.repo = new SkillsRepository(container.db);
  }

  async list(workspaceId: string): Promise<SkillWithCount[]> {
    const [rows, counts] = await Promise.all([
      this.repo.list(workspaceId),
      this.repo.agentCounts(workspaceId),
    ]);
    return rows.map((r) => ({ ...toSkillDto(r), agent_count: counts.get(r.id) ?? 0 }));
  }

  async get(workspaceId: string, id: string): Promise<Skill | undefined> {
    const row = await this.repo.getById(workspaceId, id);
    return row ? toSkillDto(row) : undefined;
  }

  async create(workspaceId: string, input: CreateSkillInput): Promise<Skill> {
    const row = await this.repo.insert({
      workspaceId,
      name: input.name,
      description: input.description,
      type: input.type,
      body: input.body,
      source: input.source ?? 'manual',
      enabled: input.enabled ?? true,
    });
    return toSkillDto(row);
  }

  async update(workspaceId: string, id: string, patch: UpdateSkillInput): Promise<Skill | undefined> {
    const row = await this.repo.update(workspaceId, id, patch);
    return row ? toSkillDto(row) : undefined;
  }

  /** Delete a skill (its versions/agent-links cascade). */
  async delete(workspaceId: string, id: string): Promise<boolean> {
    return this.repo.deleteById(workspaceId, id);
  }

  /**
   * Body-version history for a skill, newest first. Workspace-scoped: returns
   * undefined when the skill isn't in this workspace (the route maps that to
   * 404) so version snapshots can't be read across tenants.
   */
  async listVersions(workspaceId: string, id: string): Promise<SkillVersion[] | undefined> {
    const skill = await this.repo.getById(workspaceId, id);
    if (!skill) return undefined;
    const rows = await this.repo.listVersions(id);
    return rows.map(toSkillVersionDto);
  }

  /**
   * A single body snapshot for a skill. Returns undefined when the skill isn't
   * in this workspace OR that version was never recorded (route → 404).
   */
  async getVersion(workspaceId: string, id: string, version: number): Promise<SkillVersion | undefined> {
    const skill = await this.repo.getById(workspaceId, id);
    if (!skill) return undefined;
    const row = await this.repo.getVersion(id, version);
    return row ? toSkillVersionDto(row) : undefined;
  }

  /** Agents (in this workspace) that have this skill linked. */
  async agentsUsing(workspaceId: string, id: string): Promise<AgentUsingSkill[] | undefined> {
    const skill = await this.repo.getById(workspaceId, id);
    if (!skill) return undefined;
    return this.repo.agentsUsing(workspaceId, id);
  }
}
