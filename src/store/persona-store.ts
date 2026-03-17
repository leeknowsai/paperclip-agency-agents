import type { PluginContext } from "@paperclipai/plugin-sdk";
import type { Persona, PersonaCard, PersonaAssignment } from "./types.js";

/**
 * Persona CRUD and assignment management via Paperclip plugin state API.
 *
 * Storage layout:
 *   persona:{id}      → full Persona object (instance scope)
 *   persona-index     → string[] of all persona IDs (instance scope)
 *   persona-assignment → PersonaAssignment (agent scope)
 */
export class PersonaStore {
  constructor(private ctx: PluginContext) {}

  // ── Persona CRUD ──

  async upsertPersona(persona: Persona): Promise<void> {
    await this.ctx.state.set(
      { scopeKind: "instance", stateKey: `persona:${persona.id}` },
      persona,
    );
  }

  async getPersona(id: string): Promise<Persona | null> {
    const raw = await this.ctx.state.get({
      scopeKind: "instance",
      stateKey: `persona:${id}`,
    });
    return (raw as Persona) ?? null;
  }

  async deletePersona(id: string): Promise<void> {
    await this.ctx.state.delete({
      scopeKind: "instance",
      stateKey: `persona:${id}`,
    });
    // Remove from index
    const index = await this.getIndex();
    const updated = index.filter((pid) => pid !== id);
    await this.setIndex(updated);
  }

  /**
   * List all personas. Optionally filter by category.
   * Fetches full objects from state using the index.
   */
  async listPersonas(category?: string): Promise<Persona[]> {
    const index = await this.getIndex();
    const personas: Persona[] = [];
    for (const id of index) {
      const p = await this.getPersona(id);
      if (p && (!category || p.category === category)) {
        personas.push(p);
      }
    }
    return personas;
  }

  /** Lightweight list — returns cards without rawMarkdown */
  async listPersonaCards(category?: string): Promise<PersonaCard[]> {
    const full = await this.listPersonas(category);
    return full.map(({ id, name, description, category: cat, emoji, vibe }) => ({
      id,
      name,
      description,
      category: cat,
      emoji,
      vibe,
    }));
  }

  // ── Index management ──

  async getIndex(): Promise<string[]> {
    const raw = await this.ctx.state.get({
      scopeKind: "instance",
      stateKey: "persona-index",
    });
    return (raw as string[]) ?? [];
  }

  /** Replace the full index. Only call after a complete successful sync. */
  async setIndex(ids: string[]): Promise<void> {
    await this.ctx.state.set(
      { scopeKind: "instance", stateKey: "persona-index" },
      ids,
    );
  }

  // ── Assignment management ──

  async assignPersona(
    agentId: string,
    personaId: string,
    overrides?: Record<string, string>,
  ): Promise<void> {
    const assignment: PersonaAssignment = {
      agentId,
      personaId,
      customOverrides: overrides,
      assignedAt: new Date().toISOString(),
    };
    await this.ctx.state.set(
      { scopeKind: "agent", scopeId: agentId, stateKey: "persona-assignment" },
      assignment,
    );
  }

  async getAssignment(agentId: string): Promise<PersonaAssignment | null> {
    const raw = await this.ctx.state.get({
      scopeKind: "agent",
      scopeId: agentId,
      stateKey: "persona-assignment",
    });
    return (raw as PersonaAssignment) ?? null;
  }

  async unassignPersona(agentId: string): Promise<void> {
    await this.ctx.state.delete({
      scopeKind: "agent",
      scopeId: agentId,
      stateKey: "persona-assignment",
    });
  }
}
