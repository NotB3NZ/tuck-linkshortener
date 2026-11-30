import { Brand } from "./components/brand";
import { Shortener } from "./components/shortener";

export default function Home() {
  return <div className="site-shell">
    <header className="site-header"><Brand /><span className="header-note">A little less is a little better.</span></header>
    <main className="main-content">
      <div className="intro">
        <span className="eyebrow"><span className="tiny-link" aria-hidden="true">↗</span> SMALL LINKS. BIG POSSIBILITIES.</span>
        <h1>A little link.<br /><span>A long way.</span></h1>
        <p>Give your long links a little breathing room.<br className="desktop-break" /> Paste, shorten, and share. Just like that.</p>
      </div>
      <Shortener />
      <div className="benefits" aria-label="No account needed, free to use">
        <span><span aria-hidden="true">✓</span> No sign-up</span><span className="benefit-dot" aria-hidden="true">·</span>
        <span><span aria-hidden="true">✓</span> Free to use</span><span className="benefit-dot" aria-hidden="true">·</span>
        <span><span aria-hidden="true">✓</span> Ready to share</span>
      </div>
    </main>
    <footer className="site-footer"><span>Less clutter. More connection.</span><span>Made for the simple things.</span></footer>
  </div>;
}
