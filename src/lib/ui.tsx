import { useEffect, useState, type ReactNode } from 'react';
import type { AttachmentRef } from './types';
import { getFile, saveFile } from './attachments';

// ---------- formatting ----------
export function fmtDate(s: string): string {
  if (!s) return '';
  const d = s.length === 10 ? new Date(s + 'T00:00') : new Date(s);
  if (isNaN(d.getTime())) return s;
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}
export function fmtDateTime(s: string): string {
  if (!s) return '';
  const d = new Date(s);
  if (isNaN(d.getTime())) return s;
  return d.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}
export function todayLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function nowLocal(): string {
  const d = new Date();
  return `${todayLocal()}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function download(filename: string, text: string, type = 'application/json') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

// ---------- small components ----------
export function DemoBadge({ show }: { show?: boolean }) {
  return show ? <span className="badge demo" title="Demonstration data — not real">DEMO</span> : null;
}

const STATUS_TONE: Record<string, string> = {
  Blocked: 'bad', Cancelled: 'muted', Completed: 'good', Verified: 'good', 'Independently verified': 'good', 'In progress': 'info', Waiting: 'warn',
  Proposed: 'muted', Prepared: 'warn', Executed: 'info', 'Reported successful': 'info', Unverified: 'muted', 'Pending verification': 'warn', Disputed: 'bad',
  Critical: 'bad', High: 'warn', Medium: 'info', Low: 'muted', 'Result returned': 'good', Closed: 'muted', Draft: 'muted',
  'Directly reported': 'info', 'Uploaded evidence': 'info', 'AI interpretation': 'warn', 'Verified outcome': 'good', Passed: 'good', 'Needs changes': 'warn', 'Not suitable': 'bad',
};
export function Badge({ children, tone }: { children: ReactNode; tone?: string }) {
  const t = tone || (typeof children === 'string' ? STATUS_TONE[children] : '') || 'muted';
  return <span className={`badge ${t}`}>{children}</span>;
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal">
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="btn ghost" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, message, confirmLabel = 'Delete', requireText, onConfirm, onCancel }: {
  title: string; message: string; confirmLabel?: string; requireText?: string; onConfirm: () => void; onCancel: () => void;
}) {
  const [typed, setTyped] = useState('');
  const ok = !requireText || typed.trim() === requireText;
  return (
    <div className="modal-backdrop" role="alertdialog" aria-modal="true" aria-label={title}>
      <div className="modal small">
        <h2>{title}</h2>
        <p>{message}</p>
        {requireText && (
          <label className="field">
            <span>Type {requireText} to confirm</span>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} aria-label={`Type ${requireText} to confirm`} />
          </label>
        )}
        <div className="row end">
          <button className="btn" onClick={onCancel}>Cancel</button>
          <button className="btn danger" disabled={!ok} onClick={onConfirm} data-testid="confirm-yes">{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}

// ---------- generic form ----------
export type FieldSpec =
  | { key: string; label: string; type: 'text' | 'textarea' | 'date' | 'datetime-local'; hint?: string; required?: boolean; rows?: number }
  | { key: string; label: string; type: 'select'; options: readonly string[]; labels?: Record<string, string>; hint?: string; required?: boolean; allowEmpty?: boolean }
  | { key: string; label: string; type: 'checkbox'; hint?: string }
  | { key: string; label: string; type: 'multi'; options: readonly string[]; hint?: string };

export function FormFields({ fields, value, onChange }: { fields: FieldSpec[]; value: Record<string, unknown>; onChange: (k: string, v: unknown) => void }) {
  return (
    <>
      {fields.map((f) => {
        const v = value[f.key];
        const id = 'f-' + f.key;
        if (f.type === 'checkbox')
          return (
            <label key={f.key} className="check">
              <input id={id} type="checkbox" checked={Boolean(v)} onChange={(e) => onChange(f.key, e.target.checked)} />
              <span>{f.label}</span>
              {f.hint && <small>{f.hint}</small>}
            </label>
          );
        if (f.type === 'multi') {
          const arr = (v as string[]) || [];
          return (
            <fieldset key={f.key} className="field">
              <legend>{f.label}</legend>
              <div className="chips">
                {f.options.map((o) => (
                  <button type="button" key={o} className={`chip ${arr.includes(o) ? 'on' : ''}`} aria-pressed={arr.includes(o)}
                    onClick={() => onChange(f.key, arr.includes(o) ? arr.filter((x) => x !== o) : [...arr, o])}>{o}</button>
                ))}
              </div>
              {f.hint && <small>{f.hint}</small>}
            </fieldset>
          );
        }
        return (
          <label key={f.key} className="field" htmlFor={id}>
            <span>{f.label}{'required' in f && f.required ? ' *' : ''}</span>
            {f.type === 'textarea' ? (
              <textarea id={id} name={f.key} rows={f.rows || 3} value={(v as string) || ''} onChange={(e) => onChange(f.key, e.target.value)} />
            ) : f.type === 'select' ? (
              <select id={id} name={f.key} value={(v as string) || ''} onChange={(e) => onChange(f.key, e.target.value)}>
                {(f.allowEmpty ?? false) && <option value="">—</option>}
                {f.options.map((o) => <option key={o} value={o}>{f.labels?.[o] ?? o}</option>)}
              </select>
            ) : (
              <input id={id} name={f.key} type={f.type} value={(v as string) || ''} onChange={(e) => onChange(f.key, e.target.value)} />
            )}
            {f.hint && <small>{f.hint}</small>}
          </label>
        );
      })}
    </>
  );
}

export function missingRequired(fields: FieldSpec[], value: Record<string, unknown>): string[] {
  return fields.filter((f) => 'required' in f && f.required && !String(value[f.key] ?? '').trim()).map((f) => f.label);
}

// ---------- attachments ----------
export function AttachmentPicker({ value, onChange, accept, label = 'Add files', capture }: {
  value: AttachmentRef[]; onChange: (v: AttachmentRef[]) => void; accept?: string; label?: string; capture?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="field">
      <span>Supporting evidence / attachments</span>
      <label className="btn file-btn">
        {busy ? 'Saving…' : label}
        <input type="file" multiple accept={accept} {...(capture ? { capture: 'environment' } : {})} hidden data-testid="file-input"
          onChange={async (e) => {
            const files = Array.from(e.target.files || []);
            if (!files.length) return;
            setBusy(true);
            const refs: AttachmentRef[] = [];
            for (const f of files) refs.push(await saveFile(f));
            onChange([...value, ...refs]);
            setBusy(false);
            e.target.value = '';
          }} />
      </label>
      <small>Files stay on this device (IndexedDB). Nothing is uploaded.</small>
      {value.length > 0 && <AttachmentList items={value} onRemove={(id) => onChange(value.filter((a) => a.id !== id))} />}
    </div>
  );
}

export function AttachmentList({ items, onRemove }: { items: AttachmentRef[]; onRemove?: (id: string) => void }) {
  return (
    <ul className="atts">
      {items.map((a) => <AttachmentItem key={a.id} a={a} onRemove={onRemove} />)}
    </ul>
  );
}

function AttachmentItem({ a, onRemove }: { a: AttachmentRef; onRemove?: (id: string) => void }) {
  const [url, setUrl] = useState('');
  const [play, setPlay] = useState(false);
  useEffect(() => {
    let u = '';
    getFile(a.id).then((b) => {
      if (b) {
        u = URL.createObjectURL(b);
        setUrl(u);
      }
    }).catch(() => {});
    // Revoke later so a media element that is still loading doesn't hit a revoked URL.
    return () => { if (u) { const x = u; setTimeout(() => URL.revokeObjectURL(x), 30000); } };
  }, [a.id]);
  return (
    <li>
      {a.type.startsWith('image/') && url ? <img src={url} alt={a.name} /> : a.type.startsWith('audio/') && url ? (play ? <audio controls autoPlay src={url} /> : <button type="button" className="btn sm" onClick={() => setPlay(true)} aria-label={`Play ${a.name}`}>Play audio</button>) : <span className="file-ico">FILE</span>}
      <span className="att-name">{url ? <a href={url} download={a.name} target="_blank" rel="noreferrer">{a.name}</a> : a.name} <small>({Math.max(1, Math.round(a.size / 1024))} KB)</small></span>
      {onRemove && <button type="button" className="btn ghost sm" onClick={() => onRemove(a.id)} aria-label={`Remove ${a.name}`}>Remove</button>}
    </li>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <input className="search" type="search" placeholder={placeholder || 'Search'} value={value} onChange={(e) => onChange(e.target.value)} aria-label={placeholder || 'Search'} />;
}

export function matches(q: string, ...parts: unknown[]): boolean {
  if (!q.trim()) return true;
  const hay = parts.map((p) => (Array.isArray(p) ? p.join(' ') : String(p ?? ''))).join(' ').toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
}
