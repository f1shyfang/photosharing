# Task 2 report: Demo hand-off

## Commit

`d36b7062d2f1d66c08675d0e68430989f60fb928` — `feat: streamline demo camera hand-off`

## Changed files

- `apps/web/app/demo/demo-experience.tsx`
  - Added the visible `#demo-workspace` continuation control and gallery target.
  - Added the decorative aperture, driven through `apertureRef` custom properties from the existing animation progress.
  - Added Suspense and non-WebGL fallback markup.
- `apps/web/app/globals.css`
  - Shortened the scroll scene, added aperture and continuation styling, and added mobile/reduced-motion fallback behavior.

## Verification

- `curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3000/demo` → `200`.
- Browser check: the unique continuation link navigated to `#demo-workspace` with the target aligned at the viewport top; ordinary scrolling also continued into the gallery.
- `pnpm --dir apps/web lint` → passed.
- `pnpm --dir apps/web build` → passed.
- `git diff --check` and staged diff check → passed.

## Concerns

- `/hero/poster.jpg` is not present, so the fallback is the permitted static gradient and the existing heading remains readable above it.
- The workspace contained unrelated modified and untracked files before this task. They were not staged, reverted, or otherwise changed by this task.

## Review correction: Canvas fallback coverage

- Root cause: the committed Task 2 implementation rendered the GLTF-loading fallback outside `.camera-canvas` and hid `.camera-fallback` by default on desktop, leaving no decorative layer for loading or unsupported WebGL.
- Correction: `.camera-fallback` now remains a persistent decorative base layer inside `.camera-canvas`; the renderer is layered above it when WebGL is available. `Canvas` receives its supported `fallback` prop for unsupported WebGL, and the in-canvas `Suspense` boundary now wraps only `CameraModel`, the GLTF-backed component.
- Regression evidence: a source-level check failed against the committed baseline for the missing Canvas fallback and desktop-hidden `.camera-fallback`, then passed against the correction. The visible `Explore the workspace` continuation and all copy remain intact.
- Verification: `pnpm --dir apps/web lint` passed; `pnpm --dir apps/web build` passed; a locally served `curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3000/demo` returned `200`; `git diff --check` passed for the implementation files.

## Local-only HDRI removal follow-up

- Changed only `apps/web/app/demo/demo-experience.tsx` in the implementation: removed the `@react-three/drei` `Environment` import and `<Environment preset="studio" />`; existing ambient and directional lights remain unchanged.
- `pnpm --dir apps/web lint` → passed (exit 0).
- Initial `curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3000/demo` → connection refused because the local app was not running.
- Retried after starting the local app → HTTP `200`.
- `git diff --check` → passed.
