# Landing Page and Clerk Integration Design

## Goal

Add a public, editorial landing page for Photo Sharing and integrate Clerk so visitors can sign in or create an account before entering the private workspace.

## Experience

The landing page opens with a warm, full-bleed hero built around a local looping video supplied in `apps/web/public/hero/`. The copy explains the core promise: turn camera originals into safe, social-ready downloads without losing control of the source. The hero has clear Sign in and Create account actions, with a secondary path to learn more about the workflow.

Below the hero, three compact sections explain the product flow: browse a shoot, make non-destructive edits, and share only approved versions. A privacy-focused closing callout reinforces that originals remain private and immutable. The page is responsive, keyboard-accessible, and follows the existing white, amber, and dark-green design system.

## Video behavior

The video is served as a static asset from the web app. It will render with `muted`, `autoPlay`, `loop`, and `playsInline`, plus a poster image. The video is not required for comprehension, and users with reduced-motion preferences will see the poster instead of animation. The implementation will avoid eager loading beyond what is needed for the hero and will document the expected compressed asset formats.

## Clerk architecture

`ClerkProvider` will wrap the application inside `<body>`. The root route remains public. Clerk middleware/proxy will protect the workspace route and future authenticated application routes while leaving the landing page, sign-in, sign-up, health, and required static assets accessible. The landing page will use Clerk's `SignInButton`, `SignUpButton`, and signed-in user controls rather than custom credential handling.

The integration will use `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` in the browser and `CLERK_SECRET_KEY` only on the server. No OpenAI key is needed for the landing page or video playback; if an API key is later used for a separate feature, it must remain server-side.

## Verification

Verify linting and production build. Confirm the public landing page renders without Clerk keys during local setup only if the SDK supports its keyless flow; otherwise provide a clear environment setup message. Confirm unauthenticated access is redirected from the workspace and authenticated users can enter it.
