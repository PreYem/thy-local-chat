# Graph Report - thy-local-chat  (2026-11-27)

## Corpus Check
- 70 files · ~24,191 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: .log 3, (none) 2, .zip 1)

## Summary
- 275 nodes · 696 edges · 13 communities (9 shown, 4 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9d96b015`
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
- SettingsPage.tsx
- loadSettings
- AGENTS.md
- index.css.d.ts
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
- `Conversation` --references--> `ChatMessage`  [EXTRACTED]
  src/lib/storage.ts → src/lib/llmClient.ts
- `MobilePanel()` --calls--> `Settings`  [EXTRACTED]
  src/components/sidebar/MobilePanel.tsx → src/lib/storage.ts
- `Sidebar()` --calls--> `Settings`  [EXTRACTED]
  src/components/sidebar/Sidebar.tsx → src/lib/storage.ts
- `RunOptions` --references--> `ChatMessage`  [EXTRACTED]
  src/lib/chatRunner.ts → src/lib/llmClient.ts
- `App()` --calls--> `ThemeToggle()`  [EXTRACTED]
  src/App.tsx → src/components/global/ThemeToggle.tsx

## Import Cycles
- None detected.

## Communities (13 total, 4 thin omitted)

### Community 0 - "Build Dependencies & Vite"
Cohesion: 0.06
Nodes (44): dependencies, highlight.js@^11.1.0, idb@^8.0.4, jszip@^3.10.2, lucide-react@^1.0.0, react@^18.3.1, react-dom@^18.3.1, react-icons@^5.7.0 (+36 more)

### Community 1 - "theme.tsx"
Cohesion: 0.24
Nodes (7): ThemeToggle(), Theme, themeContext, ThemeProvider(), ThemeState, useTheme(), rootElement

### Community 2 - "markdown.tsx"
Cohesion: 0.12
Nodes (23): CardState, ChatArea(), ErrorInfo, StreamInfo, ToolInfo, CopyButton(), ErrorCard(), InitialChatBanner() (+15 more)

### Community 3 - "Sidebar.tsx"
Cohesion: 0.16
Nodes (20): lucide-react, react, ConfirmModal(), MODAL_ANIM_MS, toneButtonClass(), toneIcon(), toneIconClass(), DropFile() (+12 more)

### Community 4 - "LLM Client & Streaming"
Cohesion: 0.11
Nodes (30): cleanGeneratedTitle(), cleanTitle(), extractTitleLine(), hideTitleLine(), NAMER_EXAMPLES, proseOnly(), requestTitle(), TITLE_DIRECTIVE (+22 more)

### Community 5 - "storage.ts"
Cohesion: 0.11
Nodes (36): App(), ChatRecord, ConfirmModalState, ErrorInfo, StreamInfo, ToolInfo, Notification(), NotificationItem (+28 more)

### Community 7 - "File Type Artifacts"
Cohesion: 0.15
Nodes (12): ignore, ls, .bat, .css, .dir, .html, .json, .log (+4 more)

### Community 10 - "SettingsPage.tsx"
Cohesion: 0.15
Nodes (27): TestInfo, TestStatus(), downloadBlob(), downloadBundleZip(), downloadChatsZip(), downloadSettingsJson(), exportedModelList(), SettingsBackupCard() (+19 more)

### Community 11 - "loadSettings"
Cohesion: 0.24
Nodes (10): InputBar(), isTouch(), maxTextareaHeight(), options, ThinkingPicker(), pickModel(), loadSettings(), ErrorInfo (+2 more)

## Knowledge Gaps
- **2 isolated node(s):** `Theme Bootstrap Inline Script`, `Thy Local Chat`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 65 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Sidebar.tsx` to `Build Dependencies & Vite`, `theme.tsx`, `markdown.tsx`, `storage.ts`, `SettingsPage.tsx`, `loadSettings`?**
  _High betweenness centrality (0.202) - this node is a cross-community bridge._
- **What connects `Theme Bootstrap Inline Script`, `Thy Local Chat` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Build Dependencies & Vite` be split into smaller, more focused modules?**
  _Cohesion score 0.057971014492753624 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `Sidebar.tsx` to `Build Dependencies & Vite`, `theme.tsx`, `markdown.tsx`, `storage.ts`, `SettingsPage.tsx`, `loadSettings`?**
  _High betweenness centrality (0.187) - this node is a cross-community bridge._
- **Should `markdown.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.12310606060606061 - nodes in this community are weakly interconnected._
- **Should `LLM Client & Streaming` be split into smaller, more focused modules?**
  _Cohesion score 0.11411411411411411 - nodes in this community are weakly interconnected._
- **Should `storage.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1109936575052854 - nodes in this community are weakly interconnected._