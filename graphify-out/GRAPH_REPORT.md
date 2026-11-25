# Graph Report - thy-local-chat  (2026-11-25)

## Corpus Check
- 120 files · ~64,674 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: .log 3, (none) 1, .zip 1)

## Summary
- 294 nodes · 651 edges · 18 communities (15 shown, 3 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 24 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Build Dependencies & Vite
- App State & Persistence
- Chat Rendering & Messages
- Sidebar & Conversation UI
- LLM Client & Streaming
- Settings, Backup & Export
- Project Docs & Design Concepts
- File Type Artifacts
- Theme & App Bootstrap
- Tailwind Layout & Sizing
- Tailwind Typography & Utilities
- Tailwind Effects & Transforms
- Tailwind v4 Core
- Tailwind Interactivity
- Ethical Web Scraping
- React Layout Guide
- CSS & Env Types
- Legacy Express Skill

## God Nodes (most connected - your core abstractions)
1. `lucide-react` - 25 edges
2. `App()` - 25 edges
3. `react` - 19 edges
4. `SettingsPage()` - 17 edges
5. `ChatArea()` - 15 edges
6. `loadSettings()` - 15 edges
7. `Sidebar()` - 13 edges
8. `ls` - 11 edges
9. `saveSettings()` - 11 edges
10. `testConnection()` - 10 edges

## Surprising Connections (you probably didn't know these)
- `Thy Local Chat` --conceptually_related_to--> `Browser-Only Static Architecture`  [INFERRED]
  README.md → .opencode/CONTEXT.md
- `Thy Local Chat` --conceptually_related_to--> `In-Browser Data Model`  [INFERRED]
  README.md → .opencode/CONTEXT.md
- `Thy Local Chat` --conceptually_related_to--> `llmClient SSE Streaming`  [INFERRED]
  README.md → .opencode/CONTEXT.md
- `Tailwind CSS Responsive Skill` --semantically_similar_to--> `Tailwind CSS Layout Skill`  [INFERRED] [semantically similar]
  .opencode/skills/tailwindcss-responsive/SKILL.md → .opencode/skills/tailwindcss-layout/SKILL.md
- `Semantic Token Theming` --references--> `Theme Bootstrap Inline Script`  [EXTRACTED]
  .opencode/CONTEXT.md → index.html

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Tailwind CSS v4 Skill Family** — _opencode_skills_tailwindcss_core_skill, _opencode_skills_tailwindcss_backgrounds_skill, _opencode_skills_tailwindcss_borders_skill, _opencode_skills_tailwindcss_accessibility_skill, _opencode_skills_tailwindcss_custom_styles_skill [INFERRED 0.85]
- **Tailwind CSS utility reference skill family** — _opencode_skills_tailwindcss_effects_skill_effects, _opencode_skills_tailwindcss_interactivity_skill_interactivity, _opencode_skills_tailwindcss_layout_skill_layout, _opencode_skills_tailwindcss_responsive_skill_responsive, _opencode_skills_tailwindcss_sizing_skill_sizing, _opencode_skills_tailwindcss_spacing_skill_spacing, _opencode_skills_tailwindcss_transforms_skill_transforms [INFERRED 0.85]

## Communities (18 total, 3 thin omitted)

### Community 0 - "Build Dependencies & Vite"
Cohesion: 0.06
Nodes (44): dependencies, highlight.js@^11.1.0, idb@^8.0.4, jszip@^3.10.2, lucide-react@^1.0.0, react@^18.3.1, react-dom@^18.3.1, react-icons@^5.7.0 (+36 more)

### Community 1 - "App State & Persistence"
Cohesion: 0.12
Nodes (31): App(), ChatRecord, ConfirmModalState, ErrorInfo, StreamInfo, ToolInfo, InputBar(), isTouch() (+23 more)

### Community 2 - "Chat Rendering & Messages"
Cohesion: 0.12
Nodes (25): lucide-react, CardState, ChatArea(), ErrorInfo, StreamInfo, ToolInfo, ConnectionToast(), CopyButton() (+17 more)

### Community 3 - "Sidebar & Conversation UI"
Cohesion: 0.15
Nodes (20): react, ChatImport(), ChatMenu(), MenuState, ChatRow(), ConfirmModal(), MODAL_ANIM_MS, toneButtonClass() (+12 more)

### Community 4 - "LLM Client & Streaming"
Cohesion: 0.13
Nodes (28): cleanTitle(), extractTitleLine(), fallbackTitle(), hideTitleLine(), TITLE_DIRECTIVE, TITLE_STOP_WORDS, titleMatches(), assistantMessage() (+20 more)

### Community 5 - "Settings, Backup & Export"
Cohesion: 0.16
Nodes (23): Field(), NAV, Section(), SettingsPage(), SliderField(), TestInfo, TestInfo, TestStatus() (+15 more)

### Community 6 - "Project Docs & Design Concepts"
Cohesion: 0.16
Nodes (16): Browser-Only Static Architecture, In-Browser Data Model, llmClient SSE Streaming, Semantic Token Theming, Server-Sent Events Skill, focus-visible Focus Pattern, sr-only and WCAG Utilities, Tailwind CSS Accessibility Skill (+8 more)

### Community 7 - "File Type Artifacts"
Cohesion: 0.15
Nodes (12): ignore, ls, .bat, .css, .dir, .html, .json, .log (+4 more)

### Community 8 - "Theme & App Bootstrap"
Cohesion: 0.24
Nodes (7): ThemeToggle(), Theme, themeContext, ThemeProvider(), ThemeState, useTheme(), rootElement

### Community 9 - "Tailwind Layout & Sizing"
Cohesion: 0.22
Nodes (9): Flexbox Utilities Reference (Tailwind v4.3), Grid Utilities Reference (Tailwind v4.3), Position Utilities Reference (Tailwind v4.3), Tailwind CSS Layout Skill, Tailwind CSS Responsive Skill, Min/Max Constraints Reference, Width & Height Reference, Tailwind CSS Sizing Skill (+1 more)

### Community 10 - "Tailwind Typography & Utilities"
Cohesion: 0.38
Nodes (7): Tailwind Transform Utilities (v4.3), Tailwind Transition Utilities (v4.3), Font Utilities (Tailwind v4.3), Typography Spacing Utilities (Tracking and Leading), Text Utilities (Tailwind v4.3), Tailwind CSS Typography Skill, Tailwind CSS Utilities Router Index

### Community 11 - "Tailwind Effects & Transforms"
Cohesion: 0.33
Nodes (6): Filters Reference (Tailwind v4.3), Opacity Reference (Tailwind v4.3), Shadows Reference (Tailwind v4.3), Tailwind CSS Effects Skill, Animation Utilities Reference (Tailwind v4.3), Tailwind CSS Transforms & Animations Skill

### Community 12 - "Tailwind v4 Core"
Cohesion: 0.40
Nodes (6): Tailwind v4 Core API Functions (--alpha, --spacing, @apply), Tailwind v4 CSS-first Configuration and Directives, Tailwind v4 Installation and Browser Support, Tailwind CSS v4 Core and Migration Skill, @theme Namespace to Generated Utility Mapping, Tailwind v3 to v4 Breaking Changes

### Community 13 - "Tailwind Interactivity"
Cohesion: 0.50
Nodes (4): Cursor Utilities Reference, Scroll Utilities Reference, Interactivity States & Control Utilities Reference, Tailwind CSS Interactivity Skill

### Community 14 - "Ethical Web Scraping"
Cohesion: 0.50
Nodes (4): Web Scraping References, LEND Workflow (Analizar, Ofrecer, Elegir, Hacer, Verificar), robots.txt Compliance, Ethical Web Scraping Skill (LEND Workflow)

## Knowledge Gaps
- **27 isolated node(s):** `Express Skill`, `React Component Writing Guide`, `Flexbox and Center Layout Components`, `Server-Sent Events Skill`, `Tailwind CSS Backgrounds Skill` (+22 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 81 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Sidebar & Conversation UI` to `Build Dependencies & Vite`, `App State & Persistence`, `Chat Rendering & Messages`, `Settings, Backup & Export`, `Theme & App Bootstrap`?**
  _High betweenness centrality (0.125) - this node is a cross-community bridge._
- **What connects `Express Skill`, `React Component Writing Guide`, `Flexbox and Center Layout Components` to the rest of the system?**
  _27 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Build Dependencies & Vite` be split into smaller, more focused modules?**
  _Cohesion score 0.057971014492753624 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `Chat Rendering & Messages` to `Build Dependencies & Vite`, `App State & Persistence`, `Sidebar & Conversation UI`, `Settings, Backup & Export`, `Theme & App Bootstrap`?**
  _High betweenness centrality (0.106) - this node is a cross-community bridge._
- **Should `App State & Persistence` be split into smaller, more focused modules?**
  _Cohesion score 0.12312312312312312 - nodes in this community are weakly interconnected._
- **Should `Chat Rendering & Messages` be split into smaller, more focused modules?**
  _Cohesion score 0.12222222222222222 - nodes in this community are weakly interconnected._
- **Should `Sidebar & Conversation UI` be split into smaller, more focused modules?**
  _Cohesion score 0.14772727272727273 - nodes in this community are weakly interconnected._