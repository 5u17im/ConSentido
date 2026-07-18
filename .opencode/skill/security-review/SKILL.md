---
name: security-review
description: Run a security review of the codebase against the OWASP ASVS L3 mapping before any release or merge. Use when the user says "security review", "check ASVS", "pre-release security", or before shipping.
---

# Security Review (OWASP ASVS L3)

Procedural knowledge for reviewing DecodificaTuDocumento against `docs/security/asvs-l3.md`
before merge/release. Do NOT skip steps.

## When to use
- Before any merge to main.
- Before a production deploy.
- When a new endpoint, dependency, or auth flow is added.

## Steps
1. Read `docs/security/asvs-l3.md` and note any open ✅ items.
2. Check security headers present in responses: CSP, HSTS, X-Content-Type-Options,
   X-Frame-Options, Referrer-Policy. Report missing ones.
3. Confirm no secrets in code or logs (grep for `sk-`, `pk_`, `Bearer`, passwords).
4. Confirm input validation at the edge for `/api/analyze` (size, type, sanitization).
5. Confirm rate limiting exists on auth and analyze endpoints.
6. Confirm error messages are generic to the user (no stack traces, no PII leak).
7. Run dependency scan (`npm audit` / `pip-audit`) and report findings.
8. Update the ASVS mapping table: move verified items ✅, list blockers.
9. If the MFA deviation changes (new persistent sensitive data), flag it.

## Output
A short report: items passing, items failing, and required fixes before ship.
Do not mark release-ready if any V1/V5/V12 control is unverified.
