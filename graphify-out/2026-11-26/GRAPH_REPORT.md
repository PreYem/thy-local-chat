# Graph Report - thy-local-chat  (2026-11-26)

## Corpus Check
- 70 files · ~22,434 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: .log 3, (none) 2, .zip 1)

## Summary
- 269 nodes · 690 edges · 14 communities (11 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7d3824cc`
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
- scripts
- ChatArea.tsx
- SettingsPage.tsx
- ChatPage.tsx
- AGENTS.md
- CSS & Env Types

## God Nodes (most connected - your core abstractions)
1. `lucide-react` - 30 edges
2. `App()` - 23 edges
3. `react` - 22 edges
4. `SettingsPage()` - 15 edges
5. `loadSettings()` - 15 edges
6. `ChatArea()` - 15 edges
7. `Section()` - 13 edges
8. `Sidebar()` - 13 edges
9. `saveSettings()` - 11 edges
10. `ls` - 11 edges

## Surprising Connections (you probably didn't know these)
- `ChatPage()` --calls--> `ChatArea()`  [EXTRACTED]
  src/pages/ChatPage.tsx → src/components/chat/ChatArea.tsx
- `ChatPage()` --calls--> `InputBar()`  [EXTRACTED]
  src/pages/ChatPage.tsx → src/components/chat/InputBar.tsx
- `ChatPage()` --calls--> `SettingsPage()`  [EXTRACTED]
  src/pages/ChatPage.tsx → src/pages/SettingsPage/SettingsPage.tsx
- `SettingsConnectionCard()` --calls--> `Field()`  [EXTRACTED]
  src/pages/SettingsPage/SettingsConnectionCard.tsx → src/pages/SettingsPage/SettingsPrimitives.tsx
- `SettingsConnectionCard()` --calls--> `Section()`  [EXTRACTED]
  src/pages/SettingsPage/SettingsConnectionCard.tsx → src/pages/SettingsPage/SettingsPrimitives.tsx

## Import Cycles
- None detected.

## Communities (14 total, 3 thin omitted)

### Community 0 - "Build Dependencies & Vite"
Cohesion: 0.07
Nodes (37): dependencies, highlight.js@^11.1.0, idb@^8.0.4, jszip@^3.10.2, lucide-react@^1.0.0, react@^18.3.1, react-dom@^18.3.1, react-icons@^5.7.0 (+29 more)

### Community 1 - "theme.tsx"
Cohesion: 0.24
Nodes (7): ThemeToggle(), Theme, themeContext, ThemeProvider(), ThemeState, useTheme(), rootElement

### Community 2 - "markdown.tsx"
Cohesion: 0.24
Nodes (13): CopyButton(), closeOpenFences(), CodeBlock(), extractHastText(), fadeChildren(), languageOf(), rehypeFadeWords(), renderMarkdown() (+5 more)

### Community 3 - "Sidebar.tsx"
Cohesion: 0.21
Nodes (17): lucide-react, react, ConfirmModal(), MODAL_ANIM_MS, toneButtonClass(), toneIcon(), toneIconClass(), ChatImport() (+9 more)

### Community 4 - "LLM Client & Streaming"
Cohesion: 0.19
Nodes (18): cleanTitle(), extractTitleLine(), fallbackTitle(), hideTitleLine(), TITLE_DIRECTIVE, TITLE_STOP_WORDS, titleMatches(), assistantMessage() (+10 more)

### Community 5 - "storage.ts"
Cohesion: 0.11
Nodes (37): App(), ChatRecord, ConfirmModalState, ErrorInfo, StreamInfo, ToolInfo, Notification(), NotificationItem (+29 more)

### Community 7 - "File Type Artifacts"
Cohesion: 0.15
Nodes (12): ignore, ls, .bat, .css, .dir, .html, .json, .log (+4 more)

### Community 8 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, dev:lan, dev-win, preview, preview:lan

### Community 9 - "ChatArea.tsx"
Cohesion: 0.12
Nodes (24): CardState, ChatArea(), ErrorInfo, StreamInfo, ToolInfo, ConnectionAlert(), ErrorCard(), InitialChatBanner() (+16 more)

### Community 10 - "SettingsPage.tsx"
Cohesion: 0.14
Nodes (26): DropFile(), hasFiles(), downloadBlob(), downloadBundleZip(), downloadChatsZip(), downloadSettingsJson(), exportedModelList(), SettingsBackupCard() (+18 more)

### Community 11 - "ChatPage.tsx"
Cohesion: 0.24
Nodes (10): InputBar(), isTouch(), maxTextareaHeight(), options, ThinkingPicker(), pickModel(), loadSettings(), ErrorInfo (+2 more)

## Knowledge Gaps
- **2 isolated node(s):** `Theme Bootstrap Inline Script`, `Thy Local Chat`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 59 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Sidebar.tsx` to `Build Dependencies & Vite`, `theme.tsx`, `markdown.tsx`, `storage.ts`, `ChatArea.tsx`, `SettingsPage.tsx`, `ChatPage.tsx`?**
  _High betweenness centrality (0.209) - this node is a cross-community bridge._
- **What connects `Theme Bootstrap Inline Script`, `Thy Local Chat` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Build Dependencies & Vite` be split into smaller, more focused modules?**
  _Cohesion score 0.07152496626180836 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `Sidebar.tsx` to `Build Dependencies & Vite`, `theme.tsx`, `markdown.tsx`, `storage.ts`, `ChatArea.tsx`, `SettingsPage.tsx`, `ChatPage.tsx`?**
  _High betweenness centrality (0.181) - this node is a cross-community bridge._
- **Should `storage.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11014492753623188 - nodes in this community are weakly interconnected._
- **Should `ChatArea.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11586452762923351 - nodes in this community are weakly interconnected._
- **Should `SettingsPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14453781512605043 - nodes in this community are weakly interconnected._