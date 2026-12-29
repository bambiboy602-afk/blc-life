import { useState } from 'react';
import { useStore } from '../lib/store';
import { APPROVAL, SAFETY_REVIEW, TOM_ENTRY_TYPES, TOM_EVIDENCE_LEVELS, TOM_SOURCES, TOM_STAGES, type TomEntry, type TomFields } from '../lib/types';
import { Badge, DemoBadge, Empty, SearchBox, download, fmtDateTime, matches, todayLocal, type FieldSpec } from '../lib/ui';
import { RecordEditor } from '../lib/editor';

const BAMBI = [
  ['B', 'Baseline'],
  ['A', 'Awareness'],
  ['M', 'Mapping'],
  ['B', 'Behavior'],
  ['I', 'Integration'],
];
const RSM = ['Observe', 'Locate', 'Reduce', 'Expand', 'Boundary'];

const FIELD_KEYS: (keyof TomFields)[] = ['entryType', 'dateCaptured', 'source', 'relatedTimelineId', 'subject', 'originalInformation', 'context', 'whatHappened', 'practicalObstacle', 'humanResponse', 'intervention', 'outcome', 'whatWorked', 'whatDidNotWork', 'evidenceLevel', 'potentialApplication', 'stages', 'safetyReview', 'safetyNotes', 'approvedForKnowledgeBank'];

function snapshot(e: TomFields): TomFields {
  const s = {} as Record<string, unknown>;
  FIELD_KEYS.forEach((k) => (s[k] = Array.isArray(e[k]) ? [...(e[k] as string[])] : e[k]));
  return s as unknown as TomFields;
}

function toMarkdown(items: TomEntry[]): string {
  return items
    .map((e) =>
      [
        `## Knowledge ID: ${e.id}${e.demo ? ' (DEMO)' : ''} — version ${e.version}`,
        `Date captured: ${e.dateCaptured}`, `Source: ${e.source}`, `Entry type: ${e.entryType}`, `Related life timeline entry: ${e.relatedTimelineId || '—'}`,
        `Experience or subject: ${e.subject}`, `Original information: ${e.originalInformation}`, `Context: ${e.context}`, `What actually happened: ${e.whatHappened}`,
        `Practical obstacle: ${e.practicalObstacle}`, `Human response, if reported: ${e.humanResponse}`, `Intervention or strategy attempted: ${e.intervention}`,
        `Outcome: ${e.outcome}`, `What worked: ${e.whatWorked}`, `What did not work: ${e.whatDidNotWork}`, `Evidence level: ${e.evidenceLevel}`,
        `Potential application to Tom: ${e.potentialApplication}`, `Relevant TOM ENGINE v2 stage: ${e.stages.join(', ') || '—'}`,
        `Safety review: ${e.safetyReview}${e.safetyNotes ? ' — ' + e.safetyNotes : ''}`, `Approved for knowledge bank: ${e.approvedForKnowledgeBank}`,
      ].join('\n')
    )
    .join('\n\n---\n\n');
}

export default function Tom() {
  const { data, add, update, remove } = useStore();
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<TomEntry | 'new' | null>(null);
  const tl = data.timeline.map((t) => t.id);
  const tlLabels: Record<string, string> = {};
  data.timeline.forEach((t) => (tlLabels[t.id] = `${t.id} — ${t.title}`));

  const fields: FieldSpec[] = [
    { key: 'entryType', label: 'Entry type', type: 'select', options: TOM_ENTRY_TYPES },
    { key: 'dateCaptured', label: 'Date captured', type: 'date', required: true },
    { key: 'source', label: 'Source', type: 'select', options: TOM_SOURCES },
    { key: 'relatedTimelineId', label: 'Related life timeline entry', type: 'select', options: tl, labels: tlLabels, allowEmpty: true },
    { key: 'subject', label: 'Experience or subject', type: 'text', required: true },
    { key: 'originalInformation', label: 'Original information', type: 'textarea' },
    { key: 'context', label: 'Context', type: 'textarea' },
    { key: 'whatHappened', label: 'What actually happened', type: 'textarea' },
    { key: 'practicalObstacle', label: 'Practical obstacle', type: 'textarea' },
    { key: 'humanResponse', label: 'Human response, if reported', type: 'textarea', hint: 'Only what BAMBI reports. Never AI-generated.' },
    { key: 'intervention', label: 'Intervention or strategy attempted', type: 'textarea' },
    { key: 'outcome', label: 'Outcome', type: 'textarea' },
    { key: 'whatWorked', label: 'What worked', type: 'textarea' },
    { key: 'whatDidNotWork', label: 'What did not work', type: 'textarea' },
    { key: 'evidenceLevel', label: 'Evidence level', type: 'select', options: TOM_EVIDENCE_LEVELS, hint: 'Never present AI analysis as lived experience.' },
    { key: 'potentialApplication', label: 'Potential application to Tom', type: 'textarea' },
    { key: 'stages', label: 'Relevant TOM ENGINE v2 stage(s)', type: 'multi', options: TOM_STAGES },
    { key: 'safetyReview', label: 'Safety review', type: 'select', options: SAFETY_REVIEW },
    { key: 'safetyNotes', label: 'Safety review notes / limitations', type: 'textarea' },
    { key: 'approvedForKnowledgeBank', label: 'Approved for knowledge bank', type: 'select', options: APPROVAL },
  ];

  const blank = (): TomFields => ({
    entryType: 'Experience extraction', dateCaptured: todayLocal(), source: 'BAMBI', relatedTimelineId: '', subject: '', originalInformation: '', context: '', whatHappened: '', practicalObstacle: '',
    humanResponse: '', intervention: '', outcome: '', whatWorked: '', whatDidNotWork: '', evidenceLevel: 'Authentic human experience', potentialApplication: '', stages: [], safetyReview: 'Not reviewed', safetyNotes: '', approvedForKnowledgeBank: 'Pending',
  });

  const list = data.tom.filter((e) => matches(q, e.id, ...FIELD_KEYS.map((k) => e[k]))).sort((a, b) => b.dateCaptured.localeCompare(a.dateCaptured) || b.id.localeCompare(a.id));

  return (
    <section>
      <header className="page-head">
        <h1>Tom Development</h1>
        <button className="btn primary" onClick={() => setEditing('new')}>+ Knowledge intake</button>
      </header>
      <div className="card engine" aria-label="TOM ENGINE v2">
        <h3>TOM ENGINE v2 <small>(preserved — reference only)</small></h3>
        <ol className="chain">
          <li>Tom</li>
          <li>Safety Gate</li>
          <li>RSM<div className="sub-steps">{RSM.map((r) => <span key={r}>{r}</span>)}</div></li>
          <li>B.A.M.B.I.<div className="sub-steps">{BAMBI.map(([l, w], i) => <span key={i}><b>{l}</b> {w}</span>)}</div></li>
          <li>Intervention</li>
          <li>Stabilization</li>
          <li>Resources</li>
        </ol>
        <p className="meta">Tom stays a grounded, direct, observant, practical peer-support presence — not a generic chatbot, therapist or substitute for qualified professionals. Entries here are collected knowledge; they do not change Tom’s production identity or any existing Tom files. Changes to foundational Tom architecture need a rationale, evidence, risk review, preserved prior version and a dated change record.</p>
      </div>
      <div className="toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Search Tom knowledge" />
        <button className="btn sm" onClick={() => download(`tom-blc-knowledge-${todayLocal()}.md`, toMarkdown(list), 'text/markdown')}>Export (.md)</button>
        <button className="btn sm" onClick={() => download(`tom-blc-knowledge-${todayLocal()}.json`, JSON.stringify(list, null, 2))}>Export (.json)</button>
      </div>
      {list.length === 0 ? <Empty>No Tom knowledge entries yet. Use “+ Knowledge intake” (TOM-BLC template).</Empty> : (
        <ul className="cards">
          {list.map((e) => (
            <li key={e.id} className="card" data-testid="tom-card">
              <div className="card-top">
                <button className="link-title" onClick={() => setEditing(e)}><span className="mono">{e.id}</span> {e.subject}</button>
                <DemoBadge show={e.demo} />
              </div>
              <div className="row wrap">
                <Badge tone="muted">{e.entryType}</Badge><Badge tone="muted">{e.evidenceLevel}</Badge><Badge>{e.safetyReview}</Badge>
                <Badge tone={e.approvedForKnowledgeBank === 'Yes' ? 'good' : e.approvedForKnowledgeBank === 'No' ? 'bad' : 'warn'}>KB: {e.approvedForKnowledgeBank}</Badge>
                <span className="meta">v{e.version}</span>
              </div>
              {e.stages.length > 0 && <p className="meta">Stages: {e.stages.join(' · ')}</p>}
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <RecordEditor
          key={editing === 'new' ? 'new' : editing.id}
          title={editing === 'new' ? 'Knowledge intake (TOM-BLC)' : `Edit ${editing.id} (v${editing.version})${editing.demo ? ' DEMO' : ''}`}
          fields={fields}
          initial={(editing === 'new' ? blank() : snapshot(editing)) as unknown as Record<string, unknown>}
          onClose={() => setEditing(null)}
          deleteName={editing === 'new' ? undefined : `Tom entry ${editing.id}`}
          onDelete={editing === 'new' ? undefined : () => { remove('tom', editing.id, 'Tom entry'); setEditing(null); }}
          onSave={(v) => {
            const f = v as unknown as TomFields;
            if (editing === 'new') add('tom', { ...f, version: 1, versions: [] } as never, 'Tom entry');
            else update('tom', editing.id, { ...f, version: editing.version + 1, versions: [...editing.versions, { version: editing.version, savedAt: editing.updatedAt, snapshot: snapshot(editing) }] }, 'Tom entry');
            setEditing(null);
          }}
          extra={() =>
            editing !== 'new' && editing.versions.length > 0 ? (
              <details className="history" data-testid="tom-versions">
                <summary>Version history ({editing.versions.length} earlier)</summary>
                <ul>
                  {[...editing.versions].reverse().map((ver) => (
                    <li key={ver.version}>
                      <b>v{ver.version}</b> <small>{fmtDateTime(ver.savedAt)}</small> — {ver.snapshot.subject}
                      <pre className="pre">{toMarkdown([{ ...editing, ...ver.snapshot, version: ver.version }])}</pre>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null
          }
        />
      )}
    </section>
  );
}
