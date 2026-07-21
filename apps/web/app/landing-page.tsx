import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";

const proofPoints = [
  ["Private originals", "Your source files stay private from upload to delivery."],
  ["Edits create versions", "Crop and tune for the moment without changing the source."],
  ["Shares stay in your control", "Send only approved versions and revoke access anytime."],
];

export function LandingPage() {
  return (
    <main className="landing-shell">
      <header className="landing-nav">
        <a className="brand" href="/" aria-label="Photoflow home"><span>Photo</span>flow</a>
        <nav aria-label="Landing page navigation">
          <a href="#how-it-works">How it works</a>
        </nav>
        <div className="landing-actions">
          <Show when="signed-out">
            <SignInButton mode="modal"><button className="text-button">Sign in</button></SignInButton>
            <SignUpButton mode="modal"><button className="button secondary">Create account</button></SignUpButton>
          </Show>
          <Show when="signed-in">
            <a className="button primary" href="/workspace">Open workspace</a>
            <UserButton />
          </Show>
        </div>
      </header>

      <section className="landing-hero" aria-labelledby="hero-title">
        <div className="hero-media">
          <video className="hero-video" autoPlay muted loop playsInline poster="/hero/poster.jpg" aria-hidden="true">
            <source src="/hero/hero.webm" type="video/webm" />
            <source src="/hero/hero.mp4" type="video/mp4" />
          </video>
          <div className="hero-scrim" />
        </div>
        <div className="hero-copy">
          <p className="landing-kicker">A calmer way to deliver</p>
          <h1 id="hero-title">Share the right version.</h1>
          <p className="hero-description">Turn camera originals into safe, social-ready downloads without losing control of the source.</p>
          <div className="hero-actions">
            <a className="button primary" href="/demo">Try the demo <span aria-hidden="true">→</span></a>
            <a className="hero-link" href="#how-it-works">How it works <span aria-hidden="true">↓</span></a>
          </div>
          <p className="hero-note">Private by default · Made for the hand-off</p>
        </div>
      </section>

      <section className="workflow-section" id="how-it-works" aria-labelledby="workflow-title">
        <div className="section-intro"><p className="landing-kicker">Made for control</p><h2 id="workflow-title">Keep every hand-off intentional.</h2></div>
        <ul className="proof-list">{proofPoints.map(([title, copy]) => <li key={title}><h3>{title}</h3><p>{copy}</p></li>)}</ul>
      </section>

      <footer className="landing-footer"><span>Photo<span>flow</span></span><span>Private originals. Thoughtful delivery.</span></footer>
    </main>
  );
}
