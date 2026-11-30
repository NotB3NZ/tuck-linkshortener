import { Brand } from "./components/brand";

export default function NotFound() {
  return <div className="site-shell">
    <header className="site-header"><Brand /></header>
    <main className="not-found">
      <span className="eyebrow">404 · LINK NOT FOUND</span>
      <h1>A little lost?</h1>
      <p>We couldn’t find that link. Check the address or tuck a new one.</p>
      <a className="primary-button" href="/">Back to Tuck</a>
    </main>
  </div>;
}
