import { useState } from 'react';
import { useStore, nowIso } from '../lib/store';
import { MISSION_STATUSES, PARTICIPANTS, PRIORITIES, type Mission } from '../lib/types';
import { Badge, DemoBadge, Empty, SearchBox, fmtDate, fmtDateTime, matches, type FieldSpec } from '../lib/ui';
import { RecordEditor } from '../lib/editor';
import { isOpen } from '../lib/helpers';

const WORKFLOW = ['OBSERVE', 'IDENTIFY', 'ANALYZE', 'PLAN', 'ASSIGN', 'EXECUTE', 'VERIFY', 'DOCUMENT', 'IMPROVE'];

export const MISSION_FIELDS: FieldSpec[] = [
  { key: 'name', label: 'Name', type: 'text', required: true },
  { key: 'description', label: 'Description', type: 'textarea' },
  { key: 'priority', label: 'Priority', type: 'select', options: PRIORITIES },
  { key: 'status', label: 'Current status', type: 'select', options: MISSION_STATUSES },
  { key: 'assignee', label: 'Assigned participant', type: 'select', options: PARTICIPANTS },
  { key: 'proposedBy', label: 'Proposed / identified by', type: 'select', options: PARTICIPANTS },
  { key: 'requiredActions', label: 'Required actions (one per line)', type: 'textarea', rows: 4 },
  { key: 'dependencies', label: 'Dependencies (mission IDs, comma-separated)', type: 'text', hint: 'e.g. M-0001, M-0004' },
  { key: 'deadline', label: 'Deadline (if any)', type: 'date' },
  { key: 'nextAction', label: 'Next action', type: 'text' },
  { key: 'evidence', label: 'Evidence', type: 'textarea' },
  { key: 'results', label: 'Results', type: 'textarea' },
  { key: 'approvalNeeded', label: 'Consequential action — needs BAMBI approval', type: 'checkbox', hint: 'Money, applications, commitments, sensitive disclosures.' },
  { key: 'approvedByBambi', label: 'BAMBI has approved', type: 'checkbox' },
];

export function newMission(): Omit<Mission, 'id' | 'createdAt' | 'updatedAt'> {
  return { name: '', description: '', priority: 'Medium', status: 'Identified', assignee: 'BAMBI', proposedBy: 'BAMBI', requiredActions: '', dependencies: '', deadline: '', evidence: '', results: '', nextAction: '', approvalNeeded: false, approvedByBambi: false, history: [] };
}

export default function Missions({ openId, go }: { openId?: string; go: (r: string) => void }) {
  const { data, add, update, remove } = useStore();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'open' | 'all' | string>('open');
  const [creating, setCreating] = useState(false);
  const editing = openId ? data.missions.find((m) => m.id === openId) : undefined;

  const list = data.missions
    .filter((m) => (filter === 'open' ? isOpen(m) : filter === 'all' ? true : m.status === filter))
    .filter((m) => matches(q, m.id, m.name, m.description, m.assignee, m.nextAction, m.status))
    .sort((a, b) => PRIORITIES.indexOf(a.priority as never) - PRIORITIES.indexOf(b.priority as never) || (a.deadline || '9999').localeCompare(b.deadline || '9999'));

  const changeStatus = (m: Mission, status: string) => {
    if (status === m.status) return;
    update('missions', m.id, { status, history: [...m.history, { at: nowIso(), text: `Status ${m.status} → ${status}` }] }, 'Mission');
  };

  return (
    <section>
      <header className="page-head">
        <h1>Mission Center</h1>
        <button className="btn primary" onClick={() => setCreating(true)}>+ New mission</button>
      </header>
      <div className="workflow" aria-label="Operating workflow">
        {WORKFLOW.map((w, i) => <span key={w}>{w}{i < WORKFLOW.length - 1 ? ' →' : ''}</span>)}
      </div>
      <div className="toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Search missions" />
        <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter missions">
          <option value="open">Open missions</option>
          <option value="all">All missions</option>
          {MISSION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {list.length === 0 ? (
        <Empty>No missions here yet. Tap “+ New mission” to identify one.</Empty>
      ) : (
        <ul className="cards">
          {list.map((m) => (
            <li key={m.id} className="card" data-testid="mission-card">
              <div className="card-top">
                <button className="link-title" onClick={() => go(`missions/${m.id}`)}>
                  <span className="mono">{m.id}</span> {m.name}
                </button>
                <DemoBadge show={m.demo} />
              </div>
              <div className="row wrap">
                <Badge>{m.priority}</Badge>
                <Badge>{m.status}</Badge>
                <span className="meta">→ {m.assignee}</span>
                {m.deadline && <span className={`meta ${m.deadline < new Date().toISOString().slice(0, 10) && isOpen(m) ? 'overdue' : ''}`}>Due {fmtDate(m.deadline)}</span>}
                {m.approvalNeeded && <Badge tone={m.approvedByBambi ? 'good' : 'warn'}>{m.approvedByBambi ? 'Approved by BAMBI' : 'Needs approval'}</Badge>}
              </div>
              {m.nextAction && <p className="next">Next: {m.nextAction}</p>}
              <label className="inline">
                <span>Status</span>
                <select value={m.status} onChange={(e) => changeStatus(m, e.target.value)} aria-label={`Status for ${m.id}`}>
                  {MISSION_STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
            </li>
          ))}
        </ul>
      )}

      {creating && (
        <RecordEditor
          title="New mission"
          fields={MISSION_FIELDS}
          initial={newMission() as unknown as Record<string, unknown>}
          onClose={() => setCreating(false)}
          onSave={(v) => {
            const id = add('missions', { ...(v as unknown as Mission), history: [{ at: nowIso(), text: 'Mission created' }] }, 'Mission');
            setCreating(false);
            go(`missions/${id}`);
          }}
        />
      )}
      {editing && (
        <RecordEditor
          key={editing.id}
          title={`Edit ${editing.id}${editing.demo ? ' (DEMO)' : ''}`}
          fields={MISSION_FIELDS}
          initial={editing as unknown as Record<string, unknown>}
          onClose={() => go('missions')}
          deleteName={`Mission ${editing.id}`}
          onDelete={() => {
            remove('missions', editing.id, 'Mission');
            go('missions');
          }}
          onSave={(v) => {
            const m = v as unknown as Mission;
            const hist = [...editing.history];
            if (m.status !== editing.status) hist.push({ at: nowIso(), text: `Status ${editing.status} → ${m.status}` });
            else hist.push({ at: nowIso(), text: 'Mission edited' });
            update('missions', editing.id, { ...m, history: hist }, 'Mission');
            go('missions');
          }}
          extra={() =>
            editing.history.length > 0 ? (
              <details className="history">
                <summary>History ({editing.history.length})</summary>
                <ul>{[...editing.history].reverse().map((h, i) => <li key={i}><small>{fmtDateTime(h.at)}</small> {h.text}</li>)}</ul>
              </details>
            ) : null
          }
        />
      )}
    </section>
  );
}
