# Thy Local Chat - Setup Guide

Step-by-step: clone this project, install what's needed, and run it.

## What you need installed

| Requirement | Why | How to get it |
| ----------- | --- | ------------- |
| Node.js 20+ | Runs Vite and the helper scripts | https://nodejs.org (or your package manager) |
| npm | Comes with Node; runs all the commands below | included with Node.js |
| `uv` | Builds the isolated Python venv for the bundled SearXNG | Windows: `winget install astral-sh.uv` - macOS/Linux: `brew install uv` or `pipx install uv` |
| `tar` | Extracts the pinned SearXNG source archive | built into Windows 10+, macOS and Linux already |
| Git | Cloning the repo | https://git-scm.com |

You do NOT need Docker, conda, or a system Python. `uv` downloads its own pinned Python into a throwaway venv, so your machine's Python is never touched. Network access is only needed on the first run (to download Node deps and the pinned SearXNG source).

## 1. Clone

```
git clone <repo-url> thy-local-chat
cd thy-local-chat
```

## 2. Install everything

```
npm install
```

This does two things in one step:

1. Installs the Node dependencies (React, Vite, Tailwind, etc.).
2. Runs a `postinstall` hook that provisions the local SearXNG runtime: downloads a pinned SearXNG source into the gitignored `searxng-local/` folder, builds an isolated Python venv with `uv`, and installs the pinned requirements.

The provision step is idempotent and never fails the install - if `uv` or network is missing it just prints a warning, and you can run `npm run searxng:setup` later once the issue is fixed. To skip it entirely, set `THY_SKIP_SEARXNG_SETUP=1` before `npm install`.

## 3. Run it (one double-click, or one command)

**Windows:** double-click `dev-win.bat` in the project root. **Anywhere:** `npm run dev:all`.

Either starts both servers side by side in a single terminal/window:

- **The app** - Vite dev server on port **5173** (strict). Open http://localhost:5173 in your browser.
- **SearXNG** - local search instance on port **4000**. The app's Settings > Web search > SearXNG field already defaults to `http://localhost:4000`, so it works out of the box.

If a preferred port is already taken, the script moves that service to the next free port and prints the new URL. When SearXNG moves off 4000, update Settings > Web search > SearXNG URL to the printed port.

Press Ctrl+C once and both servers stop together. If either one dies on its own (e.g. SearXNG provisioning fails), the whole command exits with that error code.

## 4. First run in the app

1. Open http://localhost:5173. A card asks for your LLM server address and an optional API key - nothing is assumed or auto-connected; type your own OpenAI-compatible `/v1` URL (Ollama, LM Studio, llama.cpp server, Strata, etc.).
2. Press **Test connection** to preview the models, then **Save connection** to store it and begin.
3. Type a message and press send.

For web search, pick **SearXNG** in Settings > Web search (the bundled instance on port 4000), or Wikipedia / DuckDuckGo which need no setup at all.

## Separate commands (if you prefer two terminals)

```
npm run dev          # app only, port 24817
npm run searxng      # SearXNG only, port 4000
```

`npm run searxng` re-provisions first if anything is missing, so it doubles as a repair command. Other useful ones:

```
npm run build                # writes dist/ (static site, hostable anywhere)
npm run preview              # serves dist/ on port 24417
npm run searxng:setup        # provision SearXNG without starting it
npm run searxng -- --force   # rebuild the Python venv from scratch
```

## Troubleshooting

- **SearXNG won't start** - delete `searxng-local/` and run `npm run searxng` again; the folder is fully disposable and gitignored.
- **Connection to your LLM server fails** - CORS and localhost-permission prompts are the usual culprits; the in-app error card lists likely causes (server not running, wrong port, Ollama `OLLAMA_ORIGINS`, LM Studio CORS switch, Chrome's local-network prompt, https page vs http server).
- **Port busy** - `dev-win.bat` / `npm run dev:all` automatically move a service to the next free port when its preferred port (5173 or 4000) is taken and print the new URL. Plain `npm run dev` / `npm run searxng` use `--strictPort` and fail loudly instead of moving - close the other process first.

## Privacy note

The app only ever contacts your own LLM server URL and (opt-in) your SearXNG URL. All chats live in your browser (IndexedDB); settings in localStorage. Nothing leaves your machine.
