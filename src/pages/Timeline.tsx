import { useState } from 'react';
import { useStore } from '../lib/store';
import { SOURCE_TYPES, TIMELINE_CATEGORIES, VERIFICATION_STATUSES, type TimelineEntry } from '../lib/types';
import { Badge, DemoBadge, Empty, SearchBox, fmtDate, matches, todayLocal, type FieldSpec } from '../lib/ui';
import { RecordEditor } from '../lib/editor';

export default function Timeline({ openId, go }: { openId?: string; go: (r: string) => void }) {
  const { data, add, update, remove } = useStore();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [newestFirst, setNewestFirst] = useState(false);
  const [creating, setCreating] = useState(false);
  const editing = openId ? data.timeline.find((t) => t.id === openId) : undefined;

  const captureIds = data.captures.map((c) => c.id);
  const fields: FieldSpec[] = [
    { key: 'date', label: 'Date', type: 'date', required: true },
    { key: 'category', label: 'Category', type: 'select', options: TIMELINE_CATEGORIES },
    { key: 'title', label: 'Title', type: 'text', required: true },
    { key: 'details', label: 'Details', type: 'textarea', rows: 4 },
    { key: 'evidence', label: 'Evidence / links (documents, mission IDs, URLs)', type: 'textarea' },
    { key: 'captureIds', label: 'Linked capture records', type: 'multi', options: captureIds, hint: captureIds.length ? 'Tap to link or unlink.' : 'No capture records yet.' },
    { key: 'sourceType', label: 'Source type', type: 'select', options: SOURCE_TYPES },
    { key: 'verification', label: 'Verification status', type: 'select', options: VERIFICATION_STATUSES },
  ];

  const sorted = data.timeline
    .filter((t) => (!cat || t.category === cat) && matches(q, t.title, t.details, t.category, t.evidence))
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
  if (newestFirst) sorted.reverse();

  return (
    <section>
      <header className="page-head">
        <h1>Life Timeline</h1>
        <button className="btn primary" onClick={() => setCreating(true)}>+ Add entry</button>
      </header>
      <p className="sub">A record of circumstances and progress — not a judgment system. Entries can be corrected at any time.</p>
      <div className="toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Search timeline" />
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>
          {TIMELINE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <button className="btn sm" onClick={() => setNewestFirst((x) => !x)} data-testid="timeline-order">{newestFirst ? 'Newest first' : 'Oldest first'}</button>
      </div>
      {sorted.length === 0 ? (
        <Empty>The timeline is empty. Real entries are only added by you (or from a capture you choose).</Empty>
      ) : (
        <ol className="timeline">
          {sorted.map((t) => (
            <li key={t.id} data-testid="timeline-item" data-date={t.date}>
              <div className="tl-date">{fmtDate(t.date)}</div>
              <div className="card">
                <div className="card-top">
                  <button className="link-title" onClick={() => go(`more/timeline/${t.id}`)}>{t.title}</button>
                  <DemoBadge show={t.demo} />
                </div>
                <div className="row wrap">
                  <Badge tone="muted">{t.category}</Badge>
                  <Badge>{t.sourceType}</Badge>
                  <Badge>{t.verification}</Badge>
                  {t.captureIds.length > 0 && <span className="meta">Linked: {t.captureIds.join(', ')}</span>}
                </div>
                {t.details && <p className="meta">{t.details}</p>}
              </div>
            </li>
          ))}
        </ol>
      )}
      {creating && (
        <RecordEditor
          title="New timeline entry"
          fields={fields}
          initial={{ date: todayLocal(), category: 'Important event', title: '', details: '', evidence: '', captureIds: [], sourceType: 'Directly reported', verification: 'Unverified' }}
          onClose={() => setCreating(false)}
          onSave={(v) => { add('timeline', v as unknown as TimelineEntry, 'Timeline entry'); setCreating(false); }}
        />
      )}
      {editing && (
        <RecordEditor
          key={editing.id}
          title={`Edit ${editing.id}${editing.demo ? ' (DEMO)' : ''}`}
          fields={fields}
          initial={editing as unknown as Record<string, unknown>}
          onClose={() => go('more/timeline')}
          deleteName={`Timeline entry ${editing.id}`}
          onDelete={() => { remove('timeline', editing.id, 'Timeline entry'); go('more/timeline'); }}
          onSave={(v) => { update('timeline', editing.id, v as unknown as TimelineEntry, 'Timeline entry'); go('more/timeline'); }}
        />
      )}
    </section>
  );
}
