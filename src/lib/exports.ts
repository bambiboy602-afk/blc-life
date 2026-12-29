// Builds the readable (.md) and machine (.json) exports BLC LIFE writes to the Command Center,
// and runs the sync. Attachment files (photos/audio/documents) are NEVER uploaded; only their names.
import type { Data, KnowledgeItem, TomEntry } from './types';
import { COMMAND_CENTER, type SectionKey } from './config';
import { handoffFileName, handoffMarkdown } from './handoff';
import { type DriveCtx, type DriveFile, listAppFiles, upsertAppFile } from './drive';

export const EXPORT_PREFIX = 'BLC LIFE app export — ';
export const ALL_DATA_NAME = EXPORT_PREFIX + 'All data.json';

export interface ExportFile { section: SectionKey; name: string; mimeType: string; kind: string; content: string }

export type SyncPart = 'status' | 'timeline' | 'captures' | 'missions' | 'handoffs' | 'talk' | 'ledger' | 'knowledge' | 'tom' | 'alldata';
export const SYNC_PARTS: { key: SyncPart; label: string; section: SectionKey; personal: boolean }[] = [
  { key: 'status', label: 'Status summary', section: 's00', personal: false },
  { key: 'alldata', label: 'All data (JSON, no attachment files) — needed for "Import from Command Center"', section: 's00', personal: true },
  { key: 'timeline', label: 'Life timeline', section: 's01', personal: true },
  { key: 'captures', label: 'Captures (personal records, incl. reported feelings)', section: 's01', personal: true },
  { key: 'missions', label: 'Missions + reminders', section: 's02', personal: false },
  { key: 'handoffs', label: 'Handoffs (one file each; Hark = HARK-HANDOFF-*.md)', section: 's02', personal: false },
  { key: 'talk', label: 'Talk conversation log', section: 's02', personal: true },
  { key: 'ledger', label: 'Contribution ledger (app ledger)', section: 's03', personal: false },
  { key: 'knowledge', label: 'Knowledge bank', section: 's04', personal: false },
  { key: 'tom', label: 'Tom development entries', section: 's05', personal: false },
];

const json = (v: unknown) => JSON.stringify(v, null, 2);
const head = (title: string, d: Data) =>
  `# ${title}\n\nWritten by the BLC LIFE app on ${new Date().toISOString()} (app-owned export; re-syncing replaces only this file).\n${countDemo(d) ? `Includes records marked (DEMO) — fictional demonstration data.\n` : ''}Source of truth for these records: BLC LIFE on BAMBI's phone. AI interpretation is labeled where present.\n\n`;
function countDemo(d: Data): number {
  return (['captures', 'timeline', 'missions', 'ledger', 'knowledge', 'messages', 'handoffs', 'reminders', 'tom'] as const).reduce((n, k) => n + (d[k] as { demo?: boolean }[]).filter((r) => r.demo).length, 0);
}
const dm = (x: { demo?: boolean }) => (x.demo ? ' (DEMO)' : '');
const att = (a?: { name: string }[]) => (a && a.length ? a.map((x) => x.name).join(', ') : '—');

export function knowledgeMarkdown(items: KnowledgeItem[]): string {
  return items
    .map((k) => `## ${k.id} — ${k.title}${k.demo ? ' (DEMO)' : ''}\n\n- Category: ${k.category}\n- Source: ${k.source || '—'} (${k.sourceType})\n- Tags: ${k.tags || '—'}\n\n${k.body}\n`)
    .join('\n---\n\n');
}

export function tomMarkdown(items: TomEntry[]): string {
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

const OPEN = (s: string) => !['Completed', 'Verified', 'Cancelled'].includes(s);

export function buildExports(d: Data, parts: SyncPart[]): ExportFile[] {
  const on = (p: SyncPart) => parts.includes(p);
  const out: ExportFile[] = [];
  const add = (section: SectionKey, base: string, kind: string, md: string | null, data: unknown) => {
    if (md !== null) out.push({ section, name: `${EXPORT_PREFIX}${base}.md`, mimeType: 'text/markdown', kind, content: md });
    if (data !== null) out.push({ section, name: `${EXPORT_PREFIX}${base}.json`, mimeType: 'application/json', kind, content: json({ schema: 'blc-life-section', section: kind, exportedAt: new Date().toISOString(), records: data }) });
  };
  const missions = [...d.missions].sort((a, b) => a.id.localeCompare(b.id));
  if (on('status')) {
    const open = missions.filter((m) => OPEN(m.status));
    const md = head('BLC LIFE — current status summary', d) +
      `## Open missions (${open.length})\n\n` + (open.map((m) => `- **${m.id}** ${m.name}${dm(m)} — ${m.status}, ${m.priority}, → ${m.assignee}${m.deadline ? `, due ${m.deadline}` : ''}${m.approvalNeeded && !m.approvedByBambi ? ' — NEEDS BAMBI APPROVAL' : ''}\n  - Next action: ${m.nextAction || '—'}`).join('\n') || '- none') +
      `\n\n## Open handoffs\n\n` + (d.handoffs.filter((h) => h.status !== 'Closed').map((h) => `- **${h.id}** → ${h.participant}: ${h.title}${dm(h)} — ${h.status}`).join('\n') || '- none') +
      `\n\n## Open reminders / appointments\n\n` + (d.reminders.filter((r) => !r.done).sort((a, b) => a.when.localeCompare(b.when)).map((r) => `- ${r.when} — ${r.kind}: ${r.title}${dm(r)}`).join('\n') || '- none') +
      `\n\n## Record counts\n\n` + (['captures', 'timeline', 'missions', 'ledger', 'knowledge', 'messages', 'handoffs', 'reminders', 'tom'] as const).map((k) => `- ${k}: ${d[k].length}`).join('\n') + '\n';
    add('s00', 'Status summary', 'status', md, null);
  }
  if (on('alldata')) {
    out.push({ section: 's00', name: ALL_DATA_NAME, mimeType: 'application/json', kind: 'alldata', content: json({ ...d, exportedAt: new Date().toISOString(), exportedTo: 'Google Drive Command Center', files: {}, note: 'Attachment files are not uploaded to Drive; records keep only their names.' }) });
  }
  if (on('timeline')) {
    const t = [...d.timeline].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
    add('s01', 'Life timeline', 'timeline', head('BLC LIFE — Life timeline', d) + (t.map((e) => `## ${e.date} — ${e.title}${dm(e)}\n\n- ID: ${e.id} · Category: ${e.category}\n- Source: ${e.sourceType} · Verification: ${e.verification}\n- Evidence: ${e.evidence || '—'} · Linked captures: ${e.captureIds.join(', ') || '—'}\n\n${e.details || ''}\n`).join('\n') || '_No timeline entries._\n'), t);
  }
  if (on('captures')) {
    const c = [...d.captures].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
    add('s01', 'Captures', 'captures', head('BLC LIFE — Life experience captures', d) + (c.map((e) => `## ${e.occurredAt} — ${e.kind}: ${e.category}${dm(e)}\n\n- ID: ${e.id} · Mission: ${e.missionId || '—'}\n- People/organizations: ${e.people || '—'}${e.location ? `\n- Location (voluntarily provided): ${e.location}` : ''}\n- Source: ${e.sourceType} · Verification: ${e.verification}\n- Attachments (kept on phone, not uploaded): ${att(e.attachments)}\n\n${e.description}\n${e.feelings ? `\n**Human-reported thoughts/feelings:** ${e.feelings}\n` : ''}`).join('\n') || '_No captures._\n'), c);
  }
  if (on('missions')) {
    add('s02', 'Missions', 'missions', head('BLC LIFE — Mission Center', d) + (missions.map((m) => `## ${m.id} — ${m.name}${dm(m)}\n\n- Status: ${m.status} · Priority: ${m.priority} · Assigned: ${m.assignee}\n- Deadline: ${m.deadline || '—'} · Dependencies: ${m.dependencies || '—'}\n- Needs BAMBI approval: ${m.approvalNeeded ? (m.approvedByBambi ? 'yes — approved' : 'YES — NOT YET APPROVED') : 'no'}\n- Next action: ${m.nextAction || '—'}\n\n${m.description || ''}\n\n**Required actions:** ${m.requiredActions || '—'}\n\n**Evidence:** ${m.evidence || '—'}\n\n**Results:** ${m.results || '—'}\n`).join('\n') || '_No missions._\n'), missions);
    const r = [...d.reminders].sort((a, b) => a.when.localeCompare(b.when));
    add('s02', 'Reminders and appointments', 'reminders', head('BLC LIFE — Reminders and appointments', d) + (r.map((x) => `- ${x.when} — ${x.kind}: ${x.title}${dm(x)}${x.done ? ' (done)' : ''}${x.notes ? ` — ${x.notes}` : ''}`).join('\n') || '_None._') + '\n', r);
  }
  if (on('handoffs')) {
    for (const h of d.handoffs) out.push({ section: 's02', name: handoffFileName(h), mimeType: 'text/markdown', kind: 'handoff', content: handoffMarkdown(d, h) });
    add('s02', 'Handoffs', 'handoffs', null, d.handoffs);
  }
  if (on('talk')) {
    const msgs = [...d.messages].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    add('s02', 'Talk log', 'talk', head('BLC LIFE — Talk conversation log', d) + (msgs.map((m) => `**[${m.createdAt}] ${m.from}${m.pastedByBambi ? ' (pasted by BAMBI)' : ''}${m.viaApi ? ' (Gemini API reply — AI interpretation)' : ''} → ${m.to.join(', ')}${m.missionId ? ` [${m.missionId}]` : ''}${dm(m)}**\n\n${m.text}\n`).join('\n') || '_No messages._\n'), msgs);
  }
  if (on('ledger')) {
    const l = [...d.ledger].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    add('s03', 'Contribution ledger', 'ledger', head('BLC LIFE — Contribution ledger (app records)', d) + 'App ledger IDs (C-0001…) are separate from the hand-kept "03 — BLC Contribution Ledger" Doc (BLC-C-001…), which this app never edits.\n\n| ID | Date | Participant | Mission | Action | Result | Evidence | Status |\n|---|---|---|---|---|---|---|---|\n' + l.map((c) => `| ${c.id}${dm(c)} | ${c.date} | ${c.participant} | ${c.missionId || '—'} | ${c.action.replace(/\|/g, '/')} | ${(c.result || '—').replace(/\|/g, '/')} | ${(c.evidence || '—').replace(/\|/g, '/')} | ${c.status} |`).join('\n') + '\n', l);
  }
  if (on('knowledge')) add('s04', 'Knowledge bank', 'knowledge', head('BLC LIFE — Knowledge bank', d) + (knowledgeMarkdown(d.knowledge) || '_No knowledge records._') + '\n', d.knowledge.map((k) => ({ ...k, attachments: k.attachments.map((a) => ({ name: a.name, type: a.type, size: a.size })) })));
  if (on('tom')) add('s05', 'Tom development', 'tom', head('BLC LIFE — Tom development entries (TOM ENGINE v2 preserved)', d) + (tomMarkdown(d.tom) || '_No Tom entries._') + '\n', d.tom);
  return out;
}

export type Folders = Record<SectionKey, { id: string; name: string }>;
export const DEFAULT_FOLDERS: Folders = { s00: COMMAND_CENTER.s00, s01: COMMAND_CENTER.s01, s02: COMMAND_CENTER.s02, s03: COMMAND_CENTER.s03, s04: COMMAND_CENTER.s04, s05: COMMAND_CENTER.s05 };

export interface SyncItem { section: SectionKey; folderName: string; name: string; ok: boolean; action?: 'created' | 'updated'; id?: string; link?: string; error?: string; status?: number }

export async function syncToDrive(ctx: DriveCtx, files: ExportFile[], folders: Folders = DEFAULT_FOLDERS, onProgress?: (done: number, total: number) => void): Promise<SyncItem[]> {
  const results: SyncItem[] = [];
  const cache: Partial<Record<SectionKey, DriveFile[]>> = {};
  let i = 0;
  for (const f of files) {
    const folder = folders[f.section];
    try {
      if (!cache[f.section]) cache[f.section] = await listAppFiles(ctx, folder.id);
      const r = await upsertAppFile(ctx, folder.id, f.name, f.content, f.mimeType, f.kind, cache[f.section]);
      if (r.action === 'created') cache[f.section]!.push(r.file);
      results.push({ section: f.section, folderName: folder.name, name: f.name, ok: true, action: r.action, id: r.file.id, link: r.file.webViewLink });
    } catch (e) {
      const err = e as { message?: string; status?: number };
      results.push({ section: f.section, folderName: folder.name, name: f.name, ok: false, error: err.message || String(e), status: err.status });
    }
    onProgress?.(++i, files.length);
  }
  return results;
}

/** A sync failure that means "drive.file may not write into a folder this app did not create". */
export function looksLikeFolderPermission(items: SyncItem[]): boolean {
  return items.some((r) => !r.ok && (r.status === 404 || r.status === 403) && /parent|not found|insufficient|permission/i.test(r.error || ''));
}
