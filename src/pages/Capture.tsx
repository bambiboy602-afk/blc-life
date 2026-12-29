import { useState } from 'react';
import { useStore } from '../lib/store';
import { CAPTURE_CATEGORIES, CAPTURE_KINDS, SOURCE_TYPES, VERIFICATION_STATUSES, type AttachmentRef, type Capture as CaptureT } from '../lib/types';
import { AttachmentList, AttachmentPicker, Badge, DemoBadge, Empty, SearchBox, fmtDate, fmtDateTime, matches, nowLocal, type FieldSpec } from '../lib/ui';
import { RecordEditor } from '../lib/editor';
import { missionName, missionSelect } from '../lib/helpers';

function acceptFor(kind: string): string | undefined {
  if (kind === 'Photograph') return 'image/*';
  if (kind === 'Voice recording') return 'audio/*';
  if (kind === 'Document') return '.pdf,.doc,.docx,.txt,.md,.rtf,.odt,image/*';
  return undefined;
}

export default function Capture({ go }: { go: (r: string) => void }) {
  const { data, add, update, remove } = useStore();
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<CaptureT | 'new' | null>(null);
  const ms = missionSelect(data);

  const fields: FieldSpec[] = [
    { key: 'kind', label: 'Type of record', type: 'select', options: CAPTURE_KINDS },
    { key: 'occurredAt', label: 'Date and time it happened', type: 'datetime-local', required: true },
    { key: 'category', label: 'Category', type: 'select', options: CAPTURE_CATEGORIES },
    { key: 'description', label: 'What happened (in your words)', type: 'textarea', required: true, rows: 4 },
    { key: 'people', label: 'People or organizations involved (optional)', type: 'text' },
    { key: 'location', label: 'Location (optional — only if you want to add it)', type: 'text' },
    { key: 'missionId', label: 'Related mission', type: 'select', options: ms.options, labels: ms.labels, allowEmpty: true },
    { key: 'feelings', label: 'Your thoughts or feelings (optional, only what you report)', type: 'textarea' },
    { key: 'sourceType', label: 'Source type', type: 'select', options: SOURCE_TYPES, hint: 'Directly reported = you said it. Uploaded evidence = a file. AI interpretation = an AI’s reading of it. Verified outcome = confirmed.' },
    { key: 'verification', label: 'Verification status', type: 'select', options: VERIFICATION_STATUSES },
  ];

  const list = data.captures
    .filter((c) => matches(q, c.id, c.description, c.category, c.kind, c.people, c.feelings, c.missionId))
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  const groups: Record<string, CaptureT[]> = {};
  list.forEach((c) => (groups[c.occurredAt.slice(0, 10)] ||= []).push(c));

  const blank = (): Omit<CaptureT, 'id' | 'createdAt' | 'updatedAt'> => ({
    occurredAt: nowLocal(), kind: 'Text', category: 'Other', description: '', people: '', location: '', missionId: '', feelings: '', sourceType: 'Directly reported', verification: 'Unverified', attachments: [],
  });

  const toTimeline = (c: CaptureT) => {
    const id = add('timeline', {
      date: c.occurredAt.slice(0, 10), category: 'Important event', title: c.description.slice(0, 80), details: c.description, evidence: '', captureIds: [c.id],
      sourceType: c.sourceType, verification: c.verification, demo: c.demo,
    } as never, 'Timeline entry');
    go(`more/timeline/${id}`);
  };

  return (
    <section>
      <header className="page-head">
        <h1>Capture</h1>
        <button className="btn primary" onClick={() => setEditing('new')}>+ New record</button>
      </header>
      <p className="sub">Your life experience record. Only what you report is saved — nothing is invented.</p>
      <SearchBox value={q} onChange={setQ} placeholder="Search captures" />
      {list.length === 0 ? (
        <Empty>No captures yet. Tap “+ New record” to save text, a photo, a voice recording, a document or a note.</Empty>
      ) : (
        Object.entries(groups).map(([day, items]) => (
          <div key={day} className="day-group">
            <h3 className="day">{fmtDate(day)}</h3>
            <ul className="cards">
              {items.map((c) => (
                <li key={c.id} className="card" data-testid="capture-card">
                  <div className="card-top">
                    <button className="link-title" onClick={() => setEditing(c)}><span className="mono">{c.id}</span> {c.description.slice(0, 90)}</button>
                    <DemoBadge show={c.demo} />
                  </div>
                  <div className="row wrap">
                    <span className="meta">{fmtDateTime(c.occurredAt)}</span>
                    <Badge tone="muted">{c.kind}</Badge>
                    <Badge tone="muted">{c.category}</Badge>
                    <Badge>{c.sourceType}</Badge>
                    <Badge>{c.verification}</Badge>
                  </div>
                  {c.missionId && <p className="meta">Mission: {missionName(data, c.missionId)}</p>}
                  {c.feelings && <p className="meta">Reported feelings: {c.feelings}</p>}
                  {c.attachments.length > 0 && <AttachmentList items={c.attachments} />}
                  <div className="row"><button className="btn sm" onClick={() => toTimeline(c)}>Add to timeline</button></div>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}

      {editing && (
        <RecordEditor
          key={editing === 'new' ? 'new' : editing.id}
          title={editing === 'new' ? 'New capture' : `Edit ${editing.id}${editing.demo ? ' (DEMO)' : ''}`}
          fields={fields}
          initial={(editing === 'new' ? blank() : editing) as unknown as Record<string, unknown>}
          onClose={() => setEditing(null)}
          deleteName={editing === 'new' ? undefined : `Capture ${editing.id}`}
          onDelete={editing === 'new' ? undefined : () => { remove('captures', editing.id, 'Capture'); setEditing(null); }}
          onSave={(v) => {
            const rec = v as unknown as CaptureT;
            if (editing === 'new') add('captures', rec, 'Capture');
            else update('captures', editing.id, rec, 'Capture');
            setEditing(null);
          }}
          extra={(v, set) => (
            <AttachmentPicker
              value={(v.attachments as AttachmentRef[]) || []}
              onChange={(a) => set('attachments', a)}
              accept={acceptFor(String(v.kind))}
              capture={v.kind === 'Photograph' || v.kind === 'Voice recording'}
              label={v.kind === 'Photograph' ? 'Take or choose photo' : v.kind === 'Voice recording' ? 'Record or choose audio' : 'Add files'}
            />
          )}
        />
      )}
    </section>
  );
}
