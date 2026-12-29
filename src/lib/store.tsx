import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Activity, CollectionKey, Data, Settings } from './types';
import { ID_PREFIX } from './types';
import { blobToDataUrl, clearFiles, deleteFile, getFile, putBlob, dataUrlToBlob } from './attachments';
import { buildDemoData } from './demo';
import { clearIntegrations } from './integrations';
import { signOut } from './google';

export const STORAGE_KEY = 'blc-life-data-v1';

export function nowIso(): string {
  return new Date().toISOString();
}

export function emptyData(): Data {
  return {
    schema: 'blc-life',
    schemaVersion: 1,
    counters: {},
    captures: [],
    timeline: [],
    missions: [],
    ledger: [],
    knowledge: [],
    messages: [],
    handoffs: [],
    reminders: [],
    tom: [],
    activity: [],
    settings: { theme: 'system', pinHash: '' },
  };
}

/** Fill in any missing arrays/fields so older or partial files still load. */
export function normalize(raw: unknown): Data {
  const base = emptyData();
  if (!raw || typeof raw !== 'object') throw new Error('Not a BLC LIFE data file.');
  const r = raw as Partial<Data>;
  if (r.schema !== 'blc-life') throw new Error('This file is not a BLC LIFE export (missing schema "blc-life").');
  const out: Data = { ...base, ...r, settings: { ...base.settings, ...(r.settings || {}) }, counters: { ...(r.counters || {}) } } as Data;
  for (const k of ['captures', 'timeline', 'missions', 'ledger', 'knowledge', 'messages', 'handoffs', 'reminders', 'tom', 'activity'] as const) {
    if (!Array.isArray(out[k])) (out as unknown as Record<string, unknown>)[k] = [];
  }
  return out;
}

function loadFromStorage(): Data {
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    if (!s) return emptyData();
    return normalize(JSON.parse(s));
  } catch (e) {
    console.warn('BLC LIFE: stored data could not be read; starting empty.', e);
    return emptyData();
  }
}

type AnyRecord = { id: string; demo?: boolean } & Record<string, unknown>;

interface StoreApi {
  data: Data;
  saveError: string;
  add: <K extends CollectionKey>(col: K, rec: Omit<Data[K][number], 'id' | 'createdAt' | 'updatedAt'>, label?: string) => string;
  update: <K extends CollectionKey>(col: K, id: string, patch: Partial<Data[K][number]>, label?: string) => void;
  remove: (col: CollectionKey, id: string, label?: string) => void;
  setSettings: (patch: Partial<Settings>) => void;
  log: (text: string) => void;
  replaceAll: (d: Data) => void;
  loadDemo: () => void;
  removeDemo: () => void;
  deleteAll: () => Promise<void>;
  exportJson: () => Promise<string>;
  importJson: (text: string, opts?: { keepFiles?: boolean; source?: string }) => Promise<{ counts: Record<string, number> }>;
}

const Ctx = createContext<StoreApi | null>(null);

function nextId(d: Data, col: CollectionKey, demo: boolean): { id: string; counters: Record<string, number> } {
  const prefix = ID_PREFIX[col];
  const key = (demo ? 'DEMO-' : '') + prefix;
  const n = (d.counters[key] || 0) + 1;
  const pad = col === 'tom' ? 3 : 4;
  return { id: `${demo ? 'DEMO-' : ''}${prefix}-${String(n).padStart(pad, '0')}`, counters: { ...d.counters, [key]: n } };
}

function activity(text: string, demo = false): Activity {
  return { id: 'A-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: nowIso(), text, demo };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>(loadFromStorage);
  const [saveError, setSaveError] = useState('');
  const first = useRef(true);
  const dataRef = useRef(data);
  // Synchronous commit so IDs are known immediately (needed for add()).
  const commit = useCallback((fn: (d: Data) => Data) => {
    const nd = fn(dataRef.current);
    dataRef.current = nd;
    setData(nd);
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      setSaveError('');
    } catch (e) {
      setSaveError('Could not save to this device (storage may be full). Export a backup now.');
      console.error(e);
    }
  }, [data]);

  const add: StoreApi['add'] = useCallback((col, rec, label) => {
    let newId = '';
    commit((d) => {
      const demo = Boolean((rec as unknown as AnyRecord).demo);
      const { id, counters } = nextId(d, col, demo);
      newId = id;
      const t = nowIso();
      const full = { ...rec, id, createdAt: t, updatedAt: t } as unknown as Data[typeof col][number];
      const list = [...(d[col] as unknown[]), full];
      const act = label ? [activity(`${label} ${id} created`, demo), ...d.activity].slice(0, 200) : d.activity;
      return { ...d, counters, [col]: list, activity: act } as Data;
    });
    return newId;
  }, [commit]);

  const update: StoreApi['update'] = useCallback((col, id, patch, label) => {
    commit((d) => {
      const list = (d[col] as unknown as AnyRecord[]).map((r) => (r.id === id ? { ...r, ...patch, updatedAt: nowIso() } : r));
      const rec = list.find((r) => r.id === id);
      const act = label ? [activity(`${label} ${id} updated`, Boolean(rec?.demo)), ...d.activity].slice(0, 200) : d.activity;
      return { ...d, [col]: list, activity: act } as Data;
    });
  }, [commit]);

  const remove: StoreApi['remove'] = useCallback((col, id, label) => {
    commit((d) => {
      const rec = (d[col] as unknown as AnyRecord[]).find((r) => r.id === id);
      const atts = (rec?.attachments as { id: string }[] | undefined) || [];
      atts.forEach((a) => deleteFile(a.id).catch(() => {}));
      const list = (d[col] as unknown as AnyRecord[]).filter((r) => r.id !== id);
      const act = label ? [activity(`${label} ${id} deleted`, Boolean(rec?.demo)), ...d.activity].slice(0, 200) : d.activity;
      return { ...d, [col]: list, activity: act } as Data;
    });
  }, [commit]);

  const setSettings = useCallback((patch: Partial<Settings>) => commit((d) => ({ ...d, settings: { ...d.settings, ...patch } })), [commit]);
  const log = useCallback((text: string) => commit((d) => ({ ...d, activity: [activity(text), ...d.activity].slice(0, 200) })), [commit]);
  const replaceAll = useCallback((nd: Data) => commit(() => nd), [commit]);

  const loadDemo = useCallback(() => {
    commit((d) => {
      const cleaned = stripDemo(d);
      const demo = buildDemoData();
      const merged: Data = { ...cleaned };
      for (const k of Object.keys(demo) as (keyof typeof demo)[]) {
        (merged as unknown as Record<string, unknown[]>)[k] = [...(cleaned[k] as unknown[]), ...(demo[k] as unknown[])];
      }
      merged.activity = [activity('DEMO data loaded', true), ...merged.activity];
      return merged;
    });
  }, [commit]);

  const removeDemo = useCallback(() => commit((d) => ({ ...stripDemo(d), activity: [activity('DEMO data removed'), ...stripDemo(d).activity] })), [commit]);

  const deleteAll = useCallback(async () => {
    await clearFiles().catch(() => {});
    localStorage.removeItem(STORAGE_KEY);
    clearIntegrations();
    signOut();
    commit(() => emptyData());
  }, [commit]);

  const exportJson = useCallback(async () => {
    const files: Record<string, string> = {};
    const ids = collectAttachmentIds(data);
    for (const id of ids) {
      const b = await getFile(id).catch(() => undefined);
      if (b) files[id] = await blobToDataUrl(b);
    }
    return JSON.stringify({ ...data, exportedAt: nowIso(), files }, null, 2);
  }, [data]);

  const importJson = useCallback(async (text: string, opts: { keepFiles?: boolean; source?: string } = {}) => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error('That file is not valid JSON.');
    }
    const nd = normalize(parsed);
    const files = ((parsed as { files?: Record<string, string> }).files || {}) as Record<string, string>;
    // Drive exports carry no attachment files: keep the blobs already on this device.
    if (!opts.keepFiles) await clearFiles().catch(() => {});
    for (const [id, url] of Object.entries(files)) {
      await putBlob(id, await dataUrlToBlob(url));
    }
    delete (nd as unknown as Record<string, unknown>).files;
    for (const k of ['exportedAt', 'exportedTo', 'note']) delete (nd as unknown as Record<string, unknown>)[k];
    nd.activity = [activity(opts.source || 'Data imported from backup file'), ...nd.activity];
    commit(() => nd);
    const counts: Record<string, number> = {};
    for (const k of ['captures', 'timeline', 'missions', 'ledger', 'knowledge', 'messages', 'handoffs', 'reminders', 'tom'] as const) counts[k] = nd[k].length;
    return { counts };
  }, [commit]);

  const api = useMemo<StoreApi>(
    () => ({ data, saveError, add, update, remove, setSettings, log, replaceAll, loadDemo, removeDemo, deleteAll, exportJson, importJson }),
    [data, saveError, add, update, remove, setSettings, log, replaceAll, loadDemo, removeDemo, deleteAll, exportJson, importJson]
  );
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

function stripDemo(d: Data): Data {
  const out = { ...d };
  for (const k of ['captures', 'timeline', 'missions', 'ledger', 'knowledge', 'messages', 'handoffs', 'reminders', 'tom', 'activity'] as const) {
    (out as unknown as Record<string, unknown[]>)[k] = (d[k] as unknown as AnyRecord[]).filter((r) => !r.demo);
  }
  const counters = { ...d.counters };
  Object.keys(counters).forEach((k) => k.startsWith('DEMO-') && delete counters[k]);
  out.counters = counters;
  return out;
}

function collectAttachmentIds(d: Data): string[] {
  const ids: string[] = [];
  d.captures.forEach((c) => c.attachments?.forEach((a) => ids.push(a.id)));
  d.knowledge.forEach((c) => c.attachments?.forEach((a) => ids.push(a.id)));
  return ids;
}

export function useStore(): StoreApi {
  const c = useContext(Ctx);
  if (!c) throw new Error('useStore outside provider');
  return c;
}

export function demoCount(d: Data): number {
  return (['captures', 'timeline', 'missions', 'ledger', 'knowledge', 'messages', 'handoffs', 'reminders', 'tom'] as const).reduce(
    (n, k) => n + (d[k] as unknown as AnyRecord[]).filter((r) => r.demo).length,
    0
  );
}
