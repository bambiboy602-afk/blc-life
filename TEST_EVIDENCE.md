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


---

# Phase 2 — Collective integration test evidence (December 29, 2026)

Live site tested: https://bambiboy602-afk.github.io/blc-life/ after deploy of commit `17ebc52` (GitHub Actions run: success; live bundle `index-CsSLGg7_.js` = local build). Headless Chromium, Android-sized viewport 412×915 (and 360×740 for layout).

**What "tested" means here** — three different kinds of test, never mixed up:
- **LIVE-REAL**: the live app talking to the real Google service.
- **CODE-REAL**: the app's own `src/lib` modules (bundled unchanged) run in Node against the real Google APIs, authorized with *Hark's* connected Google access to BAMBI's account — **not** through the app's own sign-in (which has no client ID yet).
- **LIVE-MOCK**: the live app in the browser with Google's sign-in script and Google/Gemini APIs replaced by test mocks, to test the app's screens and requests.

## Phase 1 regression on the live site — 20/20 PASS
`tests/e2e.mjs` re-run against the live Phase 2 build: all 20 checks (§8.1–§8.13 + extras: Talk handoff, Tom versioning, DEMO removal, mobile layout, offline, PIN, PWA) **PASS**, 0 console errors. (Same run locally: 20/20.)

## Phase 2 browser test (`tests/e2e-phase2.mjs`) on the live site — 13/13 PASS

| # | Kind | Check | Result |
|---|---|---|---|
| A1 | LIVE-REAL | MORE → "Connections & sync" renders; without a client ID it says sign-in is not set up; Sign in and Sync disabled | PASS |
| A2 | LIVE-REAL | HOME shows "Google Calendar — Not connected" (no invented events) | PASS |
| A3 | LIVE-REAL | **Sign-in button renders and starts the real Google OAuth flow**: with a fake test client ID, tapping it loaded Google Identity Services and opened `accounts.google.com/o/oauth2/v2/auth` with `response_type=token`, the client ID, scopes `drive.file drive.readonly calendar.readonly`, `include_granted_scopes=true`, origin `https://bambiboy602-afk.github.io`; no Gmail scope. Google then answered "Access blocked: Authorization Error — The OAuth client was not found" (expected for a fake ID). See `docs/evidence/phase2/p2-A3-*` | PASS |
| B1 | LIVE-MOCK | Sign-in completes → email + granted scopes shown; **access token not written to localStorage** | PASS |
| B2 | LIVE-MOCK | HOME lists Calendar events from `GET calendars/primary/events` with Bearer token | PASS |
| B3 | LIVE-MOCK | Sync button disabled until the consent box is ticked; sync writes 20 new files (multipart POST, tagged `blcLifeApp=1`) into **all six** real section-folder IDs (00–05); no DELETE requests | PASS |
| B4 | LIVE-MOCK | Second sync = 20 PATCH updates of the same files, no duplicates | PASS |
| B5 | LIVE-MOCK | TALK → "Save to Command Center" on a Hark handoff writes `HARK-HANDOFF-…md` into folder 02 with the full handoff block | PASS |
| B6 | LIVE-MOCK | "Import from Command Center" reads the app's All-data file, asks for confirmation, replaces data (a mission added in the Drive copy appears) | PASS |
| B7 | LIVE-MOCK | Gemini key saved; "Test key" lists models; TALK "Ask Gemini (API)" sends the key **only in the `x-goog-api-key` header** to `models/gemini-helium:generateContent`; reply saved and labeled "Gemini API · AI interpretation" | PASS |
| B8 | LIVE-MOCK | "Export all data" file and all synced Drive files contain neither the Gemini key nor the Google token | PASS |
| B9 | LIVE-MOCK | Delete key → removed from storage; "Ask Gemini" disappears (manual handoff again) | PASS |
| C1 | — | 0 console errors from the app during the run | PASS |

Connections page layout: no horizontal overflow at 360×740 or 412×915 (live).

## Drive + Calendar code against the real Google APIs (`tests/drive-integration.mjs`) — 12/12 PASS (CODE-REAL)
Ran with DEMO data into a **temporary** folder tree "BLC LIFE app — integration test … (safe to delete)" in BAMBI's My Drive, which was trashed at the end. The real Command Center section folders were only *read*.

| Check | Result |
|---|---|
| All 7 Command Center folder IDs in `config.ts` resolve to folders with the expected names (read-only) | PASS |
| Temporary 00–05 test folders created | PASS |
| A non-app "user" file named exactly like an export placed in test 02 | PASS |
| Sync #1: 20 app-owned files created (00=2, 01=4, 02=8, 03=2, 04=2, 05=2) | PASS |
| App query lists exactly those 20 tagged files; the user file is not among them | PASS |
| `HARK-HANDOFF-DEMO-H-0001 — DEMO — Compare transit pass prices.md` created in 02 and reads back with the handoff block | PASS |
| Sync #2: the same 20 files updated in place (same file IDs, no duplicates) | PASS |
| The user file with the same name was **not modified** | PASS |
| A Google Doc (even one tagged as app-owned) is never overwritten — a new file is created instead | PASS |
| `BLC LIFE app export — All data.json` round-trips (schema ok, 3 missions, 2 captures, no attachment blobs) | PASS |
| Calendar: `upcomingEvents()` read BAMBI's real primary calendar — 15 events in the next 14 days (titles not logged) | PASS |
| Cleanup: temporary folder trashed | PASS |

Raw results: `docs/evidence/phase2/drive-integration-results.json`, `docs/evidence/phase2/e2e-phase2-results.json`.

## Safety checks after Phase 2
- **Command Center untouched:** after all tests, each section folder 00–05 contains only BAMBI's original Doc (no app files; modified times 2:31–2:47 PM MST, before this work). No file in the Command Center was created, edited or deleted.
- **Other repositories untouched:** `pushed_at` of all 25 other repositories on the account (incl. `newtom9.12`) identical before and after; only `blc-life` changed.
- **Secret scan:** committed files + built bundle scanned for Google API keys (`AIza…`), OAuth client secrets (`GOCSPX`), Google access tokens (`ya29.`), GitHub tokens — 0 matches. `GOOGLE_CLIENT_ID` is empty; no secret is in the repo. External hosts in the bundle: only `accounts.google.com/gsi/client`, `www.googleapis.com` (Drive/Calendar), `generativelanguage.googleapis.com` (Gemini, only with a user key), and React's error-docs URL.

## Not tested (and why)
- **Real Google sign-in/consent with BAMBI's account inside the app, and a real in-app sync** — no OAuth client ID could be created (Google Cloud Starter Tier + project limit; see INTEGRATION_STATUS.md).
- **Whether `drive.file` may create files in the existing Command Center folders** — needs the real in-app token; the app has a fallback ("Grant full Drive access").
- **A real Gemini API call** — no Gemini key exists (BAMBI creates it; Hark did not).
- **A physical Android phone.**

## How to re-run (Phase 2)
```bash
cd tests && npm install && npx playwright install chromium
node e2e-phase2.mjs https://bambiboy602-afk.github.io/blc-life/ ./evidence-phase2
node build-lib.mjs && PART=1 TOKEN=<Google access token> node drive-integration.mjs && PART=2 TOKEN=<same> node drive-integration.mjs
```
