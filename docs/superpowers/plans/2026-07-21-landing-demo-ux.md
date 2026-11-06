# Landing and Demo UX Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the public landing page and demo form one clear, accessible camera-to-delivery product story.

**Architecture:** Keep the root landing page server-rendered with Clerk controls. Keep `/demo` public and client-render only the Three.js scene. Introduce small, focused presentation components for landing proof points and demo hand-off state; reuse `GalleryWorkspace` for all interactive gallery behavior.

**Tech Stack:** Next.js App Router, React 19, Clerk, Three.js, React Three Fiber, GSAP ScrollTrigger, existing CSS design tokens.

## Global Constraints

- `/demo` remains public and `/workspace` remains protected by Clerk.
- Originals stay private and immutable; copy must not imply public access to originals.
- `Try the demo` is the primary landing action; account creation is secondary.
- The experience must work without WebGL, autoplay video, or scroll animation.
- Keep 3D loading local to the demo route, use the existing 1K camera asset, and cap canvas DPR at 1.5.
- Respect `prefers-reduced-motion` with static media and direct workspace continuation.
- Use existing white, amber, and dark-green tokens with 8–12px radii and 180ms state changes.
- Display letter spacing must be no tighter than `-0.04em`.

---

## File Structure

- `apps/web/app/landing-page.tsx` — concise public narrative, account actions, and proof strip.
- `apps/web/app/demo/demo-experience.tsx` — public camera scene, non-scroll continuation, and gallery hand-off.
- `apps/web/app/workspace.tsx` — accepts optional demo presentation props while retaining selection/edit/share behavior.
- `apps/web/app/globals.css` — shared landing, demo, gallery transition, mobile, and reduced-motion styles.

### Task 1: Clarify landing-page action hierarchy

**Files:**
- Modify: `/Users/mf/dev/photosharing/apps/web/app/landing-page.tsx`
- Modify: `/Users/mf/dev/photosharing/apps/web/app/globals.css`

**Interfaces:**
- Produces a single primary public CTA: `<a className="button primary" href="/demo">Try the demo</a>`.
- Maintains Clerk `SignInButton`, `SignUpButton`, `Show`, and `UserButton` controls.

- [ ] **Step 1: Replace hero actions with the focused public path**

Use this structure in the hero action group:

```tsx
<div className="hero-actions">
  <a className="button primary" href="/demo">Try the demo <span aria-hidden="true">→</span></a>
  <a className="hero-link" href="#how-it-works">How it works <span aria-hidden="true">↓</span></a>
</div>
```

Keep Sign in and Create account only in `.landing-actions`; for signed-in users retain `Open workspace` and `UserButton`.

- [ ] **Step 2: Replace the generic workflow cards with proof-led content**

Render one semantic `ul` with three list items, in this order:

```tsx
const proofPoints = [
  ["Private originals", "Your source files stay private from upload to delivery."],
  ["Edits create versions", "Crop and tune for the moment without changing the source."],
  ["Shares stay in your control", "Send only approved versions and revoke access anytime."],
];
```

Set the section id to `how-it-works`, use a concise heading, and preserve the privacy callout only if it adds information not already repeated by the proof list.

- [ ] **Step 3: Apply targeted visual hierarchy changes**

Update the CSS so:

```css
.hero-copy h1 { letter-spacing: -0.04em; }
.hero-actions { gap: 18px; }
.proof-list { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
```

Use full-width separators between proof items rather than nested card shadows. Collapse to one column below 760px.

- [ ] **Step 4: Verify the landing route and primary CTA**

Run:

```bash
curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3000/
rg -n 'href="/demo"[^>]*>Try the demo' apps/web/app/landing-page.tsx
```

Expected: `200` followed by one matching `Try the demo` link.

- [ ] **Step 5: Commit the landing hierarchy**

```bash
git add apps/web/app/landing-page.tsx apps/web/app/globals.css
git commit -m "feat: clarify landing page conversion path"
```

### Task 2: Make the demo hand-off explicit and skippable

**Files:**
- Modify: `/Users/mf/dev/photosharing/apps/web/app/demo/demo-experience.tsx`
- Modify: `/Users/mf/dev/photosharing/apps/web/app/globals.css`

**Interfaces:**
- `DemoExperience` exposes a visible anchor to `#demo-workspace`.
- The public gallery hand-off section has `id="demo-workspace"`.

- [ ] **Step 1: Add a direct continuation control**

Place this after the camera-scene copy:

```tsx
<a className="button camera-continue" href="#demo-workspace">
  Explore the workspace <span aria-hidden="true">↓</span>
</a>
```

This control must be visible without scrolling and remain available when reduced motion is enabled.

- [ ] **Step 2: Scope the scroll scene to one desktop viewport plus a short hand-off**

Use the following CSS behavior:

```css
.camera-scroll-scene { height: 135vh; }
.camera-scene-sticky { min-height: 100svh; }
```

Keep the ScrollTrigger start and end points as `top top` and `bottom bottom`, respectively, so its progress maps to the shortened scene rather than a second full page.

- [ ] **Step 3: Give the gallery hand-off a visual aperture**

Add a `camera-aperture` element inside `.camera-scene-sticky` and drive its `opacity` and `transform` from the same `progress` ref as `CameraModel`:

```tsx
<div className="camera-aperture" aria-hidden="true" />
```

Create `const apertureRef = useRef<HTMLDivElement>(null)` in `DemoExperience`, pass it through `CameraScene` to `CameraModel`, and set its custom property in `useFrame`:

```ts
apertureRef.current?.style.setProperty("--demo-progress", String(t));
```

Style the aperture as a dark circular mask that grows only during the final 25% of scroll. It must remain purely decorative and be hidden with reduced motion.

- [ ] **Step 4: Improve the 3D scene’s loading fallback**

Wrap `CameraScene` in React `Suspense` and render a non-WebGL fallback inside `.camera-canvas`:

```tsx
<div className="camera-fallback" aria-hidden="true">
  <img src="/hero/poster.jpg" alt="" />
</div>
```

If `/hero/poster.jpg` is not present, add a static `camera-fallback` gradient with the heading still readable; never leave an empty canvas region.

- [ ] **Step 5: Add mobile and reduced-motion rules**

Use:

```css
@media (max-width: 760px), (prefers-reduced-motion: reduce) {
  .camera-scroll-scene { height: auto; min-height: 0; }
  .camera-scene-sticky { position: relative; min-height: 620px; }
  .camera-canvas { display: none; }
  .camera-fallback { display: block; }
  .camera-aperture { display: none; }
}
```

- [ ] **Step 6: Verify direct and scroll paths**

Run:

```bash
curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3000/demo
```

Expected: `200`. Manually verify that `#demo-workspace` jumps to the gallery and that scrolling still reaches it.

- [ ] **Step 7: Commit the demo hand-off**

```bash
git add apps/web/app/demo/demo-experience.tsx apps/web/app/globals.css
git commit -m "feat: streamline demo camera hand-off"
```

### Task 3: Present the gallery as a purposeful demo state

**Files:**
- Modify: `/Users/mf/dev/photosharing/apps/web/app/workspace.tsx`
- Modify: `/Users/mf/dev/photosharing/apps/web/app/demo/demo-experience.tsx`
- Modify: `/Users/mf/dev/photosharing/apps/web/app/globals.css`

**Interfaces:**
- `GalleryWorkspace` accepts `mode?: "app" | "demo"`; defaults to `"app"`.
- `DemoExperience` renders `<GalleryWorkspace mode="demo" />`.

- [ ] **Step 1: Add the mode contract**

Update the export signature:

```tsx
export function GalleryWorkspace({ mode = "app" }: { mode?: "app" | "demo" }) {
```

- [ ] **Step 2: Add a concise demo context strip**

Before the library heading, conditionally render:

```tsx
{mode === "demo" && <div className="demo-context" role="note">
  <span>Interactive preview</span>
  <p>Select a version, make a non-destructive edit, or create a private share.</p>
</div>}
```

Keep it inline, not modal, and use only a thin divider plus muted text.

- [ ] **Step 3: Improve primary action copy for the demo**

In demo mode, make the selected-inspector action label `Create a private share`; keep `Share version` in the app mode. Preserve the same click handler and panel behavior.

- [ ] **Step 4: Add demo-specific styling**

Use:

```css
.demo-context { display: flex; justify-content: space-between; gap: 20px; border-bottom: 1px solid var(--line); }
.demo-context span { color: var(--primary-strong); font-weight: 700; }
```

Stack the content at the mobile breakpoint.

- [ ] **Step 5: Verify interaction regression coverage**

Manually confirm all of the following in `/demo`:

- selecting a tile updates the inspector;
- Edit opens and closes the side panel;
- Create a private share opens the share panel;
- Copy writes the expected demo URL;
- the sticky inspector remains usable at desktop and mobile widths.

- [ ] **Step 6: Commit the demo workspace state**

```bash
git add apps/web/app/workspace.tsx apps/web/app/demo/demo-experience.tsx apps/web/app/globals.css
git commit -m "feat: clarify the public workspace demo"
```

### Task 4: Verify accessibility, performance, and route behavior

**Files:**
- Modify: `/Users/mf/dev/photosharing/apps/web/app/globals.css`

**Interfaces:**
- No additional runtime interface; this task completes responsive and reduced-motion behavior.

- [ ] **Step 1: Verify keyboard and focus styling**

Check that every landing and demo link/button visibly receives the existing `:focus-visible` outline. Add this only if needed:

```css
.camera-continue:focus-visible { outline-color: var(--primary); }
```

- [ ] **Step 2: Verify contrast-sensitive text**

Ensure hero copy uses white at least `0.82` opacity over the dark scrim, and muted text remains on the white surface only. Do not introduce muted gray on dark camera scenes.

- [ ] **Step 3: Run static checks**

Run:

```bash
pnpm --filter @photosharing/web lint
pnpm --filter @photosharing/web build
```

Expected: both commands exit successfully.

- [ ] **Step 4: Run route smoke tests**

Run:

```bash
for route in / /demo /sign-in /sign-up /workspace; do
  curl -sS -o /dev/null -w "$route %{http_code}\n" "http://localhost:3000$route"
done
```

Expected: `/`, `/demo`, `/sign-in`, and `/sign-up` return `200`; `/workspace` redirects to sign-in while signed out.

- [ ] **Step 5: Commit verification changes**

```bash
git add apps/web/app/globals.css
git commit -m "fix: harden landing and demo accessibility"
```

## Self-review

- Spec coverage: Tasks 1–4 cover action hierarchy, proof points, one-viewport demo scene, direct continuation, 3D fallback, demo context, accessibility, public/protected routes, and verification.
- Placeholder scan: no future work is left unspecified; all changed components, selectors, route behavior, and commands are named.
- Type consistency: `GalleryWorkspace` uses the documented `mode` union, and `DemoExperience` consumes its `demo` variant.
