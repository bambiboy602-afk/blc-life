import { useState } from 'react';
import { useStore } from '../lib/store';
import { KNOWLEDGE_CATEGORIES, SOURCE_TYPES, type AttachmentRef, type KnowledgeItem } from '../lib/types';
import { AttachmentList, AttachmentPicker, Badge, DemoBadge, Empty, SearchBox, download, matches, todayLocal, type FieldSpec } from '../lib/ui';
import { RecordEditor } from '../lib/editor';
import { getFile } from '../lib/attachments';

const FIELDS: FieldSpec[] = [
  { key: 'category', label: 'Category', type: 'select', options: KNOWLEDGE_CATEGORIES },
  { key: 'title', label: 'Title', type: 'text', required: true },
  { key: 'body', label: 'Content', type: 'textarea', rows: 6 },
  { key: 'tags', label: 'Tags (comma-separated)', type: 'text' },
  { key: 'source', label: 'Source (where this came from)', type: 'text' },
  { key: 'sourceType', label: 'Source type', type: 'select', options: SOURCE_TYPES },
];

function toMarkdown(items: KnowledgeItem[]): string {
  return items
    .map((k) => `## ${k.id} — ${k.title}${k.demo ? ' (DEMO)' : ''}\n\n- Category: ${k.category}\n- Source: ${k.source || '—'} (${k.sourceType})\n- Tags: ${k.tags || '—'}\n\n${k.body}\n`)
    .join('\n---\n\n');
}

export default function Knowledge() {
  const { data, add, update, remove } = useStore();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [editing, setEditing] = useState<KnowledgeItem | 'new' | null>(null);
  const list = data.knowledge
    .filter((k) => (!cat || k.category === cat) && matches(q, k.id, k.title, k.body, k.tags, k.source, k.category, k.attachments.map((a) => a.name)))
    .sort((a, b) => KNOWLEDGE_CATEGORIES.indexOf(a.category as never) - KNOWLEDGE_CATEGORIES.indexOf(b.category as never) || a.title.localeCompare(b.title));

  return (
    <section>
      <header className="page-head">
        <h1>Knowledge Bank</h1>
        <button className="btn primary" onClick={() => setEditing('new')}>+ Add knowledge</button>
      </header>
      <p className="sub">Local working copy. The Google Drive / NotebookLM Master Knowledge Vault stays the external source of truth; nothing here overwrites it.</p>
      <div className="toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Search knowledge" />
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>
          {KNOWLEDGE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div className="row wrap">
        <button className="btn sm" onClick={() => download(`blc-knowledge-${todayLocal()}.md`, toMarkdown(list), 'text/markdown')}>Export shown (.md)</button>
        <button className="btn sm" onClick={() => download(`blc-knowledge-${todayLocal()}.json`, JSON.stringify(list, null, 2))}>Export shown (.json)</button>
        <span className="meta" data-testid="kb-count">{list.length} shown</span>
      </div>
      {list.length === 0 ? <Empty>{q ? 'No knowledge matches that search.' : 'No knowledge records yet.'}</Empty> : (
        <ul className="cards">
          {list.map((k) => (
            <li key={k.id} className="card" data-testid="kb-card">
              <div className="card-top">
                <button className="link-title" onClick={() => setEditing(k)}><span className="mono">{k.id}</span> {k.title}</button>
                <DemoBadge show={k.demo} />
              </div>
              <div className="row wrap"><Badge tone="muted">{k.category}</Badge><Badge>{k.sourceType}</Badge>{k.tags && <span className="meta">#{k.tags.split(',').map((t) => t.trim()).filter(Boolean).join(' #')}</span>}</div>
              {k.body && <p className="meta clamp">{k.body}</p>}
              {k.attachments.length > 0 && <AttachmentList items={k.attachments} />}
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <RecordEditor
          key={editing === 'new' ? 'new' : editing.id}
          title={editing === 'new' ? 'Add knowledge' : `Edit ${editing.id}${editing.demo ? ' (DEMO)' : ''}`}
          fields={FIELDS}
          initial={(editing === 'new' ? { category: KNOWLEDGE_CATEGORIES[3], title: '', body: '', tags: '', source: '', sourceType: 'Directly reported', attachments: [] } : editing) as unknown as Record<string, unknown>}
          onClose={() => setEditing(null)}
          deleteName={editing === 'new' ? undefined : `Knowledge ${editing.id}`}
          onDelete={editing === 'new' ? undefined : () => { remove('knowledge', editing.id, 'Knowledge'); setEditing(null); }}
          onSave={(v) => {
            if (editing === 'new') add('knowledge', v as unknown as KnowledgeItem, 'Knowledge');
            else update('knowledge', editing.id, v as unknown as KnowledgeItem, 'Knowledge');
            setEditing(null);
          }}
          extra={(v, set) => (
            <AttachmentPicker
              value={(v.attachments as AttachmentRef[]) || []}
              accept=".pdf,.doc,.docx,.txt,.md,.json,.csv,image/*"
              label="Upload document"
              onChange={async (a) => {
                set('attachments', a);
                // Plain-text documents: copy their text into Content (if empty) so they are searchable.
                const added = a.filter((x) => !((v.attachments as AttachmentRef[]) || []).some((o) => o.id === x.id));
                for (const f of added) {
                  if (/\.(txt|md|csv|json)$/i.test(f.name) || f.type.startsWith('text/')) {
                    const b = await getFile(f.id);
                    if (b && !String(v.body || '').trim()) set('body', await b.text());
                    if (!String(v.title || '').trim()) set('title', f.name);
                  }
                }
              }}
            />
          )}
        />
      )}
    </section>
  );
}
