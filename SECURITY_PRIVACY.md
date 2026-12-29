# Security and privacy notes

## What is stored where
- All records and attachments are stored **only on the device**, in the browser's localStorage and IndexedDB for `bambiboy602-afk.github.io`.
- The app makes **no network requests with user data**: no analytics, no trackers, no fonts/CDNs, no APIs. The only network traffic is loading the app's own files from GitHub Pages.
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

## Future (Phase 2)
Any sync or AI integration must use official OAuth/APIs, keep tokens out of the code and out of this public repo, and be explained (cost, permissions, privacy) to BAMBI before it is turned on.
