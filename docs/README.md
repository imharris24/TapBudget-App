# TapBudget 2.0 (PeachX) — Documentation Index

> Entry point for all project documentation. Start here to understand the project, then follow the
> links below. This directory is the **single source of truth** for how the app is built.

---

## Current Status

- **Phase:** `1 — Foundation` in progress (see [`ROADMAP.md`](ROADMAP.md)).
- Phase 0 (Bootstrap) is complete: Expo + TypeScript skeleton, `src/` layout, core deps, lint/typecheck,
  Jest + RTL, CI workflow, theme skeleton, and EAS config are all in place.
- Docs are the source of truth and must be updated when scope or conventions change.

---

## Documentation Map

| Document | Purpose | Read it if you are… |
|----------|---------|---------------------|
| [`AGENTS.md`](AGENTS.md) | Instructions for AI coding assistants working in this repo (read first) | Working in the codebase |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | System architecture, layers, tech choices, data flow, ADRs | Designing or reviewing a feature |
| [`DATABASE.md`](DATABASE.md) | Data model, schema, indexes, migrations, money model, sync | Working with data or repositories |
| [`DESIGN.md`](DESIGN.md) | UI design system: Teamly-inspired palette, typography, component & screen patterns | Building UI |
| [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) | Superseded design proposal (peach/neo-brutalist) — reference only | Historical context |
| [`PRODUCT_REQUIREMENT_DOCUMENT.md`](PRODUCT_REQUIREMENT_DOCUMENT.md) | Vision, personas, features, acceptance criteria, free/premium matrix | Defining scope or acceptance |
| [`SECURITY.md`](SECURITY.md) | Threat model, key hierarchy, encryption, app lock | Touching auth, crypto, or sync |
| [`TESTING.md`](TESTING.md) | Jest + Maestro strategy, coverage targets, CI | Writing or running tests |
| [`ROADMAP.md`](ROADMAP.md) | Step-by-step build plan, phases, DoD, timeline | Planning work |

---

## Suggested Reading Order

1. **Anyone:** [`PRODUCT_REQUIREMENT_DOCUMENT.md`](PRODUCT_REQUIREMENT_DOCUMENT.md) — *what* we're
   building and why.
2. **Anyone:** [`ROADMAP.md`](ROADMAP.md) — *how* it gets built, phase by phase.
3. **Engineers:** [`ARCHITECTURE.md`](ARCHITECTURE.md) — *where* each piece lives and how it fits.
4. **Engineers:** [`DATABASE.md`](DATABASE.md) and [`DESIGN.md`](DESIGN.md) — the two
   foundations every feature builds on.
5. **AI agents / contributors:** [`AGENTS.md`](AGENTS.md) — the *rules of the road* in this repo.
6. **Security & privacy:** [`SECURITY.md`](SECURITY.md) — the trust model.
7. **Quality:** [`TESTING.md`](TESTING.md) — how changes are verified.

> **Rule of thumb:** `AGENTS.md` governs *how to work*; the other docs govern *what to build*.
> When in doubt, follow `AGENTS.md` — it is the first file any agent or contributor should read.

---

## Conventions Across These Docs

- **Money** is always **integer minor units** (cents / paise) — never floating point.
- **Local-first is the default** — every feature works fully offline; cloud sync is optional.
- **All UI** consumes tokens from `src/theme` and primitives from `src/components/ui`.
- **All data access** goes through `src/db/repositories` — never directly from components.
- **No secrets** in code or docs — see [`SECURITY.md`](SECURITY.md) § 7 for the storage model.

---

## Keeping Docs in Sync

These files describe the target system and should evolve with the codebase:

- Update a doc **in the same PR** that changes the behavior it describes.
- Do **not** modify applied migrations or frozen history (see [`DATABASE.md`](DATABASE.md) § 4).
- Do **not** modify anything in `/legacy` — it is archived and read-only.
- When a new convention, token, or repository method is added, document it in the relevant file
  rather than leaving it implicit in code.
