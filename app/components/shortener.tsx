"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

export function Shortener() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<{ shortUrl: string; destination: string } | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resultInput = useRef<HTMLInputElement>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    setResult(null);
    setCopied(false);
    setCopyError("");
    try {
      const response = await fetch("/api/shorten", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "We couldn’t shorten that link. Please try again.");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function copy() {
    if (!result) return;
    setCopyError("");
    let success = false;
    try {
      await navigator.clipboard.writeText(result.shortUrl);
      success = true;
    } catch {
      // Older browsers and non-secure LAN previews can still copy a selected field.
      resultInput.current?.focus();
      resultInput.current?.select();
      try { success = document.execCommand("copy"); } catch { /* Show manual copy guidance below. */ }
    }
    if (!success) {
      setCopyError("Select the short link and copy it manually.");
      return;
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2500);
  }

  return <section className="shortener" aria-label="Shorten a link">
    <form onSubmit={submit} noValidate>
      <label htmlFor="url">Your long link</label>
      <div className="form-row">
        <div className={`url-field ${error ? "has-error" : ""}`}>
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
            <path d="m10 13 4-4m-5.5 7.5-1 1a4.25 4.25 0 0 1-6-6l4-4a4.25 4.25 0 0 1 6 0m1 3a4.25 4.25 0 0 1 6 0l-4 4a4.25 4.25 0 0 1-6 0" transform="translate(2 0)" />
          </svg>
          <input id="url" name="url" type="text" inputMode="url" autoComplete="url" autoCapitalize="none" spellCheck={false}
            placeholder="Paste your link here" value={url} maxLength={8192}
            onChange={(event) => { setUrl(event.target.value); if (error) setError(""); }}
            aria-invalid={!!error} aria-describedby={error ? "url-error" : "url-hint"} />
        </div>
        <button className="primary-button" type="submit" disabled={pending}>
          {pending ? "Shortening…" : "Shorten link"}
        </button>
      </div>
      <p id="url-hint" className="field-hint">Something like example.com/a-very-long-link</p>
      {error && <p id="url-error" className="error" role="alert">{error}</p>}
    </form>

    <div aria-live="polite" aria-atomic="true">
      {result && <div className="result">
        <div className="result-heading"><span className="success-check">✓</span> Your link, tucked.</div>
        <div className="result-row">
          <input ref={resultInput} className="result-link" aria-label="Shortened link" value={result.shortUrl} readOnly onFocus={(event) => event.target.select()} />
          <button className={`copy-button ${copied ? "is-copied" : ""}`} type="button" onClick={copy}>
            {copied ? <span aria-hidden="true">✓</span> : <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></svg>}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <p className="destination" title={result.destination}>{result.destination}</p>
        {copyError && <p className="error" role="alert">{copyError}</p>}
      </div>}
    </div>
    <div className="card-note"><span aria-hidden="true">✧</span> A smaller link. The same destination.</div>
  </section>;
}
