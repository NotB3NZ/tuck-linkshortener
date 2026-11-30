import { randomInt } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

const alphabet = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function randomCode(): string {
  return Array.from({ length: 7 }, () => alphabet[randomInt(alphabet.length)]).join("");
}

export function openStore(filename: string) {
  if (filename !== ":memory:") mkdirSync(dirname(resolve(filename)), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS links (
      code TEXT PRIMARY KEY NOT NULL CHECK(length(code) = 7),
      destination TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const insert = db.prepare("INSERT INTO links (code, destination) VALUES (?, ?) ON CONFLICT(code) DO NOTHING");
  const select = db.prepare("SELECT destination FROM links WHERE code = ?");

  return {
    create(destination: string, generate = randomCode): string {
      for (let attempt = 0; attempt < 10; attempt++) {
        const code = generate();
        if (insert.run(code, destination).changes === 1) return code;
      }
      throw new Error("Could not allocate a unique short code. Please try again.");
    },
    find(code: string): string | undefined {
      if (!/^[a-zA-Z0-9]{7}$/.test(code)) return undefined;
      const row = select.get(code) as { destination: string } | undefined;
      return row?.destination;
    },
    close() { db.close(); },
  };
}

let store: ReturnType<typeof openStore> | undefined;

export function getStore() {
  store ??= openStore(process.env.DATABASE_PATH || "./data/tuck.sqlite");
  return store;
}
