# Outstanding work register

| # | Item | Phase | Notes |
|---|---|---|---|
| 1 | **Test on BAMBI's Android phone**: install via Chrome "Add to Home screen", take a photo capture, record audio, export a backup, re-import | 1 (verification) | Only headless-browser testing done so far |
| 2 | Real first records: BAMBI enters real missions/timeline (app starts empty; no real data was invented) | 1 | — |
| 3 | Gemini / ChatGPT / Hark direct integration (or a shared handoff file) | 2 | Investigate official APIs; costs must be approved first |
| 4 | Google Drive sync/export to the BLC COMMAND CENTER folder (read-only first, no overwrites) | 2 | OAuth; Drive stays source of truth |
| 5 | Google Calendar read of appointments | 2 | OAuth |
| 6 | Gmail (only where authorized) | 2 | — |
| 7 | Multi-device sync / encrypted backup | 2 | Needs a backend or Drive; privacy review |
| 8 | Voice transcription | 3 | Web Speech API support on Android Chrome varies |
| 9 | Reminder notifications | 3 | Web Push or packaged app |
| 10 | Android packaging (Trusted Web Activity / Play Store) | 3 | Optional; PWA works now |
| 11 | Data encryption at rest (passphrase-derived key) | 3 | PIN today is a privacy screen only |
| 12 | Automatic categorization, mission suggestions, progress analysis | 4 | Must label AI output as AI interpretation and require approval |
| 13 | Clean up orphaned attachment blobs | small | See KNOWN_LIMITATIONS #9 |
| 14 | Import "merge" mode (currently replace-only) | small | — |
| 15 | Move workflow to newer GitHub Actions versions if GitHub deprecates v4/v5 | maintenance | — |
