// Google sign-in for BLC LIFE using Google Identity Services (GIS) "token model", client-side only.
// * No client secret exists in this app. Only the public OAuth Web client ID is used.
// * The access token lives in memory only (never localStorage, never exported, never synced).
//   It expires after about 1 hour; tap "Sign in with Google" again (no re-consent once granted).
import { useSyncExternalStore } from 'react';
import { DRIVE_FULL_SCOPE, GOOGLE_CLIENT_ID, GOOGLE_SCOPES } from './config';
import { getIntegrations } from './integrations';

interface TokenResponse { access_token?: string; expires_in?: number; scope?: string; error?: string; error_description?: string }
interface TokenClient { requestAccessToken: (o?: { prompt?: string; scope?: string }) => void }
interface GisOauth2 {
  initTokenClient: (cfg: { client_id: string; scope: string; include_granted_scopes?: boolean; callback: (r: TokenResponse) => void; error_callback?: (e: { type: string; message?: string }) => void }) => TokenClient;
  revoke: (token: string, done?: () => void) => void;
}
declare global { interface Window { google?: { accounts?: { oauth2?: GisOauth2 } } } }

export interface GoogleState {
  status: 'signed-out' | 'loading' | 'signed-in' | 'error';
  token: string;
  expiresAt: number;
  scopes: string[];
  email: string;
  error: string;
}

let state: GoogleState = { status: 'signed-out', token: '', expiresAt: 0, scopes: [], email: '', error: '' };
const subs = new Set<() => void>();
function set(p: Partial<GoogleState>) { state = { ...state, ...p }; subs.forEach((f) => f()); }
export function googleState(): GoogleState { return state; }
export function useGoogle(): GoogleState {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => state);
}
export function setGoogleEmail(email: string) { set({ email }); }

export function clientId(): string {
  return (getIntegrations().clientId || GOOGLE_CLIENT_ID || '').trim();
}
export function clientIdSource(): 'built-in' | 'this device' | 'none' {
  if (getIntegrations().clientId.trim()) return 'this device';
  return GOOGLE_CLIENT_ID ? 'built-in' : 'none';
}
export function validToken(): string {
  return state.status === 'signed-in' && state.token && Date.now() < state.expiresAt - 60000 ? state.token : '';
}
export function hasScope(s: string): boolean { return state.scopes.includes(s); }

let gisPromise: Promise<GisOauth2> | null = null;
export function loadGis(): Promise<GisOauth2> {
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google.accounts.oauth2);
  if (gisPromise) return gisPromise;
  gisPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => (window.google?.accounts?.oauth2 ? resolve(window.google.accounts.oauth2) : reject(new Error('Google sign-in library loaded but is unavailable.')));
    s.onerror = () => { gisPromise = null; reject(new Error('Could not load Google sign-in (offline or blocked).')); };
    document.head.appendChild(s);
  });
  return gisPromise;
}

/** Opens Google's consent popup. Must be called from a tap (popup blockers). */
export async function signIn(extraScopes: string[] = []): Promise<void> {
  const id = clientId();
  if (!id) { set({ status: 'error', error: 'No Google OAuth client ID is configured yet (see Connections).' }); return; }
  set({ status: 'loading', error: '' });
  try {
    const oauth2 = await loadGis();
    await new Promise<void>((resolve) => {
      const client = oauth2.initTokenClient({
        client_id: id,
        scope: [...GOOGLE_SCOPES, ...extraScopes].join(' '),
        include_granted_scopes: true,
        callback: (r) => {
          if (r.error || !r.access_token) set({ status: 'error', error: r.error_description || r.error || 'Google did not return a token.' });
          else set({ status: 'signed-in', token: r.access_token, expiresAt: Date.now() + (r.expires_in || 3600) * 1000, scopes: (r.scope || '').split(' ').filter(Boolean), error: '' });
          resolve();
        },
        error_callback: (e) => {
          set({ status: state.token ? 'signed-in' : 'error', error: e.type === 'popup_closed' ? 'The Google window was closed before finishing.' : e.type === 'popup_failed_to_open' ? 'The Google window was blocked. Allow pop-ups for this site and try again.' : `Google sign-in error: ${e.message || e.type}` });
          resolve();
        },
      });
      client.requestAccessToken({ prompt: '' });
    });
  } catch (e) {
    set({ status: 'error', error: (e as Error).message });
  }
}
export const requestFullDrive = () => signIn([DRIVE_FULL_SCOPE]);

export function signOut(): void {
  const t = state.token;
  set({ status: 'signed-out', token: '', expiresAt: 0, scopes: [], email: '', error: '' });
  if (t && window.google?.accounts?.oauth2) window.google.accounts.oauth2.revoke(t);
}
