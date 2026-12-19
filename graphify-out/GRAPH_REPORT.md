# Graph Report - thy-local-chat  (2026-12-19)

## Corpus Check
- 79 files · ~36,651 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: .log 3, (none) 2, .zip 1)

## Summary
- 438 nodes · 1003 edges · 19 communities (14 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 6 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f34a461c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Build Dependencies & Vite
- server
- react
- Sidebar.tsx
- LLM Client & Streaming
- storage.ts
- Theme Bootstrap Inline Script
- File Type Artifacts
- storage.ts
- App
- SettingsPage.tsx
- llmClient.ts
- AGENTS.md
- index.css.d.ts
- Thy Local Chat - Setup Guide
- ChatPage.tsx
- CSS & Env Types
- searxng.mjs
- vercel.json

## God Nodes (most connected - your core abstractions)
1. `App()` - 39 edges
2. `lucide-react` - 31 edges
3. `react` - 25 edges
4. `loadSettings()` - 22 edges
5. `SettingsPage()` - 21 edges
6. `Section()` - 15 edges
7. `getConversation()` - 14 edges
8. `loop()` - 13 edges
9. `Sidebar()` - 13 edges
10. `ChatMessage` - 12 edges

## Surprising Connections (you probably didn't know these)
- `App()` --calls--> `ConfirmModal()`  [EXTRACTED]
  src/App.tsx → src/components/global/ConfirmModal.tsx
- `App()` --calls--> `Notification()`  [EXTRACTED]
  src/App.tsx → src/components/global/Notification.tsx
- `App()` --calls--> `ThemeToggle()`  [EXTRACTED]
  src/App.tsx → src/components/global/ThemeToggle.tsx
- `App()` --calls--> `Sidebar()`  [EXTRACTED]
  src/App.tsx → src/components/sidebar/Sidebar.tsx
- `App()` --calls--> `listModels()`  [EXTRACTED]
  src/App.tsx → src/lib/llmClient.ts

## Import Cycles
- None detected.

## Communities (19 total, 5 thin omitted)

### Community 0 - "Build Dependencies & Vite"
Cohesion: 0.05
Nodes (48): dependencies, highlight.js@^11.1.0, idb@^8.0.4, jszip@^3.10.2, lucide-react@^1.0.0, react@^18.3.1, react-dom@^18.3.1, react-icons@^5.7.0 (+40 more)

### Community 1 - "server"
Cohesion: 0.11
Nodes (18): Access-Control-Allow-Origin, X-Content-Type-Options, general, contact_url, debug, instance_name, search, formats (+10 more)

### Community 2 - "react"
Cohesion: 0.17
Nodes (18): CopyButton(), closeOpenFences(), CodeBlock(), ExternalLink(), extractHastText(), fadeChildren(), languageOf(), rehypeFadeWords() (+10 more)

### Community 3 - "Sidebar.tsx"
Cohesion: 0.16
Nodes (19): lucide-react, react, ConfirmModal(), MODAL_ANIM_MS, toneButtonClass(), toneIcon(), toneIconClass(), DropFile() (+11 more)

### Community 4 - "LLM Client & Streaming"
Cohesion: 0.11
Nodes (32): cleanGeneratedTitle(), cleanTitle(), extractTitleLine(), hideTitleLine(), NAMER_EXAMPLES, proseOnly(), requestTitle(), TITLE_DIRECTIVE (+24 more)

### Community 5 - "storage.ts"
Cohesion: 0.11
Nodes (20): ChatRecord, ConfirmModalState, ErrorInfo, StreamInfo, ToolInfo, Notification(), NotificationItem, TOAST_MAX (+12 more)

### Community 7 - "File Type Artifacts"
Cohesion: 0.15
Nodes (12): ignore, ls, .bat, .css, .dir, .html, .json, .log (+4 more)

### Community 8 - "storage.ts"
Cohesion: 0.11
Nodes (38): handleSearch(), handleThinking(), renameChatById(), toggleArchiveChat(), togglePinChat(), ChatImport(), applySettingsObject(), downloadBlob() (+30 more)

### Community 9 - "App"
Cohesion: 0.13
Nodes (21): App(), activeModel(), cancelStreamFor(), clearAllChats(), closeConfirm(), confirmNo(), confirmYes(), exportConversation() (+13 more)

### Community 10 - "SettingsPage.tsx"
Cohesion: 0.12
Nodes (29): TestInfo, TestStatus(), exportedModelLimits(), exportedModelList(), clearAllConversations(), resetSettings(), SettingsBar(), SettingsBehaviorCard() (+21 more)

### Community 11 - "llmClient.ts"
Cohesion: 0.15
Nodes (22): testConnection(), buildHeaders(), ChatRequest, ChatResult, chatStream(), consumePayload(), stampToken(), ChatUsage (+14 more)

### Community 14 - "Thy Local Chat - Setup Guide"
Cohesion: 0.20
Nodes (9): 1. Clone, 2. Install everything, 3. Run it (one double-click, or one command), 4. First run in the app, Privacy note, Separate commands (if you prefer two terminals), Thy Local Chat - Setup Guide, Troubleshooting (+1 more)

### Community 15 - "ChatPage.tsx"
Cohesion: 0.09
Nodes (29): CardState, ChatArea, ChatAreaHandle, ChatAreaProps, ErrorInfo, StreamInfo, ToolInfo, ErrorCard() (+21 more)

### Community 156 - "searxng.mjs"
Cohesion: 0.09
Nodes (29): children, findFreePort(), isPortFree(), main(), ROOT, run(), stopAll(), tryBind() (+21 more)

## Knowledge Gaps
- **2 isolated node(s):** `Theme Bootstrap Inline Script`, `Thy Local Chat`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 129 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Sidebar.tsx` to `Build Dependencies & Vite`, `react`, `storage.ts`, `storage.ts`, `SettingsPage.tsx`, `ChatPage.tsx`?**
  _High betweenness centrality (0.118) - this node is a cross-community bridge._
- **What connects `Theme Bootstrap Inline Script`, `Thy Local Chat` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Build Dependencies & Vite` be split into smaller, more focused modules?**
  _Cohesion score 0.052244897959183675 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `Sidebar.tsx` to `Build Dependencies & Vite`, `react`, `storage.ts`, `storage.ts`, `SettingsPage.tsx`, `ChatPage.tsx`?**
  _High betweenness centrality (0.106) - this node is a cross-community bridge._
- **Should `server` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `App()` connect `App` to `Sidebar.tsx`, `storage.ts`, `storage.ts`, `llmClient.ts`, `ChatPage.tsx`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._
- **Should `LLM Client & Streaming` be split into smaller, more focused modules?**
  _Cohesion score 0.112375533428165 - nodes in this community are weakly interconnected._