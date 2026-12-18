# Graph Report - thy-local-chat  (2026-12-18)

## Corpus Check
- 76 files · ~29,638 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: .log 3, (none) 2, .zip 1)

## Summary
- 367 nodes · 859 edges · 17 communities (12 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b750ff62`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Build Dependencies & Vite
- server
- markdown.tsx
- Sidebar.tsx
- LLM Client & Streaming
- storage.ts
- Theme Bootstrap Inline Script
- File Type Artifacts
- theme.ts
- SettingsPage.tsx
- ChatArea.tsx
- AGENTS.md
- index.css.d.ts
- Thy Local Chat - Setup Guide
- CSS & Env Types
- searxng.mjs
- vercel.json

## God Nodes (most connected - your core abstractions)
1. `lucide-react` - 30 edges
2. `App()` - 25 edges
3. `react` - 22 edges
4. `SettingsPage()` - 17 edges
5. `loadSettings()` - 16 edges
6. `Section()` - 15 edges
7. `Sidebar()` - 13 edges
8. `ChatMessage` - 11 edges
9. `ChatArea()` - 11 edges
10. `scripts` - 11 edges

## Surprising Connections (you probably didn't know these)
- `App()` --calls--> `ConfirmModal()`  [EXTRACTED]
  src/App.tsx → src/components/global/ConfirmModal.tsx
- `App()` --calls--> `ThemeToggle()`  [EXTRACTED]
  src/App.tsx → src/components/global/ThemeToggle.tsx
- `App()` --calls--> `Sidebar()`  [EXTRACTED]
  src/App.tsx → src/components/sidebar/Sidebar.tsx
- `App()` --calls--> `requestTitle()`  [EXTRACTED]
  src/App.tsx → src/lib/autoRename.ts
- `App()` --calls--> `run()`  [EXTRACTED]
  src/App.tsx → src/lib/chatRunner.ts

## Import Cycles
- None detected.

## Communities (17 total, 5 thin omitted)

### Community 0 - "Build Dependencies & Vite"
Cohesion: 0.05
Nodes (48): dependencies, highlight.js@^11.1.0, idb@^8.0.4, jszip@^3.10.2, lucide-react@^1.0.0, react@^18.3.1, react-dom@^18.3.1, react-icons@^5.7.0 (+40 more)

### Community 1 - "server"
Cohesion: 0.11
Nodes (18): Access-Control-Allow-Origin, X-Content-Type-Options, general, contact_url, debug, instance_name, search, formats (+10 more)

### Community 2 - "markdown.tsx"
Cohesion: 0.24
Nodes (13): CopyButton(), closeOpenFences(), CodeBlock(), extractHastText(), fadeChildren(), languageOf(), rehypeFadeWords(), renderMarkdown() (+5 more)

### Community 3 - "Sidebar.tsx"
Cohesion: 0.13
Nodes (26): lucide-react, react, ConfirmModal(), MODAL_ANIM_MS, toneButtonClass(), toneIcon(), toneIconClass(), DropFile() (+18 more)

### Community 4 - "LLM Client & Streaming"
Cohesion: 0.11
Nodes (34): cleanGeneratedTitle(), cleanTitle(), extractTitleLine(), hideTitleLine(), NAMER_EXAMPLES, proseOnly(), requestTitle(), TITLE_DIRECTIVE (+26 more)

### Community 5 - "storage.ts"
Cohesion: 0.10
Nodes (37): App(), ChatRecord, ConfirmModalState, ErrorInfo, StreamInfo, ToolInfo, Notification(), NotificationItem (+29 more)

### Community 7 - "File Type Artifacts"
Cohesion: 0.15
Nodes (12): ignore, ls, .bat, .css, .dir, .html, .json, .log (+4 more)

### Community 8 - "theme.ts"
Cohesion: 0.24
Nodes (7): ThemeToggle(), Theme, themeContext, ThemeProvider(), ThemeState, useTheme(), rootElement

### Community 10 - "SettingsPage.tsx"
Cohesion: 0.14
Nodes (30): TestInfo, TestStatus(), testConnection(), connectionIssueHints(), exportedModelList(), listModels(), normalizeBaseUrl(), resetSettings() (+22 more)

### Community 11 - "ChatArea.tsx"
Cohesion: 0.11
Nodes (23): CardState, ChatArea(), ErrorInfo, StreamInfo, ToolInfo, ErrorCard(), InitialChatBanner(), PRIVACY_FEATURES (+15 more)

### Community 14 - "Thy Local Chat - Setup Guide"
Cohesion: 0.20
Nodes (9): 1. Clone, 2. Install everything, 3. Run it (one double-click, or one command), 4. First run in the app, Privacy note, Separate commands (if you prefer two terminals), Thy Local Chat - Setup Guide, Troubleshooting (+1 more)

### Community 156 - "searxng.mjs"
Cohesion: 0.09
Nodes (29): children, findFreePort(), isPortFree(), main(), ROOT, run(), stopAll(), tryBind() (+21 more)

## Knowledge Gaps
- **2 isolated node(s):** `Theme Bootstrap Inline Script`, `Thy Local Chat`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 111 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Sidebar.tsx` to `Build Dependencies & Vite`, `markdown.tsx`, `storage.ts`, `theme.ts`, `SettingsPage.tsx`, `ChatArea.tsx`?**
  _High betweenness centrality (0.126) - this node is a cross-community bridge._
- **What connects `Theme Bootstrap Inline Script`, `Thy Local Chat` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Build Dependencies & Vite` be split into smaller, more focused modules?**
  _Cohesion score 0.052244897959183675 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `Sidebar.tsx` to `Build Dependencies & Vite`, `markdown.tsx`, `storage.ts`, `theme.ts`, `SettingsPage.tsx`, `ChatArea.tsx`?**
  _High betweenness centrality (0.118) - this node is a cross-community bridge._
- **Should `server` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Should `Sidebar.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.12692307692307692 - nodes in this community are weakly interconnected._
- **Should `LLM Client & Streaming` be split into smaller, more focused modules?**
  _Cohesion score 0.10897435897435898 - nodes in this community are weakly interconnected._