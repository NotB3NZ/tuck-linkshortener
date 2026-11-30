import { isIP } from "node:net";

export class InvalidUrlError extends Error {}

export function normalizeUrl(input: unknown): string {
  if (typeof input !== "string" || !input.trim()) {
    throw new InvalidUrlError("Paste a link to get started.");
  }

  const value = input.trim();
  if (value.length > 8192 || /[\s\u0000-\u001f\u007f\\]/u.test(value)) {
    throw new InvalidUrlError("Enter a valid link without spaces, such as example.com/page.");
  }

  // A bare host may include a port; any other explicit scheme must be HTTP(S).
  const hasHttpScheme = /^https?:\/\//i.test(value);
  const hasOtherScheme = /^[a-z][a-z\d+.-]*:/i.test(value)
    && !/^(?:[a-z\d.-]+\.[a-z\d.-]+|localhost):\d+(?:[/?#]|$)/i.test(value);
  if (!hasHttpScheme && (hasOtherScheme || value.startsWith("//"))) {
    throw new InvalidUrlError("Use an http:// or https:// link.");
  }

  let url: URL;
  try {
    url = new URL(hasHttpScheme ? value : `https://${value}`);
  } catch {
    throw new InvalidUrlError("That link doesn’t look right. Try example.com/page.");
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  const validDomain = hostname.includes(".") && hostname.length <= 253
    && hostname.split(".").every((label) => /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i.test(label));
  if (!["http:", "https:"].includes(url.protocol)
    || !(validDomain || isIP(hostname) || hostname === "localhost")
    || url.username || url.password) {
    throw new InvalidUrlError("Enter a valid HTTP or HTTPS link, such as example.com/page.");
  }

  return url.href;
}

export function shortUrl(code: string): string {
  const base = new URL(process.env.PUBLIC_BASE_URL || "http://localhost:3000");
  if (!["http:", "https:"].includes(base.protocol) || base.username || base.password
    || base.pathname !== "/" || base.search || base.hash) {
    throw new Error("PUBLIC_BASE_URL must be an HTTP(S) origin, such as https://tuck.example.");
  }
  return `${base.origin}/r/${code}`;
}
