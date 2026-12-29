// Device-only integration settings. Stored separately from BLC LIFE data so they are NEVER included in
// "Export all data", in Drive sync, or in imports. The Gemini key is kept in its own key.
import { GEMINI_DEFAULT_MODEL } from './config';

export const INTEGRATIONS_KEY = 'blc-life-integrations-v1';
export const GEMINI_KEY_KEY = 'blc-life-gemini-key';

export interface Integrations {
  clientId: string; // optional override of the built-in public OAuth client ID
  geminiModel: string;
  lastSync: string; // ISO time of last successful Command Center sync
  lastSyncSummary: string;
}

export function getIntegrations(): Integrations {
  const base: Integrations = { clientId: '', geminiModel: GEMINI_DEFAULT_MODEL, lastSync: '', lastSyncSummary: '' };
  try { return { ...base, ...(JSON.parse(localStorage.getItem(INTEGRATIONS_KEY) || '{}') as Partial<Integrations>) }; } catch { return base; }
}
export function setIntegrations(p: Partial<Integrations>): Integrations {
  const n = { ...getIntegrations(), ...p };
  localStorage.setItem(INTEGRATIONS_KEY, JSON.stringify(n));
  return n;
}
export function getGeminiKey(): string { return localStorage.getItem(GEMINI_KEY_KEY) || ''; }
export function setGeminiKey(k: string): void { if (k) localStorage.setItem(GEMINI_KEY_KEY, k); else localStorage.removeItem(GEMINI_KEY_KEY); }
export function clearIntegrations(): void { localStorage.removeItem(INTEGRATIONS_KEY); localStorage.removeItem(GEMINI_KEY_KEY); }
