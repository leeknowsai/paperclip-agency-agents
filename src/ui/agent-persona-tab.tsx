import { usePluginData } from "@paperclipai/plugin-sdk/ui";
import type { PluginDetailTabProps } from "@paperclipai/plugin-sdk/ui";
import { s } from "./styles.js";

interface PersonaDetail {
  id: string;
  name: string;
  emoji: string;
  vibe: string;
  category: string;
  description: string;
  sections: Record<string, string>;
}

interface AssignmentData {
  personaId: string;
  persona: PersonaDetail | null;
  customOverrides?: Record<string, string>;
}

export function AgentPersonaTab({ context }: PluginDetailTabProps) {
  const agentId = context.entityId;

  const { data: assignment } = usePluginData<AssignmentData | null>(
    "getAgentPersona",
    { agentId },
  );

  if (!assignment || !assignment.persona) {
    return (
      <div style={s.container}>
        <div style={s.empty}>
          No persona assigned to this agent. Go to{" "}
          <strong>Persona Marketplace</strong> in plugin settings to assign one.
        </div>
      </div>
    );
  }

  const { persona, customOverrides } = assignment;
  const sections = { ...persona.sections, ...(customOverrides ?? {}) };

  return (
    <div style={s.container}>
      {/* Header */}
      <div style={s.section}>
        <div style={s.row}>
          <span style={{ fontSize: "28px" }}>{persona.emoji}</span>
          <div>
            <div style={s.cardName}>{persona.name}</div>
            <div style={s.cardVibe}>{persona.vibe}</div>
          </div>
        </div>
        <div style={s.row}>
          <span style={s.pill}>{persona.category}</span>
          <span style={{ fontSize: "12px", color: "var(--muted-foreground, #555)" }}>
            ID: {persona.id}
          </span>
        </div>
        {persona.description && (
          <div style={{ fontSize: "13px", color: "var(--muted-foreground, #aaa)", lineHeight: "1.5" }}>
            {persona.description}
          </div>
        )}
      </div>

      {/* Sections */}
      {Object.entries(sections).map(([title, content]) => (
        <div key={title} style={s.section}>
          <div style={s.sectionTitle}>
            {title}
            {customOverrides?.[title] && (
              <span style={{ ...s.badge("#f59e0b"), marginLeft: "8px" }}>
                override
              </span>
            )}
          </div>
          <div
            style={{
              fontSize: "13px",
              color: "var(--foreground, #ccc)",
              lineHeight: "1.6",
              whiteSpace: "pre-wrap",
            }}
          >
            {content}
          </div>
        </div>
      ))}
    </div>
  );
}
