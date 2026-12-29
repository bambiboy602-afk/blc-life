// BLC LIFE Phase 2 browser test (phone-sized headless Chromium) of the built/live app.
// Part A uses the REAL Google Identity Services script and checks that the OAuth popup starts.
// Part B replaces Google's sign-in script and Google APIs with MOCKS (clearly labeled) to test the app's UI
// wiring for Drive sync, Calendar, Command Center import and Gemini without real credentials.
// Usage: node e2e-phase2.mjs https://bambiboy602-afk.github.io/blc-life/ [outdir]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.argv[2] || 'http://localhost:4173/blc-life/';
const OUT = path.resolve(process.argv[3] || 'evidence-phase2');
fs.mkdirSync(OUT, { recursive: true });
const results = [];
const consoleErrors = [];
let cur = '';
const rec = (n, name, pass, detail = '') => { results.push({ n, name, pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  P2.${n} ${name}${detail ? ' — ' + detail : ''}`); };
async function step(n, name, fn) { cur = n; try { rec(n, name, true, (await fn()) || ''); } catch (e) { rec(n, name, false, String(e?.message || e).split('\n')[0]); } }
const assert = (c, m) => { if (!c) throw new Error(m); };

let proxy;
const envProxy = process.env.USE_ENV_PROXY && (process.env.HTTPS_PROXY || process.env.https_proxy);
if (envProxy) { const u = new URL(envProxy); proxy = { server: `${u.protocol}//${u.host}`, username: decodeURIComponent(u.username), password: decodeURIComponent(u.password), bypass: 'localhost,127.0.0.1' }; }
const browser = await chromium.launch({ headless: true, ...(proxy ? { proxy } : {}) });
const FAKE_CID = '000000000000-blclifetest.apps.googleusercontent.com';

async function newPage(ctxOpts = {}) {
  const context = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'dark', acceptDownloads: true, ignoreHTTPSErrors: Boolean(proxy), ...ctxOpts });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin });
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`[${cur}] ${m.text()}`); });
  page.on('pageerror', (e) => consoleErrors.push(`[${cur}] pageerror: ${e.message}`));
  return { context, page };
}
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png'), fullPage: true });
const nav = (page, label) => page.locator('.bottom-nav button', { hasText: label }).click();
const openConnections = async (page) => { await nav(page, 'MORE'); await page.locator('.menu button', { hasText: 'Connections & sync' }).click(); await page.locator('h1', { hasText: 'Connections & sync' }).waitFor(); };

// ================= Part A: real Google Identity Services =================
{
  const { context, page } = await newPage();
  await step('A1', 'App loads; MORE lists "Connections & sync"; page renders without a client ID', async () => {
    const r = await page.goto(BASE, { waitUntil: 'networkidle' });
    assert(r.ok(), 'HTTP ' + r.status());
    await openConnections(page);
    await page.getByTestId('no-client-id').waitFor();
    assert(await page.getByTestId('google-signin').isDisabled(), 'sign-in should be disabled without client ID');
    assert(await page.getByTestId('sync-btn').isDisabled(), 'sync should be disabled when signed out');
    await shot(page, 'p2-A1-connections-unconfigured');
    return 'Google card says sign-in not set up; Sign in + Sync disabled (honest state)';
  });
  await step('A2', 'HOME shows "Google Calendar — Not connected" (no fake events)', async () => {
    await nav(page, 'HOME');
    const t = await page.getByTestId('gcal').textContent();
    assert(/Not connected/.test(t), 'expected Not connected: ' + t);
    return t.trim().slice(0, 80);
  });
  await step('A3', 'Sign-in button renders and starts the real Google OAuth flow (popup to accounts.google.com)', async () => {
    await openConnections(page);
    await page.locator('details', { hasText: 'OAuth client ID on this device' }).locator('summary').click();
    await page.getByLabel('OAuth client ID').fill(FAKE_CID);
    await page.getByTestId('save-client-id').click();
    const btn = page.getByTestId('google-signin');
    assert(await btn.isEnabled(), 'sign-in not enabled after client id');
    const oauthReqs = [];
    context.on('request', (r) => { if (/accounts\.google\.com\/(o\/oauth2|signin\/oauth)/.test(r.url())) oauthReqs.push(r.url()); });
    const [popup] = await Promise.all([context.waitForEvent('page', { timeout: 20000 }), btn.click()]);
    await popup.waitForLoadState('domcontentloaded').catch(() => {});
    await popup.waitForTimeout(2500);
    const first = oauthReqs[0] || popup.url();
    const u = new URL(first);
    assert(u.hostname === 'accounts.google.com', 'popup host ' + u.hostname);
    const all = oauthReqs.join(' ') + ' ' + decodeURIComponent(oauthReqs.join(' '));
    fs.writeFileSync(path.join(OUT, 'p2-A3-oauth-request.txt'), first.replace(/([?&])(state|nonce)=[^&]*/g, '$1$2=…') + '\nfinal popup URL: ' + popup.url().slice(0, 200) + '\n');
    assert(all.includes(FAKE_CID), 'client_id not in popup URL');
    for (const s of ['drive.file', 'drive.readonly', 'calendar.readonly']) assert(all.includes(s), 'scope missing ' + s);
    assert(!all.includes('gmail'), 'gmail scope requested');
    await popup.screenshot({ path: path.join(OUT, 'p2-A3-google-popup-fake-client.png') }).catch(() => {});
    const body = (await popup.locator('body').textContent().catch(() => '')) || '';
    await popup.close().catch(() => {});
    await shot(page, 'p2-A3-after-popup');
    return `first OAuth request ${u.hostname}${u.pathname} (response_type=${u.searchParams.get('response_type')}), client_id + 3 scopes present, no Gmail; Google's page with the FAKE test client said: "${body.replace(/\s+/g, ' ').trim().slice(0, 90)}"`;
  });
  await context.close();
}

// ================= Part B: MOCKED Google + Gemini =================
const driveCalls = [];
const MOCK_GIS = `window.google={accounts:{oauth2:{initTokenClient:function(c){return{requestAccessToken:function(){setTimeout(function(){c.callback({access_token:'MOCK_TOKEN',expires_in:3600,scope:c.scope})},50)}}},revoke:function(t,d){d&&d()}}}};`;
let nextId = 1;
const store = {}; // id -> {name, parents, appProperties, content}
async function installMocks(context) {
  await context.route('https://accounts.google.com/gsi/client', (r) => r.fulfill({ contentType: 'text/javascript', body: MOCK_GIS }));
  await context.route('https://www.googleapis.com/**', async (r) => {
    const req = r.request();
    const url = new URL(req.url());
    const auth = req.headers()['authorization'];
    driveCalls.push({ method: req.method(), path: url.pathname, q: url.searchParams.get('q') || '', auth, body: req.postData() || '' });
    if (url.pathname.startsWith('/calendar/')) return r.fulfill({ json: { items: [{ id: 'e1', summary: 'MOCK EVENT — case worker meeting', start: { dateTime: new Date(Date.now() + 86400000).toISOString() }, end: { dateTime: new Date(Date.now() + 90000000).toISOString() } }] } });
    if (url.pathname === '/drive/v3/about') return r.fulfill({ json: { user: { emailAddress: 'mock-user@example.com', displayName: 'Mock' } } });
    if (url.pathname === '/drive/v3/files' && req.method() === 'GET') {
      const q = url.searchParams.get('q');
      const parent = /'([^']+)' in parents/.exec(q)?.[1];
      return r.fulfill({ json: { files: Object.entries(store).filter(([, f]) => f.parents.includes(parent)).map(([id, f]) => ({ id, name: f.name, mimeType: f.mimeType, parents: f.parents, appProperties: f.appProperties, modifiedTime: new Date().toISOString(), webViewLink: 'https://drive.google.com/mock/' + id })) } });
    }
    const m = /^\/drive\/v3\/files\/([^/]+)$/.exec(url.pathname);
    if (m && url.searchParams.get('alt') === 'media') return r.fulfill({ body: store[m[1]]?.content || '', contentType: 'application/json' });
    if (url.pathname.startsWith('/upload/drive/v3/files')) {
      const body = req.postData() || '';
      const meta = JSON.parse(/\r\n\r\n(\{.*?\})\r\n--/s.exec(body)[1]);
      const content = body.split('\r\n\r\n').slice(2).join('\r\n\r\n').replace(/\r\n--blc[a-z0-9]+--$/, '');
      const idm = /\/files\/([^/?]+)/.exec(url.pathname);
      let id;
      if (idm) { id = idm[1]; store[id] = { ...store[id], content, appProperties: meta.appProperties }; }
      else { id = 'mock' + nextId++; store[id] = { name: meta.name, parents: meta.parents, appProperties: meta.appProperties, mimeType: meta.mimeType, content }; }
      return r.fulfill({ json: { id, name: store[id].name, mimeType: store[id].mimeType, parents: store[id].parents, appProperties: store[id].appProperties, webViewLink: 'https://drive.google.com/mock/' + id } });
    }
    return r.fulfill({ status: 404, json: { error: { message: 'mock: unhandled ' + url.pathname } } });
  });
  await context.route('https://generativelanguage.googleapis.com/**', async (r) => {
    const req = r.request();
    driveCalls.push({ gemini: true, url: req.url(), key: req.headers()['x-goog-api-key'], body: req.postData() || '' });
    if (req.url().includes(':generateContent')) return r.fulfill({ json: { candidates: [{ content: { parts: [{ text: 'MOCK GEMINI REPLY: try calling the office before 10am.' }] } }] } });
    return r.fulfill({ json: { models: [{ name: 'models/gemini-helium', supportedGenerationMethods: ['generateContent'] }] } });
  });
}

{
  const { context, page } = await newPage();
  await installMocks(context);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  // start from DEMO data so there is something to sync
  await page.getByRole('button', { name: 'Load DEMO data' }).first().click();
  await page.getByTestId('demo-banner').waitFor();

  await step('B1', '[MOCK Google] Sign-in completes → signed-in state with scopes and account email', async () => {
    await openConnections(page);
    await page.locator('details', { hasText: 'OAuth client ID on this device' }).locator('summary').click();
    await page.getByLabel('OAuth client ID').fill(FAKE_CID);
    await page.getByTestId('save-client-id').click();
    await page.getByTestId('google-signin').click();
    await page.getByTestId('google-email').waitFor({ timeout: 5000 });
    const t = await page.getByTestId('google-card').textContent();
    assert(t.includes('mock-user@example.com') && t.includes('Calendar: read-only') && t.includes('Drive: files this app creates'), 'scopes/email missing');
    const tok = await page.evaluate(() => Object.keys(localStorage).map((k) => localStorage.getItem(k)).join('|'));
    assert(!tok.includes('MOCK_TOKEN'), 'access token was written to localStorage');
    return 'email + granted scopes shown; token NOT in localStorage';
  });

  await step('B2', '[MOCK Calendar] HOME shows upcoming Google Calendar events (read-only)', async () => {
    await nav(page, 'HOME');
    await page.getByTestId('gcal').filter({ hasText: 'MOCK EVENT' }).waitFor({ timeout: 5000 });
    const c = driveCalls.find((c) => c.path?.startsWith('/calendar/v3/calendars/primary/events'));
    assert(c && c.auth === 'Bearer MOCK_TOKEN' && c.method === 'GET', 'calendar call wrong');
    await shot(page, 'p2-B2-home-calendar-mock');
    return 'GET primary/events with Bearer token; event listed on HOME';
  });

  await step('B3', '[MOCK Drive] Sync needs consent, then writes new app-owned files into the 6 Command Center section folders', async () => {
    await openConnections(page);
    assert(await page.getByTestId('sync-btn').isDisabled(), 'sync enabled without consent');
    await page.getByTestId('sync-consent').check();
    await page.getByTestId('sync-btn').click();
    await page.getByTestId('sync-results').waitFor({ timeout: 15000 });
    await page.getByTestId('conn-msg').filter({ hasText: 'Done' }).waitFor({ timeout: 15000 });
    const ups = driveCalls.filter((c) => c.path?.startsWith('/upload/drive/v3/files') && c.method === 'POST');
    const ids = { '1vIoH7sbx6ugb0vqT5bB368aq60fPSE4X': 0, '1zqHvKpfcpoTNspfbW3zZONcRe66LnXxW': 0, '1vOGKRkznsPTIRBwwKDws7cfidmAZ0eAv': 0, '1IV612wK-zkLOKUPVKG6ntImvHV-NhBsr': 0, '1z2Bz9B6qu57g9MsM5gEzaFvGvp2ypqXe': 0, '1tOwWizP8BuSQQIeuVZjr1WKEN1sB1SN1': 0 };
    for (const f of Object.values(store)) { assert(f.appProperties?.blcLifeApp === '1', 'untagged upload'); ids[f.parents[0]]++; }
    assert(Object.values(ids).every((n) => n > 0), 'a section folder got no file: ' + JSON.stringify(ids));
    assert(!driveCalls.some((c) => c.method === 'DELETE'), 'a DELETE was sent');
    await shot(page, 'p2-B3-sync-results-mock');
    return `${ups.length} files created (POST multipart, tagged blcLifeApp=1) across all 6 section folders; no deletes`;
  });

  await step('B4', '[MOCK Drive] Second sync updates the same files (PATCH), no duplicates', async () => {
    const before = Object.keys(store).length;
    await page.getByTestId('sync-btn').click();
    await page.waitForFunction(() => !document.querySelector('[data-testid=sync-btn]')?.textContent?.includes('Syncing'));
    await page.getByTestId('conn-msg').filter({ hasText: 'updated' }).waitFor();
    assert(Object.keys(store).length === before, 'duplicates created');
    const patches = driveCalls.filter((c) => c.path?.startsWith('/upload/drive/v3/files/') && c.method === 'PATCH').length;
    assert(patches === before, `patches ${patches} vs files ${before}`);
    return `${patches} PATCH updates, file count unchanged (${before})`;
  });

  await step('B5', '[MOCK Drive] TALK "Save to Command Center" writes HARK-HANDOFF-*.md into folder 02', async () => {
    await nav(page, 'TALK');
    const card = page.getByTestId('handoff-card').filter({ hasText: '→ Hark' }).first();
    await card.getByTestId('save-handoff-drive').click();
    await card.getByTestId('handoff-drive-msg').filter({ hasText: 'in Drive' }).waitFor({ timeout: 5000 });
    const f = Object.values(store).find((x) => x.name.startsWith('HARK-HANDOFF-'));
    assert(f && f.parents[0] === '1vOGKRkznsPTIRBwwKDws7cfidmAZ0eAv', 'not in 02');
    assert(f.content.includes('=== BLC HANDOFF') && f.content.includes('To: Hark'), 'content wrong');
    return f.name;
  });

  await step('B6', '[MOCK Drive] "Import from Command Center" reads the app\'s All-data file and replaces local data after confirmation', async () => {
    const allId = Object.keys(store).find((k) => store[k].name === 'BLC LIFE app export — All data.json');
    const j = JSON.parse(store[allId].content);
    j.missions.push({ ...j.missions[0], id: 'M-0999', name: 'IMPORTED FROM DRIVE TEST', demo: false });
    store[allId].content = JSON.stringify(j);
    await openConnections(page);
    await page.getByTestId('import-drive-btn').click();
    await page.getByRole('button', { name: 'Replace with Drive copy' }).click();
    await page.getByTestId('conn-msg').filter({ hasText: 'Imported from Command Center' }).waitFor();
    await nav(page, 'MISSIONS');
    await page.getByText('IMPORTED FROM DRIVE TEST').first().waitFor();
    return 'confirm dialog → data replaced; mission added in Drive copy now shows in Mission Center';
  });

  await step('B7', '[MOCK Gemini] Key saved on device; TALK "Ask Gemini (API)" sends key in header and logs reply labeled AI interpretation', async () => {
    await openConnections(page);
    await page.getByLabel('Gemini API key').fill('TEST-KEY-not-a-real-key');
    await page.getByTestId('save-gemini-key').click();
    await page.getByTestId('test-gemini').click();
    await page.getByTestId('gemini-msg').filter({ hasText: 'Key works' }).waitFor();
    await nav(page, 'TALK');
    await page.getByTestId('gemini-ready').waitFor();
    const gem = page.locator('.pcard', { hasText: 'Gemini' });
    if ((await gem.getAttribute('aria-pressed')) !== 'true') await gem.click();
    await page.getByLabel('Message', { exact: true }).fill('TEST what should I do first tomorrow?');
    await page.getByTestId('ask-gemini').click();
    await page.getByTestId('chat-msg').filter({ hasText: 'MOCK GEMINI REPLY' }).getByTestId('ai-badge').waitFor({ timeout: 5000 });
    const g = driveCalls.find((c) => c.gemini && c.url.includes(':generateContent'));
    assert(g.key === 'TEST-KEY-not-a-real-key' && !g.url.includes('TEST-KEY'), 'key not sent in header (or leaked into URL)');
    assert(g.url.includes('/models/gemini-helium:generateContent'), 'model url ' + g.url);
    await shot(page, 'p2-B7-talk-gemini-mock');
    return 'key in x-goog-api-key header only; reply logged as "Gemini API · AI interpretation"';
  });

  await step('B8', 'Export all data and Drive sync never contain the Gemini key or Google token', async () => {
    await nav(page, 'MORE');
    await page.locator('.menu button', { hasText: 'Settings' }).click();
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-btn').click()]);
    const txt = fs.readFileSync(await dl.path(), 'utf8');
    assert(!txt.includes('TEST-KEY') && !txt.includes('MOCK_TOKEN'), 'secret in export');
    const synced = Object.values(store).map((f) => f.content).join('\n');
    assert(!synced.includes('TEST-KEY') && !synced.includes('MOCK_TOKEN'), 'secret in Drive files');
    return `export ${Math.round(txt.length / 1024)} KB and ${Object.keys(store).length} Drive files checked: no key, no token`;
  });

  await step('B9', 'Delete Gemini key; Ask Gemini disappears (manual handoff again)', async () => {
    await openConnections(page);
    await page.getByTestId('delete-gemini-key').click();
    await nav(page, 'TALK');
    assert((await page.getByTestId('ask-gemini').count()) === 0, 'Ask Gemini still shown');
    const k = await page.evaluate(() => localStorage.getItem('blc-life-gemini-key'));
    assert(k === null, 'key still stored');
    return 'key removed from localStorage; TALK back to manual handoff';
  });
  await context.close();
}

await step('C1', 'No console errors during Phase 2 run (excluding Google\'s own popup page)', async () => {
  const errs = consoleErrors.filter((e) => !/accounts\.google\.com|Cross-Origin-Opener-Policy/.test(e));
  assert(!errs.length, errs.slice(0, 3).join(' | '));
  return `${consoleErrors.length} total, ${errs.length} from the app`;
});

await browser.close();
fs.writeFileSync(path.join(OUT, 'e2e-phase2-results.json'), JSON.stringify({ base: BASE, at: new Date().toISOString(), results, consoleErrors }, null, 2));
const failed = results.filter((r) => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
