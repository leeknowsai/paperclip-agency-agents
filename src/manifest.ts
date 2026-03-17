import type { PaperclipPluginManifestV1 } from "@paperclipai/plugin-sdk";
import { PLUGIN_ID, PLUGIN_VERSION, GITHUB_REPO } from "./constants.js";

const manifest: PaperclipPluginManifestV1 = {
  id: PLUGIN_ID,
  apiVersion: 1,
  version: PLUGIN_VERSION,
  displayName: "Agency Agents",
  description:
    "Browse, assign, and customize AI agent personas from the agency-agents library. Agents call getMyPersona to load their assigned persona at runtime.",
  author: "x-watchdog",
  categories: ["automation"],
  capabilities: [
    "agents.read",
    "plugin.state.read",
    "plugin.state.write",
    "http.outbound",
    "agent.tools.register",
    "instance.settings.register",
    "ui.page.register",
    "ui.detailTab.register",
  ],
  entrypoints: {
    worker: "./dist/worker.js",
    ui: "./dist/ui/",
  },
  instanceConfigSchema: {
    type: "object",
    properties: {
      githubRepo: {
        type: "string",
        title: "GitHub Repository",
        description: "Owner/repo of the agency-agents library to sync from.",
        default: GITHUB_REPO,
      },
    },
  },
  tools: [
    {
      name: "getMyPersona",
      displayName: "Get My Persona",
      description:
        "Returns the full persona assigned to the calling agent, including all sections and any custom overrides.",
      parametersSchema: { type: "object", properties: {} },
    },
    {
      name: "listPersonas",
      displayName: "List Personas",
      description:
        "List available personas in the marketplace. Optionally filter by category.",
      parametersSchema: {
        type: "object",
        properties: {
          category: {
            type: "string",
            description:
              "Filter by category: sales, engineering, design, marketing, etc.",
          },
        },
      },
    },
    {
      name: "searchPersonas",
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
  ],
  ui: {
    slots: [
      {
        type: "settingsPage",
        id: "marketplace",
        displayName: "Persona Marketplace",
        exportName: "MarketplaceSettings",
      },
      {
        type: "detailTab",
        id: "agent-persona",
        displayName: "Persona",
        exportName: "AgentPersonaTab",
        entityTypes: ["agent"],
      },
    ],
  },
};

export default manifest;
