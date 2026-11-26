# Graph Report - thy-local-chat  (2026-11-26)

## Corpus Check
- 70 files · ~23,590 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: .log 3, (none) 2, .zip 1)

## Summary
- 270 nodes · 690 edges · 13 communities (10 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b01685ef`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Build Dependencies & Vite
- theme.tsx
- markdown.tsx
- Sidebar.tsx
- LLM Client & Streaming
- storage.ts
- Theme Bootstrap Inline Script
- File Type Artifacts
- SettingsBackupCard.tsx
- SettingsPage.tsx
- ChatArea.tsx
- AGENTS.md
- CSS & Env Types

## God Nodes (most connected - your core abstractions)
1. `lucide-react` - 30 edges
2. `App()` - 25 edges
3. `react` - 22 edges
4. `SettingsPage()` - 15 edges
5. `loadSettings()` - 15 edges
6. `Section()` - 13 edges
7. `Sidebar()` - 13 edges
8. `ChatMessage` - 11 edges
9. `ChatArea()` - 11 edges
10. `ls` - 11 edges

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

## Communities (13 total, 3 thin omitted)

### Community 0 - "Build Dependencies & Vite"
Cohesion: 0.06
Nodes (44): dependencies, highlight.js@^11.1.0, idb@^8.0.4, jszip@^3.10.2, lucide-react@^1.0.0, react@^18.3.1, react-dom@^18.3.1, react-icons@^5.7.0 (+36 more)

### Community 1 - "theme.tsx"
Cohesion: 0.24
Nodes (7): ThemeToggle(), Theme, themeContext, ThemeProvider(), ThemeState, useTheme(), rootElement

### Community 2 - "markdown.tsx"
Cohesion: 0.24
Nodes (13): CopyButton(), closeOpenFences(), CodeBlock(), extractHastText(), fadeChildren(), languageOf(), rehypeFadeWords(), renderMarkdown() (+5 more)

### Community 3 - "Sidebar.tsx"
Cohesion: 0.18
Nodes (18): lucide-react, react, ConfirmModal(), MODAL_ANIM_MS, toneButtonClass(), toneIcon(), toneIconClass(), ChatImport() (+10 more)

### Community 4 - "LLM Client & Streaming"
Cohesion: 0.13
Nodes (27): cleanTitle(), extractTitleLine(), hideTitleLine(), requestTitle(), TITLE_DIRECTIVE, TITLE_STOP_WORDS, assistantMessage(), loop() (+19 more)

### Community 5 - "storage.ts"
Cohesion: 0.11
Nodes (36): App(), ChatRecord, ConfirmModalState, ErrorInfo, StreamInfo, ToolInfo, Notification(), NotificationItem (+28 more)

### Community 7 - "File Type Artifacts"
Cohesion: 0.15
Nodes (12): ignore, ls, .bat, .css, .dir, .html, .json, .log (+4 more)

### Community 9 - "SettingsBackupCard.tsx"
Cohesion: 0.44
Nodes (7): DropFile(), hasFiles(), downloadBlob(), downloadBundleZip(), downloadChatsZip(), downloadSettingsJson(), SettingsBackupCard()

### Community 10 - "SettingsPage.tsx"
Cohesion: 0.17
Nodes (22): TestInfo, TestStatus(), exportedModelList(), SettingsBar(), SettingsBehaviorCard(), SettingsConnectionCard(), SettingsDangerCard(), SettingsGenerationCard() (+14 more)

### Community 11 - "ChatArea.tsx"
Cohesion: 0.12
Nodes (20): CardState, ChatArea(), ErrorInfo, StreamInfo, ToolInfo, ErrorCard(), InitialChatBanner(), PRIVACY_FEATURES (+12 more)

## Knowledge Gaps
- **2 isolated node(s):** `Theme Bootstrap Inline Script`, `Thy Local Chat`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 62 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Sidebar.tsx` to `Build Dependencies & Vite`, `theme.tsx`, `markdown.tsx`, `storage.ts`, `SettingsBackupCard.tsx`, `SettingsPage.tsx`, `ChatArea.tsx`?**
  _High betweenness centrality (0.206) - this node is a cross-community bridge._
- **What connects `Theme Bootstrap Inline Script`, `Thy Local Chat` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Build Dependencies & Vite` be split into smaller, more focused modules?**
  _Cohesion score 0.057971014492753624 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `Sidebar.tsx` to `Build Dependencies & Vite`, `theme.tsx`, `markdown.tsx`, `storage.ts`, `SettingsBackupCard.tsx`, `SettingsPage.tsx`, `ChatArea.tsx`?**
  _High betweenness centrality (0.191) - this node is a cross-community bridge._
- **Should `LLM Client & Streaming` be split into smaller, more focused modules?**
  _Cohesion score 0.1265597147950089 - nodes in this community are weakly interconnected._
- **Should `storage.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11414141414141414 - nodes in this community are weakly interconnected._
- **Should `ChatArea.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1164021164021164 - nodes in this community are weakly interconnected._