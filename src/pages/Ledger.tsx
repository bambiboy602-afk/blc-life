import { useState } from 'react';
import { useStore } from '../lib/store';
import { LEDGER_STATUSES, PARTICIPANTS, type Contribution } from '../lib/types';
import { Badge, DemoBadge, Empty, SearchBox, fmtDate, matches, todayLocal, type FieldSpec } from '../lib/ui';
import { RecordEditor } from '../lib/editor';
import { missionSelect } from '../lib/helpers';

const STATUS_HELP: Record<string, string> = {
  Proposed: 'An idea or suggestion. Nothing done yet.',
  Prepared: 'Drafted or set up, but NOT carried out.',
  Executed: 'Actually carried out.',
  'Reported successful': 'A participant says it worked; not independently checked.',
  'Independently verified': 'Confirmed by someone other than the one who did it, or by evidence.',
};

export default function Ledger() {
  const { data, add, update, remove } = useStore();
  const [q, setQ] = useState('');
  const [who, setWho] = useState('');
  const [editing, setEditing] = useState<Contribution | 'new' | null>(null);
  const ms = missionSelect(data);
  const fields: FieldSpec[] = [
    { key: 'date', label: 'Date', type: 'date', required: true },
    { key: 'participant', label: 'Participant', type: 'select', options: PARTICIPANTS },
    { key: 'missionId', label: 'Mission (if any)', type: 'select', options: ms.options, labels: ms.labels, allowEmpty: true },
    { key: 'action', label: 'Action performed', type: 'textarea', required: true },
    { key: 'result', label: 'Result', type: 'textarea' },
    { key: 'evidence', label: 'Evidence', type: 'textarea' },
    { key: 'status', label: 'Verification status', type: 'select', options: LEDGER_STATUSES, hint: 'A prepared action is never counted as executed.' },
  ];
  const list = data.ledger
    .filter((c) => (!who || c.participant === who) && matches(q, c.id, c.action, c.result, c.evidence, c.missionId, c.participant, c.status))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

  return (
    <section>
      <header className="page-head">
        <h1>Contribution Ledger</h1>
        <button className="btn primary" onClick={() => setEditing('new')}>+ Record contribution</button>
      </header>
      <div className="status-grid" aria-label="Counts by status">
        {LEDGER_STATUSES.map((s) => (
          <div key={s} className="stat" title={STATUS_HELP[s]}>
            <b data-testid={`ledger-count-${s}`}>{data.ledger.filter((c) => c.status === s).length}</b>
            <span>{s}</span>
          </div>
        ))}
      </div>
      <p className="sub">Each status is counted separately. “Prepared” is never added to “Executed”.</p>
      <div className="toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Search ledger" />
        <select value={who} onChange={(e) => setWho(e.target.value)} aria-label="Filter by participant">
          <option value="">Everyone</option>
          {PARTICIPANTS.map((p) => <option key={p}>{p}</option>)}
        </select>
      </div>
      {list.length === 0 ? <Empty>No contributions recorded yet.</Empty> : (
        <ul className="cards">
          {list.map((c) => (
            <li key={c.id} className="card" data-testid="ledger-card">
              <div className="card-top">
                <button className="link-title" onClick={() => setEditing(c)}><span className="mono">{c.id}</span> {c.action.slice(0, 90)}</button>
                <DemoBadge show={c.demo} />
              </div>
              <div className="row wrap">
                <span className="meta">{fmtDate(c.date)}</span>
                <Badge tone="info">{c.participant}</Badge>
                <Badge>{c.status}</Badge>
                {c.missionId && <span className="meta mono">{c.missionId}</span>}
              </div>
              {c.result && <p className="meta">Result: {c.result}</p>}
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <RecordEditor
          key={editing === 'new' ? 'new' : editing.id}
          title={editing === 'new' ? 'Record contribution' : `Edit ${editing.id}${editing.demo ? ' (DEMO)' : ''}`}
          fields={fields}
          initial={(editing === 'new' ? { date: todayLocal(), participant: 'BAMBI', missionId: '', action: '', result: '', evidence: '', status: 'Proposed' } : editing) as unknown as Record<string, unknown>}
          onClose={() => setEditing(null)}
          deleteName={editing === 'new' ? undefined : `Contribution ${editing.id}`}
          onDelete={editing === 'new' ? undefined : () => { remove('ledger', editing.id, 'Contribution'); setEditing(null); }}
          onSave={(v) => {
            if (editing === 'new') add('ledger', v as unknown as Contribution, 'Contribution');
            else update('ledger', editing.id, v as unknown as Contribution, 'Contribution');
            setEditing(null);
          }}
        />
      )}
    </section>
  );
}
