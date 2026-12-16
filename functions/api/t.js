// Collects one reader event (view, read or Amazon click) from /t.js, for any of the three blogs in _stats.js.
// Nothing personal is kept: no IP address, no cookie, no user ID.
import { SITES, ensureStats } from "./_stats.js";

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|monitor|facebookexternalhit|pinterestbot|pinterest\/0\.|embedly|curl|wget|python|axios|node-fetch/i;
const TYPES = new Set(["view", "read", "click"]);
const clip = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");

function cors(request) {
  const o = request.headers.get("origin") || "";
  const ok = Object.values(SITES).some((s) => s.origins.includes(o));
  return ok ? { "access-control-allow-origin": o, "access-control-allow-methods": "POST", "access-control-allow-headers": "content-type", vary: "origin" } : {};
}
export async function onRequestOptions({ request }) {
  return new Response(null, { status: 204, headers: cors(request) });
}
export async function onRequestPost({ request, env }) {
  const headers = cors(request);
  const done = new Response(null, { status: 204, headers });
  const ua = request.headers.get("user-agent") || "";
  if (!ua || BOT.test(ua) || !env.DB) return done;
  let b;
  try { b = JSON.parse(await request.text()); } catch { return done; }
  const site = b && SITES[b.site] ? b.site : "tbg";
  const origin = request.headers.get("origin") || "";
  if (origin && !SITES[site].origins.includes(origin)) return done;
  if (!b || !TYPES.has(b.t) || typeof b.p !== "string" || !b.p.startsWith("/") || b.p.startsWith("/admin")) return done;
  const click = b.t === "click";
  try {
    await ensureStats(env.DB);
    await env.DB.prepare(`INSERT INTO events (site,day,t,p,ti,s,d,c,h,x,w) VALUES (?,?,?,?,?,?,?,?,?,?,?)`).bind(
      site, new Date().toISOString().slice(0, 10), b.t, clip(b.p, 200), clip(b.ti, 160), clip(b.s, 40) || "Direct",
      /mobile|android|iphone|ipad/i.test(ua) ? "Mobile" : "Desktop", (request.cf && request.cf.country) || "",
      click ? clip(b.h, 300) : "", click ? clip(b.x, 120) : "", click ? (b.w === "list" ? "list" : "story") : ""
    ).run();
  } catch (e) {
    console.error("stats write failed", e);
  }
  return done;
}
