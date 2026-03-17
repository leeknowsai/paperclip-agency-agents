import type { PluginContext, ToolRunContext } from "@paperclipai/plugin-sdk";
import { PersonaStore } from "../store/persona-store.js";

/** Register all agent-invokable tools */
export function registerTools(ctx: PluginContext, store: PersonaStore): void {
  // getMyPersona — agent calls this to load its assigned persona
  ctx.tools.register(
    "getMyPersona",
    {
      displayName: "Get My Persona",
      description:
        "Returns the full persona assigned to you, including all sections and any custom overrides.",
      parametersSchema: { type: "object", properties: {} },
    },
    async (_params, runCtx: ToolRunContext) => {
      const agentId = runCtx.agentId;

      const assignment = await store.getAssignment(agentId);
      if (!assignment) {
        return {
          content:
            "No persona assigned. Ask admin to assign one via the Personas marketplace in Paperclip settings.",
        };
      }

      const persona = await store.getPersona(assignment.personaId);
      if (!persona) {
        return {
          content: `Assigned persona "${assignment.personaId}" not found. It may have been deleted. Re-sync from GitHub.`,
        };
      }

      // Merge custom overrides on top of original sections
      const sections = {
        ...persona.sections,
        ...(assignment.customOverrides ?? {}),
      };

      const output =
        `# ${persona.name}\n${persona.emoji} ${persona.vibe}\n\n` +
        Object.entries(sections)
          .map(([title, content]) => `## ${title}\n${content}`)
          .join("\n\n");

      return { content: output };
    },
  );

  // listPersonas — browse available personas (lightweight cards only)
  ctx.tools.register(
    "listPersonas",
    {
      displayName: "List Personas",
      description:
        "List available personas. Returns name, category, and vibe only (not full content).",
      parametersSchema: {
        type: "object",
        properties: {
          category: { type: "string", description: "Filter by category" },
        },
      },
    },
    async (params) => {
      const p = params as Record<string, unknown>;
      const category = p.category ? String(p.category) : undefined;
      const cards = await store.listPersonaCards(category);

      if (cards.length === 0) {
        return {
          content:
            "No personas available. Ask admin to sync from GitHub via the marketplace settings.",
        };
      }

      const list = cards
        .map((c) => `${c.emoji} **${c.name}** (${c.category}) — ${c.vibe}`)
        .join("\n");

      return { content: `${cards.length} personas:\n\n${list}` };
    },
  );

  // searchPersonas — keyword search (lightweight cards only)
  ctx.tools.register(
    "searchPersonas",
    {
      displayName: "Search Personas",
      description: "Search personas by keyword in name and description.",
      parametersSchema: {
        type: "object",
        properties: {
          query: { type: "string", description: "Search keyword" },
        },
        required: ["query"],
      },
    },
    async (params) => {
      const p = params as Record<string, unknown>;
      const query = String(p.query).toLowerCase();
      const cards = await store.listPersonaCards();
      const matches = cards.filter(
        (c) =>
          c.name.toLowerCase().includes(query) ||
          c.description.toLowerCase().includes(query) ||
          c.vibe.toLowerCase().includes(query),
      );

      if (matches.length === 0) {
        return { content: `No personas matching "${p.query}"` };
      }

      const list = matches
        .map((c) => `${c.emoji} **${c.name}** (${c.category}) — ${c.description}`)
        .join("\n");

      return { content: `${matches.length} matches:\n\n${list}` };
    },
  );
}
