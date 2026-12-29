// Structured data models for BLC LIFE (Phase 1, local-first).

export const PARTICIPANTS = ['BAMBI', 'Gemini', 'ChatGPT', 'Hark'] as const;
export type Participant = (typeof PARTICIPANTS)[number];
export const AI_PARTICIPANTS = ['Gemini', 'ChatGPT', 'Hark'] as const;
export type AIParticipant = (typeof AI_PARTICIPANTS)[number];

export const PARTICIPANT_ROLES: Record<AIParticipant, string[]> = {
  Gemini: ['Primary daily intake', 'Conversation and voice interaction', 'Initial experience capture', 'Independent research and analysis', 'Human-facing coordination'],
  ChatGPT: ['Collective director', 'Strategic planning', 'Problem-solving', 'Documentation and quality control', 'Tom knowledge architecture'],
  Hark: ['Browser and computer operations', 'Application and file administration', 'Research and operational execution', 'Verification and reporting'],
};

export interface AttachmentRef {
  id: string; // key in IndexedDB
  name: string;
  type: string;
  size: number;
}

interface Base {
  id: string;
  createdAt: string;
  updatedAt: string;
  demo?: boolean;
}

// ---------- Capture ----------
export const CAPTURE_KINDS = ['Text', 'Voice recording', 'Photograph', 'Document', 'Note', 'Important conversation', 'Experience / observation'] as const;
export const CAPTURE_CATEGORIES = ['Housing', 'Employment', 'Education', 'Recovery and support', 'Legal and administrative', 'Transportation', 'Financial', 'Health', 'Relationships', 'Personal achievement', 'Problem / setback', 'Other'] as const;
export const SOURCE_TYPES = ['Directly reported', 'Uploaded evidence', 'AI interpretation', 'Verified outcome'] as const;
export const VERIFICATION_STATUSES = ['Unverified', 'Pending verification', 'Verified', 'Disputed'] as const;

export interface Capture extends Base {
  occurredAt: string; // local datetime "YYYY-MM-DDTHH:mm"
  kind: string;
  category: string;
  description: string;
  people: string;
  location: string; // only when voluntarily provided
  missionId: string;
  feelings: string; // human-reported only
  sourceType: string;
  verification: string;
  attachments: AttachmentRef[];
}

// ---------- Timeline ----------
export const TIMELINE_CATEGORIES = ['Important event', 'Housing', 'Employment', 'Education', 'Recovery and support milestone', 'Legal and administrative', 'Transportation', 'Financial stability', 'Personal achievement', 'Problem / setback', 'Collective intervention'] as const;

export interface TimelineEntry extends Base {
  date: string; // YYYY-MM-DD
  category: string;
  title: string;
  details: string;
  evidence: string; // free-text links / references
  captureIds: string[]; // linked capture records
  sourceType: string;
  verification: string;
}

// ---------- Missions ----------
export const MISSION_STATUSES = ['Identified', 'Analyzing', 'Planned', 'Assigned', 'In progress', 'Waiting', 'Blocked', 'Completed', 'Verified', 'Cancelled'] as const;
export const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'] as const;
export const CLOSED_MISSION = ['Completed', 'Verified', 'Cancelled'];

export interface MissionEvent {
  at: string;
  text: string;
}

export interface Mission extends Base {
  name: string;
  description: string;
  priority: string;
  status: string;
  assignee: string;
  requiredActions: string;
  dependencies: string; // comma-separated mission IDs
  deadline: string; // YYYY-MM-DD or ''
  evidence: string;
  results: string;
  nextAction: string;
  proposedBy: string;
  approvalNeeded: boolean; // consequential action needs BAMBI approval
  approvedByBambi: boolean;
  history: MissionEvent[];
}

// ---------- Ledger ----------
export const LEDGER_STATUSES = ['Proposed', 'Prepared', 'Executed', 'Reported successful', 'Independently verified'] as const;

export interface Contribution extends Base {
  date: string;
  participant: string;
  missionId: string;
  action: string;
  result: string;
  evidence: string;
  status: string;
}

// ---------- Knowledge ----------
export const KNOWLEDGE_CATEGORIES = [
  '1. BLC mission and operating charter',
  '2. BAMBI life information',
  '3. Active missions',
  '4. Resources and research',
  '5. Verified contacts and organizations',
  '6. Lessons learned',
  '7. AI contribution records',
  '8. Tom knowledge',
  '9. B.A.M.B.I. framework',
  '10. Templates and operating procedures',
] as const;

export interface KnowledgeItem extends Base {
  category: string;
  title: string;
  body: string;
  tags: string;
  source: string;
  sourceType: string;
  attachments: AttachmentRef[];
}

// ---------- Talk ----------
export interface TalkMessage extends Base {
  from: string; // BAMBI or a participant (when BAMBI pastes a reply)
  to: string[];
  text: string;
  missionId: string;
  pastedByBambi: boolean; // true when a participant reply was pasted in manually
  viaApi?: boolean; // true when the reply came from the Gemini API inside BLC LIFE (AI interpretation)
}

export const HANDOFF_STATUSES = ['Draft', 'Copied', 'Delivered manually', 'In progress', 'Result returned', 'Closed'] as const;

export interface Handoff extends Base {
  participant: string;
  missionId: string;
  title: string;
  background: string;
  desiredResult: string;
  constraints: string;
  authorization: string;
  completionCriteria: string;
  reportingDestination: string;
  status: string;
  returnedResult: string;
}

// ---------- Reminders / appointments ----------
export const REMINDER_KINDS = ['Appointment', 'Commitment', 'Reminder'] as const;
export interface Reminder extends Base {
  title: string;
  kind: string;
  when: string; // local datetime
  notes: string;
  done: boolean;
}

// ---------- Tom ----------
export const TOM_ENTRY_TYPES = ['Experience extraction', 'Knowledge development', 'Practical peer-support example', 'Communication example', 'Lesson learned'] as const;
export const TOM_SOURCES = ['BAMBI', 'Gemini', 'ChatGPT', 'Hark', 'External evidence'] as const;
export const TOM_EVIDENCE_LEVELS = ['Authentic human experience', 'Human-reported recollection', 'Independently verified facts', 'Observed practical outcomes', 'AI analysis', 'Proposed Tom behavior', 'Tested Tom behavior', 'Validated improvements'] as const;
export const TOM_STAGES = ['Safety Gate', 'RSM Observe', 'RSM Locate', 'RSM Reduce', 'RSM Expand', 'RSM Boundary', 'B.A.M.B.I.', 'Intervention', 'Stabilization', 'Resources'] as const;
export const SAFETY_REVIEW = ['Not reviewed', 'Under review', 'Passed', 'Needs changes', 'Not suitable'] as const;
export const APPROVAL = ['Pending', 'Yes', 'No'] as const;

export interface TomFields {
  entryType: string;
  dateCaptured: string;
  source: string;
  relatedTimelineId: string;
  subject: string;
  originalInformation: string;
  context: string;
  whatHappened: string;
  practicalObstacle: string;
  humanResponse: string;
  intervention: string;
  outcome: string;
  whatWorked: string;
  whatDidNotWork: string;
  evidenceLevel: string;
  potentialApplication: string;
  stages: string[];
  safetyReview: string;
  safetyNotes: string;
  approvedForKnowledgeBank: string;
}

export interface TomVersion {
  version: number;
  savedAt: string;
  snapshot: TomFields;
}

export interface TomEntry extends Base, TomFields {
  version: number;
  versions: TomVersion[];
}

// ---------- Activity ----------
export interface Activity {
  id: string;
  at: string;
  text: string;
  demo?: boolean;
}

export interface Settings {
  theme: 'system' | 'dark' | 'light';
  pinHash: string; // SHA-256 of optional PIN ('' = no PIN). Privacy screen only, NOT encryption.
}

export interface Data {
  schema: 'blc-life';
  schemaVersion: 1;
  counters: Record<string, number>;
  captures: Capture[];
  timeline: TimelineEntry[];
  missions: Mission[];
  ledger: Contribution[];
  knowledge: KnowledgeItem[];
  messages: TalkMessage[];
  handoffs: Handoff[];
  reminders: Reminder[];
  tom: TomEntry[];
  activity: Activity[];
  settings: Settings;
}

export type CollectionKey = 'captures' | 'timeline' | 'missions' | 'ledger' | 'knowledge' | 'messages' | 'handoffs' | 'reminders' | 'tom';

export const ID_PREFIX: Record<CollectionKey, string> = {
  captures: 'CAP',
  timeline: 'TL',
  missions: 'M',
  ledger: 'C',
  knowledge: 'KB',
  messages: 'MSG',
  handoffs: 'H',
  reminders: 'R',
  tom: 'TOM-BLC',
};
