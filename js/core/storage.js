// IndexedDB: question-bank cache, history, stats, bookmarks, imported questions.
// LocalStorage: preferences and the in-progress test (synchronous, survives refresh).
const DB = 'oavs-prep', STORE = 'kv';
let dbp;
const open = () => dbp ||= new Promise((res, rej) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE);
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
const tx = async (mode, fn) => {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, mode), req = fn(t.objectStore(STORE));
    t.oncomplete = () => res(req.result);
    t.onerror = t.onabort = () => rej(t.error);
  });
};
export const get = async (k, dflt) => (await tx('readonly', s => s.get(k))) ?? dflt;
export const set = (k, v) => tx('readwrite', s => s.put(v, k));

export const prefs = {
  get exam() { return localStorage.getItem('oavs.exam') || 'computer-teacher'; },
  set exam(v) { localStorage.setItem('oavs.exam', v); }
};
export const current = {
  load() { try { return JSON.parse(localStorage.getItem('oavs.current')); } catch { return null; } },
  save(v) { localStorage.setItem('oavs.current', JSON.stringify(v)); },
  clear() { localStorage.removeItem('oavs.current'); }
};

const KEYS = ['history', 'stats:computer-teacher', 'stats:pgt-computer-science', 'bookmarks', 'imported', 'estimates'];

export async function exportBackup() {
  const data = {};
  for (const k of KEYS) data[k] = await get(k, null);
  return { app: 'oavs-computer-prep', version: 1, exportedAt: new Date().toISOString(), exam: prefs.exam, current: current.load(), data };
}

export async function restoreBackup(b) {
  if (b?.app !== 'oavs-computer-prep' || b.version !== 1 || typeof b.data !== 'object') throw new Error('Not an OAVS Computer Prep backup file.');
  if (b.data.history && !Array.isArray(b.data.history)) throw new Error('Backup history is damaged.');
  for (const k of KEYS) if (b.data[k] != null) await set(k, b.data[k]);
  if (b.exam) prefs.exam = b.exam;
  if (b.current) current.save(b.current); else current.clear();
}
