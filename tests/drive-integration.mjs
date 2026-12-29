// BLC LIFE Phase 2 — integration test of the app's own Drive / Calendar code against the REAL Google APIs.
// It runs the same src/lib modules the app ships (bundled with esbuild), with DEMO data, into a TEMPORARY
// test folder (never the real Command Center section folders), then trashes that folder.
// The access token comes from the caller (TOKEN env, default 'gateway' for a credential-injecting proxy).
// It does NOT test Google sign-in in the browser (that needs the OAuth client ID).
// Usage: node build-lib.mjs && TOKEN=... node drive-integration.mjs
import fs from 'node:fs';
import path from 'node:path';
import { buildExports, syncToDrive, SYNC_PARTS, ALL_DATA_NAME } from './.build/lib.mjs';
import { createFolder, listAppFiles, readFileText, trashFile, getFolder, upsertAppFile } from './.build/lib.mjs';
import { upcomingEvents } from './.build/lib.mjs';
import { buildDemoData, COMMAND_CENTER } from './.build/lib.mjs';

const token = process.env.TOKEN || 'gateway';
const ctx = { token };
const results = [];
const rec = (name, pass, detail = '') => { results.push({ name, pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); };
async function step(name, fn) { try { rec(name, true, (await fn()) || ''); } catch (e) { rec(name, false, String(e?.message || e).split('\n')[0]); } }
const assert = (c, m) => { if (!c) throw new Error(m); };

function emptyData() {
  return { schema: 'blc-life', schemaVersion: 1, counters: {}, captures: [], timeline: [], missions: [], ledger: [], knowledge: [], messages: [], handoffs: [], reminders: [], tom: [], activity: [], settings: { theme: 'system', pinHash: '' } };
}
const data = { ...emptyData(), ...buildDemoData() };
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
// The run is split in two parts (PART=1, then PART=2) so each stays under a 2-minute sandbox limit.
const PART = process.env.PART || 'all';
const STATE = '.build/state.json';
let root;
let folders = {};
const p1 = PART === 'all' || PART === '1';
const p2 = PART === 'all' || PART === '2';
if (!p1) ({ root, folders, decoyId, firstIds } = JSON.parse(fs.readFileSync(STATE, 'utf8')));

if (p1) await step('Real Command Center folders exist and match config (read-only check)', async () => {
  const out = [];
  for (const [k, v] of Object.entries(COMMAND_CENTER)) {
    const f = await getFolder(ctx, v.id);
    assert(f.name === v.name, `${k}: expected "${v.name}", got "${f.name}"`);
    assert(f.mimeType === 'application/vnd.google-apps.folder', `${k} is not a folder`);
    out.push(k);
  }
  return `${out.length} folders: ids resolve, names match`;
});

if (p1) await step('Create temporary test folder tree (00–05)', async () => {
  root = await createFolder(ctx, `BLC LIFE app — integration test ${stamp} (safe to delete)`);
  for (const k of ['s00', 's01', 's02', 's03', 's04', 's05']) folders[k] = { id: (await createFolder(ctx, `${COMMAND_CENTER[k].name} [TEST]`, root.id)).id, name: `${COMMAND_CENTER[k].name} [TEST]` };
  return `root ${root.id}`;
});

var decoyId = decoyId || '';
var firstIds = firstIds || [];
var first;
const decoyName = 'BLC LIFE app export — Missions.md';
if (p1) await step('Place a NON-app file with the same name as an export (simulates a user file)', async () => {
  const r = await fetch(`https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,version`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/related; boundary=x' },
    body: `--x\r\nContent-Type: application/json\r\n\r\n${JSON.stringify({ name: decoyName, parents: [folders.s02.id], mimeType: 'text/markdown' })}\r\n--x\r\nContent-Type: text/markdown\r\n\r\nUSER CONTENT — must never change\r\n--x--`,
  });
  const j = await r.json();
  assert(r.ok, JSON.stringify(j));
  decoyId = j.id;
  return `decoy ${decoyId}`;
});

const files = buildExports(data, SYNC_PARTS.map((p) => p.key));
if (p1) await step('Sync #1 (all parts, DEMO data) creates new app-owned files in each section', async () => {
  first = await syncToDrive(ctx, files, folders);
  firstIds = first.map((r) => r.id);
  const bad = first.filter((r) => !r.ok);
  assert(!bad.length, `${bad.length} failed: ${bad[0]?.error}`);
  assert(first.every((r) => r.action === 'created'), 'some files were not created fresh');
  const per = {};
  first.forEach((r) => (per[r.section] = (per[r.section] || 0) + 1));
  return `${first.length} files created: ${Object.entries(per).map(([k, v]) => `${k.slice(1)}=${v}`).join(' ')}`;
});

if (p1) await step('Files are tagged app-owned and listed by the app query', async () => {
  let n = 0;
  for (const k of Object.keys(folders)) {
    const l = await listAppFiles(ctx, folders[k].id);
    assert(l.every((f) => f.appProperties?.blcLifeApp === '1'), 'untagged file returned');
    n += l.length;
  }
  assert(n === firstIds.length, `listed ${n}, expected ${firstIds.length}`);
  return `${n} app-owned files listed; the decoy is not among them`;
});

if (p1) await step('Hark handoff file name pattern in 02', async () => {
  const l = await listAppFiles(ctx, folders.s02.id);
  const h = l.filter((f) => f.name.startsWith('HARK-HANDOFF-'));
  assert(h.length >= 1, 'no HARK-HANDOFF file');
  const txt = await readFileText(ctx, h[0].id);
  assert(txt.includes('=== BLC HANDOFF') && txt.includes('To: Hark'), 'handoff body wrong');
  return `${h.map((f) => f.name).join('; ')}`;
});

if (p2) await step('Sync #2 updates the same files (no duplicates)', async () => {
  const second = await syncToDrive(ctx, files, folders);
  assert(second.every((r) => r.ok && r.action === 'updated'), 'not all updated: ' + JSON.stringify(second.find((r) => r.action !== 'updated')));
  assert(second.every((r, i) => r.id === firstIds[i]), 'file ids changed');
  return `${second.length} updated in place, same file IDs`;
});

if (p2) await step('Decoy (non-app) file was not modified', async () => {
  const txt = await readFileText(ctx, decoyId);
  assert(txt.trim() === 'USER CONTENT — must never change', 'decoy content changed: ' + txt.slice(0, 80));
  const l = await listAppFiles(ctx, folders.s02.id);
  assert(l.some((f) => f.name === decoyName), 'app Missions.md missing');
  return 'decoy content unchanged; app wrote its own separate Missions.md';
});

if (p2) await step('Native Google Doc with an export name is never overwritten', async () => {
  const r = await fetch(`https://www.googleapis.com/drive/v3/files?fields=id`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'BLC LIFE app export — Status summary.md', mimeType: 'application/vnd.google-apps.document', parents: [folders.s00.id], appProperties: { blcLifeApp: '1' } }) });
  const doc = await r.json();
  assert(r.ok, JSON.stringify(doc));
  const list = (await listAppFiles(ctx, folders.s00.id));
  const res = await upsertAppFile(ctx, folders.s00.id, 'BLC LIFE app export — Status summary.md', 'x', 'text/markdown', 'status', list.filter((f) => f.id === doc.id));
  assert(res.action === 'created' && res.file.id !== doc.id, 'Google Doc would have been updated');
  return 'even a tagged Google Doc is skipped; a new file is created instead';
});

if (p2) await step('All-data JSON round-trips (what "Import from Command Center" reads)', async () => {
  const l = await listAppFiles(ctx, folders.s00.id);
  const f = l.find((x) => x.name === ALL_DATA_NAME);
  assert(f, 'all-data file missing');
  const j = JSON.parse(await readFileText(ctx, f.id));
  assert(j.schema === 'blc-life' && Array.isArray(j.missions) && j.missions.length === data.missions.length, 'schema/missions mismatch');
  assert(j.files && Object.keys(j.files).length === 0, 'attachment blobs should not be uploaded');
  return `schema ok, ${j.missions.length} missions, ${j.captures.length} captures, no attachment blobs`;
});

if (p2) await step('Calendar read-only: upcomingEvents() parses real primary calendar', async () => {
  const ev = await upcomingEvents(token, 14, 15);
  assert(Array.isArray(ev), 'not array');
  assert(ev.every((e) => e.id && typeof e.summary === 'string' && e.start), 'bad event shape');
  return `${ev.length} events in next 14 days (titles not logged)`;
});

if (p2) await step('Cleanup: trash temporary test folder', async () => {
  await trashFile(ctx, root.id);
  const f = await getFolder(ctx, root.id).catch(() => null);
  return `trashed ${root.id}${f ? '' : ''}`;
});

if (PART === '1') fs.writeFileSync(STATE, JSON.stringify({ root, folders, decoyId, firstIds }));
const out = path.resolve('evidence-phase2');
fs.mkdirSync(out, { recursive: true });
const rf = path.join(out, 'drive-integration-results.json');
const prev = PART === '2' && fs.existsSync(rf) ? JSON.parse(fs.readFileSync(rf, 'utf8')).results : [];
fs.writeFileSync(rf, JSON.stringify({ at: new Date().toISOString(), results: [...prev, ...results] }, null, 2));
const failed = results.filter((r) => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
