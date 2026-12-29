# Architecture — BLC LIFE (Phases 1–2)

## Summary
A static, single-page **React 19 + TypeScript** app built with **Vite 7**, deployed to **GitHub Pages** by GitHub Actions. There is **no backend**. All data is stored on the device (local-first) and can be exported/imported as one JSON file. It is an installable **PWA** (web manifest + service worker).

## Layout
```
index.html                 app shell, manifest link
public/
  manifest.webmanifest     PWA manifest (standalone, icons)
  sw.js                    service worker: offline app shell; caches only the app's own static files
  icons/                   192/512/maskable icons
src/
  main.tsx                 mounts <App/> in <StoreProvider/>, registers service worker (production only)
  App.tsx                  hash router (#/home, #/missions/M-0001, #/more/timeline/…), bottom nav, PIN screen, theme
  styles.css               mobile-first styles, dark + light themes via CSS variables
  lib/types.ts             data models + fixed vocabularies (statuses, categories, participants)
  lib/store.tsx            state, persistence, IDs, activity log, demo load/remove, export/import, delete-all
  lib/attachments.ts       IndexedDB blob storage for photos/audio/documents
  lib/demo.ts              fictional DEMO records (flag demo: true)
  lib/helpers.ts           rule-based attention checks (deadlines, blocks, dependencies, approvals)
  lib/ui.tsx               form generator, modal, confirm dialog, badges, attachments, search helpers
  lib/editor.tsx           generic create/edit dialog with delete-with-confirmation
  pages/                   Home, Talk, Capture, Missions, Timeline, Ledger, Knowledge, Tom, Settings
  lib/config.ts            Phase 2 public config: Google client ID (empty until created), scopes, Command Center folder IDs, Gemini default model
  lib/google.ts            Google Identity Services token client; token in memory only
  lib/drive.ts             Drive REST v3: list app-tagged files, create/update app-owned files only, read
  lib/exports.ts           builds .md/.json exports per Command Center section; sync runner
  lib/calendar.ts          Calendar REST v3 read-only upcoming events
  lib/gemini.ts            Gemini API generateContent with the user's own key
  lib/handoff.ts           handoff text + HARK-/CHATGPT-/GEMINI-HANDOFF file names
  lib/integrations.ts      device-only settings + Gemini key (excluded from export/sync)
  pages/Connections.tsx    MORE → Connections & sync
tests/e2e.mjs              Playwright end-to-end test of the built app (spec §8)
tests/e2e-phase2.mjs       Phase 2 browser test (real OAuth popup start; Google/Gemini mocked)
tests/drive-integration.mjs  app's Drive/Calendar modules against the real Google APIs (temporary folder)
.github/workflows/deploy.yml  build + deploy to Pages
```

## Data
- **Records** (captures, timeline, missions, ledger, knowledge, messages, handoffs, reminders, tom, activity, settings, ID counters) are one JSON object in `localStorage` key `blc-life-data-v1`, written after every change.
- **Attachments** (photos, audio, documents) are Blobs in IndexedDB database `blc-life-files`; records hold only `{id, name, type, size}` references.
- **IDs** are sequential per type: `CAP-0001`, `TL-0001`, `M-0001`, `C-0001`, `KB-0001`, `H-0001`, `R-0001`, `MSG-0001`, `TOM-BLC-001`. DEMO records use a separate `DEMO-` prefixed sequence so they never consume real IDs.
- **Export** = the JSON object + every attachment as a base64 data URL (`files`), `schema: "blc-life"`, `schemaVersion: 1`.
- **Import** validates `schema`, fills missing collections, restores attachments, and replaces current data after a confirmation. An invalid file is rejected and nothing changes.
- **DEMO data** is flagged `demo: true`; "Remove DEMO data" filters every collection on that flag.

## Key rules encoded in the app
- Ledger statuses are counted separately; a *Prepared* contribution is never counted as *Executed*.
- Capture/timeline/knowledge records carry a **source type** (Directly reported / Uploaded evidence / AI interpretation / Verified outcome) and verification status, so AI-derived information is distinguishable from confirmed facts.
- Missions can be flagged **"needs BAMBI approval"**; unapproved consequential missions show on Home.
- "Needs attention" items come from **rule-based checks** on stored records, not from AI.
- TALK states that participants are **not connected**; handoffs are manual copy/paste.
- Tom entries keep **version history** (each save stores the previous version). B.A.M.B.I. = **Baseline**, Awareness, Mapping, Behavior, Integration (BAMBI's decision, Dec 29 2026).

## Phase 2 integration design
- Still **no backend**. Google calls go straight from the phone's browser to Google with a short-lived OAuth access token (GIS token model — the right fit for a static site with no server; there is no client secret and no refresh token).
- Drive writes are **create-or-update-own-file** only: a file is updated only if it carries `appProperties.blcLifeApp=1` and is not a Google Docs/Sheets/Slides file; otherwise a new file is created. Nothing is deleted.
- Calendar events are fetched on HOME when signed in and kept in component state only.
- Gemini: one `generateContent` call per tap, key in the `x-goog-api-key` header; reply stored as a TALK message flagged `viaApi` and labeled AI interpretation.
- Integration settings and the Gemini key live in separate localStorage keys so `Export all data`, Drive sync and imports never include them.

## Deploy
`push main` → Actions: `npm ci` → `npm run build` (tsc + vite, `BASE_PATH=/blc-life/`) → `upload-pages-artifact` → `deploy-pages`. Cost: $0 (public repo, GitHub Pages + Actions free tier).

## Why these choices
- Static + local-first: free, private by default, nothing to secure on a server, works offline.
- Hash routing: works on GitHub Pages without server rewrites; refresh keeps you on the same screen.
- No UI or state libraries beyond React: fewer dependencies to maintain or import into AI Studio/Codespaces.
