# Integration status

As of Phase 1 (December 29, 2026). **No external integration is implemented.** Nothing in the app claims otherwise.

| Integration | Status | What works instead |
|---|---|---|
| Gemini | **Not implemented** | TALK → Create handoff → Copy → paste into Gemini yourself → paste reply back ("Paste reply from Gemini") |
| ChatGPT | **Not implemented** | Same manual handoff |
| Hark | **Not implemented** | Same manual handoff (send the handoff text to Hark in chat) |
| Google Drive / NotebookLM vault | **Not implemented** | Knowledge Bank / Tom export to .md or .json, upload to Drive yourself |
| Google Calendar | **Not implemented** | Appointments & reminders entered on Home |
| Gmail | **Not implemented** | Capture an email's content as a record or attach a saved copy |
| GitHub (from inside the app) | **Not implemented** | Source code is on GitHub; the app itself does not call GitHub |
| Android notifications, calendar, contacts, SMS, location | **Not implemented / not accessed** | — |
| Camera / microphone | Only through the browser file picker when the user taps a photo/audio button | — |

Phase 2 rule: use only official authentication and APIs, keep credentials out of the code (no keys in this public repo), explain any cost before enabling paid features, and keep the manual handoff as fallback.
