import { useEffect, useState } from 'react';
import { demoCount, useStore } from '../lib/store';
import { ConfirmDialog, download, todayLocal } from '../lib/ui';

export async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('blc-life:' + s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export default function Settings() {
  const { data, setSettings, exportJson, importJson, loadDemo, removeDemo, deleteAll } = useStore();
  const [msg, setMsg] = useState('');
  const [pendingImport, setPendingImport] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pin, setPin] = useState('');
  const [usage, setUsage] = useState('');
  const nDemo = demoCount(data);

  useEffect(() => {
    navigator.storage?.estimate?.().then((e) => {
      if (e.usage != null) setUsage(`${(e.usage / 1024 / 1024).toFixed(2)} MB used${e.quota ? ` of about ${Math.round(e.quota / 1024 / 1024)} MB available` : ''}`);
    }).catch(() => {});
  }, [data]);

  return (
    <section>
      <header className="page-head"><h1>Settings</h1></header>
      {msg && <p className="notice" role="status" data-testid="settings-msg">{msg}</p>}

      <div className="card">
        <h2>Appearance</h2>
        <label className="field"><span>Theme</span>
          <select value={data.settings.theme} onChange={(e) => setSettings({ theme: e.target.value as 'system' | 'dark' | 'light' })} aria-label="Theme">
            <option value="system">Match phone</option><option value="dark">Dark</option><option value="light">Light</option>
          </select>
        </label>
      </div>

      <div className="card">
        <h2>Backup: export & import</h2>
        <p className="meta">Export saves everything (including attached photos and files) into one JSON file you keep. Import replaces what is on this device with a backup file.</p>
        <div className="row wrap">
          <button className="btn primary" data-testid="export-btn" onClick={async () => {
            const json = await exportJson();
            download(`blc-life-backup-${todayLocal()}.json`, json);
            setMsg('Backup file created. Keep it somewhere safe — it contains your personal records.');
          }}>Export all data (.json)</button>
          <label className="btn">Import backup…
            <input type="file" accept="application/json,.json" hidden data-testid="import-input" onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) setPendingImport(await f.text());
            }} />
          </label>
        </div>
        {usage && <p className="tiny">Storage on this device: {usage}</p>}
      </div>

      <div className="card">
        <h2>DEMO data</h2>
        <p className="meta">DEMO records are fictional examples with a DEMO badge. Removing them never touches your real records.</p>
        <div className="row wrap">
          <button className="btn" onClick={() => { loadDemo(); setMsg('DEMO data loaded.'); }}>{nDemo ? 'Reload DEMO data' : 'Load DEMO data'}</button>
          <button className="btn" disabled={!nDemo} data-testid="remove-demo" onClick={() => { removeDemo(); setMsg('All DEMO data removed.'); }}>Remove all DEMO data ({nDemo})</button>
        </div>
      </div>

      <div className="card">
        <h2>Privacy lock (optional)</h2>
        <p className="meta">A PIN screen when the app opens. It hides the screen from casual viewing; it does <b>not</b> encrypt your data. Anyone with access to this browser’s storage could still read it.</p>
        {data.settings.pinHash ? (
          <button className="btn" onClick={() => { setSettings({ pinHash: '' }); setMsg('PIN removed.'); }}>Remove PIN</button>
        ) : (
          <div className="row wrap">
            <input type="password" inputMode="numeric" placeholder="4–8 digit PIN" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))} aria-label="New PIN" />
            <button className="btn" disabled={pin.length < 4} onClick={async () => { setSettings({ pinHash: await sha256(pin) }); setPin(''); setMsg('PIN set. It will be asked for next time the app opens.'); }}>Set PIN</button>
          </div>
        )}
      </div>

      <div className="card danger-zone">
        <h2>Delete everything</h2>
        <p className="meta">Permanently deletes all records and attachments from this device. Export a backup first if you might need them.</p>
        <button className="btn danger" onClick={() => setConfirmDelete(true)}>Delete all data…</button>
      </div>

      <div className="card">
        <h2>About & privacy</h2>
        <ul className="plain small">
          <li>BLC LIFE Phase 2 · local-first. Data is stored in this browser on this device (localStorage + IndexedDB).</li>
          <li>No servers, no tracking, no API keys in the code. Nothing is sent anywhere unless you sign in with Google and tap Sync / Save to Command Center, or add your own Gemini key and tap Ask Gemini (MORE → Connections).</li>
          <li>No access to SMS, contacts, location, microphone or camera unless you choose a file or take a photo/recording through the file picker.</li>
          <li>ChatGPT and Hark have no in-app connection (manual or Drive handoffs). Gmail and GitHub are not used by the app. See MORE → Connections.</li>
          <li>“Export all data” never includes your Gemini key or Google sign-in. “Delete all data” also removes them.</li>
          <li>Clearing this browser’s site data deletes your records. Export backups regularly.</li>
        </ul>
      </div>

      {pendingImport !== null && (
        <ConfirmDialog
          title="Replace data with this backup?"
          message="Everything currently on this device will be replaced by the backup file's contents. Export first if you want to keep the current data."
          confirmLabel="Replace with backup"
          onCancel={() => setPendingImport(null)}
          onConfirm={async () => {
            const text = pendingImport;
            setPendingImport(null);
            try {
              const { counts } = await importJson(text);
              setMsg('Import complete: ' + Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', ') + '.');
            } catch (err) {
              setMsg('Import failed: ' + (err as Error).message + ' Nothing was changed.');
            }
          }}
        />
      )}
      {confirmDelete && (
        <ConfirmDialog
          title="Delete all data?"
          message="This permanently deletes every record, attachment and setting on this device."
          confirmLabel="Delete everything"
          requireText="DELETE"
          onCancel={() => setConfirmDelete(false)}
          onConfirm={async () => { setConfirmDelete(false); await deleteAll(); setMsg('All data deleted from this device.'); }}
        />
      )}
    </section>
  );
}
