# Thy Local Chat

**Version 1.0.0** — tracked in `src/lib/version.ts` (single source of truth, shown in the app footer; `package.json` kept in sync).

A private, fully static chat UI. No backend, no analytics, no CDN, no remote assets. Your browser talks directly to your own OpenAI-compatible LLM server.

## What it does

- Connects to your own LLM server (OpenAI-compatible `/v1` endpoints: Ollama, LM Studio, llama.cpp servers, Strata, etc.).
- Streams replies (tokens + reasoning) with a Stop button, and shows collapsed "Thinking" sections.
- Renders Markdown answers with code highlighting and Copy on code blocks.
- Web search only if you turn it on with your own SearXNG instance URL (the model calls a `web_search` tool; max 5 tool rounds).
- Conversations live in your browser (IndexedDB), settings in localStorage. Nothing leaves your machine except requests to your own server.
- Dark by default, with a top-right theme button. Settings modal with Save button (edits aren't stored until you press Save).
- Auto-titles chats from the first message. "Export Markdown" downloads the current chat as a `.md` file.
- Ctrl+Alt+N starts a new chat (same as the "New chat" button).

## Running

```
npm install
npm run dev       # Vite dev server on port 24817 (strict)
npm run build     # writes dist/ (relative asset paths, hostable under any path)
npm run preview   # serves dist/ on port 24417 (strict)
```

`dev-win.bat` (project root) runs Vite dev on Windows at port 5173.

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
