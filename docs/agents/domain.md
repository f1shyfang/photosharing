# Domain Docs

How engineering skills should consume this repository's domain documentation when exploring the codebase.

## Before exploring, read these

- `CONTEXT.md` at the repository root, or `CONTEXT-MAP.md` if it exists.
- Relevant ADRs under `docs/adr/`.

If these files do not exist, proceed silently.

## File structure

This is a single-context repository. `CONTEXT.md` holds shared domain vocabulary and `docs/adr/` holds architecture decisions.

## Use the glossary's vocabulary

Use terms defined in `CONTEXT.md`. If a needed concept is absent, note the gap rather than inventing conflicting terminology.

## Flag ADR conflicts

Surface any conflict with an existing ADR explicitly rather than silently overriding it.
