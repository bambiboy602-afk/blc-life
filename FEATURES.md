# Feature completion checklist — Phase 1

Legend: ✅ built **and tested** in the running app (see TEST_EVIDENCE.md) · 🟡 built, only partly tested · ⬜ not built

## Structure & design
- ✅ Bottom navigation HOME | TALK | CAPTURE | MISSIONS | MORE; MORE → Timeline, Ledger, Knowledge Bank, Tom Development, Settings (§8.2)
- ✅ Mobile-first layout, no horizontal overflow at 360×740 and 412×915, bottom nav pinned, large controls (§8.12)
- ✅ Dark mode (default follows phone) + light mode switch (extra: pin/theme)
- ✅ Installable PWA: manifest + service worker; opens offline after first load (extra: pwa, offline) — *install on a physical phone not yet done*
- ✅ Refresh keeps you on the same screen (hash routing) (§8.4)

## HOME — Life dashboard
- ✅ "Needs attention now": overdue/due-today missions, blocked missions, unapproved consequential missions, unmet dependencies, missing next action, overdue reminders, handoffs waiting for results, captures pending verification, contributions awaiting verification (seen with DEMO data, screenshot home-with-demo)
- ✅ Life stability overview from real counts (no decorative numbers)
- ✅ Active priorities, today's tasks, active missions, recent contributions, recent activity (screenshot)
- ✅ Upcoming appointments & commitments + important reminders: add, edit, mark done (extra)
- ✅ First-run welcome; real data starts empty (§8.1)

## TALK — Collective interface
- ✅ Participant selection (Gemini / ChatGPT / Hark) with roles
- ✅ Conversation log stored locally; paste a participant's reply (marked "pasted by BAMBI"); filter; export .txt; delete with confirmation
- ✅ Shared mission context selector
- ✅ Create handoff → copyable block with task ID, background, desired result, constraints, required authorization, completion criteria, reporting destination (verified from clipboard)
- ✅ Handoff status: Draft → Copied → Delivered manually → In progress → Result returned → Closed; returned result; "Record in ledger" (as Reported successful)
- ✅ Clear statement that participants are NOT connected

## CAPTURE
- ✅ Kinds: text, voice recording (audio file), photograph, document, note, important conversation, experience/observation
- ✅ Fields: date/time, category, description, people/orgs, optional location, related mission, human-reported feelings, attachments, source type, verification status
- ✅ Photo attachment stored in IndexedDB, shown after refresh (§8.3–8.4); audio attachment plays (extra)
- 🟡 Document attachments in Capture use the same code path as photos/audio; a .txt document was tested in Knowledge Bank, not in Capture
- ✅ Chronological organization (newest first, grouped by day)
- ✅ Edit, delete with confirmation (§8.5–8.6); "Add to timeline"

## LIFE TIMELINE
- ✅ Categories per spec; chronological (oldest first, toggle newest first), re-sorts after edits (§8.7)
- ✅ Edit/correct entries; link to capture records and free-text evidence
- ✅ Search and category filter
- ✅ Starts empty; no invented events

## MISSION CENTER
- ✅ Unique IDs, name, description, priority, status (all 10 statuses), assignee, required actions, dependencies, deadline, evidence, results, next action (§8.8)
- ✅ Quick status change from the list; change history
- ✅ "Needs BAMBI approval" + "approved" flags
- ✅ Any participant can be recorded as proposer (collective can propose missions)
- ✅ OBSERVE → … → IMPROVE workflow shown; rule-based dependency/deadline detection on Home

## CONTRIBUTION LEDGER
- ✅ ID, date, participant, mission, action, result, evidence, status (§8.9)
- ✅ Statuses Proposed / Prepared / Executed / Reported successful / Independently verified counted separately; Prepared never counted as Executed (§8.9)
- ✅ Filter by participant, search

## KNOWLEDGE BANK
- ✅ 10 categories; search across title, content, tags, source, file names (§8.10)
- ✅ Document upload (stored locally; .txt/.md/.csv/.json text copied into content so it is searchable) (extra)
- ✅ Export shown items as .md / .json (extra)
- ✅ Drive/NotebookLM vault stated as external source of truth; nothing overwritten

## TOM DEVELOPMENT
- ✅ TOM ENGINE v2 chain: Tom → Safety Gate → RSM (Observe, Locate, Reduce, Expand, Boundary) → B.A.M.B.I. (Baseline, Awareness, Mapping, Behavior, Integration) → Intervention → Stabilization → Resources (extra)
- ✅ TOM-BLC knowledge intake (all template fields, evidence level classification, relevant stages, approval Yes/No/Pending) (extra)
- ✅ Entry types: experience extraction, knowledge development, practical peer-support example, communication example, lesson learned
- ✅ Safety review status + notes
- ✅ Version history (every save keeps the prior version) (extra)
- ✅ Knowledge export .md / .json (extra)

## DATA & SECURITY
- ✅ Local-first persistence (localStorage + IndexedDB) (§8.4)
- ✅ Full JSON export incl. attachments; import with confirmation; invalid file rejected (§8.11)
- ✅ DEMO data clearly labeled; one-button removal (extra)
- ✅ Delete single records (confirm) and delete-all (type DELETE) (§8.6, §8.11)
- ✅ Optional PIN privacy screen (not encryption) (extra)
- ✅ No secrets or personal data in the repo (§8.14); no network calls with user data

## Not built in Phase 1
- ⬜ Gmail / GitHub in-app integration (not planned: restricted Gmail scopes need Google verification)

## Phase 2 — Collective integration (see INTEGRATION_STATUS.md, TEST_EVIDENCE.md)
- ✅ MORE → Connections & sync page (honest status for every participant/service)
- 🟡 Google sign-in (GIS token client, drive.file + drive.readonly + calendar.readonly) — built; real OAuth popup start tested live; **waiting on OAuth client ID** for real consent
- 🟡 Sync to Command Center (new app-owned .md/.json per section 00–05, consent gate, never edits Docs) — Drive code tested on real Drive API (temp folder) + UI tested with Google mocked; not yet run with BAMBI's in-app sign-in
- 🟡 Import from Command Center (replace, keeps phone attachments) — tested on real Drive (read) + mocked UI
- 🟡 Google Calendar upcoming events on HOME (read-only, not stored) — code tested on real Calendar API + mocked UI
- 🟡 Optional Gemini in TALK with BAMBI's own key (device-only, never exported) — tested with Gemini mocked; no real call (no key)
- ✅ ChatGPT manual handoff (Copy handoff) + Save to Command Center
- ✅ Hark Drive handoff: HARK-HANDOFF-H-xxxx — title.md in folder 02 (code tested on real Drive; UI mocked)

Legend: ✅ done and tested · 🟡 built and partly tested (see notes) · ⬜ not done
- ⬜ Voice transcription, notifications, Android packaging (Phase 3)
- ⬜ AI categorization, suggestions, progress analysis (Phase 4)
- ⬜ Multi-device sync, encryption at rest
