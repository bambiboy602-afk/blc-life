import type { Data, Mission } from './types';
import { CLOSED_MISSION } from './types';
import { todayLocal } from './ui';

export function missionSelect(d: Data) {
  const options = d.missions.map((m) => m.id);
  const labels: Record<string, string> = {};
  d.missions.forEach((m) => (labels[m.id] = `${m.id} — ${m.name}`));
  return { options, labels };
}

export function missionName(d: Data, id: string): string {
  const m = d.missions.find((x) => x.id === id);
  return m ? `${m.id} — ${m.name}` : id;
}

export function isOpen(m: Mission) {
  return !CLOSED_MISSION.includes(m.status);
}

export interface AttentionItem {
  level: 'urgent' | 'soon' | 'info';
  text: string;
  route: string;
  demo?: boolean;
}

/** Rule-based checks (not AI). Every item comes from a record the user or collective entered. */
export function attention(d: Data): AttentionItem[] {
  const out: AttentionItem[] = [];
  const today = todayLocal();
  const now = new Date();
  const byId = new Map(d.missions.map((m) => [m.id, m]));

  for (const m of d.missions.filter(isOpen)) {
    if (m.deadline && m.deadline < today) out.push({ level: 'urgent', text: `${m.id} "${m.name}" is past its deadline (${m.deadline}).`, route: `missions/${m.id}`, demo: m.demo });
    else if (m.deadline && m.deadline === today) out.push({ level: 'urgent', text: `${m.id} "${m.name}" is due today.`, route: `missions/${m.id}`, demo: m.demo });
    if (m.status === 'Blocked') out.push({ level: 'urgent', text: `${m.id} "${m.name}" is blocked.${m.nextAction ? ' Next: ' + m.nextAction : ''}`, route: `missions/${m.id}`, demo: m.demo });
    if (m.approvalNeeded && !m.approvedByBambi) out.push({ level: 'soon', text: `${m.id} needs BAMBI's approval before consequential action.`, route: `missions/${m.id}`, demo: m.demo });
    const deps = m.dependencies.split(/[,\s]+/).map((s) => s.trim()).filter(Boolean);
    for (const dep of deps) {
      const dm = byId.get(dep);
      if (!dm) out.push({ level: 'info', text: `${m.id} depends on ${dep}, which does not exist.`, route: `missions/${m.id}`, demo: m.demo });
      else if (!['Completed', 'Verified'].includes(dm.status)) out.push({ level: 'info', text: `${m.id} is waiting on ${dep} (${dm.status}).`, route: `missions/${m.id}`, demo: m.demo });
    }
    if (!m.nextAction.trim()) out.push({ level: 'info', text: `${m.id} has no next action recorded.`, route: `missions/${m.id}`, demo: m.demo });
  }
  for (const r of d.reminders.filter((r) => !r.done)) {
    if (r.when && new Date(r.when) < now) out.push({ level: 'urgent', text: `${r.kind} "${r.title}" time has passed and it is not marked done.`, route: 'home', demo: r.demo });
  }
  for (const h of d.handoffs) {
    if (['Delivered manually', 'In progress'].includes(h.status)) out.push({ level: 'soon', text: `Handoff ${h.id} to ${h.participant} is waiting for a returned result.`, route: 'talk', demo: h.demo });
  }
  const pending = d.captures.filter((c) => c.verification === 'Pending verification');
  if (pending.length) out.push({ level: 'info', text: `${pending.length} capture record(s) pending verification.`, route: 'capture', demo: pending.every((c) => c.demo) });
  const reported = d.ledger.filter((c) => c.status === 'Reported successful');
  if (reported.length) out.push({ level: 'info', text: `${reported.length} contribution(s) reported successful but not independently verified.`, route: 'more/ledger', demo: reported.every((c) => c.demo) });
  const rank = { urgent: 0, soon: 1, info: 2 };
  return out.sort((a, b) => rank[a.level] - rank[b.level]);
}
