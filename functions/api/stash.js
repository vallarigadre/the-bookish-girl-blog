// Photo hand-off for the blog: Claude makes the blog photos and pins in ChatGPT, then posts them here
// from the browser as a form (fields: key, then pairs of name_N / data_N with base64 JPEG data).
// They wait in D1 until the "Sync photos" GitHub Action copies them into static/ and commits them.
//   POST /api/stash              save images (needs the key)
//   GET  /api/stash?list=1       JSON list of waiting files [{name, size, created}]
//   GET  /api/stash?name=...     one waiting file as image/jpeg
// Only the key's SHA-256 is stored here, so the key itself never sits in the repository.
const KEY_SHA256 = "b55fd4ac6c915ca8d0f16b46d87b20bfb62a40a88d10bef79fd3e9348c23924f";
const NAME = /^(images\/[a-z0-9-]+\.jpg|pins\/[a-z0-9-]+\/[a-z0-9-]+\.jpg)$/;
const MAX_BYTES = 1900000;

async function ensure(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS stash (name TEXT PRIMARY KEY, data BLOB NOT NULL, size INTEGER NOT NULL, created INTEGER NOT NULL)`).run();
}

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function fromBase64(b64) {
  const bin = atob(b64.replace(/^data:image\/jpeg;base64,/, "").replace(/\s+/g, ""));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const page = (msg, status = 200) =>
  new Response(`<!doctype html><meta charset="utf-8"><title>Photo hand-off</title><pre id="result">${msg}</pre>`, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });

export async function onRequestPost({ request, env }) {
  const db = env.DB;
  await ensure(db);
  const form = await request.formData();
  if ((await sha256(String(form.get("key") || ""))) !== KEY_SHA256) return page("ERROR: wrong key", 403);
  const saved = [];
  const errors = [];
  for (let i = 0; i < 60; i++) {
    const name = form.get(`name_${i}`);
    const data = form.get(`data_${i}`);
    if (!name) continue;
    if (!NAME.test(name)) { errors.push(`${name}: bad name`); continue; }
    let bytes;
    try { bytes = fromBase64(String(data || "")); } catch { errors.push(`${name}: bad data`); continue; }
    if (bytes.length < 1000 || bytes.length > MAX_BYTES || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
      errors.push(`${name}: not a JPEG under ${MAX_BYTES} bytes`);
      continue;
    }
    await db.prepare(`INSERT OR REPLACE INTO stash (name, data, size, created) VALUES (?, ?, ?, ?)`)
      .bind(name, bytes, bytes.length, Date.now()).run();
    saved.push(`${name} (${Math.round(bytes.length / 1024)} KB)`);
  }
  return page(`SAVED ${saved.length}\n${saved.join("\n")}${errors.length ? `\nERRORS ${errors.length}\n${errors.join("\n")}` : ""}`);
}

export async function onRequestGet({ request, env }) {
  const db = env.DB;
  await ensure(db);
  const url = new URL(request.url);
  const name = url.searchParams.get("name");
  if (name) {
    const row = await db.prepare(`SELECT data FROM stash WHERE name = ?`).bind(name).first();
    if (!row) return new Response("not found", { status: 404 });
    return new Response(new Uint8Array(row.data), { headers: { "content-type": "image/jpeg", "cache-control": "no-store" } });
  }
  const { results } = await db.prepare(`SELECT name, size, created FROM stash ORDER BY created`).all();
  return Response.json(results, { headers: { "cache-control": "no-store" } });
}

// Remove files once they are in the repository: DELETE /api/stash?name=...&key=...
export async function onRequestDelete({ request, env }) {
  const db = env.DB;
  await ensure(db);
  const url = new URL(request.url);
  if ((await sha256(url.searchParams.get("key") || "")) !== KEY_SHA256) return new Response("wrong key", { status: 403 });
  const name = url.searchParams.get("name");
  await db.prepare(`DELETE FROM stash WHERE name = ?`).bind(name).run();
  return new Response("deleted");
}
