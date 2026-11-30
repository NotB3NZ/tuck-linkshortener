import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { openStore, randomCode } from "../lib/store.ts";
import { InvalidUrlError, normalizeUrl, shortUrl } from "../lib/urls.ts";

test("normalizes bare domains and preserves path, query, fragment, and HTTP", () => {
  assert.equal(normalizeUrl(" example.com/a%2Fb?q=one&x=2#part "), "https://example.com/a%2Fb?q=one&x=2#part");
  assert.equal(normalizeUrl("http://example.com:8080/page?q=1#part"), "http://example.com:8080/page?q=1#part");
  assert.equal(normalizeUrl("example.com:8080/page"), "https://example.com:8080/page");
  assert.equal(normalizeUrl("https://例え.jp/path"), "https://xn--r8jz45g.jp/path");
});

test("rejects invalid URLs, unsupported schemes, and malformed payloads", () => {
  for (const value of ["", "   ", null, 42, {}, "not-a-link", "hello world", "javascript:alert(1)", "ftp://example.com", "https:example.com", "https://", "https://-bad.com", "https://a..com", "https://example.com\\evil", "https://user:pass@example.com"]) {
    assert.throws(() => normalizeUrl(value), InvalidUrlError, String(value));
  }
});

test("generates random seven-character alphanumeric codes", () => {
  const codes = new Set(Array.from({ length: 1000 }, randomCode));
  assert.equal(codes.size, 1000);
  for (const code of codes) assert.match(code, /^[a-zA-Z0-9]{7}$/);
});

test("database retries collisions without overwriting the first destination", () => {
  const store = openStore(":memory:");
  try {
    store.create("https://example.com/first", () => "AAAAAAA");
    const sequence = ["AAAAAAA", "BBBBBBB"];
    assert.equal(store.create("https://example.com/second", () => sequence.shift()!), "BBBBBBB");
    assert.equal(store.find("AAAAAAA"), "https://example.com/first");
    assert.equal(store.find("BBBBBBB"), "https://example.com/second");
    assert.throws(() => store.create("https://example.com/third", () => "AAAAAAA"), /unique short code/);
    assert.equal(store.find("unknown"), undefined);
    assert.equal(store.find("invalid-code"), undefined);
  } finally { store.close(); }
});

test("links survive closing and reopening the SQLite file", () => {
  const directory = mkdtempSync(join(tmpdir(), "tuck-test-"));
  try {
    const file = join(directory, "nested", "links.sqlite");
    const first = openStore(file);
    const code = first.create("https://example.com/page?query=1#fragment");
    first.close();
    const second = openStore(file);
    assert.equal(second.find(code), "https://example.com/page?query=1#fragment");
    second.close();
  } finally { rmSync(directory, { recursive: true, force: true }); }
});

test("uses the configured public origin, with a localhost default", () => {
  const previous = process.env.PUBLIC_BASE_URL;
  try {
    delete process.env.PUBLIC_BASE_URL;
    assert.equal(shortUrl("abc1234"), "http://localhost:3000/r/abc1234");
    process.env.PUBLIC_BASE_URL = "https://tuck.example/";
    assert.equal(shortUrl("abc1234"), "https://tuck.example/r/abc1234");
    process.env.PUBLIC_BASE_URL = "https://tuck.example/unexpected-path";
    assert.throws(() => shortUrl("abc1234"), /PUBLIC_BASE_URL/);
  } finally {
    if (previous === undefined) delete process.env.PUBLIC_BASE_URL;
    else process.env.PUBLIC_BASE_URL = previous;
  }
});
