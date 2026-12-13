// AFTERHOURS — AdultEmbed client (browser module).
// Uses ONLY the endpoints shown on https://adultembed.com/ :
//   GET  /api/database/browse/?search=&page=     -> { count, results:[{id,title,performers,studio,tags,...}] }
//   POST /api/videos/{id}/get-embed/             -> embeddable player URL/markup
// AdultEmbed states the API is open (CORS, no key required). A key is optional and
// only adds per-site usage stats. How it is attached is NOT shown on the public homepage, so it is
// driven by config.js (keyMode/keyName) and sent only once those match AdultEmbed's docs.

import { AE_CONFIG as C } from "./config.js";

export const AE_BASE = "https://adultembed.com";

const TIMEOUT_MS = 12000;

// Attach the optional key exactly as configured in config.js (never guessed).
function withKey(url, opts) {
  if (!C.apiKey || !C.keyName) return [url, opts];
  if (C.keyMode === "query") { const u = new URL(url); u.searchParams.set(C.keyName, C.apiKey); return [u.toString(), opts]; }
  if (C.keyMode === "header") return [url, { ...opts, headers: { ...(opts.headers || {}), [C.keyName]: C.apiKey } }];
  return [url, opts];
}

async function http(url, opts = {}) {
  [url, opts] = withKey(url, opts);
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(url, { ...opts, signal: ctl.signal, headers: { Accept: "application/json", ...(opts.headers || {}) } });
    if (!r.ok) throw new Error(`AdultEmbed HTTP ${r.status}`);
    return await r.json();
  } finally { clearTimeout(t); }
}

const firstString = (o, keys) => { for (const k of keys) if (typeof o?.[k] === "string" && o[k]) return o[k]; return null; };
const asList = (v) => (Array.isArray(v) ? v.map((x) => (typeof x === "string" ? x : x?.name || x?.title)).filter(Boolean) : []);

// Provider record -> AFTERHOURS card shape.
export function normalise(r) {
  const tags = asList(r.tags);
  const performers = asList(r.performers);
  const secs = Number(r.duration ?? r.duration_seconds ?? r.length);
  return {
    id: "ae-" + r.id,
    providerVideoId: String(r.id),
    title: r.title || "Untitled",
    duration: Number.isFinite(secs) && secs > 0 ? `${Math.floor(secs / 60)}:${String(Math.round(secs % 60)).padStart(2, "0")}` : "—",
    category: tags[0] || "Video",
    tags: tags.slice(0, 6),
    performers,
    studio: r.studio?.name || (typeof r.studio === "string" ? r.studio : "") || "",
    thumb: firstString(r, ["thumbnail", "thumbnail_url", "thumb", "poster", "image", "preview"]),
    provider: "AdultEmbed",
    featured: false,
    added: String(r.created_at || r.added || "").slice(0, 10),
    views: Number(r.views) || 0,
    hue: "linear-gradient(135deg,#2a2218,#0e0d0c)",
    live: true,
  };
}

export async function browse({ search = "", page = 1 } = {}) {
  const u = new URL("/api/database/browse/", AE_BASE);
  if (search) u.searchParams.set("search", search);
  u.searchParams.set("page", String(page));
  const j = await http(u.toString());
  return { count: Number(j.count) || 0, results: (j.results || []).map(normalise) };
}

// Pull a safe https iframe src out of whatever get-embed returns (URL, object or HTML).
export async function getEmbedSrc(providerVideoId) {
  const j = await http(`${AE_BASE}/api/videos/${encodeURIComponent(providerVideoId)}/get-embed/`, { method: "POST" });
  const cand = [];
  const walk = (x) => {
    if (typeof x === "string") cand.push(x);
    else if (x && typeof x === "object") Object.values(x).forEach(walk);
  };
  walk(j);
  for (const s of cand) {
    const m = s.match(/<iframe[^>]+src=["']([^"']+)["']/i);
    const url = m ? m[1] : /^https:\/\//i.test(s.trim()) ? s.trim() : null;
    if (url) { try { const p = new URL(url); if (p.protocol === "https:") return p.toString(); } catch { /* next */ } }
  }
  throw new Error("get-embed returned no usable player URL");
}

export async function testConnection() {
  const { count } = await browse({ search: "", page: 1 });
  if (!count) throw new Error("API reachable but returned an empty catalogue");
  return { count };
}
