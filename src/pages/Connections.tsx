import { useEffect, useState } from 'react';
import { useStore } from '../lib/store';
import { COMMAND_CENTER, DRIVE_FULL_SCOPE, GOOGLE_SCOPES } from '../lib/config';
import { clientId, clientIdSource, requestFullDrive, setGoogleEmail, signIn, signOut, useGoogle, validToken } from '../lib/google';
import { getGeminiKey, getIntegrations, setGeminiKey, setIntegrations } from '../lib/integrations';
import { aboutUser, listAppFiles, readFileText } from '../lib/drive';
import { ALL_DATA_NAME, SYNC_PARTS, buildExports, looksLikeFolderPermission, syncToDrive, type SyncItem, type SyncPart } from '../lib/exports';
import { geminiListModels } from '../lib/gemini';
import { Badge, ConfirmDialog, fmtDateTime } from '../lib/ui';

const SCOPE_LABEL: Record<string, string> = {
  'https://www.googleapis.com/auth/drive.file': 'Drive: files this app creates',
  'https://www.googleapis.com/auth/drive.readonly': 'Drive: read (to find Command Center exports)',
  'https://www.googleapis.com/auth/calendar.readonly': 'Calendar: read-only',
  [DRIVE_FULL_SCOPE]: 'Drive: full access (only if requested for folder writes)',
};

export default function Connections() {
  const { data, importJson, log, add } = useStore();
  const g = useGoogle();
  const [integ, setInteg] = useState(getIntegrations);
  const [cid, setCid] = useState(integ.clientId);
  const [parts, setParts] = useState<SyncPart[]>(SYNC_PARTS.map((p) => p.key));
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState('');
  const [results, setResults] = useState<SyncItem[] | null>(null);
  const [msg, setMsg] = useState('');
  const [pendingImport, setPendingImport] = useState<{ text: string; when: string } | null>(null);
  const [gKey, setGKey] = useState('');
  const [hasKey, setHasKey] = useState(Boolean(getGeminiKey()));
  const [model, setModel] = useState(integ.geminiModel);
  const [gMsg, setGMsg] = useState('');
  const token = validToken();
  const configured = Boolean(clientId());

  useEffect(() => {
    if (token && !g.email) aboutUser({ token }).then((u) => setGoogleEmail(u.emailAddress)).catch(() => {});
  }, [token, g.email]);

  const runSync = async () => {
    if (!token) return;
    setBusy('sync');
    setResults(null);
    setMsg('');
    const files = buildExports(data, parts);
    const res = await syncToDrive({ token }, files, undefined, (d, t) => setBusy(`sync ${d}/${t}`));
    setResults(res);
    const ok = res.filter((r) => r.ok).length;
    const summary = `${ok}/${res.length} files written to the Command Center (${res.filter((r) => r.action === 'created').length} new, ${res.filter((r) => r.action === 'updated').length} updated)`;
    if (ok) {
      setInteg(setIntegrations({ lastSync: new Date().toISOString(), lastSyncSummary: summary }));
      log(`Synced to Command Center: ${summary}`);
      add('ledger', { date: new Date().toISOString().slice(0, 10), participant: 'BAMBI', missionId: '', action: 'Synced BLC LIFE exports to Google Drive Command Center', result: summary, evidence: 'Drive file IDs: ' + res.filter((r) => r.ok).map((r) => r.id).join(', '), status: 'Executed' } as never);
    }
    setMsg(ok === res.length ? `Done: ${summary}.` : `Finished with problems: ${summary}.`);
    setBusy('');
  };

  const findImport = async () => {
    if (!token) return;
    setBusy('import');
    setMsg('');
    try {
      const files = await listAppFiles({ token }, COMMAND_CENTER.s00.id);
      const f = files.find((x) => x.name === ALL_DATA_NAME);
      if (!f) setMsg(`No "${ALL_DATA_NAME}" written by this app was found in “${COMMAND_CENTER.s00.name}”. Sync first (with "All data" ticked).`);
      else setPendingImport({ text: await readFileText({ token }, f.id), when: f.modifiedTime || '' });
    } catch (e) {
      setMsg('Import check failed: ' + (e as Error).message);
    }
    setBusy('');
  };

  return (
    <section>
      <header className="page-head"><h1>Connections & sync</h1></header>
      <p className="sub">Phase 2 — Collective integration. Only free, official Google APIs. Nothing connects until you sign in or add a key; you can disconnect at any time.</p>
      {msg && <p className="notice" role="status" data-testid="conn-msg">{msg}</p>}

      <div className="card" data-testid="google-card">
        <div className="row between"><h2>Google account</h2>{token ? <Badge tone="good">Signed in</Badge> : <Badge tone="muted">Not signed in</Badge>}</div>
        {!configured ? (
          <div className="notice" data-testid="no-client-id">
            <b>Google sign-in is not set up yet.</b> BLC LIFE needs a free Google OAuth “Web application” client ID (public, not a secret) from BAMBI’s Google Cloud project, with
            {' '}<span className="mono">https://bambiboy602-afk.github.io</span> as an authorized JavaScript origin. Once it exists it will be built in; you can also paste it below (stored on this device only).
          </div>
        ) : (
          <p className="tiny">OAuth client ID: <span className="mono">{clientId().slice(0, 14)}…</span> ({clientIdSource()})</p>
        )}
        {token ? (
          <>
            <p>Signed in{g.email ? <> as <b data-testid="google-email">{g.email}</b></> : ''}. Access lasts about an hour, then tap Sign in again.</p>
            <ul className="plain small">{g.scopes.filter((s) => SCOPE_LABEL[s]).map((s) => <li key={s}>✓ {SCOPE_LABEL[s]}</li>)}</ul>
            <button className="btn" onClick={signOut}>Sign out & revoke</button>
          </>
        ) : (
          <>
            <p className="meta">Asks Google for: {GOOGLE_SCOPES.map((s) => SCOPE_LABEL[s]).join(' · ')}. No Gmail. The sign-in token stays in memory only.</p>
            <button className="btn primary" data-testid="google-signin" disabled={!configured || g.status === 'loading'} onClick={() => signIn()}>{g.status === 'loading' ? 'Waiting for Google…' : 'Sign in with Google'}</button>
          </>
        )}
        {g.error && <p className="error" role="alert" data-testid="google-error">{g.error}</p>}
        <details>
          <summary>OAuth client ID on this device</summary>
          <div className="row wrap">
            <input value={cid} onChange={(e) => setCid(e.target.value.trim())} placeholder="…apps.googleusercontent.com" aria-label="OAuth client ID" style={{ flex: 1, minWidth: 0 }} />
            <button className="btn sm" data-testid="save-client-id" onClick={() => { setInteg(setIntegrations({ clientId: cid })); setMsg(cid ? 'Client ID saved on this device.' : 'Client ID cleared.'); }}>Save</button>
          </div>
          <p className="tiny">Only a client ID ending in .apps.googleusercontent.com. Never paste a client secret anywhere in this app.</p>
        </details>
      </div>

      <div className="card" data-testid="sync-card">
        <h2>Sync to Command Center</h2>
        <p className="meta">Writes readable (.md) and data (.json) exports as <b>new app-owned files</b> into the section folders of “{COMMAND_CENTER.root.name}”. It never edits your existing Docs there (00–05 starter Docs, the Contribution Ledger Doc). Re-syncing replaces only the files this app wrote. Photos, audio and documents are never uploaded.</p>
        <fieldset className="field"><legend>What to copy</legend>
          {SYNC_PARTS.map((p) => (
            <label key={p.key} className="check-row">
              <input type="checkbox" checked={parts.includes(p.key)} onChange={(e) => setParts((s) => (e.target.checked ? [...s, p.key] : s.filter((x) => x !== p.key)))} />
              <span>{p.label} <small>→ {COMMAND_CENTER[p.section].name.slice(0, 2)}{p.personal ? ' · personal' : ''}</small></span>
            </label>
          ))}
        </fieldset>
        <label className="check-row consent"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} data-testid="sync-consent" /><span>I understand these records will be copied to my Google Drive, where Gemini and Hark can read them.</span></label>
        <div className="row wrap">
          <button className="btn primary" data-testid="sync-btn" disabled={!token || !consent || !parts.length || Boolean(busy)} onClick={runSync}>{busy.startsWith('sync') ? `Syncing… ${busy.slice(5)}` : 'Sync to Command Center'}</button>
          <button className="btn" data-testid="import-drive-btn" disabled={!token || Boolean(busy)} onClick={findImport}>{busy === 'import' ? 'Checking…' : 'Import from Command Center'}</button>
        </div>
        {!token && <p className="tiny">Sign in with Google above to enable.</p>}
        {integ.lastSync && <p className="tiny">Last sync: {fmtDateTime(integ.lastSync)} — {integ.lastSyncSummary}</p>}
        {results && (
          <ul className="plain small" data-testid="sync-results">
            {results.map((r) => (
              <li key={r.section + r.name} className={r.ok ? '' : 'error'}>
                {r.ok ? '✓' : '✗'} {r.folderName.slice(0, 2)} / {r.link ? <a href={r.link} target="_blank" rel="noreferrer">{r.name}</a> : r.name} {r.ok ? `(${r.action})` : `— ${r.error}`}
              </li>
            ))}
          </ul>
        )}
        {results && looksLikeFolderPermission(results) && (
          <div className="notice">
            Google refused to write into the existing Command Center folders with the limited “files this app creates” permission. You can grant BLC LIFE full Drive access (it still only creates its own files and never edits your Docs), then sync again.
            <div><button className="btn sm" onClick={() => requestFullDrive()}>Grant full Drive access</button></div>
          </div>
        )}
      </div>

      <div className="card">
        <h2>Google Calendar</h2>
        <p className="meta">{token ? 'Upcoming events (next 14 days) show on HOME. Read-only; events are not saved or exported.' : 'After you sign in, your upcoming events (read-only) show on HOME.'}</p>
      </div>

      <div className="card" data-testid="gemini-card">
        <div className="row between"><h2>Gemini (optional, your own key)</h2>{hasKey ? <Badge tone="good">Key saved on this device</Badge> : <Badge tone="muted">Manual handoff</Badge>}</div>
        <p className="meta">Get a free key at aistudio.google.com/apikey (BAMBI creates it; Hark does not). With a key, TALK shows “Ask Gemini (API)”. Without one, Gemini stays a manual copy/paste handoff.</p>
        <div className="notice"><b>Warning:</b> the key is stored only in this browser (not encrypted, never exported or synced, never in the code). Anyone with this unlocked phone could use it. On Google’s free tier, what you send may be used to improve Google products and read by human reviewers — don’t send sensitive details. Delete the key here at any time, or revoke it in AI Studio.</div>
        {!hasKey ? (
          <div className="row wrap">
            <input type="password" autoComplete="off" value={gKey} onChange={(e) => setGKey(e.target.value.trim())} placeholder="Paste Gemini API key" aria-label="Gemini API key" style={{ flex: 1, minWidth: 0 }} />
            <button className="btn" data-testid="save-gemini-key" disabled={!gKey} onClick={() => { setGeminiKey(gKey); setGKey(''); setHasKey(true); setGMsg('Key saved on this device.'); }}>Save key</button>
          </div>
        ) : (
          <div className="row wrap">
            <button className="btn sm" data-testid="test-gemini" onClick={async () => {
              setGMsg('Testing…');
              try { const ms = await geminiListModels(getGeminiKey()); setGMsg(`Key works. ${ms.length} models available${ms.includes(model) ? `, including ${model}` : ms.length ? ` — "${model}" not listed; try ${ms.find((m) => /flash|helium/.test(m)) || ms[0]}` : ''}.`); }
              catch (e) { setGMsg((e as Error).message); }
            }}>Test key</button>
            <button className="btn sm danger" data-testid="delete-gemini-key" onClick={() => { setGeminiKey(''); setHasKey(false); setGMsg('Key deleted from this device.'); }}>Delete key</button>
          </div>
        )}
        <label className="field"><span>Model</span>
          <div className="row"><input value={model} onChange={(e) => setModel(e.target.value.trim())} aria-label="Gemini model" style={{ flex: 1, minWidth: 0 }} />
            <button className="btn sm" onClick={() => { setInteg(setIntegrations({ geminiModel: model })); setGMsg('Model saved.'); }}>Save</button></div>
        </label>
        {gMsg && <p className="meta" role="status" data-testid="gemini-msg">{gMsg}</p>}
      </div>

      <div className="card">
        <h2>ChatGPT</h2>
        <p className="meta"><Badge tone="muted">Manual handoff</Badge> Not connected: OpenAI’s API is paid, so it is not used. In TALK, create a handoff to ChatGPT, tap <b>Copy handoff</b> and paste it into ChatGPT — or <b>Save to Command Center</b> so it is in Drive folder 02.</p>
      </div>
      <div className="card">
        <h2>Hark</h2>
        <p className="meta"><Badge tone="muted">Drive handoff</Badge> Hark has no public API. In TALK, <b>Save to Command Center</b> writes the handoff to Drive folder “02 — ACTIVE MISSIONS AND TASKS” as <span className="mono">HARK-HANDOFF-H-xxxx — title.md</span>. Then ask Hark in chat to “check the Command Center for handoffs”; Hark reads them with its own Drive access.</p>
      </div>
      <div className="card">
        <h2>Gmail and GitHub</h2>
        <p className="meta"><Badge tone="muted">Not in the app</Badge> Gmail reading needs “restricted” scopes that require Google’s security verification, so it is left out. GitHub is where the code lives; the app does not call it.</p>
      </div>

      {pendingImport && (
        <ConfirmDialog
          title="Replace data with the Command Center copy?"
          message={`Everything on this device will be replaced by the copy saved in Drive${pendingImport.when ? ` (${fmtDateTime(pendingImport.when)})` : ''}. Photos and files on this phone are kept. Export a backup first if unsure.`}
          confirmLabel="Replace with Drive copy"
          onCancel={() => setPendingImport(null)}
          onConfirm={async () => {
            const t = pendingImport.text;
            setPendingImport(null);
            try {
              const { counts } = await importJson(t, { keepFiles: true, source: 'Data imported from Command Center (Google Drive)' });
              setMsg('Imported from Command Center: ' + Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', ') + '.');
            } catch (e) {
              setMsg('Import failed: ' + (e as Error).message + ' Nothing was changed.');
            }
          }}
        />
      )}
    </section>
  );
}
