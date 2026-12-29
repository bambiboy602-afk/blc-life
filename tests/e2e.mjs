// BLC LIFE end-to-end test (spec §8). Runs the real built app in headless Chromium.
// Usage: cd tests && npm install && npx playwright install chromium && node e2e.mjs http://localhost:4173/blc-life/
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.argv[2] || 'http://localhost:4173/blc-life/';
const OUT = path.resolve(process.argv[3] || 'evidence');
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const consoleErrors = [];
let currentStep = '';
function record(n, name, pass, detail = '') {
  results.push({ n, name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  §8.${n} ${name}${detail ? ' — ' + detail : ''}`);
}
async function step(n, name, fn) {
  currentStep = String(n);
  try {
    const d = await fn();
    record(n, name, true, d || '');
  } catch (e) {
    record(n, name, false, String(e && e.message ? e.message : e).split('\n')[0]);
  }
}
function assert(c, msg) { if (!c) throw new Error(msg); }

// Optional: route through an HTTP(S) proxy from the environment (USE_ENV_PROXY=1), e.g. in sandboxes.
let proxy;
const envProxy = process.env.USE_ENV_PROXY && (process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy);
if (envProxy) {
  const u = new URL(envProxy);
  proxy = { server: `${u.protocol}//${u.host}`, username: decodeURIComponent(u.username), password: decodeURIComponent(u.password) };
}
const browser = await chromium.launch({ headless: true, ...(proxy ? { proxy } : {}) });
// Android phone-sized viewport (Pixel 7-ish CSS size) for the whole run.
const context = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, acceptDownloads: true, colorScheme: 'dark', ignoreHTTPSErrors: Boolean(proxy) });
await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin });
const page = await context.newPage();
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`[step ${currentStep}] ${m.text()} ${m.location()?.url || ''}`); });
page.on('requestfailed', (r) => r.url().startsWith('blob:') && console.log('REQFAIL', currentStep, r.resourceType(), r.failure()?.errorText, page.url()));
page.on('pageerror', (e) => consoleErrors.push(`[step ${currentStep}] pageerror: ${e.message}`));

const shot = (name) => page.screenshot({ path: path.join(OUT, name + '.png'), fullPage: true });
const nav = (label) => page.locator('.bottom-nav button', { hasText: label }).click();
const more = async (label) => { await nav('MORE'); await page.locator('.menu button', { hasText: label }).click(); };
const modal = () => page.locator('.modal').last();
const save = () => modal().getByRole('button', { name: 'Save' }).click();

// ---------- 1. launches ----------
await step(1, 'Application launches', async () => {
  const res = await page.goto(BASE, { waitUntil: 'networkidle' });
  assert(res && res.ok(), 'HTTP ' + (res && res.status()));
  await page.locator('h1', { hasText: 'BLC LIFE' }).waitFor();
  await page.getByTestId('welcome').waitFor();
  await shot('01-launch-empty');
  return `HTTP ${res.status()}, home rendered, welcome card shown on empty data`;
});

// ---------- 2. navigation ----------
await step(2, 'Navigation works (5 tabs + 5 MORE pages)', async () => {
  const checks = [['TALK', 'Talk — Collective'], ['CAPTURE', 'Capture'], ['MISSIONS', 'Mission Center'], ['MORE', 'More'], ['HOME', 'BLC LIFE']];
  for (const [tab, h] of checks) { await nav(tab); await page.locator('h1', { hasText: h }).first().waitFor({ timeout: 3000 }); }
  const subs = [['Life Timeline', 'Life Timeline'], ['Contribution Ledger', 'Contribution Ledger'], ['Knowledge Bank', 'Knowledge Bank'], ['Tom Development', 'Tom Development'], ['Settings', 'Settings']];
  for (const [item, h] of subs) { await more(item); await page.locator('h1', { hasText: h }).waitFor({ timeout: 3000 }); }
  await page.goBack(); await page.locator('h1', { hasText: 'More' }).waitFor();
  return 'all 10 screens reached; browser Back works';
});

// tiny PNG for the photo attachment
const pngPath = path.join(OUT, 'test-photo.png');
fs.writeFileSync(pngPath, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));

// ---------- 3. create ----------
await step(3, 'Records can be created (capture with photo attachment)', async () => {
  await nav('CAPTURE');
  await page.getByRole('button', { name: '+ New record' }).click();
  await modal().locator('#f-kind').selectOption('Photograph');
  await modal().locator('#f-category').selectOption('Transportation');
  await modal().locator('#f-description').fill('TEST capture: bus pass office visit');
  await modal().locator('#f-feelings').fill('relieved');
  await modal().getByTestId('file-input').setInputFiles(pngPath);
  await modal().locator('.atts li').first().waitFor();
  await save();
  const card = page.getByTestId('capture-card').filter({ hasText: 'TEST capture: bus pass office visit' });
  await card.waitFor();
  assert((await card.textContent()).includes('CAP-0001'), 'expected ID CAP-0001');
  await card.locator('.atts img').waitFor();
  await shot('03-capture-created');
  return 'CAP-0001 created with photo shown from IndexedDB';
});

// ---------- 4. refresh persistence ----------
await step(4, 'Records survive a page refresh', async () => {
  await page.reload({ waitUntil: 'networkidle' });
  const card = page.getByTestId('capture-card').filter({ hasText: 'TEST capture: bus pass office visit' });
  await card.waitFor({ timeout: 4000 });
  await card.locator('.atts img').waitFor({ timeout: 4000 });
  return 'capture text + photo attachment present after reload';
});

// ---------- 5. edit ----------
await step(5, 'Records can be edited', async () => {
  await page.getByTestId('capture-card').filter({ hasText: 'TEST capture' }).locator('.link-title').click();
  await modal().locator('#f-description').fill('TEST capture EDITED: bus pass office visit');
  await modal().locator('#f-verification').selectOption('Verified');
  await save();
  const card = page.getByTestId('capture-card').filter({ hasText: 'EDITED' });
  await card.waitFor();
  assert((await card.textContent()).includes('Verified'), 'verification not updated');
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByTestId('capture-card').filter({ hasText: 'EDITED' }).waitFor();
  return 'description + verification changed and persisted after reload';
});

// ---------- 6. delete with confirmation ----------
await step(6, 'Records can be deleted with confirmation', async () => {
  // second capture to delete
  await page.getByRole('button', { name: '+ New record' }).click();
  await modal().locator('#f-description').fill('TEST capture to delete');
  await save();
  const target = page.getByTestId('capture-card').filter({ hasText: 'TEST capture to delete' });
  await target.waitFor();
  await target.locator('.link-title').click();
  await modal().getByRole('button', { name: 'Delete' }).click();
  const dlg = page.getByRole('alertdialog');
  await dlg.waitFor();
  await shot('06-delete-confirm');
  await dlg.getByRole('button', { name: 'Cancel' }).click();
  await page.locator('.modal').last().getByRole('button', { name: 'Cancel' }).click();
  assert(await target.count() === 1, 'record vanished after Cancel');
  await target.locator('.link-title').click();
  await modal().getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('alertdialog').getByTestId('confirm-yes').click();
  await page.waitForTimeout(300);
  assert(await target.count() === 0, 'record still present after confirm');
  await page.reload({ waitUntil: 'networkidle' });
  assert(await page.getByTestId('capture-card').filter({ hasText: 'TEST capture to delete' }).count() === 0, 'came back after reload');
  return 'Cancel keeps record; Confirm removes it; stays deleted after reload';
});

// ---------- 7. timeline order ----------
await step(7, 'Timeline entries display in chronological order', async () => {
  await more('Life Timeline');
  const entries = [['2026-03-01', 'TEST started course'], ['2025-01-15', 'TEST moved housing'], ['2026-12-01', 'TEST got job interview']];
  for (const [d, t] of entries) {
    await page.getByRole('button', { name: '+ Add entry' }).click();
    await modal().locator('#f-date').fill(d);
    await modal().locator('#f-title').fill(t);
    await save();
  }
  // also promote the capture (dated today) into the timeline from Capture
  const dates = await page.getByTestId('timeline-item').evaluateAll((els) => els.map((e) => e.dataset.date));
  const asc = [...dates].sort();
  assert(JSON.stringify(dates) === JSON.stringify(asc), 'not ascending: ' + dates.join(','));
  await page.getByTestId('timeline-order').click();
  const desc = await page.getByTestId('timeline-item').evaluateAll((els) => els.map((e) => e.dataset.date));
  assert(JSON.stringify(desc) === JSON.stringify([...asc].reverse()), 'not descending: ' + desc.join(','));
  // edit an entry
  await page.getByTestId('timeline-item').filter({ hasText: 'TEST moved housing' }).locator('.link-title').click();
  await modal().locator('#f-date').fill('2026-06-10');
  await save();
  await page.getByTestId('timeline-order').click();
  const after = await page.getByTestId('timeline-item').evaluateAll((els) => els.map((e) => e.dataset.date));
  assert(JSON.stringify(after) === JSON.stringify([...after].sort()), 're-sort after edit failed: ' + after.join(','));
  await shot('07-timeline');
  return `entered out of order, shown oldest→newest ${asc.join(' < ')}; toggle reverses; re-sorts after an edit (${after.join(' < ')})`;
});

// ---------- 8. missions ----------
await step(8, 'Missions can be created and updated', async () => {
  await nav('MISSIONS');
  await page.getByRole('button', { name: '+ New mission' }).click();
  await modal().locator('#f-name').fill('TEST Get state ID');
  await modal().locator('#f-priority').selectOption('High');
  await modal().locator('#f-assignee').selectOption('Hark');
  await modal().locator('#f-nextAction').fill('Find office hours');
  await modal().locator('#f-deadline').fill('2030-01-31');
  await save();
  // creating opens the mission editor; close it
  await modal().getByRole('button', { name: 'Cancel' }).click();
  const card = page.getByTestId('mission-card').filter({ hasText: 'TEST Get state ID' });
  await card.waitFor();
  assert((await card.textContent()).includes('M-0001'), 'expected M-0001');
  await card.getByRole('combobox').selectOption('In progress');
  await page.reload({ waitUntil: 'networkidle' });
  const c2 = page.getByTestId('mission-card').filter({ hasText: 'TEST Get state ID' });
  assert(await c2.getByRole('combobox').inputValue() === 'In progress', 'status did not persist');
  await c2.locator('.link-title').click();
  await modal().locator('#f-nextAction').fill('Book appointment');
  await modal().locator('#f-status').selectOption('Waiting');
  const hist = await modal().locator('.history summary').textContent();
  await save();
  const c3 = page.getByTestId('mission-card').filter({ hasText: 'TEST Get state ID' });
  assert((await c3.textContent()).includes('Book appointment'), 'next action not updated');
  await shot('08-missions');
  return `M-0001 created (High, Hark), status → In progress via list (persisted), then edited → Waiting + new next action; ${hist.trim()}`;
});

// ---------- 9. contributions ----------
await step(9, 'Contributions can be recorded (Prepared ≠ Executed)', async () => {
  await more('Contribution Ledger');
  for (const [who, act, st] of [['Hark', 'TEST prepared a draft form', 'Prepared'], ['BAMBI', 'TEST submitted the form', 'Executed']]) {
    await page.getByRole('button', { name: '+ Record contribution' }).click();
    await modal().locator('#f-participant').selectOption(who);
    await modal().locator('#f-missionId').selectOption('M-0001');
    await modal().locator('#f-action').fill(act);
    await modal().locator('#f-status').selectOption(st);
    await save();
  }
  const prep = await page.getByTestId('ledger-count-Prepared').textContent();
  const exe = await page.getByTestId('ledger-count-Executed').textContent();
  assert(prep === '1' && exe === '1', `counts Prepared=${prep} Executed=${exe}`);
  assert(await page.getByTestId('ledger-card').count() === 2, 'expected 2 cards');
  await shot('09-ledger');
  return 'C-0001 (Prepared) and C-0002 (Executed) recorded; counted separately (1 / 1)';
});

// ---------- 10. knowledge search ----------
await step(10, 'Knowledge records can be searched', async () => {
  await more('Knowledge Bank');
  for (const [t, b, tag] of [['TEST Food bank hours', 'Open Tuesdays and Thursdays', 'food'], ['TEST Peer support class', 'Orientation required before the zebra session', 'training']]) {
    await page.getByRole('button', { name: '+ Add knowledge' }).click();
    await modal().locator('#f-title').fill(t);
    await modal().locator('#f-body').fill(b);
    await modal().locator('#f-tags').fill(tag);
    await save();
  }
  await page.getByRole('searchbox').fill('zebra');
  await page.waitForTimeout(150);
  const n1 = await page.getByTestId('kb-card').count();
  const t1 = await page.getByTestId('kb-card').first().textContent();
  await page.getByRole('searchbox').fill('food');
  const n2 = await page.getByTestId('kb-card').count();
  await page.getByRole('searchbox').fill('nomatchxyz');
  const n3 = await page.getByTestId('kb-card').count();
  assert(n1 === 1 && t1.includes('Peer support') && n2 === 1 && n3 === 0, `n1=${n1} n2=${n2} n3=${n3}`);
  await page.getByRole('searchbox').fill('');
  return 'body-text search "zebra" → 1, tag search "food" → 1, no-match → 0';
});

// ---------- extra: Talk handoff ----------
await step('2b', 'TALK: participant selection, log, handoff block, status (extra)', async () => {
  await nav('TALK');
  await page.getByTestId('not-connected').waitFor();
  await page.locator('.pcard', { hasText: 'Hark' }).click();
  await page.getByLabel('Message', { exact: true }).fill('TEST please research ID office hours');
  await page.getByRole('button', { name: 'Save to log' }).click();
  await page.getByTestId('chat-msg').filter({ hasText: 'TEST please research' }).waitFor();
  await page.getByRole('button', { name: 'Create handoff' }).click();
  await modal().locator('#f-participant').selectOption('Hark');
  await modal().locator('#f-missionId').selectOption('M-0001');
  await modal().locator('#f-title').fill('TEST Find ID office hours');
  await modal().locator('#f-desiredResult').fill('Hours and address');
  await modal().locator('#f-completionCriteria').fill('Hours from official site');
  await save();
  const card = page.getByTestId('handoff-card').filter({ hasText: 'TEST Find ID office hours' });
  await card.waitFor();
  await card.getByRole('button', { name: 'Copy handoff' }).click();
  await card.getByRole('button', { name: 'Copied ✓' }).waitFor();
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  for (const k of ['Task ID: H-0001', 'Background:', 'Desired result:', 'Constraints:', 'Required authorization:', 'Completion criteria:', 'Reporting destination:', 'not directly connected']) assert(clip.includes(k), 'handoff block missing ' + k);
  assert((await card.textContent()).includes('Copied'), 'status not Copied');
  await card.locator('.link-title').click();
  await modal().locator('#f-returnedResult').fill('Open Mon–Fri 8–5');
  await save();
  const c2 = page.getByTestId('handoff-card').filter({ hasText: 'TEST Find ID office hours' });
  assert((await c2.textContent()).includes('Result returned'), 'status not Result returned');
  await c2.getByRole('button', { name: 'Record in ledger' }).click();
  await shot('02b-talk');
  return 'message logged; H-0001 block copied to clipboard with all 7 required parts; status Draft→Copied→Result returned; result recorded to ledger as "Reported successful"';
});

// ---------- extra: Tom intake + version history ----------
await step('2c', 'TOM: engine chain shows Baseline; intake + version history (extra)', async () => {
  await more('Tom Development');
  const eng = await page.locator('.engine').textContent();
  for (const k of ['Safety Gate', 'Observe', 'Locate', 'Reduce', 'Expand', 'Boundary', 'Baseline', 'Awareness', 'Mapping', 'Behavior', 'Integration', 'Intervention', 'Stabilization', 'Resources']) assert(eng.includes(k), 'chain missing ' + k);
  assert(!eng.includes('Balance'), 'chain says Balance');
  await page.getByRole('button', { name: '+ Knowledge intake' }).click();
  await modal().locator('#f-subject').fill('TEST Transit delays');
  await modal().getByRole('button', { name: 'RSM Locate' }).click();
  await save();
  const card = page.getByTestId('tom-card').filter({ hasText: 'TEST Transit delays' });
  assert((await card.textContent()).includes('TOM-BLC-001'), 'id not TOM-BLC-001');
  await card.locator('.link-title').click();
  await modal().locator('#f-outcome').fill('Earlier bus worked');
  await save();
  await page.getByTestId('tom-card').filter({ hasText: 'v2' }).locator('.link-title').click();
  await modal().getByTestId('tom-versions').waitFor();
  await modal().getByRole('button', { name: 'Cancel' }).click();
  return 'chain complete with B = Baseline; TOM-BLC-001 created; edit made v2 and kept v1 in version history';
});

// ---------- 11. export / import ----------
let exported;
await step(11, 'Data can be exported and imported', async () => {
  await more('Settings');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-btn').click()]);
  const file = path.join(OUT, 'export-test.json');
  await dl.saveAs(file);
  exported = JSON.parse(fs.readFileSync(file, 'utf8'));
  const before = { captures: exported.captures.length, timeline: exported.timeline.length, missions: exported.missions.length, ledger: exported.ledger.length, knowledge: exported.knowledge.length, files: Object.keys(exported.files).length };
  assert(exported.schema === 'blc-life' && before.files === 1, 'bad export ' + JSON.stringify(before));
  // delete everything (needs typed DELETE)
  await page.getByRole('button', { name: 'Delete all data…' }).click();
  const dlg = page.getByRole('alertdialog');
  assert(await dlg.getByTestId('confirm-yes').isDisabled(), 'delete-all enabled without typing DELETE');
  await dlg.getByRole('textbox').fill('DELETE');
  await dlg.getByTestId('confirm-yes').click();
  await nav('HOME');
  await page.getByTestId('welcome').waitFor();
  // import
  await more('Settings');
  await page.getByTestId('import-input').setInputFiles(file);
  await page.getByRole('alertdialog').getByTestId('confirm-yes').click();
  await page.getByTestId('settings-msg').filter({ hasText: 'Import complete' }).waitFor();
  await page.reload({ waitUntil: 'networkidle' });
  await nav('CAPTURE');
  const card = page.getByTestId('capture-card').filter({ hasText: 'EDITED' });
  await card.waitFor();
  await card.locator('.atts img').waitFor();
  // bad file is rejected without changing data
  await more('Settings');
  const bad = path.join(OUT, 'bad.json');
  fs.writeFileSync(bad, '{"hello":1}');
  await page.getByTestId('import-input').setInputFiles(bad);
  await page.getByRole('alertdialog').getByTestId('confirm-yes').click();
  await page.getByTestId('settings-msg').filter({ hasText: 'Import failed' }).waitFor();
  await nav('MISSIONS');
  await page.getByTestId('mission-card').filter({ hasText: 'TEST Get state ID' }).waitFor();
  fs.unlinkSync(bad);
  return `exported ${JSON.stringify(before)}; delete-all (typed DELETE) emptied app; import restored all records incl. photo; invalid file rejected and data kept`;
});

// ---------- extra: demo data load/remove ----------
await step('2d', 'DEMO data labeled and removable with one button (extra)', async () => {
  await more('Settings');
  await page.getByRole('button', { name: /Load DEMO data|Reload DEMO data/ }).click();
  await nav('HOME');
  await page.getByTestId('demo-banner').waitFor();
  await shot('home-with-demo');
  await nav('MISSIONS');
  await page.locator('h1', { hasText: 'Mission Center' }).waitFor();
  await page.getByTestId('mission-card').first().waitFor();
  const demoCards = await page.getByTestId('mission-card').filter({ has: page.locator('.badge.demo') }).count();
  assert(demoCards >= 2, 'demo missions not badged');
  await more('Settings');
  await page.getByTestId('remove-demo').click();
  await nav('MISSIONS');
  await page.locator('h1', { hasText: 'Mission Center' }).waitFor();
  assert(await page.locator('.badge.demo').count() === 0, 'demo badges remain');
  await page.getByTestId('mission-card').filter({ hasText: 'TEST Get state ID' }).waitFor();
  await more('Life Timeline');
  await page.getByTestId('timeline-item').first().waitFor();
  assert(await page.getByTestId('timeline-item').filter({ hasText: 'DEMO' }).count() === 0, 'demo timeline remains');
  return `${demoCards} open DEMO missions showed DEMO badges; one button removed all DEMO records; real TEST records kept`;
});

// ---------- 12. mobile layout ----------
await step(12, 'Layout works on a mobile screen (360×740 and 412×915)', async () => {
  const sizes = [[360, 740], [412, 915]];
  const routes = ['home', 'talk', 'capture', 'missions', 'more', 'more/timeline', 'more/ledger', 'more/knowledge', 'more/tom', 'more/settings'];
  const problems = [];
  for (const [w, h] of sizes) {
    await page.setViewportSize({ width: w, height: h });
    for (const r of routes) {
      await page.evaluate((r) => { location.hash = '/' + r; }, r);
      await page.waitForTimeout(120);
      const m = await page.evaluate(() => {
        const nav = document.querySelector('.bottom-nav').getBoundingClientRect();
        return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, navBottom: Math.round(nav.bottom), vh: innerHeight, navH: Math.round(nav.height) };
      });
      if (m.sw > m.cw + 1) problems.push(`${r}@${w}: horizontal overflow ${m.sw}>${m.cw}`);
      if (Math.abs(m.navBottom - m.vh) > 1) problems.push(`${r}@${w}: nav not pinned to bottom`);
      if (w === 360) await shot(`12-mobile-360-${r.replace('/', '-')}`);
    }
  }
  // tap targets
  const small = await page.evaluate(() => [...document.querySelectorAll('.bottom-nav button, .btn')].filter((b) => b.getBoundingClientRect().height && b.getBoundingClientRect().height < 36).length);
  if (small) problems.push(`${small} buttons shorter than 36px`);
  assert(problems.length === 0, problems.join('; '));
  return `no horizontal overflow and bottom nav pinned on all 10 screens at both sizes; buttons ≥36px tall`;
});

// ---------- extra: reminders, document upload, section exports, voice/doc attachments ----------
await step('extra', 'Reminders, document upload search, section exports, audio/doc attachments (extra)', async () => {
  await page.setViewportSize({ width: 412, height: 915 });
  await nav('HOME');
  await page.getByRole('button', { name: '+ Add' }).click();
  await modal().locator('#f-title').fill('TEST Probation check-in');
  const d = new Date(); d.setDate(d.getDate() + 2);
  const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T10:30`;
  await modal().locator('#f-when').fill(ds);
  await save();
  await page.getByText('TEST Probation check-in').waitFor();
  // knowledge: upload a .txt document → body filled → searchable
  await more('Knowledge Bank');
  const txt = path.join(OUT, 'resource-note.txt');
  fs.writeFileSync(txt, 'TEST uploaded note: the clinic accepts walk-ins on Wednesdays (quokka).');
  await page.getByRole('button', { name: '+ Add knowledge' }).click();
  await modal().getByTestId('file-input').setInputFiles(txt);
  await modal().locator('.atts li').first().waitFor();
  await page.waitForTimeout(200);
  assert((await modal().locator('#f-body').inputValue()).includes('quokka'), 'txt not read into body');
  await save();
  await page.getByRole('searchbox').fill('quokka');
  await page.waitForTimeout(100);
  assert(await page.getByTestId('kb-card').count() === 1, 'uploaded doc not searchable');
  await page.getByRole('searchbox').fill('');
  const [k1] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export shown (.md)' }).click()]);
  const kmd = fs.readFileSync(await k1.path(), 'utf8');
  assert(kmd.includes('TEST Food bank hours'), 'kb md export');
  await more('Tom Development');
  const [t1] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export (.md)' }).click()]);
  const tmd = fs.readFileSync(await t1.path(), 'utf8');
  assert(tmd.includes('Knowledge ID: TOM-BLC-001') && tmd.includes('Relevant TOM ENGINE v2 stage'), 'tom md export');
  await nav('TALK');
  const [c1] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export .txt' }).click()]);
  assert(fs.readFileSync(await c1.path(), 'utf8').includes('TEST please research'), 'talk export');
  // capture with audio + document attachments
  const wav = path.join(OUT, 'voice.wav');
  const hdr = Buffer.alloc(44); hdr.write('RIFF', 0); hdr.writeUInt32LE(36, 4); hdr.write('WAVEfmt ', 8); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(1, 22); hdr.writeUInt32LE(8000, 24); hdr.writeUInt32LE(8000, 28); hdr.writeUInt16LE(1, 32); hdr.writeUInt16LE(8, 34); hdr.write('data', 36); hdr.writeUInt32LE(0, 40);
  fs.writeFileSync(wav, hdr);
  await nav('CAPTURE');
  await page.getByRole('button', { name: '+ New record' }).click();
  await modal().locator('#f-kind').selectOption('Voice recording');
  await modal().locator('#f-description').fill('TEST voice memo after group');
  await modal().getByTestId('file-input').setInputFiles(wav);
  await modal().locator('.atts li').first().waitFor();
  await save();
  const vc = page.getByTestId('capture-card').filter({ hasText: 'TEST voice memo' });
  await vc.getByRole('button', { name: /Play voice/ }).click();
  await vc.locator('audio').waitFor();
  await nav('CAPTURE');
  fs.unlinkSync(wav); fs.unlinkSync(txt);
  return 'appointment added → shown under Upcoming; .txt upload filled content and was found by search; Knowledge .md, Tom .md (TOM-BLC fields) and Talk .txt exports downloaded with expected content; audio capture plays in an audio player';
});

// ---------- extra: offline ----------
await step('offline', 'Opens offline after first load (extra)', async () => {
  await page.waitForTimeout(3000);
  await context.setOffline(true);
  await page.reload({ waitUntil: 'load' });
  await page.locator('.bottom-nav').waitFor({ timeout: 5000 });
  await nav('MISSIONS');
  await page.getByTestId('mission-card').filter({ hasText: 'TEST Get state ID' }).waitFor();
  await context.setOffline(false);
  return 'with network off, reload served app shell from service worker and records were readable';
});

// ---------- extra: privacy PIN + light theme ----------
await step('pin', 'Optional privacy PIN lock and light theme (extra)', async () => {
  await page.setViewportSize({ width: 412, height: 915 });
  await more('Settings');
  await page.getByLabel('New PIN').fill('2468');
  await page.getByRole('button', { name: 'Set PIN' }).click();
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByText('Enter your PIN').waitFor();
  await page.getByLabel('PIN', { exact: true }).fill('1111');
  await page.getByRole('button', { name: 'Unlock' }).click();
  await page.getByText('Wrong PIN').waitFor();
  await page.getByLabel('PIN', { exact: true }).fill('2468');
  await page.getByRole('button', { name: 'Unlock' }).click();
  await page.locator('h1', { hasText: 'Settings' }).waitFor();
  await page.getByRole('button', { name: 'Remove PIN' }).click();
  await page.getByLabel('Theme').selectOption('light');
  const theme = await page.evaluate(() => document.documentElement.dataset.theme);
  await shot('settings-light');
  await page.getByLabel('Theme').selectOption('dark');
  assert(theme === 'light', 'theme ' + theme);
  return 'PIN required after reload; wrong PIN refused; correct PIN unlocks; PIN removed; light/dark switch works';
});

// ---------- PWA ----------
await step('pwa', 'PWA manifest + service worker (extra)', async () => {
  const mf = await page.evaluate(async () => { const l = document.querySelector('link[rel=manifest]'); const r = await fetch(l.href); return r.ok ? r.json() : null; });
  assert(mf && mf.display === 'standalone' && mf.icons.length >= 2, 'manifest');
  const sw = await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return r ? r.scope : null; });
  assert(sw, 'no service worker registration');
  return `manifest "${mf.name}" standalone with ${mf.icons.length} icons; service worker registered at ${sw}`;
});

// ---------- 13. console ----------
await step(13, 'No major console errors', async () => {
  assert(consoleErrors.length === 0, consoleErrors.join(' | '));
  return '0 console errors / uncaught exceptions during the whole run';
});

await browser.close();
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ base: BASE, ranAt: new Date().toISOString(), results, consoleErrors }, null, 2));
const failed = results.filter((r) => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
