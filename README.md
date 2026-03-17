# paperclip-agency-agents

A [Paperclip MC](https://github.com/paperclipai/paperclip) plugin that integrates the [agency-agents](https://github.com/msitarzewski/agency-agents) persona library — 141+ curated AI agent personas across 12 categories.

> Give your AI agents a soul. One click to sync 141 expert personas — from Sales Strategists to Brand Guardians — and assign them to any Paperclip agent instantly.

### Assign personas to your agents in seconds

![Agent Assignments — select an agent, pick a persona, done. Your BD Coordinator just became an Outbound Strategist.](docs/agent-assignments.png)

### Browse 141+ personas across 13 categories

![Persona Marketplace — search, filter by category, and preview each persona's vibe and expertise before assigning.](docs/persona-marketplace.png)

## Features

- **GitHub Sync** — one-click import of all persona `.md` files from the agency-agents repo
- **Persona Marketplace** — browse, search, and filter personas by category in the plugin settings UI
- **Agent Assignment** — assign any persona to a Paperclip agent; agents call `getMyPersona` at runtime to load their persona
- **Agent Detail Tab** — view the full assigned persona (all sections + custom overrides) on any agent's detail page

## Categories

`academic` · `design` · `engineering` · `game-development` · `marketing` · `paid-media` · `product` · `project-management` · `sales` · `spatial-computing` · `specialized` · `support` · `testing`

## Agent Tools

| Tool | Description |
|------|-------------|
| `getMyPersona` | Returns the full persona assigned to the calling agent |
| `listPersonas` | List available personas, optionally filtered by category |
| `searchPersonas` | Search personas by keyword |

## Installation

The plugin must be installed inside a Paperclip MC monorepo:

```bash
# From the Paperclip root
cd packages/plugins
git clone https://github.com/leeknowsai/paperclip-agency-agents.git agency-agents
cd agency-agents
pnpm install
pnpm build
```

Then register the plugin via the Paperclip API:

```bash
curl -X POST http://localhost:3100/api/plugins/install \
  -H "Content-Type: application/json" \
  -d '{"packageName": "paperclip-plugin-agency-agents", "isLocalPath": true}'
```

## Configuration

| Field | Description | Default |
|-------|-------------|---------|
| `githubRepo` | Owner/repo of the agency-agents library | `msitarzewski/agency-agents` |

## UI Slots

- **Settings Page** — `Persona Marketplace`: sync, browse, assign personas
- **Detail Tab** — `Persona`: view assigned persona on agent detail pages

## Tech Stack

- TypeScript + React (JSX)
- Paperclip Plugin SDK (`@paperclipai/plugin-sdk`)
- esbuild (UI bundle)
- GitHub API (tree + raw content for sync)

## License

MIT
