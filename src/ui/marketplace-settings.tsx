import { useState } from "react";
import { usePluginData, usePluginAction, useHostContext, usePluginToast } from "@paperclipai/plugin-sdk/ui";
import type { PluginSettingsPageProps } from "@paperclipai/plugin-sdk/ui";
import { s } from "./styles.js";

interface PersonaCard {
  id: string;
  name: string;
  category: string;
  emoji: string;
  vibe: string;
  description: string;
}

interface AgentRow {
  id: string;
  name: string;
  assignedPersonaId?: string;
  assignedPersonaName?: string;
}

export function MarketplaceSettings(_props: PluginSettingsPageProps) {
  const hostCtx = useHostContext();
  const toast = usePluginToast();

  const { data: personas, loading: personasLoading, refresh: refreshPersonas } = usePluginData<PersonaCard[]>(
    "listPersonaCards",
  );
  const { data: agents, loading: agentsLoading, refresh: refreshAgents } = usePluginData<AgentRow[]>(
    "listAgentAssignments",
    { companyId: hostCtx.companyId },
  );

  const syncFromGitHub = usePluginAction("syncFromGitHub");
  const assignPersona = usePluginAction("assignPersona");
  const unassignPersona = usePluginAction("unassignPersona");

  const [syncing, setSyncing] = useState(false);
  const [filter, setFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);

  const personaList = personas ?? [];
  const agentList = agents ?? [];
  const categories = [...new Set(personaList.map((p) => p.category))].sort();

  const filtered = personaList.filter((p) => {
    const q = filter.toLowerCase();
    const matchesText =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.vibe.toLowerCase().includes(q);
    const matchesCat = !categoryFilter || p.category === categoryFilter;
    return matchesText && matchesCat;
  });

  const handleSync = async () => {
    setSyncing(true);
    try {
      const result = (await syncFromGitHub({})) as {
        synced: number;
        errors: number;
        total: number;
      };
      toast({
        title: "Sync complete",
        body: `${result.synced}/${result.total} personas synced${result.errors ? ` (${result.errors} errors)` : ""}`,
        tone: result.errors ? "warn" : "success",
      });
      refreshPersonas();
      refreshAgents();
    } catch (e: unknown) {
      const err = e as Record<string, unknown> | Error;
      const msg = err instanceof Error
        ? err.message
        : typeof err === "object" && err !== null && "message" in err
          ? String(err.message)
          : JSON.stringify(err);
      if (msg.includes("TIMEOUT")) {
        toast({
          title: "Sync running in background",
          body: "141 files takes ~60s. Refresh the page shortly.",
          tone: "info",
          ttlMs: 15000,
        });
      } else {
        toast({ title: "Sync failed", body: msg, tone: "error" });
      }
    }
    setSyncing(false);
  };

  const handleAssign = async (personaId: string) => {
    if (!selectedAgent) return;
    const agentName = agentList.find((a) => a.id === selectedAgent)?.name ?? "agent";
    const personaName = personaList.find((p) => p.id === personaId)?.name ?? "persona";
    await assignPersona({ agentId: selectedAgent, personaId });
    toast({ title: "Persona assigned", body: `${personaName} → ${agentName}`, tone: "success" });
    refreshAgents();
  };

  const handleUnassign = async (agentId: string) => {
    const agentName = agentList.find((a) => a.id === agentId)?.name ?? "agent";
    await unassignPersona({ agentId });
    toast({ title: "Persona removed", body: `Cleared persona from ${agentName}`, tone: "info" });
    refreshAgents();
  };

  return (
    <div style={s.container}>
      {/* Agent Assignments */}
      <div style={s.section}>
        <div style={s.sectionTitle}>Agent Assignments</div>
        {agentsLoading ? (
          <div style={s.loading}>Loading agents...</div>
        ) : agentList.length === 0 ? (
          <div style={s.empty}>No agents found. Sync personas first.</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {agentList.map((agent) => (
              <div
                key={agent.id}
                style={{
                  ...(selectedAgent === agent.id ? s.cardSelected : s.card),
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
                onClick={() =>
                  setSelectedAgent(selectedAgent === agent.id ? null : agent.id)
                }
              >
                <div>
                  <span style={{ fontSize: "13px", fontWeight: 600 }}>
                    {agent.name}
                  </span>
                  {agent.assignedPersonaName ? (
                    <span style={{ fontSize: "12px", color: "var(--primary, #60a5fa)", marginLeft: "8px" }}>
                      → {agent.assignedPersonaName}
                    </span>
                  ) : (
                    <span style={{ fontSize: "12px", color: "var(--muted-foreground, #555)", marginLeft: "8px" }}>
                      No persona
                    </span>
                  )}
                </div>
                <div style={s.row}>
                  {selectedAgent === agent.id && (
                    <span style={s.badge("#3b82f6")}>
                      Click a persona below to assign
                    </span>
                  )}
                  {agent.assignedPersonaId && (
                    <button
                      style={s.btnDanger}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleUnassign(agent.id);
                      }}
                    >
                      Unassign
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Personas */}
      <div style={s.section}>
        <div style={s.sectionHeader}>
          <div style={s.sectionTitle}>
            Personas ({filtered.length}/{personaList.length})
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <a
              href="https://github.com/msitarzewski/agency-agents"
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontSize: "11px", color: "var(--muted-foreground, #555)", textDecoration: "none" }}
            >
              github.com/msitarzewski/agency-agents
            </a>
            <button
              style={syncing ? s.btnDisabled : s.btn}
              disabled={syncing}
              onClick={handleSync}
            >
              {syncing ? "Syncing..." : "Sync from GitHub"}
            </button>
          </div>
        </div>

        {/* Filters */}
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
          <input
            style={{ ...s.input, maxWidth: "220px" }}
            placeholder="Search personas..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
            <button
              style={!categoryFilter ? s.pillActive : s.pill}
              onClick={() => setCategoryFilter(null)}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                style={categoryFilter === cat ? s.pillActive : s.pill}
                onClick={() =>
                  setCategoryFilter(categoryFilter === cat ? null : cat)
                }
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {personasLoading ? (
          <div style={s.loading}>Loading personas...</div>
        ) : filtered.length === 0 ? (
          <div style={s.empty}>
            {personaList.length === 0
              ? 'No personas loaded. Click "Sync from GitHub" to import.'
              : "No personas match your filters."}
          </div>
        ) : (
          <div style={s.grid}>
            {filtered.map((p) => (
              <div
                key={p.id}
                style={s.card}
                onClick={() => handleAssign(p.id)}
                title={
                  selectedAgent
                    ? `Assign "${p.name}" to selected agent`
                    : "Select an agent first to assign"
                }
              >
                <div style={s.row}>
                  <span style={{ fontSize: "18px" }}>{p.emoji}</span>
                  <span style={s.cardName}>{p.name}</span>
                </div>
                <div style={s.cardMeta}>
                  <span style={s.tag}>{p.category}</span>
                </div>
                <div style={s.cardVibe}>{p.vibe}</div>
                <div
                  style={{
                    fontSize: "12px",
                    color: "var(--muted-foreground, #888)",
                    marginTop: "4px",
                    lineHeight: "1.4",
                  }}
                >
                  {p.description.length > 120
                    ? p.description.slice(0, 120) + "..."
                    : p.description}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
