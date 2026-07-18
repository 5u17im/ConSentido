---
name: ship-checklist
description: Pre-deploy and post-deploy checklist for DecodificaTuDocumento. Use when the user says "deploy", "ship", "go live", or "launch". Ensures the app is ready with minimal ops burden.
---

# Ship Checklist

Procedural knowledge for deploying with low maintenance overhead. The product
must run mostly unattended (async support only).

## Pre-deploy
- [ ] `docs/security/asvs-l3.md` reviewed (run `security-review` skill).
- [ ] Tests pass in CI (lint + unit + integration for `/api/analyze`).
- [ ] Secrets in env vars (Stripe keys, AI key), not in code.
- [ ] Domain configured with HTTPS + HSTS.
- [ ] Rate limiting active (per IP and per account).
- [ ] Error tracking/alerting wired (p.ej. simple email/webhook on 5xx spike).
- [ ] Payment flow tested with a $1 real charge.
- [ ] Landing page live and copy explains value in one sentence.

## Post-deploy
- [ ] Hit `/health`; confirm 200.
- [ ] Run one real analysis end-to-end through Stripe test mode.
- [ ] Confirm no PII in logs.
- [ ] Announce in the 1–3 communities where the audience lives
      (after being useful there for ~3 weeks).
- [ ] Set a weekly 30-min check: rankings, errors, new signups.

## Maintenance (ongoing, ~2-5h/week)
- Dependency updates monthly.
- Reply to support email within 24h (async only, no live chat).
- Add features ONLY from paying-customer feedback.
