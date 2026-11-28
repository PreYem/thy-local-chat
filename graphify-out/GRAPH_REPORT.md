# Graph Report - thy-local-chat  (2026-11-28)

## Corpus Check
- 74 files · ~26,934 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: .log 3, (none) 2, .zip 1)

## Summary
- 340 nodes · 816 edges · 16 communities (11 shown, 5 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d0d496aa`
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
- CSS & Env Types
- searxng.mjs
- vercel.json

## God Nodes (most connected - your core abstractions)
1. `lucide-react` - 31 edges
2. `App()` - 25 edges
3. `react` - 22 edges
4. `SettingsPage()` - 16 edges
5. `loadSettings()` - 15 edges
6. `Section()` - 15 edges
7. `Sidebar()` - 13 edges
8. `ls` - 11 edges
9. `ChatArea()` - 11 edges
10. `ChatMessage` - 11 edges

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

## Communities (16 total, 5 thin omitted)

### Community 0 - "Build Dependencies & Vite"
Cohesion: 0.05
Nodes (47): dependencies, highlight.js@^11.1.0, idb@^8.0.4, jszip@^3.10.2, lucide-react@^1.0.0, react@^18.3.1, react-dom@^18.3.1, react-icons@^5.7.0 (+39 more)

### Community 1 - "server"
Cohesion: 0.11
Nodes (18): Access-Control-Allow-Origin, X-Content-Type-Options, general, contact_url, debug, instance_name, search, formats (+10 more)

### Community 2 - "markdown.tsx"
Cohesion: 0.12
Nodes (24): CardState, ChatArea(), ErrorInfo, StreamInfo, ToolInfo, CopyButton(), ErrorCard(), InitialChatBanner() (+16 more)

### Community 3 - "Sidebar.tsx"
Cohesion: 0.17
Nodes (19): lucide-react, react, ConfirmModal(), MODAL_ANIM_MS, toneButtonClass(), toneIcon(), toneIconClass(), DropFile() (+11 more)

### Community 4 - "LLM Client & Streaming"
Cohesion: 0.10
Nodes (38): cleanGeneratedTitle(), cleanTitle(), extractTitleLine(), hideTitleLine(), NAMER_EXAMPLES, proseOnly(), requestTitle(), TITLE_DIRECTIVE (+30 more)

### Community 5 - "storage.ts"
Cohesion: 0.10
Nodes (41): App(), ChatRecord, ConfirmModalState, ErrorInfo, StreamInfo, ToolInfo, Notification(), NotificationItem (+33 more)

### Community 7 - "File Type Artifacts"
Cohesion: 0.15
Nodes (12): ignore, ls, .bat, .css, .dir, .html, .json, .log (+4 more)

### Community 8 - "theme.ts"
Cohesion: 0.24
Nodes (7): ThemeToggle(), Theme, themeContext, ThemeProvider(), ThemeState, useTheme(), rootElement

### Community 10 - "SettingsPage.tsx"
Cohesion: 0.13
Nodes (28): TestInfo, TestStatus(), exportedModelList(), ChatPage(), ErrorInfo, StreamInfo, ToolInfo, SettingsBar() (+20 more)

### Community 11 - "ChatArea.tsx"
Cohesion: 0.39
Nodes (7): InputBar(), isTouch(), maxTextareaHeight(), options, ThinkingPicker(), pickModel(), loadSettings()

### Community 156 - "searxng.mjs"
Cohesion: 0.13
Nodes (21): args, dir, ensureSource(), ensureVenv(), fail(), force, hasCommand(), log() (+13 more)

## Knowledge Gaps
- **2 isolated node(s):** `Theme Bootstrap Inline Script`, `Thy Local Chat`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 100 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Sidebar.tsx` to `Build Dependencies & Vite`, `markdown.tsx`, `storage.ts`, `theme.ts`, `SettingsPage.tsx`, `ChatArea.tsx`?**
  _High betweenness centrality (0.143) - this node is a cross-community bridge._
- **What connects `Theme Bootstrap Inline Script`, `Thy Local Chat` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Build Dependencies & Vite` be split into smaller, more focused modules?**
  _Cohesion score 0.05357142857142857 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `Sidebar.tsx` to `Build Dependencies & Vite`, `markdown.tsx`, `storage.ts`, `theme.ts`, `SettingsPage.tsx`, `ChatArea.tsx`?**
  _High betweenness centrality (0.140) - this node is a cross-community bridge._
- **Should `server` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Should `markdown.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._
- **Should `LLM Client & Streaming` be split into smaller, more focused modules?**
  _Cohesion score 0.10202020202020202 - nodes in this community are weakly interconnected._