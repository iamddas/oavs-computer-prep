// Automatic question selection. Pure functions (used by the app and by tools/test.mjs).
import { rng, shuffle } from './rng.js';
import { SYLLABUS, moduleOf } from '../config/syllabus.js';
import { EXAMS } from '../config/exams.js';
import { GENERATORS, generate } from '../generators/index.js';

export const RECENT_DAYS = 180; // current affairs older than this are not "latest"
const DAY = 86400000;

export function isRecent(q, now = Date.now()) {
  const t = Date.parse(q.publishedDate);
  return Number.isFinite(t) && t <= now + DAY && now - t <= RECENT_DAYS * DAY;
}

/** Stable key: generated questions share a key by generator so repeats are tracked per concept. */
export const keyOf = q => q.id.startsWith('GEN-') ? `GEN-${q.subtopic}` : q.id;

/**
 * stats: { q: { key: {seen, wrong, last, due} }, topic: { "Subject|Topic": {n, c} } }
 */
export function weightOf(q, stats = {}, now = Date.now()) {
  const s = stats.q?.[keyOf(q)];
  const t = stats.topic?.[`${q.subject}|${q.topic}`];
  // Laplace-smoothed accuracy; an unseen topic sits at 0.5.
  const acc = t ? (t.c + 1) / (t.n + 2) : 0.5;
  let w = 0.35 + 1.6 * (1 - acc); // never zero: strong topics still appear
  if (s && !q.id.startsWith('GEN-')) {
    const days = (now - s.last) / DAY;
    if (s.due && s.due <= now) w *= 3;                 // spaced revision is due
    else w *= Math.min(1, 0.08 + days / 30) / (1 + 0.3 * s.seen); // recently / often seen
  } else if (!s) w *= 1.5;                             // unseen first
  return w;
}

/** Weighted sampling without replacement (Efraimidis–Spirakis). */
function sample(r, pool, n, weight) {
  return pool.map(q => [Math.pow(r(), 1 / Math.max(weight(q), 1e-6)), q])
    .sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
}

/** Split n across groups in proportion to weights (largest remainder), capped by availability. */
export function apportion(n, groups) {
  const out = new Map(groups.map(g => [g.name, 0]));
  let left = n;
  let open = groups.filter(g => g.available > 0);
  while (left > 0 && open.length) {
    const total = open.reduce((s, g) => s + g.weight, 0);
    const shares = open.map(g => ({ g, exact: left * g.weight / total }));
    shares.forEach(s => (s.take = Math.floor(s.exact)));
    let rest = left - shares.reduce((s, x) => s + x.take, 0);
    shares.sort((a, b) => (b.exact % 1) - (a.exact % 1)).forEach(s => { if (rest > 0) { s.take++; rest--; } });
    shares.forEach(({ g, take }) => {
      const can = Math.min(take, g.available - out.get(g.name));
      out.set(g.name, out.get(g.name) + can);
      left -= can;
    });
    open = open.filter(g => out.get(g.name) < g.available);
  }
  return out;
}

function difficultyTargets(n, stats, subject) {
  let c = 0, t = 0;
  for (const [k, v] of Object.entries(stats.topic || {})) if (k.startsWith(subject + '|')) { c += v.c; t += v.n; }
  const acc = t >= 20 ? c / t : 0.6;
  const mix = acc >= 0.75 ? [0.2, 0.45, 0.35] : acc < 0.45 ? [0.45, 0.45, 0.1] : [0.3, 0.5, 0.2];
  return apportion(n, ['Easy', 'Medium', 'Hard'].map((name, i) => ({ name, weight: mix[i], available: n })));
}

function generatedPool(subject, seed) {
  const pool = [];
  GENERATORS.filter(g => g.subject === subject).forEach((g, i) => {
    // Numerical/reasoning templates can give many variants; take a few of each.
    const copies = subject === 'Reasoning' ? 5 : 2;
    for (let k = 0; k < copies; k++) {
      const q = generate(g, (seed + i * 1009 + k * 7717) >>> 0);
      if (q) pool.push(q);
    }
  });
  return pool;
}

const textKey = q => [q.question, q.code || '', q.svg || '', ...[...q.options].sort()].join('¦');

function pickSubject(r, subject, n, bank, examId, stats, now, filter) {
  let pool = bank.filter(q => q.subject === subject && q.verified === true && q.exam.includes(examId));
  let fallback = [];
  if (subject === 'Current Affairs') {
    fallback = pool.filter(q => q.topic === 'Static GK (fallback)');
    pool = pool.filter(q => q.topic !== 'Static GK (fallback)' && isRecent(q, now));
  }
  pool = pool.concat(generatedPool(subject, Math.floor(r() * 2 ** 31)));
  if (filter) { pool = pool.filter(filter); fallback = fallback.filter(filter); }
  const seenText = new Set();
  pool = pool.filter(q => { const k = textKey(q); if (seenText.has(k)) return false; seenText.add(k); return true; });

  const modules = SYLLABUS[subject];
  const byModule = modules.map(m => ({ name: m.name, items: pool.filter(q => moduleOf(subject, q.topic) === m.name) }));
  const groups = byModule.map((g, i) => {
    let c = 0, t = 0;
    g.items.forEach(q => { const s = stats.topic?.[`${subject}|${q.topic}`]; if (s) { c += s.c / g.items.length; t += s.n / g.items.length; } });
    const acc = t ? (c + 0.5) / (t + 1) : 0.6;
    return { name: g.name, weight: modules[i].weight * (1.6 - acc), available: g.items.length };
  });
  // Random rotation so that small tests do not always favour the same modules.
  if (n < groups.length * 2) groups.forEach(g => (g.weight *= 0.2 + r() * 1.8));
  const quota = apportion(n, groups);

  const want = difficultyTargets(n, stats, subject);
  const got = { Easy: 0, Medium: 0, Hard: 0 };
  const chosen = [];
  const used = new Map(); // generator key -> count, to stop one template dominating
  for (const g of byModule) {
    const need = quota.get(g.name) || 0;
    let items = g.items.slice();
    for (let i = 0; i < need && items.length; i++) {
      const [q] = sample(r, items, 1, x => weightOf(x, stats, now)
        * (got[x.difficulty] < want.get(x.difficulty) ? 2 : 0.6)
        / (1 + 2 * (used.get(keyOf(x)) || 0)));
      chosen.push(q); got[q.difficulty]++;
      used.set(keyOf(q), (used.get(keyOf(q)) || 0) + 1);
      items = items.filter(x => x !== q);
    }
  }
  if (chosen.length < n && fallback.length) chosen.push(...sample(r, fallback, n - chosen.length, q => weightOf(q, stats, now)));
  return chosen;
}

const SECONDS = { 'Computer Science': 60, English: 45, Odia: 45, 'Current Affairs': 35, Reasoning: 70 };

function assemble({ examId, type, title, spec, bank, stats, now, seed, filter }) {
  const r = rng(seed);
  const questions = [], warnings = [];
  for (const [subject, n] of spec) {
    if (!n) continue;
    const got = pickSubject(r, subject, n, bank, examId, stats, now, filter);
    if (got.length < n) warnings.push(`${subject}: only ${got.length} of ${n} verified questions available.`);
    const gkUsed = got.filter(q => q.topic === 'Static GK (fallback)').length;
    if (gkUsed) warnings.push(`Current Affairs: ${gkUsed} static GK questions used because fewer than ${n} recent items exist.`);
    questions.push(...shuffle(r, got));
  }
  const full = type === 'full' || type === 'pyp';
  const durationMin = full ? EXAMS[examId].durationMin : Math.max(5, Math.ceil(questions.reduce((s, q) => s + SECONDS[q.subject], 0) / 60));
  return { id: `T${now}-${seed % 100000}`, examId, type, title, createdAt: now, durationMin, questions, warnings };
}

/** Subject split for today's adaptive study session (about 50 questions). */
export function dailyPlan(stats = {}) {
  const base = { 'Computer Science': 20, Reasoning: 10, English: 5, Odia: 5, 'Current Affairs': 10 };
  const groups = Object.entries(base).map(([name, w]) => {
    let c = 0, n = 0;
    for (const [k, v] of Object.entries(stats.topic || {})) if (k.startsWith(name + '|')) { c += v.c; n += v.n; }
    const acc = n >= 10 ? c / n : 0.6;
    return { name, weight: w * (1.6 - acc), available: w * 2 };
  });
  return Object.fromEntries(apportion(50, groups));
}

export function weakTopics(stats = {}, limit = 8) {
  return Object.entries(stats.topic || {})
    .map(([k, v]) => ({ subject: k.split('|')[0], topic: k.split('|')[1], n: v.n, acc: v.c / v.n }))
    .filter(t => t.n >= 2 && t.acc < 0.6)
    .sort((a, b) => a.acc - b.acc || b.n - a.n).slice(0, limit);
}

export const TEST_TYPES = {
  today: 'Today’s Mock Test', daily: 'Daily Study Session', full: 'Full-Length Mock', weekly: 'Weekly Assessment',
  pyp: 'Exam-Pattern Mock (model questions)', cs: 'Computer Science Practice', english: 'English Practice',
  odia: 'Odia Practice', reasoning: 'Reasoning Practice', current: 'Current Affairs Practice',
  caMonth: 'Monthly Current Affairs Quiz', caDay: 'Daily Current Affairs Quiz', weak: 'Weak Topic Practice', revision: 'Revision Test'
};

export function buildTest(type, { examId, bank, stats = {}, now = Date.now(), seed = (now % 2147483647) >>> 0 }) {
  const exam = EXAMS[examId];
  const a = (spec, filter) => assemble({ examId, type, title: TEST_TYPES[type], spec, bank, stats, now, seed, filter });
  const pattern = exam.parts.flatMap(p => p.sections.map(s => [s.subject, s.count]));
  switch (type) {
    case 'full': case 'pyp': return a(pattern);
    case 'today': return a([['English', 2], ['Odia', 2], ['Current Affairs', 3], ['Reasoning', 3], ['Computer Science', 10]]);
    case 'daily': return a(Object.entries(dailyPlan(stats)));
    case 'weekly': return a([['English', 10], ['Odia', 10], ['Current Affairs', 15], ['Reasoning', 15], ['Computer Science', 50]]);
    case 'cs': return a([['Computer Science', 30]]);
    case 'english': return a([['English', 20]]);
    case 'odia': return a([['Odia', 20]]);
    case 'reasoning': return a([['Reasoning', 20]]);
    case 'current': return a([['Current Affairs', 20]]);
    case 'caDay': return a([['Current Affairs', 10]], q => q.topic !== 'Static GK (fallback)');
    case 'caMonth': {
      const recent = bank.filter(q => q.subject === 'Current Affairs' && q.publishedDate && isRecent(q, now));
      const month = recent.map(q => q.publishedDate.slice(0, 7)).sort().pop();
      const t = a([['Current Affairs', 30]], q => q.publishedDate?.startsWith(month));
      t.title += month ? ` (${month})` : '';
      t.warnings = t.warnings.map(w => w.replace('Current Affairs:', `${month || 'No month'}:`));
      return t;
    }
    case 'weak': {
      const weak = weakTopics(stats, 10);
      const set = new Set(weak.map(w => `${w.subject}|${w.topic}`));
      const subjects = [...new Set(weak.map(w => w.subject))];
      return a(subjects.map(s => [s, Math.ceil(20 / subjects.length)]), q => set.has(`${q.subject}|${q.topic}`));
    }
    case 'revision': {
      // Questions answered wrongly (static questions replay exactly; templates give a fresh variant).
      const bad = new Set(Object.entries(stats.q || {}).filter(([, v]) => v.due).map(([k]) => k));
      const subjects = Object.keys(SYLLABUS);
      const count = s => bank.filter(q => q.subject === s && bad.has(q.id)).length + GENERATORS.filter(g => g.subject === s && bad.has(`GEN-${g.key}`)).length;
      const quota = apportion(20, subjects.map(s => ({ name: s, weight: count(s) || 0.001, available: count(s) })));
      return a(subjects.map(s => [s, quota.get(s)]), q => bad.has(keyOf(q)));
    }
    default: throw new Error(`Unknown test type ${type}`);
  }
}
