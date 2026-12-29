# Outstanding work register

| # | Item | Phase | Notes |
|---|---|---|---|
| 1 | **Test on BAMBI's Android phone**: install via Chrome "Add to Home screen", take a photo capture, record audio, export a backup, re-import | 1 (verification) | Only headless-browser testing done so far |
| 2 | Real first records: BAMBI enters real missions/timeline (app starts empty; no real data was invented) | 1 | — |
| 3 | Gemini in-app (own key) ✅ built; ChatGPT/Hark via copy + Drive handoff files ✅ built | 2 | Real Gemini call untested — needs BAMBI's own free key |
| 4 | Drive sync to Command Center ✅ built (code tested on real Drive API) | 2 | **Blocked for real use: needs OAuth client ID** (#16) |
| 5 | Google Calendar read-only on HOME ✅ built (code tested on real Calendar API) | 2 | Same blocker (#16) |
| 6 | Gmail | 2 | Not done on purpose: restricted scopes need Google verification |
| 7 | Multi-device sync / encrypted backup | 2–3 | Drive import/export exists (replace-only); merge + encryption not done |
| 16 | **Create the free Google OAuth Web client ID** | 2 | Starter Tier project can't; new project refused by project limit. Options: request project-limit increase (free), use another Google account's project (free), or upgrade (billing — needs BAMBI's approval). Then set `GOOGLE_CLIENT_ID` in `src/lib/config.ts` |
| 17 | First real sign-in + sync with BAMBI's main Google account; confirm whether `drive.file` can write into the existing section folders or full `drive` is needed | 2 | After #16 |
| 18 | Read results back from Gemini/Hark files in Drive (e.g. `RESULT-H-xxxx.md`) | 2–4 | Needs `drive.readonly` listing of non-app files + a review step before anything is imported |
| 8 | Voice transcription | 3 | Web Speech API support on Android Chrome varies |
| 9 | Reminder notifications | 3 | Web Push or packaged app |
| 10 | Android packaging (Trusted Web Activity / Play Store) | 3 | Optional; PWA works now |
| 11 | Data encryption at rest (passphrase-derived key) | 3 | PIN today is a privacy screen only |
| 12 | Automatic categorization, mission suggestions, progress analysis | 4 | Must label AI output as AI interpretation and require approval |
| 13 | Clean up orphaned attachment blobs | small | See KNOWN_LIMITATIONS #9 |
| 14 | Import "merge" mode (currently replace-only) | small | — |
| 15 | Move workflow to newer GitHub Actions versions if GitHub deprecates v4/v5 | maintenance | — |
