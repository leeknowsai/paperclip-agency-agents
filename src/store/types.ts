/** A parsed persona from the agency-agents repository */
export interface Persona {
  id: string; // kebab-case slug e.g. "sales-outbound-strategist"
  name: string;
  description: string;
  category: string; // "sales", "engineering", etc.
  emoji: string;
  vibe: string;
  sections: Record<string, string>; // section name → content
  rawMarkdown: string;
  source: "github" | "custom";
  updatedAt: string; // ISO timestamp
}

/** Lightweight persona card for list views (no rawMarkdown) */
export interface PersonaCard {
  id: string;
  name: string;
  description: string;
  category: string;
  emoji: string;
  vibe: string;
}

/** Assignment linking an agent to a persona */
export interface PersonaAssignment {
  agentId: string;
  personaId: string;
  customOverrides?: Record<string, string>; // section overrides
  assignedAt: string; // ISO timestamp
}

/** Result of a GitHub sync operation */
export interface SyncResult {
  synced: number;
  errors: number;
  total: number;
}
