// AFTERHOURS provider adapter — production server-side layer.
// PURPOSE: the owner adds the AdultEmbed API key later WITHOUT rebuilding.
// SECURITY: keys live ONLY on the server (env / secret manager / encrypted DB).
// Never import this file into frontend code. Never return keys in API responses.
//
// IMPORTANT: No AdultEmbed endpoint is invented here. When the owner supplies
// the official documentation, fill in ADULTEMBED_ADAPTER below with the real
// paths, auth scheme, response fields and embed rules — and only integrate
// if the terms permit commercial website embedding.

export const COMMON_VIDEO_SCHEMA = {
  // One common catalogue shape; provider-specific fields stay in `source`.
  id: "string — stable provider-scoped id (dedupe key: provider + id)",
  provider: "string — e.g. 'adultembed'",
  providerVideoId: "string",
  title: "string — as supplied by provider (do not invent)",
  durationSeconds: "number|null — null when provider does not supply it",
  thumbnailUrl: "string|null",
  embed: { allowed: "boolean — false unless provider permits embedding", htmlOrUrl: "string|null", providerBrandingRequired: "boolean" },
  categories: "string[]", tags: "string[]",
  attribution: "string|null — text/credit the provider requires",
  available: "boolean",
  source: "object — raw provider metadata, kept separate from common fields",
};

export function dedupeVideos(list) {
  const seen = new Set(); const out = [];
  for (const v of list) {
    const key = `${v.provider}:${v.providerVideoId || v.id}`;
    if (seen.has(key)) continue; seen.add(key); out.push(v);
  }
  return out;
}

// Configure via server environment only:
//   ADULTEMBED_API_KEY=...        (secret manager in production)
//   ADULTEMBED_BASE_URL=...       (only from official documentation)
export function getAdultEmbedConfig(env = process.env) {
  return {
    name: "AdultEmbed",
    apiKeyPresent: Boolean(env.ADULTEMBED_API_KEY),
    baseUrl: env.ADULTEMBED_BASE_URL || null, // null until docs are supplied
    enabled: env.ADULTEMBED_ENABLED === "1",
  };
}

// Stub adapter. Throws a clear, honest error until real docs are wired in —
// the catalogue then shows the clean empty state, never fabricated results.
export const adultEmbedAdapter = {
  name: "AdultEmbed",
  async testConnection(env = process.env) {
    const cfg = getAdultEmbedConfig(env);
    if (!cfg.apiKeyPresent) return { ok: false, status: "not_configured", error: "No API key saved. Owner: add it in VIDEO PROVIDER SETTINGS." };
    if (!cfg.baseUrl) return { ok: false, status: "error", error: "No documented base URL yet. Supply official AdultEmbed documentation — endpoints are never invented." };
    // TODO(owner docs): GET <documented health/search path> with documented auth.
    return { ok: false, status: "error", error: "Adapter not yet wired to documented endpoints." };
  },
  async search(/* { query, category, page, perPage } */) {
    throw new Error("AdultEmbed adapter not wired: awaiting owner API key + official documentation.");
  },
  async getVideo(/* providerVideoId */) {
    throw new Error("AdultEmbed adapter not wired: awaiting owner API key + official documentation.");
  },
};

// Registry: add further providers only after technical + legal review.
export const PROVIDERS = { adultembed: adultEmbedAdapter };
