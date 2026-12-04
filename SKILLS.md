# Workspace Skills Catalog

The following skills ship with this repository. To use one, read its `SKILL.md` with your
file-read tool; entry paths are relative to this catalog (installed as `~/.sucoder/skills/`).

- file:document-skill/SKILL.md — Author skills aligned with the Agent Skills Spec and local norms.
- file:skill-feedback/SKILL.md — Report bugs, unclear instructions, missing capabilities, and useful improvements discovered while using any sucoder skill as GitHub issues on ligon/sucoder-skills.
- file:skill-creator/SKILL.md — Comprehensive skill creation workflow with initialization, packaging, and validation tooling.
- file:code-reviewer/SKILL.md — Perform systematic code reviews with prioritized findings.
- file:backlog-workflow/SKILL.md — Explore and triage a GitHub backlog, reconcile merged and partial work, and rank a dependency-ordered queue; extend to tracker maintenance or verified fixes within the requested scope.
- file:working-with-github/SKILL.md — GitHub traps that have cost a session: closing keywords parsed as tokens rather than intent, the two closing mechanisms and what a PR-body disclaimer cannot cancel, and telling inherited red CI from your own.
- file:sucoder-session/SKILL.md — Establish local workspace identity, interpret context facts and configured durability, and fall back safely on older CLIs without requiring MCP.
- file:sucoder-peers/SKILL.md — Find and message the other agent sessions on this mirror: session discovery, `sucoder message --wait` and `peek --reply` with their statuses and exit codes, sending from the agent account through the relay, the bulletin, and why you never type into a bare shell.
- file:operator-display/SKILL.md — Show the human a browser or other GUI window from a host without a desktop: `agent-gui` where the host provides an agent display, reporting when no screen is attached, headless checks for yourself, fallbacks, and never touching another account's display.
- file:test-generator/SKILL.md — Generate comprehensive automated tests across frameworks.
- file:jax-pandas-bridge/SKILL.md — Wrap pandas-labelled tensors for JAX autodiff/JIT: PyTree registration, hashable label aux representations, abstract-tracer-safe validation, and strict-by-default labelled operators with bool-safe equality.
- file:ligon-voice/SKILL.md — Adopt the Ligon academic-prose voice when drafting research papers, working notes, and editorial correspondence.
- file:research-writer/SKILL.md — Draft/revise academic economics prose in the Ligon voice as the writer half of an adversarial writer/editor loop; applies ligon-voice silently (never narrates the rule) and knows the editor-rebuttal protocol.
- file:technical-editor/SKILL.md — Edit research prose adversarially via a tiered redline protocol (silent fixes, proposed redlines, margin objections); defers to ligon-voice and orgmode as its style oracle.
- file:technical-editor/pangram-check/SKILL.md — Score a draft with the Pangram AI-text detector, localize the passage that fired, and log it; a diagnostic for accumulating nameable patterns, explicitly not a quality measure or a gate to iterate against.
- file:orgmode/SKILL.md — Overview of workspace Org-mode authoring practices and related sub-skills.
- file:orgmode/semantic-line-breaks/SKILL.md — Lay out Org prose one sentence per line: sentence boundaries, the abbreviations that are not boundaries, the structures that stay atomic (headlines, tables, math, citations, code), and when to leave existing paragraphs alone.
- file:orgmode/plain-lists/SKILL.md — Keep bullets, description lists, and checkboxes tidy.
- file:orgmode/drawers/SKILL.md — Organize metadata and logs in drawers.
- file:orgmode/blocks/SKILL.md — Insert structural blocks (example, quote, export) with lowercase directives.
- file:orgmode/source-blocks/SKILL.md — Execute and tangle Babel source blocks safely.
- file:orgmode/rich-markup/SKILL.md — Handle paragraph styling, emphasis, math, and special symbols in detail.
- file:orgmode/effort-estimates/SKILL.md — Maintain `EFFORT` properties and agenda columns for planning.
- file:orgmode/citations/SKILL.md — Manage org-cite usage, processors, and bibliographies.
- file:orgmode/exporting/SKILL.md — Automate Emacs-based exports and document output conventions.
- file:orgmode/capture-attachments/SKILL.md — Capture new entries and manage attachments consistently.
- file:orgmode/agenda-views/SKILL.md — Understand agenda defaults and custom views.
- file:orgmode/publishing/SKILL.md — Configure and run org-publish projects.
- file:orgmode/hyperlinks/SKILL.md — Create internal and external links with descriptive targets and house-style conventions.
- file:orgmode/document-structure/SKILL.md — Restructure outlines, manage visibility, and edit headlines safely.
- file:orgmode/markup/SKILL.md — Apply emphasis, directives, and special blocks using house rules and manual pointers.
- file:orgmode/tables/SKILL.md — Build readable tables with names, captions, formulas, and width controls.
- file:orgmode/todo-items/SKILL.md — Work with TODO keywords, logging, and agenda behavior aligned with our workflow.
- file:orgmode/tags/SKILL.md — Apply tags, manage inheritance, and configure tag search behaviour.
- file:orgmode/properties-and-columns/SKILL.md — Manage property drawers, inheritance, and column view layouts.
- file:orgmode/dates-and-times/SKILL.md — Schedule and deadline tasks, use repeaters, and manage clocking data.
- file:scrum-master-hpc/SKILL.md — Scrum-master / dispatcher patterns for HPC work: delegation discipline, worktree hygiene, Slurm dispatch, parallel orchestration, and recovery from broken working-tree states.
- file:prior-art-ledger/SKILL.md — Ground a task in an existing repo before adding an estimator/function: build a git-tracked "ledger" of existing tested machinery, definitions, and conventions, act with it in context, then verify reuse/consistency against it. Catches reinvented methods and contradicted definitions; tools (gitnexus/cq) optional over a git+ripgrep floor.
- file:tool-stewardship/SKILL.md — Find, maintain, and retire shared tools while protecting callers and routing defects and fixes to the owner.
- file:workshop-problem/SKILL.md — Conductor for open-ended "here's a hard problem, see what you can do with it" asks: a gated 0–6 lifecycle (scope & red-team the question, agree a checkable charter, ground, implement, red-team, converge until green, review). Human handshake for 0–1; bundled Claude Code workflow runs 2–6 autonomously. Delegates to prior-art-ledger, code-reviewer/technical-editor, and test-generator; right-size guard skips the ceremony for trivia.

Project-specific skills now live with their projects rather than here: LSMS_Library keeps
`add-wave` and `add-feature` (with its sub-skills) in `LSMS_Library/.claude/skills/`, and
ligon.github.io keeps `add-paper` in `ligon.github.io/.claude/skills/`.  (Not bullets: the catalog
parser reads any line starting with a dash as an entry.)

This keeps `sucoder-skills` agent-agnostic; project-local skills are
picked up by the per-project skill mechanism (e.g., Claude Code's
`Skill` tool when a session is in that project).

Add a new skill as a top-level directory (or a subdirectory such as `orgmode/<name>/`) holding a
`SKILL.md` and optional resources, and list it above in the same form as the existing entries so
the catalog stays in sync.  Only entry lines may put a path directly after the file: prefix; the
catalog parser reads every such occurrence, even in prose, as an entry.
