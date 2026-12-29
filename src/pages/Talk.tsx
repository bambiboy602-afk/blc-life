import { useState } from 'react';
import { useStore } from '../lib/store';
import { AI_PARTICIPANTS, HANDOFF_STATUSES, PARTICIPANT_ROLES, type Data, type Handoff } from '../lib/types';
import { Badge, ConfirmDialog, DemoBadge, Empty, copyText, download, fmtDateTime, todayLocal, type FieldSpec } from '../lib/ui';
import { RecordEditor } from '../lib/editor';
import { missionName, missionSelect } from '../lib/helpers';

export function handoffBlock(d: Data, h: Handoff): string {
  const m = d.missions.find((x) => x.id === h.missionId);
  return [
    `=== BLC HANDOFF ${h.id} ===`,
    `To: ${h.participant}`,
    `From: BAMBI via BLC LIFE (manual handoff)`,
    `Task ID: ${h.id}`,
    `Task: ${h.title}`,
    `Mission: ${m ? `${m.id} — ${m.name} (status: ${m.status})` : '—'}`,
    ``,
    `Background:\n${h.background || '—'}`,
    ``,
    `Desired result:\n${h.desiredResult || '—'}`,
    ``,
    `Constraints:\n${h.constraints || '—'}`,
    ``,
    `Required authorization:\n${h.authorization || '—'}`,
    ``,
    `Completion criteria:\n${h.completionCriteria || '—'}`,
    ``,
    `Reporting destination:\n${h.reportingDestination || '—'}`,
    ...(m ? [``, `Shared mission context:\n${m.description || '—'}\nNext action: ${m.nextAction || '—'}`] : []),
    ``,
    `Note: BLC LIFE is not directly connected to ${h.participant}. BAMBI delivers this text manually and pastes the result back into BLC LIFE. Do not take consequential actions (money, applications, commitments, sensitive disclosures) without BAMBI's explicit approval.`,
    `=== END HANDOFF ${h.id} ===`,
  ].join('\n');
}

export default function Talk() {
  const { data, add, update, remove } = useStore();
  const [selected, setSelected] = useState<string[]>(['Gemini']);
  const [mission, setMission] = useState('');
  const [text, setText] = useState('');
  const [replyFrom, setReplyFrom] = useState('');
  const [showFor, setShowFor] = useState('');
  const [editing, setEditing] = useState<Handoff | 'new' | null>(null);
  const [copied, setCopied] = useState('');
  const [delMsg, setDelMsg] = useState('');
  const ms = missionSelect(data);
  const ctx = data.missions.find((m) => m.id === mission);

  const send = () => {
    if (!text.trim()) return;
    if (replyFrom) add('messages', { from: replyFrom, to: ['BAMBI'], text: text.trim(), missionId: mission, pastedByBambi: true } as never);
    else {
      if (!selected.length) return;
      add('messages', { from: 'BAMBI', to: selected, text: text.trim(), missionId: mission, pastedByBambi: false } as never);
    }
    setText('');
  };

  const msgs = data.messages.filter((m) => !showFor || m.from === showFor || m.to.includes(showFor)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const hFields: FieldSpec[] = [
    { key: 'participant', label: 'Hand off to', type: 'select', options: AI_PARTICIPANTS },
    { key: 'missionId', label: 'Mission (shared context)', type: 'select', options: ms.options, labels: ms.labels, allowEmpty: true },
    { key: 'title', label: 'Task', type: 'text', required: true },
    { key: 'background', label: 'Background', type: 'textarea' },
    { key: 'desiredResult', label: 'Desired result', type: 'textarea', required: true },
    { key: 'constraints', label: 'Constraints', type: 'textarea' },
    { key: 'authorization', label: 'Required authorization', type: 'textarea', hint: 'What BAMBI has approved, and what still needs approval.' },
    { key: 'completionCriteria', label: 'Completion criteria', type: 'textarea' },
    { key: 'reportingDestination', label: 'Reporting destination', type: 'text' },
    { key: 'status', label: 'Status', type: 'select', options: HANDOFF_STATUSES },
    { key: 'returnedResult', label: 'Returned result (paste what came back)', type: 'textarea', rows: 4 },
  ];

  const exportConvo = () => {
    const lines = msgs.map((m) => `[${fmtDateTime(m.createdAt)}] ${m.from}${m.pastedByBambi ? ' (pasted by BAMBI)' : ''} → ${m.to.join(', ')}${m.missionId ? ` [${m.missionId}]` : ''}${m.demo ? ' (DEMO)' : ''}\n${m.text}`);
    download(`blc-talk-${todayLocal()}.txt`, lines.join('\n\n'), 'text/plain');
  };

  return (
    <section>
      <header className="page-head"><h1>Talk — Collective</h1></header>
      <div className="notice" role="note" data-testid="not-connected">
        <b>Not connected yet.</b> BLC LIFE does not talk to Gemini, ChatGPT or Hark directly. Messages here are your local log. To involve a participant, create a handoff, copy it, paste it to them yourself, then paste their reply back here.
      </div>

      <div className="participants">
        {AI_PARTICIPANTS.map((p) => (
          <button key={p} className={`pcard ${selected.includes(p) ? 'on' : ''}`} aria-pressed={selected.includes(p)}
            onClick={() => setSelected((s) => (s.includes(p) ? s.filter((x) => x !== p) : [...s, p]))}>
            <b>{p}</b>
            <small>{PARTICIPANT_ROLES[p].slice(0, 2).join(' · ')}</small>
          </button>
        ))}
      </div>

      <label className="field">
        <span>Shared mission context</span>
        <select value={mission} onChange={(e) => setMission(e.target.value)} aria-label="Shared mission context">
          <option value="">No mission</option>
          {ms.options.map((o) => <option key={o} value={o}>{ms.labels[o]}</option>)}
        </select>
      </label>
      {ctx && <p className="meta">Context: {ctx.status} · {ctx.priority} · Next: {ctx.nextAction || '—'}</p>}

      <div className="composer">
        <label className="field">
          <span>{replyFrom ? `Paste ${replyFrom}'s reply` : `Message to ${selected.join(', ') || '(pick a participant)'}`}</span>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} aria-label="Message" />
        </label>
        <div className="row wrap">
          <select value={replyFrom} onChange={(e) => setReplyFrom(e.target.value)} aria-label="Message author">
            <option value="">I’m writing (BAMBI)</option>
            {AI_PARTICIPANTS.map((p) => <option key={p} value={p}>Paste reply from {p}</option>)}
          </select>
          <button className="btn primary" onClick={send} disabled={!text.trim() || (!replyFrom && !selected.length)}>Save to log</button>
          <button className="btn" onClick={() => setEditing('new')}>Create handoff</button>
        </div>
      </div>

      <h2>Handoffs</h2>
      {data.handoffs.length === 0 ? <Empty>No handoffs yet.</Empty> : (
        <ul className="cards">
          {[...data.handoffs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((h) => (
            <li key={h.id} className="card" data-testid="handoff-card">
              <div className="card-top">
                <button className="link-title" onClick={() => setEditing(h)}><span className="mono">{h.id}</span> {h.title}</button>
                <DemoBadge show={h.demo} />
              </div>
              <div className="row wrap">
                <Badge tone="info">→ {h.participant}</Badge>
                <Badge>{h.status}</Badge>
                {h.missionId && <span className="meta">{missionName(data, h.missionId)}</span>}
              </div>
              {h.returnedResult && <p className="meta">Result: {h.returnedResult}</p>}
              <div className="row wrap">
                <button className="btn sm" onClick={async () => {
                  const ok = await copyText(handoffBlock(data, h));
                  setCopied(ok ? h.id : 'fail');
                  if (ok && h.status === 'Draft') update('handoffs', h.id, { status: 'Copied' }, 'Handoff');
                }}>{copied === h.id ? 'Copied ✓' : 'Copy handoff'}</button>
                <select value={h.status} onChange={(e) => update('handoffs', h.id, { status: e.target.value }, 'Handoff')} aria-label={`Status for ${h.id}`}>
                  {HANDOFF_STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
                {h.returnedResult && (
                  <button className="btn sm" onClick={() => {
                    add('ledger', { date: todayLocal(), participant: h.participant, missionId: h.missionId, action: `Handoff ${h.id}: ${h.title}`, result: h.returnedResult, evidence: `Result pasted into BLC LIFE handoff ${h.id}`, status: 'Reported successful', demo: h.demo } as never, 'Contribution');
                    setCopied('ledger-' + h.id);
                  }}>{copied === 'ledger-' + h.id ? 'Added to ledger ✓' : 'Record in ledger'}</button>
                )}
              </div>
              <details><summary>Show handoff text</summary><pre className="pre" data-testid="handoff-block">{handoffBlock(data, h)}</pre></details>
            </li>
          ))}
        </ul>
      )}
      {copied === 'fail' && <p className="error">Copy failed on this browser — open “Show handoff text” and copy it by hand.</p>}

      <div className="row between">
        <h2>Conversation log</h2>
        <div className="row">
          <select value={showFor} onChange={(e) => setShowFor(e.target.value)} aria-label="Filter conversation">
            <option value="">All</option>
            {AI_PARTICIPANTS.map((p) => <option key={p}>{p}</option>)}
          </select>
          <button className="btn sm" onClick={exportConvo}>Export .txt</button>
        </div>
      </div>
      {msgs.length === 0 ? <Empty>No messages yet.</Empty> : (
        <ul className="chat">
          {msgs.map((m) => (
            <li key={m.id} className={m.from === 'BAMBI' ? 'me' : 'them'} data-testid="chat-msg">
              <div className="row wrap">
                <b>{m.from}</b>
                {m.pastedByBambi && <small>(pasted by BAMBI)</small>}
                <small>→ {m.to.join(', ')}</small>
                {m.missionId && <small className="mono">{m.missionId}</small>}
                <DemoBadge show={m.demo} />
              </div>
              <p>{m.text}</p>
              <div className="row">
                <small>{fmtDateTime(m.createdAt)}</small>
                <button className="btn ghost sm" onClick={() => setDelMsg(m.id)} aria-label="Delete message">Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {delMsg && (
        <ConfirmDialog title="Delete this message?" message="It will be removed from the conversation log on this device." onCancel={() => setDelMsg('')} onConfirm={() => { remove('messages', delMsg, 'Message'); setDelMsg(''); }} />
      )}
      {editing && (
        <RecordEditor
          key={editing === 'new' ? 'new' : editing.id}
          title={editing === 'new' ? 'Create handoff' : `Handoff ${editing.id}${editing.demo ? ' (DEMO)' : ''}`}
          fields={hFields}
          initial={(editing === 'new'
            ? { participant: selected[0] || 'Hark', missionId: mission, title: '', background: ctx?.description || '', desiredResult: '', constraints: 'No purchases, applications or commitments without BAMBI approval.', authorization: '', completionCriteria: '', reportingDestination: 'BLC LIFE → Talk → this handoff', status: 'Draft', returnedResult: '' }
            : editing) as unknown as Record<string, unknown>}
          onClose={() => setEditing(null)}
          deleteName={editing === 'new' ? undefined : `Handoff ${editing.id}`}
          onDelete={editing === 'new' ? undefined : () => { remove('handoffs', editing.id, 'Handoff'); setEditing(null); }}
          onSave={(v) => {
            const h = { ...(v as unknown as Handoff) };
            if (h.returnedResult.trim() && ['Draft', 'Copied', 'Delivered manually', 'In progress'].includes(h.status)) h.status = 'Result returned';
            if (editing === 'new') add('handoffs', h, 'Handoff');
            else update('handoffs', editing.id, h, 'Handoff');
            setEditing(null);
          }}
        />
      )}
    </section>
  );
}
