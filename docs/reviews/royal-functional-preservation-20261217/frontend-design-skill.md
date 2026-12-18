# frontend-design (Anthropic, official) as a project Skill — verification note · 18.12.2026

TO=ZURIEL · branch `claude/royal-integration-337-20261217` only. **Not merged, no permission or live-site change.**

## Source (official only)
- The URL given, `anthropics/claude-code` `plugins/frontend-design`, no longer holds the plugin: at `dc2e70de4` `plugins/` has only `README.md`, which says Anthropic's plugins are developed in `anthropics/claude-plugins-official`.
- The marketplace entry `claude-code-plugins` in that same repo points the plugin there (`git-subdir`, path `plugins/frontend-design`, ref `main`).
- Copied verbatim from `anthropics/claude-plugins-official` @ `03ee161f6`, plugin version 1.1.1: `.claude/skills/frontend-design/SKILL.md` (sha256 `d9197063…10c1d3`) and `LICENSE.txt` (sha256 `0d542e0c…594`). Not edited, so it stays comparable to the source.

## Activation
- Current session: not loaded (Skill tool answers "Unknown skill"); skills are read at session start. Its text was read and is applied by hand as guidance only.
- Future sessions: the folder must exist in the checkout the session starts from. On this branch it does; for default-branch sessions it needs a merge to `main` (separate ZURIEL approval, CLAUDE.md §0.4). A new session on this branch loads it as `/frontend-design`.

## Precedence under SOD1820 (the skill never overrides these)
The skill itself says the brief's own words win. For SOD1820: CLAUDE.md, DESIGN IN PLACE (Design V2 §14.16 item 11), Royal Foundation and `canonical_colors_law` come first. Where the skill conflicts:
- "choose typefaces deliberately", "aesthetic risk", a fresh palette per brief → Speed Law item 5 (no new webfont) and the palette owner: tokens only, no new hex.
- "hero / new layout concept", "two-pass plan from scratch" → DESIGN IN PLACE: start from real product code, reuse Royal Foundation components, no parallel prototype.
- "single orchestrated motion" fits §14.15 item 8 (ז) (one ambient motion focus); reduced motion stays mandatory.
- It adds no capability, permission, SEO or performance exemption, and no threshold changes.
Use: an optional design-thinking aid for Royal surfaces, never an owner.
