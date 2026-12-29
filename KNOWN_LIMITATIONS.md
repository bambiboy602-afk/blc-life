# Known limitations — Phase 1

1. **One device, one browser.** Data is stored only in the browser where it was entered. There is no sync between phone and computer. Move data by Export → Import.
2. **Data can be lost** if Chrome's site data is cleared, the app is uninstalled together with its storage, or the phone is reset. Android may also evict storage under very low disk space. Export backups regularly.
3. **Storage size.** Records live in `localStorage` (~5 MB in Chrome). Attachments use IndexedDB (much larger), but a very large export (many photos) can be slow to create on a phone. If saving fails, a red banner appears.
4. **Not encrypted.** The optional PIN is a privacy screen only; data on the device is not encrypted.
5. **AI participants are not connected.** Gemini, ChatGPT and Hark cannot read or write BLC LIFE. Handoffs are copy/paste. See INTEGRATION_STATUS.md.
6. **No voice transcription.** Voice captures are audio files (Android's recorder opens from the file picker). Nothing is transcribed.
7. **No notifications.** Reminders and appointments show on Home only; the phone is not alerted.
8. **"Needs attention" is rule-based**, not intelligent: deadlines, blocked status, dependencies, approvals, waiting handoffs, overdue reminders, pending verification.
9. **Orphaned attachment files**: if you attach a file and then cancel the form, or remove an attachment from a record, the file blob stays in IndexedDB until "Delete all data". Removing a whole record does delete its files.
10. **Import replaces** everything; there is no merge.
11. **Times** are the phone's local time. No timezone handling beyond that.
12. **Activity log** keeps the most recent 200 events.
13. **Not tested on a physical Android phone** yet — tested in headless Chromium with Android-sized mobile viewports (360×740, 412×915). "Add to Home screen" install was not performed on a real device.
14. **Google Drive / NotebookLM vault** remains the source of truth; BLC LIFE does not read or write it.
