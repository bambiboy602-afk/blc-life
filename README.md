# BLC LIFE

**Personal operating app for B.A.M.B.I.'S LIFE COLLECTIVE — Phase 1 working MVP.**

BLC LIFE helps BAMBI organize real-life circumstances and coordinate work with Gemini, ChatGPT and Hark: capture life experiences, keep a life timeline, run missions, record who contributed what (and whether it was actually done and verified), keep a searchable knowledge bank, and develop Tom knowledge using the TOM-BLC intake template.

- **Open the app:** https://bambiboy602-afk.github.io/blc-life/
- **Source:** https://github.com/bambiboy602-afk/blc-life (owned by BAMBI's GitHub account)
- **Local-first:** all records stay in the browser on your device. No account, no server, no tracking, no API keys.
- **AI participants are NOT connected yet.** TALK uses copy-and-paste handoffs. See [INTEGRATION_STATUS.md](INTEGRATION_STATUS.md).

## Install on Android (PWA)

1. Open **https://bambiboy602-afk.github.io/blc-life/** in **Chrome** on the phone.
2. Tap the **⋮** menu (top right) → **Add to Home screen** (on some phones: **Install app**) → **Install / Add**.
3. Open **BLC LIFE** from the home screen. It runs full-screen and works offline after the first load.

Notes:
- Your data lives in Chrome's storage for this site. **Clearing Chrome's site data or uninstalling Chrome deletes it.** Use **MORE → Settings → Export all data** regularly and keep the backup file somewhere safe (it contains personal records).
- The app only uses the camera or microphone when you tap a photo/audio button and Android's own picker opens. It has no access to SMS, contacts, location or calendar.

## Using it

| Tab | What it does |
|---|---|
| **HOME** | What needs attention now (overdue/blocked missions, approvals, waiting handoffs, overdue reminders), stability overview, priorities, today's tasks, appointments & reminders (add here), active missions, recent contributions and activity. |
| **TALK** | Pick participants (Gemini / ChatGPT / Hark), choose a mission for shared context, keep a conversation log (your messages, and replies you paste back). **Create handoff** builds a copyable block with task ID, background, desired result, constraints, required authorization, completion criteria and reporting destination; track its status (Draft → Copied → Delivered manually → In progress → Result returned → Closed) and record the returned result in the ledger. |
| **CAPTURE** | Record text, notes, conversations, observations, photos, voice recordings (audio files) and documents. Each record has date/time, category, description, people/organizations, optional location, related mission, your reported thoughts/feelings, attachments, **source type** (Directly reported / Uploaded evidence / AI interpretation / Verified outcome) and **verification status**. Sorted newest first by day. "Add to timeline" promotes a capture. |
| **MISSIONS** | Mission Center: unique IDs (M-0001…), priority, status (Identified → … → Verified / Cancelled), assignee, required actions, dependencies, deadline, evidence, results, next action, "needs BAMBI approval" flag, and change history. |
| **MORE** | **Life Timeline** (chronological, editable, links to captures and evidence) · **Contribution Ledger** (Proposed / Prepared / Executed / Reported successful / Independently verified — counted separately) · **Knowledge Bank** (10 categories, search, document upload, export .md/.json) · **Tom Development** (TOM ENGINE v2 chain, TOM-BLC knowledge intake, safety review, version history, export) · **Settings** (export/import, DEMO data, optional PIN, theme, delete all). |

**DEMO data:** the app starts empty. "Load DEMO data" adds fictional records marked with a yellow **DEMO** badge; "Remove DEMO data" (Home banner or Settings) deletes all of them in one tap without touching real records.

## Development

Requirements: Node 20+ (tested with Node 22).

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check + production build into dist/
BASE_PATH=/blc-life/ npm run build   # same build GitHub Pages uses
```

Deploy: every push to `main` runs `.github/workflows/deploy.yml`, which builds with Vite and publishes `dist/` to GitHub Pages (free). Repository Settings → Pages → Source is set to **GitHub Actions**.

End-to-end tests (real browser against the built app): see [TEST_EVIDENCE.md](TEST_EVIDENCE.md) and `tests/e2e.mjs`.

```bash
BASE_PATH=/blc-life/ npm run build
mkdir -p /tmp/site && ln -sfn "$PWD/dist" /tmp/site/blc-life && (cd /tmp/site && python3 -m http.server 4173 &)
cd tests && npm install && npx playwright install chromium && node e2e.mjs http://localhost:4173/blc-life/ ./evidence
```

### Google AI Studio / Codespaces

This is a standard Vite + React + TypeScript repo, so it can be opened later in **GitHub Codespaces** (Code → Codespaces → Create codespace, then `npm install && npm run dev`) or imported into **Google AI Studio** from GitHub. Neither was used for this first build; the code was written and tested in Hark's sandbox and pushed here. Keep `main` as the source of truth whichever tool edits it next.

## Documents

- [ARCHITECTURE.md](ARCHITECTURE.md) — how it is built
- [FEATURES.md](FEATURES.md) — feature completion checklist
- [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md)
- [INTEGRATION_STATUS.md](INTEGRATION_STATUS.md)
- [SECURITY_PRIVACY.md](SECURITY_PRIVACY.md)
- [OUTSTANDING_WORK.md](OUTSTANDING_WORK.md)
- [TEST_EVIDENCE.md](TEST_EVIDENCE.md)
