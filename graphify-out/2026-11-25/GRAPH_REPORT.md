# Graph Report - thy-local-chat  (2026-11-25)

## Corpus Check
- 63 files · ~21,984 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: .log 3, (none) 2, .zip 1)

## Summary
- 249 nodes · 609 edges · 12 communities (9 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7d3824cc`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Build Dependencies & Vite
- App State & Persistence
- markdown.tsx
- Sidebar.tsx
- LLM Client & Streaming
- storage.ts
- Theme Bootstrap Inline Script
- File Type Artifacts
- ChatArea.tsx
- InputBar.tsx
- AGENTS.md
- CSS & Env Types

## God Nodes (most connected - your core abstractions)
1. `lucide-react` - 25 edges
2. `App()` - 23 edges
3. `react` - 20 edges
4. `SettingsPage()` - 17 edges
5. `loadSettings()` - 15 edges
6. `ChatArea()` - 15 edges
7. `Sidebar()` - 13 edges
8. `saveSettings()` - 11 edges
9. `ls` - 11 edges
10. `testConnection()` - 10 edges

## Surprising Connections (you probably didn't know these)
- `App()` --calls--> `ConfirmModal()`  [EXTRACTED]
  src/App.tsx → src/components/global/ConfirmModal.tsx
- `App()` --calls--> `ThemeToggle()`  [EXTRACTED]
  src/App.tsx → src/components/global/ThemeToggle.tsx
- `App()` --calls--> `Toast()`  [EXTRACTED]
  src/App.tsx → src/components/global/Toast.tsx
- `App()` --calls--> `Sidebar()`  [EXTRACTED]
  src/App.tsx → src/components/sidebar/Sidebar.tsx
- `App()` --calls--> `run()`  [EXTRACTED]
  src/App.tsx → src/lib/chatRunner.ts

## Import Cycles
- None detected.

## Communities (12 total, 3 thin omitted)

### Community 0 - "Build Dependencies & Vite"
Cohesion: 0.06
Nodes (44): dependencies, highlight.js@^11.1.0, idb@^8.0.4, jszip@^3.10.2, lucide-react@^1.0.0, react@^18.3.1, react-dom@^18.3.1, react-icons@^5.7.0 (+36 more)

### Community 1 - "App State & Persistence"
Cohesion: 0.11
Nodes (20): ChatRecord, ConfirmModalState, ErrorInfo, StreamInfo, ToolInfo, ThemeToggle(), Toast(), TOAST_MAX (+12 more)

### Community 2 - "markdown.tsx"
Cohesion: 0.24
Nodes (13): CopyButton(), MessageRenderer(), StreamingMessage(), closeOpenFences(), CodeBlock(), extractHastText(), fadeChildren(), languageOf() (+5 more)

### Community 3 - "Sidebar.tsx"
Cohesion: 0.17
Nodes (19): lucide-react, react, ConfirmModal(), MODAL_ANIM_MS, toneButtonClass(), toneIcon(), toneIconClass(), DropFile() (+11 more)

### Community 4 - "LLM Client & Streaming"
Cohesion: 0.14
Nodes (24): cleanTitle(), extractTitleLine(), fallbackTitle(), hideTitleLine(), TITLE_DIRECTIVE, TITLE_STOP_WORDS, titleMatches(), assistantMessage() (+16 more)

### Community 5 - "storage.ts"
Cohesion: 0.13
Nodes (35): App(), TestInfo, TestStatus(), applySettingsObject(), downloadBlob(), downloadBundleZip(), downloadChatsZip(), downloadSettingsJson() (+27 more)

### Community 7 - "File Type Artifacts"
Cohesion: 0.15
Nodes (12): ignore, ls, .bat, .css, .dir, .html, .json, .log (+4 more)

### Community 9 - "ChatArea.tsx"
Cohesion: 0.17
Nodes (17): CardState, ChatArea(), ErrorInfo, StreamInfo, ToolInfo, ConnectionToast(), ErrorCard(), InitialChatBanner() (+9 more)

### Community 10 - "InputBar.tsx"
Cohesion: 0.22
Nodes (10): InputBar(), isTouch(), maxTextareaHeight(), options, ThinkingPicker(), pickModel(), ChatPage(), ErrorInfo (+2 more)

## Knowledge Gaps
- **2 isolated node(s):** `Theme Bootstrap Inline Script`, `Thy Local Chat`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 62 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Sidebar.tsx` to `Build Dependencies & Vite`, `App State & Persistence`, `markdown.tsx`, `storage.ts`, `ChatArea.tsx`, `InputBar.tsx`?**
  _High betweenness centrality (0.197) - this node is a cross-community bridge._
- **What connects `Theme Bootstrap Inline Script`, `Thy Local Chat` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Build Dependencies & Vite` be split into smaller, more focused modules?**
  _Cohesion score 0.057971014492753624 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `Sidebar.tsx` to `Build Dependencies & Vite`, `App State & Persistence`, `markdown.tsx`, `storage.ts`, `ChatArea.tsx`, `InputBar.tsx`?**
  _High betweenness centrality (0.159) - this node is a cross-community bridge._
- **Should `App State & Persistence` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Should `LLM Client & Streaming` be split into smaller, more focused modules?**
  _Cohesion score 0.1402116402116402 - nodes in this community are weakly interconnected._
- **Should `storage.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13008130081300814 - nodes in this community are weakly interconnected._