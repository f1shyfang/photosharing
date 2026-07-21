# Task 1 Report: Clarify landing-page action hierarchy

## Changed files

- `apps/web/app/landing-page.tsx`
  - Replaced hero actions with one primary public `Try the demo` CTA to `/demo` and an in-page `How it works` link.
  - Kept the Clerk `SignInButton`, `SignUpButton`, `Show`, and `UserButton` account controls in `.landing-actions`.
  - Replaced generic workflow cards and the duplicate privacy callout with one semantic three-item proof list at `#how-it-works`.
- `apps/web/app/globals.css`
  - Set the hero display letter spacing to `-0.04em` and action spacing to `18px`.
  - Added the three-column `.proof-list` with full-width horizontal and vertical separators.
  - Collapsed proof items to one separated column at widths below `760px`.

## Verification

| Command | Result |
| --- | --- |
| `curl -sS -o /dev/null -w '%{http_code}\\n' http://localhost:3000/` | `200` |
| `rg -n 'href="/demo"[^>]*>Try the demo' apps/web/app/landing-page.tsx` | One match on line 42 |
| `pnpm --filter @photosharing/web lint` | Passed with `eslint . --max-warnings=0` |
| `git diff --check` | Passed with no whitespace errors |

## Commit

`0cb0858d24b9890a175ac4476f8fc699a96e6828` — `feat: clarify landing page conversion path`

## Concerns

- The assigned files already contained shared, uncommitted landing/demo baseline work. `apps/web/app/landing-page.tsx` was untracked, so the task commit necessarily includes that complete baseline together with this task's delta. The commit stages no unrelated paths.
- Other pre-existing workspace changes remain unstaged and untouched.

## Task 1 review follow-up

### Changed files

- `apps/web/app/landing-page.tsx`
  - Changed `Create account` from `button primary` to `button secondary` while preserving the Clerk `SignUpButton` action.
- `apps/web/app/globals.css`
  - Changed `.camera-scene-copy h1` letter spacing from `-.065em` to `-.04em`.

### Verification

| Command | Result |
| --- | --- |
| `pnpm --filter @photosharing/web lint` | Passed; `eslint . --max-warnings=0` exited 0 |
| `curl -sS -o /dev/null -w '%{http_code}\\n' http://localhost:3000/` | `200` |
| `git diff --check` | Passed with no whitespace errors |

### Commit

`00134bf795063998c938c241a818e3953d6eeb6e` — `fix: clarify landing page account action`

### Concerns

- No functional concerns identified. Pre-existing unrelated worktree changes were left untouched.
