// Google Drive REST v3 calls used by BLC LIFE. Pure fetch; no SDK, no secrets.
// Safety rules enforced here:
//  * The app only ever UPDATES files it finds tagged with appProperties blcLifeApp=1 (files it wrote itself).
//  * It never updates Google Docs/Sheets/Slides (application/vnd.google-apps.*), so BAMBI's existing
//    Command Center Docs (00–05 starter Docs, Contribution Ledger BLC-C-001…) can never be overwritten.
//  * Everything else is a CREATE of a new file.

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface DriveCtx {
  token: string;
  fetch?: FetchLike;
}

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
  parents?: string[];
  appProperties?: Record<string, string>;
}

export class DriveError extends Error {
  status: number;
  reason: string;
  constructor(status: number, message: string, reason = '') {
    super(message);
    this.status = status;
    this.reason = reason;
  }
}

const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
export const APP_TAG = 'blcLifeApp';
const FIELDS = 'id,name,mimeType,modifiedTime,webViewLink,parents,appProperties';

async function call<T>(ctx: DriveCtx, url: string, init: RequestInit = {}): Promise<T> {
  const f = ctx.fetch || fetch;
  const res = await f(url, { ...init, headers: { Authorization: `Bearer ${ctx.token}`, ...(init.headers || {}) } });
  const text = await res.text();
  if (!res.ok) {
    let msg = text;
    let reason = '';
    try {
      const j = JSON.parse(text);
      msg = j.error?.message || text;
      reason = j.error?.errors?.[0]?.reason || j.error?.status || '';
    } catch { /* not json */ }
    throw new DriveError(res.status, `Google Drive ${res.status}: ${msg}`, reason);
  }
  if (!text) return undefined as T;
  try { return JSON.parse(text) as T; } catch { return text as unknown as T; }
}

export function q(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export async function aboutUser(ctx: DriveCtx): Promise<{ emailAddress: string; displayName: string }> {
  const r = await call<{ user: { emailAddress: string; displayName: string } }>(ctx, `${API}/about?fields=user(emailAddress,displayName)`);
  return r.user;
}

export async function getFolder(ctx: DriveCtx, id: string): Promise<DriveFile> {
  return call<DriveFile>(ctx, `${API}/files/${id}?fields=${FIELDS}&supportsAllDrives=true`);
}

/** App-written files in a folder (tagged blcLifeApp=1). */
export async function listAppFiles(ctx: DriveCtx, folderId: string): Promise<DriveFile[]> {
  const query = `'${q(folderId)}' in parents and trashed = false and appProperties has { key='${APP_TAG}' and value='1' }`;
  const out: DriveFile[] = [];
  let pageToken = '';
  do {
    const u = `${API}/files?q=${encodeURIComponent(query)}&fields=nextPageToken,files(${FIELDS})&pageSize=100&supportsAllDrives=true&includeItemsFromAllDrives=true${pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : ''}`;
    const r = await call<{ files: DriveFile[]; nextPageToken?: string }>(ctx, u);
    out.push(...(r.files || []));
    pageToken = r.nextPageToken || '';
  } while (pageToken);
  return out;
}

function multipart(meta: object, content: string, mimeType: string): { body: string; type: string } {
  const b = 'blc' + Math.random().toString(36).slice(2);
  const body = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: ${mimeType}; charset=UTF-8\r\n\r\n${content}\r\n--${b}--`;
  return { body, type: `multipart/related; boundary=${b}` };
}

export interface UpsertResult { file: DriveFile; action: 'created' | 'updated' }

/**
 * Write one app-owned file into a folder. If an app-tagged file with the same name already exists there,
 * its content is replaced (it is the app's own previous export). Otherwise a NEW file is created.
 */
export async function upsertAppFile(ctx: DriveCtx, folderId: string, name: string, content: string, mimeType: string, kind: string, existing?: DriveFile[]): Promise<UpsertResult> {
  const list = existing || (await listAppFiles(ctx, folderId));
  const hit = list.find((f) => f.name === name && f.appProperties?.[APP_TAG] === '1' && !f.mimeType.startsWith('application/vnd.google-apps.'));
  if (hit) {
    const { body, type } = multipart({ appProperties: { [APP_TAG]: '1', blcKind: kind } }, content, mimeType);
    const file = await call<DriveFile>(ctx, `${UPLOAD}/files/${hit.id}?uploadType=multipart&fields=${FIELDS}&supportsAllDrives=true`, { method: 'PATCH', headers: { 'Content-Type': type }, body });
    return { file, action: 'updated' };
  }
  const meta = { name, mimeType, parents: [folderId], appProperties: { [APP_TAG]: '1', blcKind: kind }, description: 'Written by the BLC LIFE app (app-owned export). Safe to re-generate from the app.' };
  const { body, type } = multipart(meta, content, mimeType);
  const file = await call<DriveFile>(ctx, `${UPLOAD}/files?uploadType=multipart&fields=${FIELDS}&supportsAllDrives=true`, { method: 'POST', headers: { 'Content-Type': type }, body });
  return { file, action: 'created' };
}

export async function readFileText(ctx: DriveCtx, id: string): Promise<string> {
  return call<string>(ctx, `${API}/files/${id}?alt=media&supportsAllDrives=true`, { headers: { Accept: '*/*' } }).then((t) => (typeof t === 'string' ? t : JSON.stringify(t)));
}

/** Used only by tests to clean up. The app UI never deletes Drive files. */
export async function trashFile(ctx: DriveCtx, id: string): Promise<void> {
  await call(ctx, `${API}/files/${id}?supportsAllDrives=true`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) });
}

export async function createFolder(ctx: DriveCtx, name: string, parent?: string): Promise<DriveFile> {
  return call<DriveFile>(ctx, `${API}/files?fields=${FIELDS}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, mimeType: 'application/vnd.google-apps.folder', ...(parent ? { parents: [parent] } : {}) }) });
}
