import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);

test("production routes: shorten, redirect, validation, 404, and process restart", async () => {
  // Exercise Next's built route handlers without requiring an open network port.
  require("next/dist/server/node-environment");
  const { NextRequest } = require("next/server");
  const directory = mkdtempSync(join(tmpdir(), "tuck-routes-"));
  const previousDatabase = process.env.DATABASE_PATH;
  const previousBase = process.env.PUBLIC_BASE_URL;
  process.env.DATABASE_PATH = join(directory, "tuck.sqlite");
  process.env.PUBLIC_BASE_URL = "https://tuck.example";

  try {
    const shorten = require("../.next/server/app/api/shorten/route.js").routeModule;
    const redirect = require("../.next/server/app/r/[code]/route.js").routeModule;
    const context = (params = {}) => ({
      params,
      renderOpts: { supportsDynamicResponse: true },
      sharedContext: { buildId: readFileSync(".next/BUILD_ID", "utf8").trim() },
      previewProps: { previewModeId: "", previewModeSigningKey: "", previewModeEncryptionKey: "" },
    });
    const post = (body) => shorten.handle(new NextRequest("https://untrusted-host.example/api/shorten", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }), context());

    const response = await post({ url: "example.com/a%2Fb?q=one&x=2#section" });
    assert.equal(response.status, 201);
    const data = await response.json();
    assert.match(data.shortUrl, /^https:\/\/tuck\.example\/r\/[a-zA-Z0-9]{7}$/);
    assert.equal(data.destination, "https://example.com/a%2Fb?q=one&x=2#section");
    const code = data.shortUrl.split("/").pop();
    const followed = await redirect.handle(new NextRequest(data.shortUrl), context({ code }));
    assert.equal(followed.status, 307);
    assert.equal(followed.headers.get("location"), data.destination);
    assert.equal(followed.headers.get("cache-control"), "no-store");

    const httpResponse = await post({ url: "http://example.com/plain?p=1#fragment" });
    assert.equal(httpResponse.status, 201);
    const httpData = await httpResponse.json();
    const httpRedirect = await redirect.handle(new NextRequest(httpData.shortUrl), context({ code: httpData.shortUrl.split("/").pop() }));
    assert.equal(httpRedirect.headers.get("location"), "http://example.com/plain?p=1#fragment");

    for (const input of [{ url: "not-a-link" }, { url: "javascript:alert(1)" }, { url: "" }, {}, null, "{broken JSON"]) {
      const invalid = await post(input);
      assert.equal(invalid.status, 400);
      assert.equal(typeof (await invalid.json()).error, "string");
    }
    for (const missingCode of ["unknown", "invalid-code"]) {
      const unknown = await redirect.handle(new NextRequest(`https://tuck.example/r/${missingCode}`), context({ code: missingCode }));
      assert.equal(unknown.status, 404);
      assert.match(unknown.headers.get("content-type"), /text\/html/);
      assert.match(await unknown.text(), /A little lost\?/);
    }
    assert.equal(JSON.parse(readFileSync(".next/server/app/_not-found.meta", "utf8")).status, 404);
    assert.match(readFileSync(".next/server/app/_not-found.html", "utf8"), /A little lost/);

    // A fresh Node process has no shared module state or browser storage.
    const restarted = spawnSync(process.execPath, ["-e", `
      const assert = require('node:assert/strict');
      require('next/dist/server/node-environment');
      const { NextRequest } = require('next/server');
      const redirect = require('./.next/server/app/r/[code]/route.js').routeModule;
      redirect.handle(new NextRequest(process.env.TUCK_TEST_SHORT_URL), {
        params: { code: process.env.TUCK_TEST_CODE },
        renderOpts: { supportsDynamicResponse: true },
        sharedContext: { buildId: 'restart-test' },
        previewProps: { previewModeId: '', previewModeSigningKey: '', previewModeEncryptionKey: '' }
      }).then(response => {
        assert.equal(response.status, 307);
        assert.equal(response.headers.get('location'), process.env.TUCK_TEST_DESTINATION);
      }).catch(error => { console.error(error); process.exitCode = 1; });
    `], {
      encoding: "utf8",
      env: { ...process.env, TUCK_TEST_SHORT_URL: data.shortUrl, TUCK_TEST_CODE: code, TUCK_TEST_DESTINATION: data.destination },
    });
    assert.equal(restarted.status, 0, restarted.stderr);
  } finally {
    if (previousDatabase === undefined) delete process.env.DATABASE_PATH;
    else process.env.DATABASE_PATH = previousDatabase;
    if (previousBase === undefined) delete process.env.PUBLIC_BASE_URL;
    else process.env.PUBLIC_BASE_URL = previousBase;
    rmSync(directory, { recursive: true, force: true });
  }
});
