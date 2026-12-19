# Graph Report - thy-local-chat  (2026-12-19)

## Corpus Check
- 82 files · ~40,897 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: .log 3, (none) 2, .zip 1)

## Summary
- 499 nodes · 1118 edges · 20 communities (15 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 6 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7b4d243c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Build Dependencies & Vite
- server
- llmClient.ts
- Sidebar.tsx
- LLM Client & Streaming
- theme.ts
- Theme Bootstrap Inline Script
- File Type Artifacts
- storage.ts
- compilerOptions
- SettingsPage.tsx
- ChatArea.tsx
- AGENTS.md
- index.css.d.ts
- Thy Local Chat - Setup Guide
- CSS & Env Types
- scripts
- markdown.tsx
- searxng.mjs
- vercel.json

## God Nodes (most connected - your core abstractions)
1. `App()` - 39 edges
2. `lucide-react` - 33 edges
3. `react` - 27 edges
4. `loadSettings()` - 23 edges
5. `SettingsPage()` - 22 edges
6. `Section()` - 17 edges
7. `InputBar()` - 16 edges
8. `Sidebar()` - 16 edges
9. `getConversation()` - 14 edges
10. `loop()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `OnboardingCard()` --calls--> `SecretInput()`  [EXTRACTED]
  src/components/chat/OnboardingCard.tsx → src/pages/SettingsPage/SettingsPrimitives.tsx
- `SettingsConnectionCard()` --calls--> `testConnection()`  [EXTRACTED]
  src/pages/SettingsPage/SettingsConnectionCard.tsx → src/lib/connection.ts
- `SettingsConnectionCard()` --calls--> `normalizeBaseUrl()`  [EXTRACTED]
  src/pages/SettingsPage/SettingsConnectionCard.tsx → src/lib/llmClient.ts
- `ChatPage()` --calls--> `SettingsPage()`  [EXTRACTED]
  src/pages/ChatPage.tsx → src/pages/SettingsPage/SettingsPage.tsx
- `SettingsPage()` --calls--> `loadSettings()`  [EXTRACTED]
  src/pages/SettingsPage/SettingsPage.tsx → src/lib/storage.ts

## Import Cycles
- None detected.

## Communities (20 total, 5 thin omitted)

### Community 0 - "Build Dependencies & Vite"
Cohesion: 0.07
Nodes (37): dependencies, highlight.js@^11.1.0, idb@^8.0.4, jszip@^3.10.2, lucide-react@^1.0.0, react@^18.3.1, react-dom@^18.3.1, react-icons@^5.7.0 (+29 more)

### Community 1 - "server"
Cohesion: 0.11
Nodes (18): Access-Control-Allow-Origin, X-Content-Type-Options, general, contact_url, debug, instance_name, search, formats (+10 more)

### Community 2 - "llmClient.ts"
Cohesion: 0.12
Nodes (25): formatElapsed(), InputBar(), cancelRecording(), send(), stopCapture(), stopRecording(), isTouch(), maxTextareaHeight() (+17 more)

### Community 3 - "Sidebar.tsx"
Cohesion: 0.10
Nodes (23): react, ConfirmModal(), MODAL_ANIM_MS, toneButtonClass(), toneIcon(), toneIconClass(), DropFile(), hasFiles() (+15 more)

### Community 4 - "LLM Client & Streaming"
Cohesion: 0.11
Nodes (32): cleanGeneratedTitle(), cleanTitle(), extractTitleLine(), hideTitleLine(), NAMER_EXAMPLES, proseOnly(), requestTitle(), TITLE_DIRECTIVE (+24 more)

### Community 5 - "theme.ts"
Cohesion: 0.19
Nodes (7): ThemeToggle(), Theme, themeContext, ThemeProvider(), ThemeState, useTheme(), rootElement

### Community 7 - "File Type Artifacts"
Cohesion: 0.15
Nodes (12): ignore, ls, .bat, .css, .dir, .html, .json, .log (+4 more)

### Community 8 - "storage.ts"
Cohesion: 0.05
Nodes (72): App(), activeModel(), cancelStreamFor(), clearAllChats(), closeConfirm(), confirmNo(), confirmYes(), exportConversation() (+64 more)

### Community 9 - "compilerOptions"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, resolveJsonModule (+4 more)

### Community 10 - "SettingsPage.tsx"
Cohesion: 0.12
Nodes (32): lucide-react, TestInfo, TestStatus(), exportedModelLimits(), exportedModelList(), resetSettings(), SettingsBar(), SettingsBehaviorCard() (+24 more)

### Community 11 - "ChatArea.tsx"
Cohesion: 0.06
Nodes (46): CardState, ChatArea, ChatAreaHandle, ChatAreaProps, ErrorInfo, StreamInfo, ToolInfo, ErrorCard() (+38 more)

### Community 14 - "Thy Local Chat - Setup Guide"
Cohesion: 0.20
Nodes (9): 1. Clone, 2. Install everything, 3. Run it (one double-click, or one command), 4. First run in the app, Privacy note, Separate commands (if you prefer two terminals), Thy Local Chat - Setup Guide, Troubleshooting (+1 more)

### Community 17 - "scripts"
Cohesion: 0.17
Nodes (12): scripts, build, dev, dev:all, dev:lan, dev-win, postinstall, preview (+4 more)

### Community 18 - "markdown.tsx"
Cohesion: 0.16
Nodes (18): CopyButton(), closeOpenFences(), CodeBlock(), ExternalLink(), extractHastText(), fadeChildren(), languageOf(), rehypeFadeWords() (+10 more)

### Community 156 - "searxng.mjs"
Cohesion: 0.09
Nodes (29): children, findFreePort(), isPortFree(), main(), ROOT, run(), stopAll(), tryBind() (+21 more)

## Knowledge Gaps
- **2 isolated node(s):** `Theme Bootstrap Inline Script`, `Thy Local Chat`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 162 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Sidebar.tsx` to `Build Dependencies & Vite`, `llmClient.ts`, `theme.ts`, `storage.ts`, `SettingsPage.tsx`, `ChatArea.tsx`, `markdown.tsx`?**
  _High betweenness centrality (0.123) - this node is a cross-community bridge._
- **What connects `Theme Bootstrap Inline Script`, `Thy Local Chat` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Build Dependencies & Vite` be split into smaller, more focused modules?**
  _Cohesion score 0.07152496626180836 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `SettingsPage.tsx` to `Build Dependencies & Vite`, `llmClient.ts`, `Sidebar.tsx`, `theme.ts`, `storage.ts`, `ChatArea.tsx`, `markdown.tsx`?**
  _High betweenness centrality (0.102) - this node is a cross-community bridge._
- **Should `server` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `App()` connect `storage.ts` to `Sidebar.tsx`, `theme.ts`, `ChatArea.tsx`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._
- **Should `llmClient.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11612903225806452 - nodes in this community are weakly interconnected._