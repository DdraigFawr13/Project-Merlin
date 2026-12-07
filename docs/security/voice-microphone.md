# Microphone for Practice voice (P4.S1, D-022)

Date: 2026-12-07. A note for the new browser permission, not a deploy record: the first deploy is approved (`first-deploy.md`), and the `security-check` skill is for first deploys only. The phase-end security audit covers this again.

## What is new

- The app asks for the microphone (`getUserMedia`) only when the player taps Teach or Speak on Practice voice (`src/ui/voice/mic.ts`). No other screen asks.
- Sound is captured by a small worklet served from the app itself (`public/capture.worklet.js`), held in memory for one take or one cast, and dropped. The microphone is released after every take.
- What is kept: for each taught word, the sound features of two takes (numbers, not audio) in `localStorage` under `ember-archive/voice-prints`. "Forget my voice" deletes them. They never leave the phone.

## Checks

- Outside connections: the page's Content-Security-Policy keeps `connect-src 'self'` and `script-src 'self'` (`index.html`, tested in `tests/csp.test.ts`), so no script can send audio or prints anywhere. The voice engine has no `fetch` (tested in `tests/voice/standalone.test.ts`).
- The worklet is a file of the app's own: Vite first inlined it as a `data:` URL, which the CSP blocks; it now lives in `public/` and is precached by the service worker.
- Scans (`node .claude/skills/security-check/scripts/scan.mjs`, 2026-12-07): key patterns in files and history ok, npm audit ok, gitleaks and osv-scanner not installed.
- No new dependency, service, key or host.
