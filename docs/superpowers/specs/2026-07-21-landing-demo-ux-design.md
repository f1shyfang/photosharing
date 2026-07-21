# Landing Page and Demo UX Design

## Goal

Make the landing page and public demo feel like one clear hand-off story: capture media, choose the right version, and deliver it deliberately.

## Landing page

The landing page remains editorial and media-led, but its action hierarchy becomes decisive. `Try the demo` is the primary call to action because it lets visitors understand the product immediately without an account. `Create account` remains available in the navigation as a secondary path, with Sign in as a quiet text action.

The hero copy explains the delivery outcome instead of the product category. Below it, a concise proof strip presents the three product invariants: private originals, non-destructive edits, and revocable shares. The workflow section will use a clear visual sequence rather than repeated eyebrow labels and generic cards.

## Demo experience

`/demo` is a short public product preview, not a separate campaign. The 3D camera intro occupies one viewport on capable desktop devices. Scrolling rotates and pushes into the camera, and the outgoing scene visually opens into the gallery below. A clear `Explore the workspace` action provides a non-scroll path.

The first gallery state is intentionally curated: one selected media asset, its version and ready-to-share state visible, and a single clear Share action. The page keeps the existing interactive filters, edit panel, and sharing panel so visitors can test the core flow.

On touch devices and for reduced-motion users, the 3D animation is replaced with a static camera composition and direct continuation control. The demo must never require scroll animation to reach or understand the workspace.

## Visual system

Keep the existing white surface, amber action color, and restrained dark-green accent. Tighten display typography to no less than `-0.04em` letter spacing. Preserve compact product typography in the workspace. Reduce decorative uppercase labels to the few moments where they communicate meaningful status or sequence.

Buttons follow one hierarchy: amber for the next consequential action, neutral outline for reversible secondary action, and text-only for navigation. Use existing 8–12px radii, shallow borders, and 180ms state transitions. No new decorative card layer or page-load choreography is introduced.

## Accessibility and performance

The demo must remain fully usable without WebGL, autoplay video, or animation. The hero video has a poster fallback; the camera scene has a static fallback. The 3D bundle remains lazy-loaded on the demo route only, uses a 1K local model, and caps pixel density. All scroll animation respects `prefers-reduced-motion`.

## Verification

Verify desktop and mobile layouts, keyboard focus states, visible primary actions, public `/demo` access, protected `/workspace` redirects, reduced-motion fallback behavior, linting, and production build output.
