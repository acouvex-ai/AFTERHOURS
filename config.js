// AFTERHOURS — site-wide provider config (committed to the repo, served to every visitor).
// The admin screen only stores settings in ONE browser's localStorage, so anything that
// must apply to all visitors lives here.
//
// ⚠ Everything in this file is PUBLIC. Only put an AdultEmbed key here if it is the optional
// usage-stats key. Never put a private/billing key in frontend code.
export const AE_CONFIG = {
  enabled: true,        // true = every visitor sees the live AdultEmbed catalogue; false = demo data
  apiKey: "",           // paste your AdultEmbed key here (optional)
  keyMode: "none",      // how AdultEmbed wants the key: "query" | "header" | "none" (not sent)
  keyName: "",          // the query-parameter or header name, exactly as shown on your AdultEmbed key page
};
