# Age assurance
Interim build: 18+ declaration + DOB gate (blocks under-18 in-browser) — a deterrent, not verification.
Before production launch:
1. Take SA + target-market legal advice (Film & Publication Board / POPIA, plus each launch jurisdiction).
2. Integrate an accredited, privacy-preserving age-verification provider (e.g. document/face-match or bank/ID check with minimal retention).
3. Server flow: `POST /api/age/verify` → provider result → signed, expiring adult token cookie; gate all adult routes server-side; log method + timestamp only (`age_verified_at`, `age_verification_method`).
4. Re-verify on account registration. Never rely on a checkbox where accredited verification is legally required.
