import {
  definePlugin,
  runWorker,
  type PluginContext,
  type PluginHealthDiagnostics,
} from "@paperclipai/plugin-sdk";
import { GITHUB_REPO } from "./constants.js";
import { PersonaStore } from "./store/persona-store.js";
import { GitHubSync } from "./sync/github-sync.js";
import { registerTools } from "./tools/persona-tools.js";

type AgencyAgentsConfig = {
  githubRepo: string;
};

const plugin = definePlugin({
  async setup(ctx: PluginContext) {
    const rawConfig = await ctx.config.get();
    const config = rawConfig as unknown as AgencyAgentsConfig;
    const repo = config.githubRepo || GITHUB_REPO;

    const store = new PersonaStore(ctx);
    const sync = new GitHubSync(ctx, store, repo);

    // Register agent-invokable tools
    registerTools(ctx, store);

    // Data handler: sync from GitHub (callable from UI or admin)
    ctx.actions.register("syncFromGitHub", async () => {
      const result = await sync.syncAll();
      return result;
    });

    // Data handler: get persona detail by ID
    ctx.data.register("getPersonaDetail", async (params) => {
      const id = String((params as Record<string, unknown>).id);
      return await store.getPersona(id);
    });

    // Data handler: list all persona cards (lightweight)
    ctx.data.register("listPersonaCards", async (params) => {
      const p = params as Record<string, unknown>;
      const category = p.category ? String(p.category) : undefined;
      return await store.listPersonaCards(category);
    });

    // Action: assign persona to agent
    ctx.actions.register("assignPersona", async (params) => {
      const p = params as Record<string, unknown>;
      const agentId = String(p.agentId);
      const personaId = String(p.personaId);
      const overrides = p.overrides as Record<string, string> | undefined;
      await store.assignPersona(agentId, personaId, overrides);
      return { success: true };
    });

    // Action: unassign persona from agent
    ctx.actions.register("unassignPersona", async (params) => {
      const p = params as Record<string, unknown>;
      const agentId = String(p.agentId);
      await store.unassignPersona(agentId);
      return { success: true };
    });

    // Data handler: get assignment for agent
    ctx.data.register("getAssignment", async (params) => {
      const p = params as Record<string, unknown>;
      const agentId = String(p.agentId);
      return await store.getAssignment(agentId);
    });

    // Data handler: list agents with their persona assignments (for UI)
    ctx.data.register("listAgentAssignments", async (params) => {
      const p = params as Record<string, unknown>;
      const companyId = String(p.companyId ?? "");
      if (!companyId) return [];
      const agents = await ctx.agents.list({ companyId, limit: 200, offset: 0 });
      const rows = await Promise.all(
        agents.map(async (agent) => {
          const assignment = await store.getAssignment(agent.id);
          let assignedPersonaName: string | undefined;
          if (assignment) {
            const persona = await store.getPersona(assignment.personaId);
            assignedPersonaName = persona?.name;
          }
          return {
            id: agent.id,
            name: agent.name,
            assignedPersonaId: assignment?.personaId,
            assignedPersonaName,
          };
        }),
      );
      return rows;
    });

    // Data handler: get full persona for an agent (for detail tab UI)
    ctx.data.register("getAgentPersona", async (params) => {
      const p = params as Record<string, unknown>;
      const agentId = String(p.agentId ?? "");
      if (!agentId) return null;
      const assignment = await store.getAssignment(agentId);
      if (!assignment) return null;
      const persona = await store.getPersona(assignment.personaId);
      return {
        personaId: assignment.personaId,
        persona,
        customOverrides: assignment.customOverrides,
      };
    });

    ctx.logger.info(`Agency Agents plugin started (repo: ${repo})`);
  },

  async onHealth(): Promise<PluginHealthDiagnostics> {
    return { status: "ok" };
  },
});

runWorker(plugin, import.meta.url);
