import { useEffect, useState } from 'react';
import { useGoogle, validToken, hasScope } from '../lib/google';
import { upcomingEvents, type CalEvent } from '../lib/calendar';
import { demoCount, useStore } from '../lib/store';
import { CLOSED_MISSION, REMINDER_KINDS, type Reminder } from '../lib/types';
import { Badge, DemoBadge, Empty, fmtDate, fmtDateTime, nowLocal, todayLocal, type FieldSpec } from '../lib/ui';
import { RecordEditor } from '../lib/editor';
import { attention, isOpen } from '../lib/helpers';

const R_FIELDS: FieldSpec[] = [
  { key: 'title', label: 'Title', type: 'text', required: true },
  { key: 'kind', label: 'Type', type: 'select', options: REMINDER_KINDS },
  { key: 'when', label: 'Date and time', type: 'datetime-local', required: true },
  { key: 'notes', label: 'Notes', type: 'textarea' },
  { key: 'done', label: 'Done', type: 'checkbox' },
];

export default function Home({ go }: { go: (r: string) => void }) {
  const { data, add, update, remove, loadDemo, removeDemo } = useStore();
  const [editing, setEditing] = useState<Reminder | 'new' | null>(null);
  const today = todayLocal();
  const att = attention(data);
  const open = data.missions.filter(isOpen);
  const nDemo = demoCount(data);
  const isEmpty = (['captures', 'timeline', 'missions', 'ledger', 'knowledge', 'messages', 'handoffs', 'reminders', 'tom'] as const).every((k) => data[k].length === 0);

  const in14 = new Date();
  in14.setDate(in14.getDate() + 14);
  const upcoming = data.reminders
    .filter((r) => !r.done && r.kind !== 'Reminder' && r.when.slice(0, 10) >= today && new Date(r.when) <= in14)
    .sort((a, b) => a.when.localeCompare(b.when));
  const reminders = data.reminders.filter((r) => !r.done && r.kind === 'Reminder').sort((a, b) => a.when.localeCompare(b.when));
  const todays = [
    ...open.filter((m) => m.deadline === today || m.status === 'In progress').map((m) => ({ id: m.id, text: m.nextAction || m.name, demo: m.demo, route: `missions/${m.id}`, who: m.assignee })),
    ...data.reminders.filter((r) => !r.done && r.when.slice(0, 10) === today).map((r) => ({ id: r.id, text: `${r.kind}: ${r.title} (${fmtDateTime(r.when)})`, demo: r.demo, route: '', who: '' })),
  ];
  const g = useGoogle();
  const calToken = validToken() && hasScope('https://www.googleapis.com/auth/calendar.readonly') ? g.token : '';
  const [cal, setCal] = useState<{ events: CalEvent[]; error: string; loaded: boolean }>({ events: [], error: '', loaded: false });
  useEffect(() => {
    if (!calToken) { setCal({ events: [], error: '', loaded: false }); return; }
    let live = true;
    upcomingEvents(calToken).then((events) => live && setCal({ events, error: '', loaded: true })).catch((e) => live && setCal({ events: [], error: (e as Error).message, loaded: true }));
    return () => { live = false; };
  }, [calToken]);
  const priorities = open.filter((m) => m.priority === 'Critical' || m.priority === 'High');

  return (
    <section>
      <header className="page-head">
        <div>
          <h1>BLC LIFE</h1>
          <p className="sub">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        </div>
      </header>

      {isEmpty && (
        <div className="card welcome" data-testid="welcome">
          <h2>Welcome, BAMBI</h2>
          <p>Everything you enter stays on this device. Your real timeline starts empty. Want to look around first? Load clearly labeled DEMO records, then remove them with one tap in Settings or here.</p>
          <div className="row wrap">
            <button className="btn primary" onClick={loadDemo}>Load DEMO data</button>
            <button className="btn" onClick={() => go('capture')}>Start my first capture</button>
          </div>
        </div>
      )}
      {nDemo > 0 && (
        <div className="notice demo-notice" data-testid="demo-banner">
          <span><b>DEMO data is showing</b> ({nDemo} records). It is fictional.</span>
          <button className="btn sm" onClick={removeDemo}>Remove DEMO data</button>
        </div>
      )}

      <div className="card attention" data-testid="attention">
        <h2>Needs attention now</h2>
        {att.length === 0 ? <p className="meta">Nothing flagged. Checks run on your missions, reminders, handoffs and records.</p> : (
          <ul className="att-list">
            {att.slice(0, 8).map((a, i) => (
              <li key={i} className={a.level}>
                <button className="link" onClick={() => go(a.route)}>{a.text}</button> <DemoBadge show={a.demo} />
              </li>
            ))}
            {att.length > 8 && <li className="meta">+{att.length - 8} more</li>}
          </ul>
        )}
        <p className="tiny">Rule-based checks (deadlines, blocks, dependencies, approvals) — not AI.</p>
      </div>

      <div className="card">
        <h2>Life stability overview</h2>
        <div className="status-grid">
          <div className="stat"><b>{open.length}</b><span>Open missions</span></div>
          <div className="stat"><b>{open.filter((m) => m.status === 'Blocked').length}</b><span>Blocked</span></div>
          <div className="stat"><b>{open.filter((m) => m.deadline && m.deadline < today).length}</b><span>Past deadline</span></div>
          <div className="stat"><b>{open.filter((m) => m.approvalNeeded && !m.approvedByBambi).length}</b><span>Need your approval</span></div>
          <div className="stat"><b>{data.missions.filter((m) => CLOSED_MISSION.slice(0, 2).includes(m.status)).length}</b><span>Completed / verified</span></div>
        </div>
      </div>

      <div className="card">
        <h2>Active priorities</h2>
        {priorities.length === 0 ? <p className="meta">No high-priority open missions.</p> : (
          <ul className="plain">{priorities.map((m) => <li key={m.id}><button className="link" onClick={() => go(`missions/${m.id}`)}><span className="mono">{m.id}</span> {m.name}</button> <Badge>{m.priority}</Badge> <Badge>{m.status}</Badge> <DemoBadge show={m.demo} /></li>)}</ul>
        )}
      </div>

      <div className="card">
        <h2>Today’s tasks</h2>
        {todays.length === 0 ? <p className="meta">Nothing scheduled for today.</p> : (
          <ul className="plain">{todays.map((t) => <li key={t.id}>{t.route ? <button className="link" onClick={() => go(t.route)}>{t.text}</button> : t.text}{t.who && <span className="meta"> — {t.who}</span>} <DemoBadge show={t.demo} /></li>)}</ul>
        )}
      </div>

      <div className="card">
        <div className="row between"><h2>Upcoming appointments & commitments</h2><button className="btn sm" onClick={() => setEditing('new')}>+ Add</button></div>
        {upcoming.length === 0 ? <p className="meta">None in the next 14 days.</p> : (
          <ul className="plain">{upcoming.map((r) => <li key={r.id}><button className="link" onClick={() => setEditing(r)}>{fmtDateTime(r.when)} — {r.title}</button> <Badge tone="muted">{r.kind}</Badge> <DemoBadge show={r.demo} /></li>)}</ul>
        )}
        <div data-testid="gcal">
          <h3>Google Calendar <small className="tiny">(read-only)</small></h3>
          {!calToken ? <p className="tiny">Not connected. <button className="link" onClick={() => go('more/connections')}>Connect Google</button> to see your calendar here.</p>
            : !cal.loaded ? <p className="meta">Loading calendar…</p>
            : cal.error ? <p className="error">{cal.error}</p>
            : cal.events.length === 0 ? <p className="meta">No calendar events in the next 14 days.</p>
            : <ul className="plain">{cal.events.map((e) => <li key={e.id}>{e.allDay ? fmtDate(e.start) + ' (all day)' : fmtDateTime(e.start)} — {e.htmlLink ? <a href={e.htmlLink} target="_blank" rel="noreferrer">{e.summary}</a> : e.summary}{e.location ? <span className="meta"> · {e.location}</span> : null}</li>)}</ul>}
        </div>
        <h3>Important reminders</h3>
        {reminders.length === 0 ? <p className="meta">No open reminders.</p> : (
          <ul className="plain">{reminders.map((r) => (
            <li key={r.id}>
              <label className="inline"><input type="checkbox" checked={r.done} onChange={(e) => update('reminders', r.id, { done: e.target.checked }, 'Reminder')} aria-label={`Done: ${r.title}`} /></label>
              <button className="link" onClick={() => setEditing(r)}>{r.title}</button> <span className="meta">{fmtDateTime(r.when)}</span> <DemoBadge show={r.demo} />
            </li>
          ))}</ul>
        )}
      </div>

      <div className="card">
        <h2>Active missions</h2>
        {open.length === 0 ? <Empty>No open missions. <button className="link" onClick={() => go('missions')}>Open Mission Center</button></Empty> : (
          <ul className="plain">{open.slice(0, 6).map((m) => <li key={m.id}><button className="link" onClick={() => go(`missions/${m.id}`)}><span className="mono">{m.id}</span> {m.name}</button> <Badge>{m.status}</Badge> <span className="meta">→ {m.assignee}</span>{m.deadline && <span className="meta"> · due {fmtDate(m.deadline)}</span>} <DemoBadge show={m.demo} /></li>)}</ul>
        )}
      </div>

      <div className="card">
        <h2>Recent collective contributions</h2>
        {data.ledger.length === 0 ? <p className="meta">None recorded yet.</p> : (
          <ul className="plain">{[...data.ledger].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)).slice(0, 5).map((c) => <li key={c.id}><b>{c.participant}</b> — {c.action} <Badge>{c.status}</Badge> <DemoBadge show={c.demo} /></li>)}</ul>
        )}
      </div>

      <div className="card">
        <h2>Recent activity</h2>
        {data.activity.length === 0 ? <p className="meta">No activity yet.</p> : (
          <ul className="plain">{data.activity.slice(0, 8).map((a) => <li key={a.id}><span className="meta">{fmtDateTime(a.at)}</span> {a.text} <DemoBadge show={a.demo} /></li>)}</ul>
        )}
      </div>

      {editing && (
        <RecordEditor
          key={editing === 'new' ? 'new' : editing.id}
          title={editing === 'new' ? 'Add appointment / reminder' : `Edit ${editing.id}${editing.demo ? ' (DEMO)' : ''}`}
          fields={R_FIELDS}
          initial={(editing === 'new' ? { title: '', kind: 'Appointment', when: nowLocal(), notes: '', done: false } : editing) as unknown as Record<string, unknown>}
          onClose={() => setEditing(null)}
          deleteName={editing === 'new' ? undefined : `Reminder ${editing.id}`}
          onDelete={editing === 'new' ? undefined : () => { remove('reminders', editing.id, 'Reminder'); setEditing(null); }}
          onSave={(v) => {
            if (editing === 'new') add('reminders', v as unknown as Reminder, 'Reminder');
            else update('reminders', editing.id, v as unknown as Reminder, 'Reminder');
            setEditing(null);
          }}
        />
      )}
    </section>
  );
}
