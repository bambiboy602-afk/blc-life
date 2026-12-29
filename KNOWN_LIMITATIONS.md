# Known limitations — Phases 1–2

1. **One device, one browser.** Data is stored only in the browser where it was entered. There is no sync between phone and computer. Move data by Export → Import.
2. **Data can be lost** if Chrome's site data is cleared, the app is uninstalled together with its storage, or the phone is reset. Android may also evict storage under very low disk space. Export backups regularly.
3. **Storage size.** Records live in `localStorage` (~5 MB in Chrome). Attachments use IndexedDB (much larger), but a very large export (many photos) can be slow to create on a phone. If saving fails, a red banner appears.
4. **Not encrypted.** The optional PIN is a privacy screen only; data on the device is not encrypted.
5. **AI participants are not directly connected.** ChatGPT and Hark cannot read or write BLC LIFE; Gemini can answer in TALK only with BAMBI's own API key. Handoffs are copy/paste or Drive files. See INTEGRATION_STATUS.md.
6. **No voice transcription.** Voice captures are audio files (Android's recorder opens from the file picker). Nothing is transcribed.
7. **No notifications.** Reminders and appointments show on Home only; the phone is not alerted.
8. **"Needs attention" is rule-based**, not intelligent: deadlines, blocked status, dependencies, approvals, waiting handoffs, overdue reminders, pending verification.
9. **Orphaned attachment files**: if you attach a file and then cancel the form, or remove an attachment from a record, the file blob stays in IndexedDB until "Delete all data". Removing a whole record does delete its files.
10. **Import replaces** everything; there is no merge.
11. **Times** are the phone's local time. No timezone handling beyond that.
12. **Activity log** keeps the most recent 200 events.
13. **Not tested on a physical Android phone** yet — tested in headless Chromium with Android-sized mobile viewports (360×740, 412×915). "Add to Home screen" install was not performed on a real device.
14. **Google Drive / NotebookLM vault** remains the source of truth; BLC LIFE only writes its own new export files into the Command Center folders and never edits existing Docs.

## Phase 2 limitations
15. **Google sign-in cannot be used yet**: there is no OAuth client ID (Google Cloud "Starter Tier" project blocks OAuth setup; new project refused by the project limit). See INTEGRATION_STATUS.md for the three ways forward.
16. **Not tested end-to-end with BAMBI's real Google consent.** Drive/Calendar code was tested against the real APIs with Hark's access, and the in-app flow with Google mocked.
17. **`drive.file` may not be allowed to create files inside the existing Command Center folders.** If Google refuses, the app offers "Grant full Drive access". Confirm on the first real sync.
18. **Sign-in lasts about 1 hour** (Google token model, token kept in memory only). After that, or after closing the app, tap Sign in again. No background sync — sync only happens when you tap it.
19. **Drive sync is one-way per tap and replace-style.** Re-sync replaces the app's own files with the phone's current data. Import from Command Center replaces the phone's data (attachments on the phone are kept). There is no merge or conflict detection between two phones.
20. **Photos, audio and documents are not uploaded to Drive** (names only). Keep using Export all data for full backups.
21. **The app cannot read files Gemini or Hark put in Drive** (by design of `drive.file`). Results come back by BAMBI pasting them into TALK.
22. **Gemini in-app is not tested with a real key** (none exists). Model names change often; if the default `gemini-helium` stops working, use "Test key" to list models and change the model field.
23. **Gemini free tier**: Google may use what you send to improve its products and human reviewers may read it. Rate limits apply.
24. **Calendar events are not cached**: they show only while signed in and online.
25. **ChatGPT and Hark have no in-app API.** Hark reads handoff files only when BAMBI asks it in chat.
