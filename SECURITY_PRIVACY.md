# Security and privacy notes

## What is stored where
- All records and attachments are stored **only on the device**, in the browser's localStorage and IndexedDB for `bambiboy602-afk.github.io`.
- With no connections turned on, the app makes **no network requests with user data**: no analytics, no trackers, no fonts/CDNs. Network traffic is loading the app's own files from GitHub Pages.
- **Phase 2 connections send data only when BAMBI taps something**, and only to Google:
  - *Sign in with Google* loads Google's sign-in script from `accounts.google.com` and opens Google's consent window. Scopes: `drive.file`, `drive.readonly`, `calendar.readonly` (no Gmail). The access token is kept **in memory only** (never in localStorage, exports or Drive) and expires in about an hour. *Sign out & revoke* revokes it.
  - *Sync to Command Center* / *Save to Command Center* sends the ticked records to `www.googleapis.com` (Google Drive) into BAMBI's own Command Center folder, after a consent checkbox. Personal parts (captures incl. reported feelings, timeline, Talk log, all data) are labeled and can be unticked. Photos/audio/documents are never uploaded. Gemini and Hark can read that folder.
  - Calendar events are read from `www.googleapis.com/calendar` and shown on HOME; they are not saved.
  - *Ask Gemini (API)* sends the typed message and the selected mission's context to `generativelanguage.googleapis.com` with BAMBI's own key. **Free tier: Google may use it to improve products and human reviewers may read it** — keep sensitive details out.
- The service worker caches only the app's static files (HTML/JS/CSS/icons), never user data.

## Public repository
- This repository is **public** so GitHub Pages is free. It contains **code and clearly labeled fictional DEMO data only** — no personal records, names, addresses, phone numbers, API keys, passwords or tokens.
- A secret scan was run before publishing (see TEST_EVIDENCE.md §8.14). Never commit `.env` files or exported backups (`.gitignore` excludes `.env*`).
- **Do not upload your exported backup file to this repository.** It contains your personal records.

## Access control
- Optional **PIN screen** (Settings → Privacy lock). The PIN is stored as a SHA-256 hash. It deters casual viewing only; **data is not encrypted** and the PIN can be bypassed by clearing site data (which also deletes the data).
- Use the phone's own screen lock as the real protection.

## Android permissions
- No access to SMS, contacts, location, calendar or notifications.
- Camera/microphone are used only when you tap a photo/audio control and Android's picker opens; the app never starts them on its own.
- Location in a capture is a text field you fill in only if you choose to.

## Deletion and backup
- Delete any single record (with a confirmation dialog).
- Settings → **Delete all data** (type DELETE to confirm) removes every record, attachment and setting from the device.
- Settings → **Export all data** creates a full JSON backup including attachments. Treat that file as sensitive.

## Consent and sharing
- Nothing is shared automatically. A handoff is shared only when you copy it and paste it somewhere yourself — check it for sensitive details before you do.
- Personal records (Capture, Timeline, BAMBI life information) and public/reference information (Knowledge Bank resources) are kept in separate sections and categories.

## Credentials (Phase 2)
- **No client secret exists in this app and none may ever be committed.** The Google OAuth *client ID* is public by design (it only identifies the app; Google only accepts it from the authorized origin `https://bambiboy602-afk.github.io`).
- The **Gemini API key** is pasted by BAMBI, stored only in this browser under its own key (`blc-life-gemini-key`), **not encrypted**, never included in *Export all data*, Drive sync or imports, and deleted by *Delete key* or *Delete all data*. Anyone using the unlocked phone could use it; revoke it in Google AI Studio if the phone is lost.
- Device-only integration settings (`blc-life-integrations-v1`: optional client ID override, Gemini model, last sync time) are also excluded from exports.
- Drive safety: the app only updates files tagged `appProperties.blcLifeApp=1` that it wrote itself, never Google Docs/Sheets/Slides, and never deletes anything in Drive.

## Costs
Everything used is free: GitHub Pages/Actions (public repo), Google Identity Services, Drive API, Calendar API, Gemini API free tier. No billing account was created. OpenAI's API is paid, so ChatGPT is not connected.
