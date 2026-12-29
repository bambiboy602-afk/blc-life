// DEMONSTRATION DATA ONLY. Every record here is fictional, is flagged demo: true,
// shows a DEMO badge in the app, and is removed by Settings → "Remove all DEMO data".
// It contains no real personal information about anyone.
import type { Capture, Contribution, Handoff, KnowledgeItem, Mission, Reminder, TalkMessage, TimelineEntry, TomEntry } from './types';

function localDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function localDateTime(offsetDays: number, hh: number, mm = 0): string {
  return `${localDate(offsetDays)}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function buildDemoData() {
  const t = new Date().toISOString();
  const b = { createdAt: t, updatedAt: t, demo: true as const };

  const missions: Mission[] = [
    {
      ...b, id: 'DEMO-M-0001', name: 'DEMO — Get a monthly transit pass', description: 'Example mission: find the lowest-cost monthly bus/rail pass and the discount programs that apply.',
      priority: 'High', status: 'In progress', assignee: 'Hark', requiredActions: 'Research reduced-fare programs\nList required documents\nBAMBI decides whether to apply',
      dependencies: '', deadline: localDate(3), evidence: '', results: '', nextAction: 'Hark: compare pass prices and eligibility (research only, no purchase)', proposedBy: 'ChatGPT',
      approvalNeeded: true, approvedByBambi: false, history: [{ at: t, text: 'DEMO mission created' }],
    },
    {
      ...b, id: 'DEMO-M-0002', name: 'DEMO — Prepare résumé for warehouse roles', description: 'Example mission: draft a one-page résumé and pick three openings to review.',
      priority: 'Medium', status: 'Planned', assignee: 'ChatGPT', requiredActions: 'Draft résumé\nBAMBI reviews\nGemini collects openings', dependencies: 'DEMO-M-0001',
      deadline: localDate(10), evidence: '', results: '', nextAction: 'ChatGPT: draft résumé outline', proposedBy: 'Gemini', approvalNeeded: true, approvedByBambi: false, history: [{ at: t, text: 'DEMO mission created' }],
    },
    {
      ...b, id: 'DEMO-M-0003', name: 'DEMO — Replace lost ID card', description: 'Example of a blocked mission waiting on a document.', priority: 'Critical', status: 'Blocked',
      assignee: 'BAMBI', requiredActions: 'Locate birth certificate copy\nBook office visit', dependencies: '', deadline: localDate(-1), evidence: '', results: '',
      nextAction: 'BAMBI: find birth certificate copy', proposedBy: 'BAMBI', approvalNeeded: false, approvedByBambi: false, history: [{ at: t, text: 'DEMO mission created' }],
    },
  ];

  const ledger: Contribution[] = [
    { ...b, id: 'DEMO-C-0001', date: localDate(-2), participant: 'ChatGPT', missionId: 'DEMO-M-0001', action: 'Proposed the transit pass mission', result: 'Mission added', evidence: '', status: 'Proposed' },
    { ...b, id: 'DEMO-C-0002', date: localDate(-1), participant: 'Hark', missionId: 'DEMO-M-0001', action: 'Prepared a price comparison draft', result: 'Draft ready for review (not executed)', evidence: '', status: 'Prepared' },
    { ...b, id: 'DEMO-C-0003', date: localDate(-1), participant: 'Gemini', missionId: 'DEMO-M-0002', action: 'Collected three job openings', result: 'List shared with BAMBI', evidence: 'Links pasted into mission', status: 'Reported successful' },
    { ...b, id: 'DEMO-C-0004', date: localDate(0), participant: 'BAMBI', missionId: 'DEMO-M-0003', action: 'Called the ID office for hours', result: 'Office open weekdays 8–5', evidence: 'Call made by BAMBI', status: 'Independently verified' },
  ];

  const captures: Capture[] = [
    { ...b, id: 'DEMO-CAP-0001', occurredAt: localDateTime(-1, 9, 30), kind: 'Experience / observation', category: 'Transportation', description: 'DEMO: Bus was 25 minutes late; missed the start of an appointment.', people: '', location: '', missionId: 'DEMO-M-0001', feelings: '', sourceType: 'Directly reported', verification: 'Unverified', attachments: [] },
    { ...b, id: 'DEMO-CAP-0002', occurredAt: localDateTime(0, 8, 15), kind: 'Note', category: 'Employment', description: 'DEMO: Saw a hiring sign at a local warehouse; asked for the application link.', people: 'Example Warehouse Co. (fictional)', location: '', missionId: 'DEMO-M-0002', feelings: '', sourceType: 'Directly reported', verification: 'Pending verification', attachments: [] },
  ];

  const timeline: TimelineEntry[] = [
    { ...b, id: 'DEMO-TL-0001', date: localDate(-30), category: 'Education', title: 'DEMO — Enrolled in an online course', details: 'Fictional example entry.', evidence: '', captureIds: [], sourceType: 'Directly reported', verification: 'Unverified' },
    { ...b, id: 'DEMO-TL-0002', date: localDate(-7), category: 'Transportation', title: 'DEMO — Started using the bus daily', details: 'Fictional example entry.', evidence: '', captureIds: ['DEMO-CAP-0001'], sourceType: 'Directly reported', verification: 'Unverified' },
    { ...b, id: 'DEMO-TL-0003', date: localDate(-1), category: 'Collective intervention', title: 'DEMO — Collective opened transit mission', details: 'Fictional example entry.', evidence: 'DEMO-M-0001', captureIds: [], sourceType: 'Verified outcome', verification: 'Verified' },
  ];

  const knowledge: KnowledgeItem[] = [
    { ...b, id: 'DEMO-KB-0001', category: '10. Templates and operating procedures', title: 'DEMO — Handoff checklist', body: 'Every handoff states: task ID, background, desired result, constraints, required authorization, completion criteria, reporting destination.', tags: 'handoff, procedure', source: 'BLC LIFE demo', sourceType: 'Directly reported', attachments: [] },
    { ...b, id: 'DEMO-KB-0002', category: '4. Resources and research', title: 'DEMO — Reduced-fare transit programs', body: 'Fictional research note: many transit agencies offer reduced fares for eligible riders. Verify with the agency before relying on it.', tags: 'transit, discount', source: 'Example only', sourceType: 'AI interpretation', attachments: [] },
    { ...b, id: 'DEMO-KB-0003', category: '9. B.A.M.B.I. framework', title: 'DEMO — B.A.M.B.I. stages (reference card)', body: 'Baseline · Awareness · Mapping · Behavior · Integration.', tags: 'bambi, framework', source: 'BLC LIFE demo', sourceType: 'Directly reported', attachments: [] },
  ];

  const messages: TalkMessage[] = [
    { ...b, id: 'DEMO-MSG-0001', from: 'BAMBI', to: ['ChatGPT', 'Hark'], text: 'DEMO: Can we plan the transit pass this week?', missionId: 'DEMO-M-0001', pastedByBambi: false },
    { ...b, id: 'DEMO-MSG-0002', from: 'ChatGPT', to: ['BAMBI'], text: 'DEMO: Suggest Hark compares prices first; no purchase without approval.', missionId: 'DEMO-M-0001', pastedByBambi: true },
  ];

  const handoffs: Handoff[] = [
    { ...b, id: 'DEMO-H-0001', participant: 'Hark', missionId: 'DEMO-M-0001', title: 'DEMO — Compare transit pass prices', background: 'BAMBI rides the bus daily.', desiredResult: 'A short table of pass options and prices.', constraints: 'Research only. No purchases.', authorization: 'None needed for research. Purchase needs BAMBI approval.', completionCriteria: 'Table with at least 3 options and sources.', reportingDestination: 'BLC LIFE → Talk → this handoff (paste result)', status: 'Delivered manually', returnedResult: '' },
  ];

  const reminders: Reminder[] = [
    { ...b, id: 'DEMO-R-0001', title: 'DEMO — Counselor appointment', kind: 'Appointment', when: localDateTime(1, 10, 0), notes: 'Fictional example.', done: false },
    { ...b, id: 'DEMO-R-0002', title: 'DEMO — Submit timesheet', kind: 'Reminder', when: localDateTime(0, 17, 0), notes: '', done: false },
  ];

  const tom: TomEntry[] = [
    {
      ...b, id: 'DEMO-TOM-BLC-001', entryType: 'Lesson learned', dateCaptured: localDate(-1), source: 'BAMBI', relatedTimelineId: 'DEMO-TL-0002', subject: 'DEMO — Late buses and appointments',
      originalInformation: 'Fictional example.', context: 'Relying on one bus route.', whatHappened: 'Bus late, appointment missed.', practicalObstacle: 'No backup route.', humanResponse: '',
      intervention: 'Plan one earlier bus.', outcome: 'Not yet tested.', whatWorked: '', whatDidNotWork: '', evidenceLevel: 'Human-reported recollection',
      potentialApplication: 'Tom can suggest a buffer trip when transit is the only option.', stages: ['RSM Locate', 'RSM Reduce', 'Resources'], safetyReview: 'Not reviewed', safetyNotes: '',
      approvedForKnowledgeBank: 'Pending', version: 1, versions: [],
    },
  ];

  return { missions, ledger, captures, timeline, knowledge, messages, handoffs, reminders, tom };
}
