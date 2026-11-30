# Tuck

A small, single-app link shortener built with Next.js App Router, TypeScript, and SQLite. No accounts, analytics, or separate database service.

## Run locally

Use **Node.js 22.13 or newer** (Node 24 LTS recommended). SQLite uses Node’s built-in `node:sqlite` module; no native database package or migration command is needed.

```sh
npm install
cp .env.example .env.local
npm run dev
```

Open [localhost:3000](http://localhost:3000). Paste an HTTP(S) link or bare domain, click **Shorten link** (or press Enter), then **Copy**. Bare domains get `https://` automatically. Paths, query strings, and fragments are retained. Clipboard access works on localhost and HTTPS; a manual-copy message appears if the browser blocks copying.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `PUBLIC_BASE_URL` | `http://localhost:3000` | Public HTTP(S) origin, without a path, query, or fragment. Used to display short URLs. A trailing slash is allowed. Set this to your actual public origin when hosting. |
| `DATABASE_PATH` | `./data/tuck.sqlite` | SQLite file path, relative to the app’s working directory or absolute. Parent directories and the schema are created automatically. |

The server creates cryptographically random seven-character alphanumeric codes, enforces uniqueness with a SQLite primary key, and retries collisions. `/r/<code>` returns a temporary **307** redirect with caching disabled. Unknown codes return a **404** page. Records are stored on disk, so links work in other browsers and after app restarts.

## Build and verify

```sh
npm test
npm run build
npm run test:integration
npm start
```

Unit tests cover normalization, invalid input, random codes, collision retries, database persistence, and public URL configuration. Integration tests exercise the production route handlers after a build, including 307 redirects, 400 errors, 404 responses, and persistence across a fresh Node process.

To check the browser flow: shorten `example.com/page?q=hello#section`, copy the result into another browser, and confirm the destination retains its path, query, and fragment. Try `not-a-link` for validation and `/r/unknown` for a 404. Restart the app and revisit the saved short link.

## Hosting

Run this as a **Node.js server with persistent storage**. Hosted SQLite needs a persistent writable disk or volume: set `DATABASE_PATH` to a file on that volume (for example, `/var/lib/tuck/tuck.sqlite`). Keep the SQLite file and its WAL/SHM companion files on the same volume. An ephemeral filesystem will lose links on redeploy or restart; static hosting and ordinary stateless serverless functions are not suitable for this setup. Use one app instance with its attached SQLite volume and back up the database.

Set `PUBLIC_BASE_URL` to the public HTTPS origin and serve the app behind your host’s HTTPS proxy. No deployment or hosting account is required for local use.
