# Test evidence — BLC LIFE Phase 1

All checks were run against the **actual built app in a real browser** (headless Chromium 1.57 via Playwright, Android-sized mobile viewport 412×915 @2x with touch, dark color scheme; layout also checked at 360×740). The script is `tests/e2e.mjs`; it starts from an empty browser profile and uses only records labeled TEST or DEMO.

Not yet done: testing on a physical Android phone, and installing via Chrome "Add to Home screen" on a device.

## Run 1 — local production build (`BASE_PATH=/blc-life/ npm run build`, served at localhost)

Target: `http://localhost:4173/blc-life/` · run at 2026-12-29T22:16:08.110Z · **20/20 passed** · console errors captured: 0

| Check | Result | Evidence |
|---|---|---|
| §8.1 The application launches | PASS | HTTP 200, home rendered, welcome card shown on empty data |
| §8.2 Navigation works | PASS | all 10 screens reached; browser Back works |
| §8.3 Records can be created | PASS | CAP-0001 created with photo shown from IndexedDB |
| §8.4 Records survive a page refresh | PASS | capture text + photo attachment present after reload |
| §8.5 Records can be edited | PASS | description + verification changed and persisted after reload |
| §8.6 Records can be deleted with confirmation | PASS | Cancel keeps record; Confirm removes it; stays deleted after reload |
| §8.7 Timeline entries display in chronological order | PASS | entered out of order, shown oldest→newest 2025-01-15 < 2026-03-01 < 2026-12-01; toggle reverses; re-sorts after an edit (2026-03-01 < 2026-06-10 < 2026-12-01) |
| §8.8 Missions can be created and updated | PASS | M-0001 created (High, Hark), status → In progress via list (persisted), then edited → Waiting + new next action; History (2) |
| §8.9 Contributions can be recorded | PASS | C-0001 (Prepared) and C-0002 (Executed) recorded; counted separately (1 / 1) |
| §8.10 Knowledge records can be searched | PASS | body-text search "zebra" → 1, tag search "food" → 1, no-match → 0 |
| Extra: TALK: participant selection, log, handoff block, status | PASS | message logged; H-0001 block copied to clipboard with all 7 required parts; status Draft→Copied→Result returned; result recorded to ledger as "Reported successful" |
| Extra: TOM: engine chain shows Baseline; intake + version history | PASS | chain complete with B = Baseline; TOM-BLC-001 created; edit made v2 and kept v1 in version history |
| §8.11 Data can be exported and imported | PASS | exported {"captures":1,"timeline":3,"missions":1,"ledger":3,"knowledge":2,"files":1}; delete-all (typed DELETE) emptied app; import restored all records incl. photo; invalid file rejected and data kept |
| Extra: DEMO data labeled and removable with one button | PASS | 3 open DEMO missions showed DEMO badges; one button removed all DEMO records; real TEST records kept |
| §8.12 The layout works on a mobile screen | PASS | no horizontal overflow and bottom nav pinned on all 10 screens at both sizes; buttons ≥36px tall |
| Extra: Reminders, document upload search, section exports, audio/doc attachments | PASS | appointment added → shown under Upcoming; .txt upload filled content and was found by search; Knowledge .md, Tom .md (TOM-BLC fields) and Talk .txt exports downloaded with expected content; audio capture plays in an audio player |
| Extra: Opens offline after first load | PASS | with network off, reload served app shell from service worker and records were readable |
| Extra: Optional privacy PIN lock and light theme | PASS | PIN required after reload; wrong PIN refused; correct PIN unlocks; PIN removed; light/dark switch works |
| Extra: PWA manifest + service worker | PASS | manifest "BLC LIFE" standalone with 3 icons; service worker registered at http://localhost:4173/blc-life/ |
| §8.13 No major console errors remain | PASS | 0 console errors / uncaught exceptions during the whole run |

Screenshots: `docs/evidence/local/`.

## Run 2 — live GitHub Pages site

Target: `https://bambiboy602-afk.github.io/blc-life/` · run at 2026-12-29T22:28:04.231Z · **20/20 passed** · console errors captured: 0

| Check | Result | Evidence |
|---|---|---|
| §8.1 The application launches | PASS | HTTP 200, home rendered, welcome card shown on empty data |
| §8.2 Navigation works | PASS | all 10 screens reached; browser Back works |
| §8.3 Records can be created | PASS | CAP-0001 created with photo shown from IndexedDB |
| §8.4 Records survive a page refresh | PASS | capture text + photo attachment present after reload |
| §8.5 Records can be edited | PASS | description + verification changed and persisted after reload |
| §8.6 Records can be deleted with confirmation | PASS | Cancel keeps record; Confirm removes it; stays deleted after reload |
| §8.7 Timeline entries display in chronological order | PASS | entered out of order, shown oldest→newest 2025-01-15 < 2026-03-01 < 2026-12-01; toggle reverses; re-sorts after an edit (2026-03-01 < 2026-06-10 < 2026-12-01) |
| §8.8 Missions can be created and updated | PASS | M-0001 created (High, Hark), status → In progress via list (persisted), then edited → Waiting + new next action; History (2) |
| §8.9 Contributions can be recorded | PASS | C-0001 (Prepared) and C-0002 (Executed) recorded; counted separately (1 / 1) |
| §8.10 Knowledge records can be searched | PASS | body-text search "zebra" → 1, tag search "food" → 1, no-match → 0 |
| Extra: TALK: participant selection, log, handoff block, status | PASS | message logged; H-0001 block copied to clipboard with all 7 required parts; status Draft→Copied→Result returned; result recorded to ledger as "Reported successful" |
| Extra: TOM: engine chain shows Baseline; intake + version history | PASS | chain complete with B = Baseline; TOM-BLC-001 created; edit made v2 and kept v1 in version history |
| §8.11 Data can be exported and imported | PASS | exported {"captures":1,"timeline":3,"missions":1,"ledger":3,"knowledge":2,"files":1}; delete-all (typed DELETE) emptied app; import restored all records incl. photo; invalid file rejected and data kept |
| Extra: DEMO data labeled and removable with one button | PASS | 3 open DEMO missions showed DEMO badges; one button removed all DEMO records; real TEST records kept |
| §8.12 The layout works on a mobile screen | PASS | no horizontal overflow and bottom nav pinned on all 10 screens at both sizes; buttons ≥36px tall |
| Extra: Reminders, document upload search, section exports, audio/doc attachments | PASS | appointment added → shown under Upcoming; .txt upload filled content and was found by search; Knowledge .md, Tom .md (TOM-BLC fields) and Talk .txt exports downloaded with expected content; audio capture plays in an audio player |
| Extra: Opens offline after first load | PASS | with network off, reload served app shell from service worker and records were readable |
| Extra: Optional privacy PIN lock and light theme | PASS | PIN required after reload; wrong PIN refused; correct PIN unlocks; PIN removed; light/dark switch works |
| Extra: PWA manifest + service worker | PASS | manifest "BLC LIFE" standalone with 3 icons; service worker registered at https://bambiboy602-afk.github.io/blc-life/ |
| §8.13 No major console errors remain | PASS | 0 console errors / uncaught exceptions during the whole run |

Screenshots: `docs/evidence/live/`.

## §8.14 No secret credentials are exposed — PASS

Scan of all committed files and the built `dist/` (excluding `node_modules`) for: GitHub tokens (`ghp_`, `github_pat_`, `gho_`), Google API keys (`AIza…`), OpenAI-style keys (`sk-…`), Slack tokens, private-key blocks, `api_key=`/`password=` literals, and BAMBI's personal email addresses, phone number, street name and surname. **0 matches.** The source contains no `fetch`/XHR/WebSocket/beacon calls to any server (the only `fetch` converts an in-memory data URL back to a file during import). The built bundle references no external hosts except XML namespace strings and React's error-docs URL.

## §8.15 Existing Tom files remain untouched — PASS

- This work created one new repository (`blc-life`) and wrote only to it.
- `pushed_at` of every other repository on the account (including `newtom9.12` and the other Tom-related repos) was recorded before the work and re-checked after deployment and the live test run — **unchanged** for all 22 other repositories; only `blc-life` changed.
- No Google Drive, Gemini Skill, or NotebookLM file was opened or modified by this build.

## How to re-run

```bash
cd tests && npm install && npx playwright install chromium
node e2e.mjs https://bambiboy602-afk.github.io/blc-life/ ./evidence   # live site
```
(Add `USE_ENV_PROXY=1` only when the machine must go through an HTTP proxy.)

