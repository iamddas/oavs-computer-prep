// Loads every file listed in data/manifest.json, caches it in IndexedDB for offline use,
// and merges questions the user imported.
import * as store from './storage.js';
import { problems } from './validate.js';

async function fetchBank() {
  const get = async url => { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); };
  const manifest = await get('data/manifest.json');
  const files = await Promise.all(manifest.files.map(f => get(`data/questions/${f}`)));
  return files.flat();
}

export async function loadBank() {
  let base;
  try {
    base = await fetchBank();
    await store.set('bank', base);
  } catch (e) {
    base = await store.get('bank', null);
    if (!base) throw e;
  }
  const imported = await store.get('imported', []);
  const seen = new Set();
  return [...base, ...imported].filter(q => {
    if (problems(q).length || seen.has(q.id)) return false;
    seen.add(q.id);
    return true;
  });
}

export async function importQuestions(json) {
  if (!Array.isArray(json)) throw new Error('The file must contain a JSON array of questions.');
  const existing = await store.get('imported', []);
  const byId = new Map(existing.map(q => [q.id, q]));
  const rejected = [];
  let added = 0;
  json.forEach((q, i) => {
    const p = problems(q);
    if (p.length) { rejected.push(`#${i + 1} ${q?.id || ''}: ${p.join('; ')}`); return; }
    byId.set(q.id, q); added++;
  });
  await store.set('imported', [...byId.values()]);
  return { added, unverified: json.filter(q => q?.verified === false).length, rejected };
}
