# Logic & LaTeX MindMap Pro (v2.0)

Minimalist, icon-driven Logic & LaTeX MindMap plugin for Obsidian featuring standalone `.lmm` files, the **Mindmap Universe** mother space, 4-part global/local synchronized definitions & notes, polymorphic `a/b/c` anchors, solid unidirectional/bidirectional arrows with `CAUSE`/`EFFECT` highlights, and cascading Problem Sets.

## Core Features (v2.0)

### Pt.1 UI, Title Anchors, Solid Arrows & Standalone `.lmm` Files
1. **Minimalist Icon-Only English UI**: All toolbar and panel controls use clean SVG icons with full English hover tooltips.
2. **Title Block Automatic Anchors & Definition Space**:
   - Every title block's title automatically acts as an anchor whose Popup Box is populated from its **Definition** space (`Global Definition` + `def in [Mindmap]`).
   - Creating sub-anchors inside a block's title bar is disabled; click the anchor icon on a block's header to disable/restore its anchor attribute at any time.
   - **Polymorphic Aliases (`a/b/c`)**: Naming a title or anchor `compact/compactness` allows typing `compact` to match and link to `compact/compactness` without overwriting the surface word `compact`.
   - **Same-Mindmap Homonym Disambiguation**: Creating a duplicate anchor name in the same mindmap prompts whether to reuse the existing anchor or rename both as `Name(abc)` with distinct qualifiers.
3. **Unified Solid Arrows (`→` & `↔`) & Cause/Effect Highlight**:
   - All connections are solid arrows (one-way `→` or two-way `↔`).
   - Clicking any arrow highlights both connected blocks' borders; one-way arrows additionally display `CAUSE` and `EFFECT` badges on the source and target blocks.
4. **Automatic Obsidian `[[Anchor]]` Note Sync**: Every Popup Box anchor automatically generates/updates a corresponding `[[Anchor]]` Markdown note in your Obsidian Vault.
5. **Standalone `.lmm` MindMap Files**: Right-click any folder in the Obsidian File Explorer and choose **New Logic & LaTeX MindMap** to create an independent `.lmm` mindmap file.

### Pt.2 Problem Set Panel & Mindmap Linkage
1. **Collapsible Problem List**: Click the Problems icon on the top toolbar to open the Problem Set panel. Each problem has a **Question** area (supports direct image paste `Cmd+V`, image file upload, $\LaTeX$, and anchors) and a **Solution** area (compiles $\LaTeX$ into visualized math upon clicking `✓`).
2. **Post-Edit Tagging Workflow**: Finishing a problem edit automatically extracts all anchors used in the problem as `#tags` and enters Tagging Mode—allowing you to double-click any anchor/block on the mindmap or pick from the tag dropdown to add tags.
3. **Problem Name Links & Cascade Multi-Pane View**: Typing a problem name suggests an isolated link (`[[prob:Name]]`). Clicking a problem link in the mindmap opens the Problem Set panel and expands that problem; clicking a problem link inside another problem opens an additional independent Problem pane further to the right.
4. **Problem Linkage Switch**: Toggle the **Linkage** icon in the toolbar to display all tagged problems at the bottom of expanded title blocks and Popup Boxes.

### Pt.3 Mindmap Universe (Mother Space) & Bidirectional Sync
1. **Isolated Problem Sets & Universe Mirroring**: Each mindmap's problem set is isolated during local autocomplete and mirrored into the Universe as `[MindmapName]ProblemName`.
2. **Dual Separate Autocomplete Tables**: Typing in a new or existing mindmap shows two separate side-by-side autocomplete lists: **Universe Title Blocks** (mirrors full block & sections) and **Popup Anchors** (attaches only the anchor).
3. **4-Section Drawer & Subtle `+` Import**: Each title block drawer contains `Global Definition`, `Global Notes`, `def in [MindmapName]`, and `[MindmapName]`, plus a subtle gray `+` button at the bottom-left to import sections from other mindmaps. Arrows are strictly read-only in the Universe view.
4. **Uninvoked Content Invisibility**: Universe blocks, anchors, and problems remain invisible in a new mindmap until actively invoked.
