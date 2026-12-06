# First public deploy: security check

Written by the `security-check` skill. Status and Approved by change only from the owner's answer on the approval form.

- **Date:** 2026-12-06
- **Commit:** f2ff3cc (main after PR 10; the F1 fix is in the PR that adds this record)
- **Status:** Approved
- **Approved by:** https://claude.ai/artifact/RE54SEntigB56Ze5KAXdsG
- **Form collection:** first-deploy-1

What ships: a static, offline phone web app (Svelte 5 + Vite + vite-plugin-pwa). No server, no sign-in, no network calls, no keys, no narrator yet. The only stored data is the player's own save in the phone's localStorage; the player's place, if shared for dusk, is rounded to 0.1 degree and never leaves the phone (D-014). Proposed host: GitHub Pages from `main` (free for this public repo, no new account); deployed by `.github/workflows/deploy-pages.yml` after approval.

## Scans

| Scan | Result | Findings |
|---|---|---|
| Key patterns (files) | ok |  |
| Key patterns (history) | ok |  |
| npm audit | ok |  |
| gitleaks | not installed |  |
| osv-scanner | not installed |  |

Checklist SEC-1 to SEC-10 walked over the whole repo. Not applicable here: SEC-2 and SEC-3 (no Supabase or database), SEC-4 and SEC-5 (no routes, handlers or accounts), SEC-9 (no model, no outside text). SEC-10: the two outside algorithms ($Q, the sunset algorithm) have rows in `docs/DATA-SOURCES.md`; `src/data/*.json` is the project's own authored content. Searched `src`, `index.html` and `vite.config.ts` for `@html`, `innerHTML`, `eval(`, `new Function`, `fetch(`, `XMLHttpRequest`, `import.meta.env` and `VITE_`: no hits.

`/security-review` (Sonnet, whole tree, read-only git tools): no findings. It checked DOM injection, network calls, save loading in `src/game/save.ts`, secrets and `.github/workflows/ci.yml` (read-only permissions, SHA-pinned actions, no `pull_request_target`, no untrusted expressions in shell steps). It did not review `.claude/` tooling, which does not ship.

Pen test: not run. The app has no sign-in and no backend, so there is nothing for the local access probes to reach.

## Findings

### F1 No Content-Security-Policy on the page (SEC-6)

- **Severity:** medium
- **Evidence:** `index.html` on main had no `Content-Security-Policy` meta tag; its `<head>` held only charset, viewport, theme, description, icon and Apple tags.
- **Reproduction:** `npx vitest run tests/csp.test.ts` on main's `index.html`: 5 of 5 failed ("is set in index.html" and the four directive checks).
- **Fix or Accepted:** Fixed in this PR. `index.html` sets `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'`. `tests/csp.test.ts` (5 tests) pins it, and the browser smoke test now fails on any CSP violation on any screen (checked by blocking images: the smoke test failed naming the blocked icon).

### F2 Security headers can't be set on the proposed host (SEC-8)

- **Severity:** low
- **Evidence:** `index.html` sets the policy as a meta tag; `frame-ancestors`, `X-Frame-Options` and `X-Content-Type-Options` only work as HTTP headers, and GitHub Pages does not let a site set its own headers (not checked against a live Pages site: nothing is hosted yet).
- **Reproduction:** none until the app is hosted, so this does not block.
- **Fix or Accepted:** Accepted: Morgan agreed on round `first-deploy-1` (2026-12-06), for the slice. There is no account, no form and nothing to click-jack into; the risk is another site framing the game. If a host with header control is chosen later (Netlify, Cloudflare Pages, Vercel), add the headers there.
