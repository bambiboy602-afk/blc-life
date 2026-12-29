# Integration status

As of **Phase 2 — Collective integration** (December 29, 2026). Only free, official APIs. No secrets in this repository. "Tested" below says exactly *how* each part was tested; nothing is claimed beyond that.

## Summary

| Integration | Status | How it works | Tested |
|---|---|---|---|
| **Google sign-in** (Google Identity Services token client, client-side) | **Built — waiting on an OAuth client ID** | MORE → Connections → *Sign in with Google*. Scopes: `drive.file`, `drive.readonly`, `calendar.readonly`. No Gmail. Token kept in memory only. | Live site: the button renders and opens Google's real OAuth popup with the right client ID + scopes (using a fake test client ID). **Real consent with BAMBI's account not done** — no client ID exists yet (see below). |
| **Drive → Command Center sync** | **Built; Drive code tested against the real Drive API; not yet run from the app with BAMBI's sign-in** | *Sync to Command Center* writes **new app-owned** `.md` + `.json` files into the six section folders (00–05). Re-sync replaces only files the app wrote (tagged `appProperties.blcLifeApp=1`). Never edits Google Docs. Never uploads photos/audio/documents. | (1) The app's own sync module ran against the **real Google Drive API** into a temporary test folder tree (with Hark's Drive access, not the app's sign-in): 20 files created, re-sync updated the same 20 (no duplicates), a user file with the same name was left untouched, a Google Doc was never overwritten, then the test folder was trashed. (2) In-browser UI with Google **mocked**: consent gate, 20 files into all 6 folders, update on re-sync. |
| **Import from Command Center** | Built | Reads the app's own `BLC LIFE app export — All data.json` in folder 00 and, after a confirmation, replaces local data (keeps photos/files on the phone). | Real Drive read of that file (round-trip) + in-browser with Drive **mocked**. |
| **Google Calendar (read-only)** | **Built; code tested against the real Calendar API** | HOME → *Upcoming appointments* shows the next 14 days of the primary calendar. Not stored, not exported. | The app's calendar module read BAMBI's real primary calendar (15 events, titles not logged) using Hark's Calendar access; HOME display tested with Calendar **mocked**. |
| **Gemini** | **Built (optional, BAMBI's own key)** — otherwise manual handoff | MORE → Connections → paste a free Gemini API key (from aistudio.google.com/apikey; BAMBI creates it). TALK → *Ask Gemini (API)*. Key stored only on the device; sent only in the `x-goog-api-key` header to `generativelanguage.googleapis.com`. Default model `gemini-helium` (editable). | In-browser with Gemini **mocked** (key goes in the header only, reply saved and labeled "Gemini API · AI interpretation", key never in export or Drive files, key deletion works). **No real Gemini call made** — there is no key. |
| **ChatGPT** | **Not connected (OpenAI API is paid)** — manual handoff | TALK → handoff to ChatGPT → *Copy handoff* → paste into ChatGPT; or *Save to Command Center* (file `CHATGPT-HANDOFF-H-xxxx — title.md` in folder 02). | Copy handoff: Phase 1 tests. Save to Drive: same code path as Hark (below). |
| **Hark** | **No public API — Drive handoff** | TALK → handoff to Hark → *Save to Command Center* → file `HARK-HANDOFF-H-xxxx — title.md` in folder **02 — ACTIVE MISSIONS AND TASKS**. Then BAMBI asks Hark in chat to "check the Command Center for handoffs"; Hark reads them with its own Drive access. Hark does not poll on its own. | Real Drive API test created and read back a `HARK-HANDOFF-…md` file; in-browser with Drive mocked. |
| **Gmail** | **Not implemented (on purpose)** | Reading mail needs Google "restricted" scopes, which require Google's security verification. Capture an email's content manually instead. | — |
| **GitHub (from inside the app)** | **Not implemented (on purpose)** | GitHub hosts the code and the site. The app does not call GitHub. | — |

## Google OAuth client — current status (blocker)

The app needs one free **OAuth 2.0 "Web application" client ID** (public, not a secret) with authorized JavaScript origin `https://bambiboy602-afk.github.io`. On Dec 29, 2026 Hark tried to create it in Google Cloud Console as BAMBI's main Google account. **No billing, card, trial or identity verification was asked for**, but it could not be created:

- The account's only Cloud project is a Google **"Starter Tier"** project. The account's roles there do not include OAuth configuration (`clientauthconfig.clients.create`, `oauthconfig.testusers.get`, `oauthconfig.verification.update`), and roles cannot be edited in Starter Tier.
- Creating a new normal project was refused: *"You've reached your project limit… request a project limit increase."*
- Done anyway (free, no billing): **Google Drive API** and **Google Calendar API** are enabled in that project.
- Google's "Upgrade" path for Starter Tier leads to a billing account ($300 credit) — **not done** (no paid commitments without BAMBI's approval).

Ways forward (BAMBI chooses):
1. **Free:** submit Google's project-limit increase request (Cloud Console → "Request increase"), then create a normal project and the client ID there (no billing needed for OAuth). 
2. **Free:** create the client in a Google Cloud project owned by another of BAMBI's Google accounts, with BAMBI's main Google account added as a test user. Sign-in would still be with BAMBI's main account.
3. **Needs BAMBI's approval:** upgrade the Starter Tier project (attaches a billing account; OAuth itself stays free).

When a client ID exists: put it in `src/lib/config.ts` (`GOOGLE_CLIENT_ID`) and push, or paste it in MORE → Connections → "OAuth client ID on this device". Consent screen: External, **Testing** mode, test user = BAMBI's main Google account. Never put a client secret anywhere.

## Drive permission note

With only `drive.file`, Google's documentation says an app can access files *it creates* or that the user opens with it. Whether `files.create` into a folder the app did not create (the existing Command Center section folders) is allowed under `drive.file` + `drive.readonly` is reported both ways by developers, so the app handles both: if Google refuses, the sync result explains it and offers **"Grant full Drive access"** (adds the `drive` scope through incremental consent; the app still only creates its own files and never edits Docs). This must be confirmed on the first real sync. Sources: https://developers.google.com/workspace/drive/api/guides/api-specific-auth

## Shared channel for the collective

The Drive folder **B.A.M.B.I.'S LIFE COLLECTIVE — COMMAND CENTER** is the shared channel: BLC LIFE writes exports and handoffs there; Gemini (has Drive read/write) and Hark (reads via the Drive API when BAMBI asks) read them. Files written by the app all start with `BLC LIFE app export — ` or `HARK-/CHATGPT-/GEMINI-HANDOFF-`. Files other participants write there are not read by the app (with `drive.file` the app cannot see them), except through BAMBI pasting results into TALK.

| Folder | App files |
|---|---|
| 00 — MASTER MISSION AND CURRENT STATUS | `Status summary.md`, `All data.json` |
| 01 — BAMBI LIFE TIMELINE | `Life timeline.md/.json`, `Captures.md/.json` |
| 02 — ACTIVE MISSIONS AND TASKS | `Missions.md/.json`, `Reminders and appointments.md/.json`, `Handoffs.json`, `Talk log.md/.json`, one `…-HANDOFF-H-xxxx — title.md` per handoff |
| 03 — AI CONTRIBUTION LEDGER | `Contribution ledger.md/.json` (app IDs C-0001…; the hand-kept Ledger Doc with BLC-C-001… is never edited) |
| 04 — RESEARCH AND VERIFIED RESOURCES | `Knowledge bank.md/.json` |
| 05 — TOM KNOWLEDGE DEVELOPMENT | `Tom development.md/.json` |

Each part can be unticked before syncing (personal parts are marked).
