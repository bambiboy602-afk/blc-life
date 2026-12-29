import type { Data, Handoff } from './types';

/** Plain-text handoff block (used for copy/paste and for Command Center handoff files). */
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

/** File name used in Command Center folder 02 for a handoff. Hark handoffs use the HARK-HANDOFF- prefix Hark looks for. */
export function handoffFileName(h: Handoff): string {
  const safe = (s: string) => s.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  const prefix = h.participant === 'Hark' ? 'HARK-HANDOFF' : h.participant === 'ChatGPT' ? 'CHATGPT-HANDOFF' : h.participant === 'Gemini' ? 'GEMINI-HANDOFF' : 'BLC-HANDOFF';
  return `${prefix}-${h.id}${h.demo && !h.id.startsWith('DEMO') ? ' (DEMO)' : ''} — ${safe(h.title) || 'untitled'}.md`;
}

export function handoffMarkdown(d: Data, h: Handoff): string {
  return [
    `# ${h.participant} handoff ${h.id}${h.demo ? ' (DEMO — fictional)' : ''}`,
    ``,
    `Status in BLC LIFE: **${h.status}** · Written by the BLC LIFE app (app-owned file; re-saving replaces only this file).`,
    `Return path: put the result in BLC LIFE → TALK → handoff ${h.id} → "Returned result" (BAMBI pastes it), or reply in this Drive folder as a new file named "RESULT-${h.id}.md".`,
    ``,
    '```text',
    handoffBlock(d, h),
    '```',
    ...(h.returnedResult ? [``, `## Returned result (as pasted by BAMBI)`, ``, h.returnedResult] : []),
    ``,
  ].join('\n');
}
