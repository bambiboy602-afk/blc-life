// BLC LIFE — Phase 2 integration configuration. Everything in this file is PUBLIC.
// Never put a client secret, API key, password or token here: this repository is public.

/**
 * Google OAuth 2.0 *Web* client ID (public by design; it identifies the app, it is not a secret).
 * Empty until BAMBI's Google Cloud project has an OAuth client. Until then, a client ID can be
 * pasted in MORE → Connections, where it is stored only on this device.
 */
export const GOOGLE_CLIENT_ID = '';

/** Scopes requested at Google sign-in. drive.file = files this app creates; drive.readonly = read the
 * Command Center folders; calendar.readonly = read upcoming events. No Gmail, no full Drive write. */
export const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/calendar.readonly',
];
/** Only requested if Google refuses to let drive.file create files inside the existing Command Center folders. */
export const DRIVE_FULL_SCOPE = 'https://www.googleapis.com/auth/drive';

/** B.A.M.B.I.'S LIFE COLLECTIVE — COMMAND CENTER (Google Drive). Folder IDs are not secrets; access needs BAMBI's sign-in. */
export const COMMAND_CENTER = {
  root: { id: '1pLZ3h4RjTU8MpDLAQC_smo3jSqjYxi9_', name: "B.A.M.B.I.'S LIFE COLLECTIVE — COMMAND CENTER" },
  s00: { id: '1vIoH7sbx6ugb0vqT5bB368aq60fPSE4X', name: '00 — MASTER MISSION AND CURRENT STATUS' },
  s01: { id: '1zqHvKpfcpoTNspfbW3zZONcRe66LnXxW', name: '01 — BAMBI LIFE TIMELINE' },
  s02: { id: '1vOGKRkznsPTIRBwwKDws7cfidmAZ0eAv', name: '02 — ACTIVE MISSIONS AND TASKS' },
  s03: { id: '1IV612wK-zkLOKUPVKG6ntImvHV-NhBsr', name: '03 — AI CONTRIBUTION LEDGER' },
  s04: { id: '1z2Bz9B6qu57g9MsM5gEzaFvGvp2ypqXe', name: '04 — RESEARCH AND VERIFIED RESOURCES' },
  s05: { id: '1tOwWizP8BuSQQIeuVZjr1WKEN1sB1SN1', name: '05 — TOM KNOWLEDGE DEVELOPMENT' },
} as const;
export type SectionKey = 's00' | 's01' | 's02' | 's03' | 's04' | 's05';

/** Default Gemini model (free tier per ai.google.dev pricing, Dec 2026). Editable in Connections. */
export const GEMINI_DEFAULT_MODEL = 'gemini-helium';
