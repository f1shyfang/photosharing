# Landing Page and Clerk Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a public editorial landing page with a local looping hero video and Clerk-backed access to the existing gallery workspace.

**Architecture:** Keep `/` as a public server-rendered landing page. Add Clerk's provider in the root layout and a Next.js `proxy.ts` that protects `/workspace` while leaving public routes and static assets available. Keep the existing gallery component as the authenticated destination, with Clerk's hosted UI buttons and user control handling the auth surface.

**Tech Stack:** Next.js 15.5, React 19, TypeScript, `@clerk/nextjs`, static MP4/WebM assets, existing CSS design tokens.

## Global Constraints

- Originals remain private and immutable; landing-page copy must not imply public asset access.
- Use the existing white, amber, and dark-green design system from `DESIGN.md`.
- The root route remains public; `/workspace` requires authentication.
- Keep `CLERK_SECRET_KEY` server-only and use `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` in the browser.
- No OpenAI API key is required for the landing page or video playback.
- Hero video must be optional for comprehension and disabled for users who prefer reduced motion.

---

### Task 1: Install Clerk and add environment documentation

**Files:**
- Modify: `/Users/mf/dev/photosharing/apps/web/package.json`
- Create: `/Users/mf/dev/photosharing/apps/web/.env.example`

**Interfaces:**
- Produces the `@clerk/nextjs` dependency and the two environment variable names consumed by Tasks 2 and 3.

- [ ] **Step 1: Install the Clerk Next.js SDK**

Run:

```bash
pnpm --filter @photosharing/web add @clerk/nextjs
```

Expected: `@clerk/nextjs` appears under `dependencies` and `pnpm-lock.yaml` is updated.

- [ ] **Step 2: Add the example environment file**

Create `/Users/mf/dev/photosharing/apps/web/.env.example`:

```dotenv
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_replace_me
CLERK_SECRET_KEY=sk_test_replace_me
```

- [ ] **Step 3: Commit the setup**

```bash
git add apps/web/package.json pnpm-lock.yaml apps/web/.env.example
git commit -m "feat: install Clerk for web authentication"
```

### Task 2: Add Clerk provider and route protection

**Files:**
- Modify: `/Users/mf/dev/photosharing/apps/web/app/layout.tsx`
- Create: `/Users/mf/dev/photosharing/apps/web/proxy.ts`
- Create: `/Users/mf/dev/photosharing/apps/web/app/workspace/page.tsx`

**Interfaces:**
- `RootLayout` provides Clerk context to all routes.
- `proxy.ts` protects `/workspace(.*)` and leaves `/`, `/sign-in(.*)`, `/sign-up(.*)`, `/api/health`, and static files public.
- `/workspace` renders the existing `GalleryWorkspace` component.

- [ ] **Step 1: Create the workspace route**

Create `/Users/mf/dev/photosharing/apps/web/app/workspace/page.tsx`:

```tsx
import { GalleryWorkspace } from "../workspace";

export default function WorkspacePage() {
  return <GalleryWorkspace />;
}
```

- [ ] **Step 2: Wrap the app with ClerkProvider**

Update the body in `layout.tsx`:

```tsx
<body>
  <ClerkProvider>{children}</ClerkProvider>
</body>
```

Add `import { ClerkProvider } from "@clerk/nextjs";` and retain the existing metadata.

- [ ] **Step 3: Add the Next.js 15 proxy**

Create `/Users/mf/dev/photosharing/apps/web/proxy.ts`:

```ts
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher(["/workspace(.*)"]);

export default clerkMiddleware(async (auth, request) => {
  if (isProtectedRoute(request)) {
    await auth.protect();
  }
});

export const config = {
  matcher: ["/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|png|jpg|jpeg|gif|svg|ico|webp|mp4|webm|woff2?|ttf|map)).*)", "/(api|trpc)(.*)"],
};
```

- [ ] **Step 4: Verify route protection compiles**

Run:

```bash
pnpm --filter @photosharing/web lint
```

Expected: ESLint exits with code 0.

- [ ] **Step 5: Commit the Clerk shell**

```bash
git add apps/web/app/layout.tsx apps/web/app/workspace/page.tsx apps/web/proxy.ts
git commit -m "feat: protect the workspace with Clerk"
```

### Task 3: Build the public landing page and auth actions

**Files:**
- Modify: `/Users/mf/dev/photosharing/apps/web/app/page.tsx`
- Create: `/Users/mf/dev/photosharing/apps/web/app/landing-page.tsx`
- Modify: `/Users/mf/dev/photosharing/apps/web/app/globals.css`

**Interfaces:**
- `page.tsx` stays a small route entry point and renders `LandingPage`.
- `LandingPage` is a client component only where needed for Clerk UI; it exposes links to `/workspace` and the Clerk sign-in/sign-up routes.

- [ ] **Step 1: Replace the root route with the landing page**

Update `page.tsx`:

```tsx
import { LandingPage } from "./landing-page";

export default function Page() {
  return <LandingPage />;
}
```

- [ ] **Step 2: Add the landing page component**

Create `landing-page.tsx` with a `landing-shell` containing:

```tsx
<header className="landing-nav">
  <a className="brand" href="/">Photo<span>flow</span></a>
  <nav aria-label="Landing page navigation">
    <a href="#workflow">How it works</a>
    <a href="#privacy">Privacy first</a>
  </nav>
  <div className="landing-actions">
    <SignInButton mode="modal"><button className="text-button">Sign in</button></SignInButton>
    <SignUpButton mode="modal"><button className="button primary">Create account</button></SignUpButton>
  </div>
</header>
```

The hero must include:

```tsx
<video className="hero-video" autoPlay muted loop playsInline poster="/hero/poster.jpg" aria-hidden="true">
  <source src="/hero/hero.webm" type="video/webm" />
  <source src="/hero/hero.mp4" type="video/mp4" />
</video>
```

Place a readable text layer over it with the headline `Share the right version.` and supporting copy about turning camera originals into safe, social-ready downloads. Include a `Link` or anchor CTA to `/workspace` labeled `Open your library` and a secondary anchor to `#workflow`.

Add three workflow cards with the labels `Browse the shoot`, `Make a light edit`, and `Share with intent`, plus a privacy callout with `Originals stay untouched.`

- [ ] **Step 3: Add responsive landing-page styles**

Add focused CSS selectors for `.landing-shell`, `.landing-nav`, `.landing-hero`, `.hero-media`, `.hero-video`, `.hero-scrim`, `.hero-copy`, `.workflow-grid`, and `.privacy-callout`. Use existing tokens, 12px card radii, visible focus states, a two-column desktop hero, stacked mobile layout, and this reduced-motion rule:

```css
@media (prefers-reduced-motion: reduce) {
  .hero-video { display: none; }
  .hero-media { background: url('/hero/poster.jpg') center / cover; }
}
```

- [ ] **Step 4: Commit the landing page**

```bash
git add apps/web/app/page.tsx apps/web/app/landing-page.tsx apps/web/app/globals.css
git commit -m "feat: add public editorial landing page"
```

### Task 4: Add the local hero asset contract and verify the app

**Files:**
- Create: `/Users/mf/dev/photosharing/apps/web/public/hero/.gitkeep`
- Create: `/Users/mf/dev/photosharing/apps/web/public/hero/README.md`

**Interfaces:**
- The landing page consumes `/hero/hero.webm`, `/hero/hero.mp4`, and `/hero/poster.jpg` when the user supplies them.

- [ ] **Step 1: Document the expected local assets**

Create `README.md`:

```md
# Landing hero media

Add the supplied hero files here:

- `hero.mp4` — H.264, 720p or 1080p, muted, short loop
- `hero.webm` — optional VP9/AV1 version for modern browsers
- `poster.jpg` — compressed fallback image matching the first video frame

Keep the loop short and compressed. The landing page remains usable when these files are absent during development.
```

- [ ] **Step 2: Add the asset directory marker**

Create an empty `.gitkeep` in the same directory so the expected path exists before the user supplies the media.

- [ ] **Step 3: Run validation**

Run:

```bash
pnpm lint
pnpm build
```

Expected: both commands succeed. Also manually check `/` is public, `/workspace` redirects without a signed-in Clerk session, and the supplied video plays muted with the poster visible before playback.

- [ ] **Step 4: Commit the media contract**

```bash
git add apps/web/public/hero
git commit -m "docs: define local landing hero media assets"
```

## Self-review

- Spec coverage: public landing page, local video, reduced motion, Clerk provider, protected workspace, env keys, and verification are covered by Tasks 1–4.
- Placeholder scan: no implementation steps rely on TBD/TODO; user-supplied media is explicitly documented as the only external input.
- Type consistency: `LandingPage` consumes Clerk button components; `RootLayout` provides context; `/workspace` consumes the existing `GalleryWorkspace` export.
