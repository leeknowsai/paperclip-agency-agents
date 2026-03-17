import type { PluginContext } from "@paperclipai/plugin-sdk";
import { PersonaStore } from "../store/persona-store.js";
import { CATEGORIES } from "../constants.js";
import type { Persona, SyncResult } from "../store/types.js";

/**
 * Syncs persona .md files from the agency-agents GitHub repo.
 *
 * Uses the Git tree API (1 request) to list all files, then fetches
 * raw content from raw.githubusercontent.com (not rate-limited like the API).
 */
export class GitHubSync {
  constructor(
    private ctx: PluginContext,
    private store: PersonaStore,
    private repo: string,
  ) {}

  async syncAll(): Promise<SyncResult> {
    this.ctx.logger.info(`Starting sync from ${this.repo}`);

    // Step 1: Get full tree with one API call
    const tree = await this.fetchTree();
    if (!tree.length) {
      this.ctx.logger.warn("Empty tree returned from GitHub");
      return { synced: 0, errors: 0, total: 0 };
    }

    // Step 2: Filter to .md files in known category dirs
    const categorySet = new Set<string>(CATEGORIES);
    const agentFiles = tree.filter((item: TreeEntry) => {
      if (item.type !== "blob" || !item.path.endsWith(".md")) return false;
      const parts = item.path.split("/");
      return parts.length === 2 && categorySet.has(parts[0]);
    });

    this.ctx.logger.info(`Found ${agentFiles.length} agent files to sync`);

    // Step 3: Fetch and parse each file
    let synced = 0;
    let errors = 0;
    const newIndex: string[] = [];

    for (const file of agentFiles) {
      try {
        const raw = await this.fetchRawContent(file.path);
        const persona = this.parseAgentFile(raw, file.path);
        if (persona) {
          await this.store.upsertPersona(persona);
          newIndex.push(persona.id);
          synced++;
        }
      } catch (e) {
        this.ctx.logger.warn(`Failed to sync ${file.path}: ${e}`);
        errors++;
      }
    }

    // Step 4: Update index only after full successful sync
    if (errors === 0) {
      await this.store.setIndex(newIndex);
      this.ctx.logger.info(`Index updated with ${newIndex.length} personas`);
    } else {
      // Merge new IDs into existing index to avoid losing data
      const existing = await this.store.getIndex();
      const merged = [...new Set([...existing, ...newIndex])];
      await this.store.setIndex(merged);
      this.ctx.logger.warn(
        `Partial sync: merged ${newIndex.length} new into ${existing.length} existing (${errors} errors)`,
      );
    }

    return { synced, errors, total: synced + errors };
  }

  /** Fetch the full recursive tree in a single API call */
  private async fetchTree(): Promise<TreeEntry[]> {
    const url = `https://api.github.com/repos/${this.repo}/git/trees/main?recursive=1`;
    const res = await fetch(url, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) {
      throw new Error(`GitHub tree API returned ${res.status}`);
    }
    const data = (await res.json()) as { tree: TreeEntry[] };
    return data.tree;
  }

  /** Fetch raw file content from raw.githubusercontent.com (not rate-limited) */
  private async fetchRawContent(path: string): Promise<string> {
    const url = `https://raw.githubusercontent.com/${this.repo}/main/${path}`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed to fetch ${path}: ${res.status}`);
    }
    return res.text();
  }

  /** Parse a .md file with YAML frontmatter into a Persona */
  parseAgentFile(raw: string, filePath: string): Persona | null {
    // Extract YAML frontmatter between --- markers
    const fmMatch = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!fmMatch) return null;

    const frontmatter = fmMatch[1];
    const body = fmMatch[2].trim();

    // Parse frontmatter fields (simple key: value extraction)
    const fm = this.parseSimpleYaml(frontmatter);
    if (!fm.name) return null;

    // Derive category from file path
    const category = filePath.split("/")[0];

    // Derive ID from filename
    const filename = filePath.split("/").pop()?.replace(".md", "") ?? "";
    const id = filename; // already kebab-case in the repo

    // Parse body into sections by ## headers
    const sections: Record<string, string> = {};
    const sectionRegex = /^## (.+)$/gm;
    let lastIdx = 0;
    let lastTitle = "";
    let match;

    while ((match = sectionRegex.exec(body)) !== null) {
      if (lastTitle) {
        sections[lastTitle] = body.slice(lastIdx, match.index).trim();
      }
      lastTitle = match[1];
      lastIdx = match.index + match[0].length;
    }
    if (lastTitle) {
      sections[lastTitle] = body.slice(lastIdx).trim();
    }

    return {
      id,
      name: fm.name,
      description: fm.description ?? "",
      category,
      emoji: fm.emoji ?? "",
      vibe: fm.vibe ?? "",
      sections,
      rawMarkdown: raw,
      source: "github",
      updatedAt: new Date().toISOString(),
    };
  }

  /**
   * Simple YAML-like parser for frontmatter.
   * Handles single-line key: value pairs. For multiline values,
   * falls back gracefully (truncates at first newline).
   */
  private parseSimpleYaml(text: string): Record<string, string> {
    const result: Record<string, string> = {};
    for (const line of text.split("\n")) {
      const colonIdx = line.indexOf(":");
      if (colonIdx === -1) continue;
      const key = line.slice(0, colonIdx).trim();
      let value = line.slice(colonIdx + 1).trim();
      // Strip surrounding quotes
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (key) result[key] = value;
    }
    return result;
  }
}

interface TreeEntry {
  path: string;
  type: "blob" | "tree";
  sha: string;
  size?: number;
}
