# ThyLocalChat - project context

Private, fully static chat UI (browser-only, no backend at all). The visitor connects directly to their own OpenAI-compatible LLM server. Site only ever requests: the user's LLM baseUrl and (opt-in) their own SearXNG URL. No analytics, no CDN, no remote assets.

## Ports (uncommon per global rules - change here if needed)
| Purpose | Port | Where to change |
|---------|------|-----------------|
| Vite dev server | 24817 | package.json "dev" script (`--port`) AND `port` in vite.config.ts |
| Vite dev on Windows via dev-win.bat | 5173 | `dev-win.bat` at project root (port lives inside the .bat) |
| vite preview (static dist) | 24417 | package.json "preview" script (`--port`) |

There is no Express anymore. The external LLM server (user's own, e.g. 127.0.0.1:8080/v1) is never managed by this project.

## Architecture
- Static site: npm run dev = Vite dev; npm run build = vite build (dist has relative asset paths via `base: "./"` in vite.config.ts, so dist can be hosted under any path); npm run preview serves dist.
- The browser talks directly to the user's LLM baseUrl via src/lib/llmClient.ts: GET {baseUrl}/models and POST {baseUrl}/chat/completions with stream:true (SSE deltas: content, reasoning_content or reasoning, tool_calls; `data: [DONE]`; partial-line buffering). Stop = AbortController (fetch signal + mid-stream check; partial reply kept/saved on abort).
- CORS is the user's job: failed fetch -> multi-hint error card (server not running / wrong port; CORS not enabled: Ollama OLLAMA_ORIGINS, LM Studio CORS switch, llama.cpp usually fine; localhost-permission prompt; https page vs http server).
- First run: while settings.connectionTested is false, ChatArea shows OnboardingCard.tsx (base URL field + optional API-key field + Test connection button; success saves baseUrl, apiKey + connectionTested).

## Stack / conventions
- TypeScript (.ts/.tsx) ESM everywhere (user overrode the original "plain JS, no TypeScript" rule); Vite transpiles TS/JSX natively, no tsc/type-check step. No class components.
- Frontend: Vite 8, React 18 (ReactDOM.render), Tailwind v4 CSS-first (src/index.css starts with `@import "tailwindcss";`, NO tailwind.config.js/postcss.config.js; imported once from src/main.tsx via `import "./index.css"` - the <link> in index.html was removed to avoid double processing). v4 rules respected: every `border` has an explicit color, buttons carry cursor-pointer, outline-hidden (not outline-none).
- Theming: dark mode = `dark` class on <html>; src/index.css defines @custom-variant dark + semantic tokens via @theme inline (--color-background/foreground/surface/hover/sidebar/border/muted/primary/primary-foreground) - components use ONLY these tokens (bg-background, bg-surface, border-border, text-muted, bg-primary...) plus explicit dark: pairs for status colors (emerald/rose). Theme state lives in src/lib/theme.tsx (ThemeProvider wraps App in main.tsx, useTheme() hook, "thy-theme" localStorage key + inline <head> script in index.html prevents wrong-theme flash; NOT part of Settings).
- Icons: lucide-react. Markdown: react-markdown + remark-gfm + rehype-highlight (+ one highlight.js theme CSS from node_modules). Storage helper: idb (idb 8.0.4, fully typed, openDB/get/put/getAll/delete).
- State: useState/useReducer/useContext only. No Router/Redux/Zustand.
- Files < ~250 lines; split components into their own files.
- Never dangerouslySetInnerHTML. No CDN/remote assets. System font stack.

## Data model (all in-browser, git-ignored)
- Conversations: IndexedDB db "thy-local-chat" v1, store "conversations" (keyPath "id"): { id, title, createdAt, updatedAt, messages: [OpenAI format: role user/assistant/tool, tool_calls, tool_call_id] }. Accessed only via src/lib/storage.ts (listConversations/getConversation/saveConversation/deleteConversation/renameConversation), every call wrapped in try/catch.
- Settings: localStorage key "thy-local-chat-settings": { baseUrl (default http://localhost:8080/v1), apiKey, model, systemPrompt, temperature, maxTokens, webSearchEnabled, searxngUrl, connectionTested }. Accessed only via storage.ts loadSettings/saveSettings.
- No data/ folder anymore.

## Browser feature roadmap (phases) + plan files in .opencode/plans/
- Phase 1 (done): static layout. Migration (plan #1, DONE in Finished/): static architecture + llmClient/storage libs + onboarding card.
- Plan #2: conversation JSON export/import per chat - user wants this one implemented LAST (decisions now recorded in its plan file).
- Plan #3 (DONE in Finished/): automatic connection check on page load + small failure toast (ConnectionToast.tsx; once-per-load guard; success while !connectionTested auto-saves tested).
- Plan #4 (DONE in Finished/): current-model display next to InputBar ("Model: X" line above the bar; llmClient caches fetched list via exportedModelList; settings.model wins, else first fetched).
- Plan #5 (DONE in Finished/): dark default + light mode - rebuilt properly: `dark` class on <html> + @custom-variant dark + semantic tokens (@theme inline) in index.css; ThemeProvider/useTheme in src/lib/theme.tsx ("thy-theme" localStorage key, no theme prop); ThemeToggle (Sun/Moon) at bottom of Sidebar.
- Implement order set by user: #3 first, then #4/#5, #2 last.
- Plan #6 (queued, decisions recorded in plan file): settings modal (endpoint + Test, API key + warning, model picker, system prompt, temperature/maxTokens, privacy note) - src/components/SettingsModal.tsx.
- Plan #7 (queued): theme toggle becomes a fully standalone component - top-right SLIDER between moon/sun (knob slides via CSS), rendered by App not Sidebar; all theme logic stays in ThemeToggle.tsx + theme.tsx.
- Still roadmap-only (no plan file yet): conversation open/edit + sidebar list wiring, streaming chat UI (markdown, code highlighting, thinking, Copy/Regenerate, titles, export Markdown), web search = SearXNG only, README.
- Legacy: plan-#1-thylocalchat-local-chat-ui-IMPLEMENTING.md is the OLD Express-era master plan (phases 2-6 map to today's roadmap but with server-based design); kept, not deleted; numbering collides with the migration plan - rename on user say-so.

## Decisions so far
- Ports: uncommon set 24817 (vite dev) / 24417 (vite preview); the old Express ports 24301/24300 are gone with the backend. Added dev-win.bat at project root on 5173 by explicit user request (port hardcoded inside the .bat; not an npm script).
- React pinned to 18 (^18.3.1) because React 19 removed ReactDOM.render; mount via ReactDOM.render(<App />, #app-root div from index.html); entry is src/main.tsx (was .ts - renamed because ReactDOM.render(<App />) needs JSX; calling App() directly broke useState - "Invalid hook call").
- Vite pinned ^8 (with @vitejs/plugin-react ^6.3.0, whose peer requires vite ^8). Vite 8 ignores top-level port/strictPort/proxy - they must live in the `server: { ... }` group in vite.config.ts.
- Migration (plan #1): no server at all; user's baseUrl fetched directly (CORS hints instead of proxy); idb added; express/cheerio/concurrently uninstalled; all source renamed to .ts/.tsx; base "./" in vite.config.ts; llmClient.ts + storage.ts + OnboardingCard.tsx created; ChatArea renders onboarding until connectionTested is true.
- Plan #5 marked DONE (moved to Finished/): semantic-token theming verified by user.
- Plan #6 decisions (user): Gear button at sidebar bottom toggles modal; model dropdown from exportedModelList -> settings.model; styled sliders for temperature/maxTokens; OnboardingCard kept for first runs.
- Plan #2 decisions (user): import OVERWRITES existing id; import via drag & drop .json file; plan includes minimal sidebar chat list + open-conversation wiring; export stays Blob + a[download].
