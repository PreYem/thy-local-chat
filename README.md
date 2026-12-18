# Thy Local Chat

**Version 1.0.1** — tracked in `src/components/sidebar/Footer.tsx` (`APP_VERSION` constant, single source of truth shown in the app footer; `package.json` kept in sync).

A private, fully static chat UI. No backend, no analytics, no CDN, no remote assets. Your browser talks directly to your own OpenAI-compatible LLM server.

## What it does

- Connects to your own LLM server (OpenAI-compatible `/v1` endpoints: Ollama, LM Studio, llama.cpp servers, Strata, etc.).
- Streams replies (tokens + reasoning) with a Stop button, and shows collapsed "Thinking" sections.
- Renders Markdown answers with code highlighting and Copy on code blocks.
- Opt-in web search with free providers: Wikipedia (zero setup), a bundled local SearXNG instance, or DuckDuckGo via the free r.jina.ai proxy. The model calls a `web_search` tool (max 5 tool rounds).
- Conversations live in your browser (IndexedDB), settings in localStorage. Nothing leaves your machine except requests to your own server.
- Dark by default, with a top-right theme button. Settings modal with Save button (edits aren't stored until you press Save).
- Auto-titles chats from the first message. "Export Markdown" downloads the current chat as a `.md` file.
- Ctrl+Alt+N starts a new chat (same as the "New chat" button).

## Running

### Fresh clone (one-time setup)

```
git clone <repo> thy-local-chat
cd thy-local-chat
npm install          # node deps + provisions the local SearXNG runtime
```

`npm install` runs a `postinstall` step that provisions the bundled SearXNG (pinned source + isolated Python venv). It is idempotent and never fails the install: if `uv` or the network is missing it prints a warning and you can run `npm run searxng:setup` later. Set `THY_SKIP_SEARXNG_SETUP=1` to skip it.

The SearXNG step needs Node 20+, [`uv`](https://docs.astral.sh/uv/) (e.g. `winget install astral-sh.uv`, `brew install uv`, or `pipx install uv`), `tar` (built into Windows 10+/macOS/Linux), and network access on the first run. Your system Python is never touched.

Then, in two terminals:

```
npm run dev       # Vite dev server on port 24817 (strict)
npm run searxng   # start the provisioned SearXNG on port 4000
```

In the app: **Settings > Web search > SearXNG** (URL defaults to `http://localhost:4000`).

Other commands:

```
npm run build                # writes dist/ (relative asset paths, hostable under any path)
npm run preview              # serves dist/ on port 24417 (strict)
npm run searxng:setup        # provision SearXNG without starting
npm run searxng -- --force   # rebuild the Python venv
```

`dev-win.bat` (project root, double-click) runs the Vite dev server (port 5173) AND the local SearXNG instance (port 4000) together in one window - same as `npm run dev:all`. If a preferred port is taken it moves that service to the next free port and prints the new URL.

## Local web search (SearXNG, no Docker)

`npm run searxng` provisions and runs a local SearXNG instance on **port 4000**:

- Pinned SearXNG source is downloaded into the gitignored `searxng-local/` folder; an isolated Python venv is built with a pinned Python version using [`uv`](https://docs.astral.sh/uv/), and pinned requirements are installed. Your system Python and global packages are never touched, so there is no version/package fighting.
- The instance binds to `127.0.0.1`, enables the JSON API, and allows CORS, which is exactly what the chat app needs.
- The runtime folder is fully disposable and gitignored: delete it and run `npm run searxng` again to start from a clean slate.

## First run

1. Open the page; a card asks for your server address (default `http://localhost:8080/v1`) and an optional API key.
2. Press Test connection. On success the models dropdown becomes available.
3. Type a message and press send.

## CORS

The browser enforces CORS between the page and your LLM server. If the connection fails, the error card lists likely causes (server not running, wrong port, Ollama `OLLAMA_ORIGINS`, LM Studio CORS switch, localhost-permission prompt, https page vs http server). The SearXNG instance you pick must likewise allow CORS and its JSON API (`/search?format=json`).

## Stack

Vite 8, React 18, Tailwind CSS v4 (CSS-first, `src/index.css`), TypeScript throughout, lucide-react icons, react-markdown + remark-gfm + rehype-highlight, idb. State via `useState` only; every source file kept small.

## Graphify (knowledge graph)

This repo ships a pre-built knowledge graph in `graphify-out/` so an AI agent can answer codebase questions from a scoped subgraph instead of grepping/reading many files — that's how token usage stays low. Only `graph.json` and `GRAPH_REPORT.md` are committed; the local build cache (`cache/`, `manifest.json`, `.graphify_*`) is gitignored.

### Fresh clone — get it working again

The cache/manifest aren't in git, so a new machine re-extracts from scratch on the first run. To rebuild:

```
uv tool install graphifyy        # or: pip install graphifyy   (no API key needed for code)
graphify .                       # full build: AST for code (free), semantic for docs
```

Then the graph is live in `graphify-out/` and the agent's fast path (graph.json exists → query it) kicks in automatically.

### Daily use — reduce tokens

- After editing code, run `graphify update .` (AST-only, free, fast) to keep nodes current.
- Ask questions with `graphify query "<question>"` (scoped subgraph, token-capped) instead of raw grep/read. Also `graphify path "A" "B"` and `graphify explain "<concept>"`.
- New/changed files fold in automatically on the next `update`/`--update`; you don't have to tell the agent about them.

## Privacy

The site only ever requests: your LLM server address and (opt-in) your SearXNG URL. All data is local.
