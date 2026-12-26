import { EXAMS } from '../config/exams.js';
import { keyOf } from './selector.js';

const DAY = 86400000;
const round = n => Math.round(n * 100) / 100;
const blank = () => ({ total: 0, correct: 0, wrong: 0, skipped: 0, marks: 0 });

function add(b, chosen, q, marking) {
  b.total++;
  if (chosen == null) { b.skipped++; b.marks += marking.blank; }
  else if (chosen === q.correctAnswer) { b.correct++; b.marks += marking.correct; }
  else { b.wrong++; b.marks += marking.wrong; }
}
const finish = b => ({ ...b, marks: round(b.marks), accuracy: b.correct + b.wrong ? round(100 * b.correct / (b.correct + b.wrong)) : 0 });
const group = (test, answers, marking, key) => {
  const g = {};
  test.questions.forEach((q, i) => add(g[key(q)] ||= blank(), answers[i] ?? null, q, marking));
  return Object.fromEntries(Object.entries(g).map(([k, v]) => [k, finish(v)]));
};

export function score(test, answers, timeTakenSec) {
  const exam = EXAMS[test.examId];
  const overall = blank();
  test.questions.forEach((q, i) => add(overall, answers[i] ?? null, q, exam.marking));
  const subjects = group(test, answers, exam.marking, q => q.subject);
  const topics = group(test, answers, exam.marking, q => `${q.subject}|${q.topic}`);

  // Qualifying status only makes sense when the full 20 + 20 language section was set.
  const en = subjects.English, od = subjects.Odia;
  let qualifying = null;
  if (en?.total === 20 && od?.total === 20) {
    const q = exam.qualifying, both = round(en.marks + od.marks);
    qualifying = {
      english: { marks: en.marks, min: q.English, pass: en.marks >= q.English },
      odia: { marks: od.marks, min: q.Odia, pass: od.marks >= q.Odia },
      combined: { marks: both, min: q.combined, pass: both >= q.combined }
    };
    qualifying.passed = qualifying.english.pass && qualifying.odia.pass && qualifying.combined.pass;
  }
  const meritSubjects = exam.parts.filter(p => !p.qualifying).flatMap(p => p.sections.map(s => s.subject));
  const merit = blank();
  test.questions.forEach((q, i) => { if (meritSubjects.includes(q.subject)) add(merit, answers[i] ?? null, q, exam.marking); });
  const cbtWeight = exam.selection.find(s => s.key === 'cbt').weight;
  const isFull = test.type === 'full' || test.type === 'pyp';

  return {
    ...finish(overall), maxMarks: overall.total * exam.marking.correct,
    percentage: round(100 * overall.marks / (overall.total * exam.marking.correct)),
    timeTakenSec, subjects, topics, qualifying,
    merit: merit.total ? {
      marks: round(merit.marks), max: merit.total,
      weighted: isFull ? round(Math.max(0, merit.marks) / merit.total * cbtWeight) : null, weight: cbtWeight
    } : null
  };
}

/** Fold a finished test into the learning statistics (returns the same object). */
export function updateStats(stats, test, answers, now = Date.now()) {
  stats.q ||= {}; stats.topic ||= {};
  test.questions.forEach((q, i) => {
    const a = answers[i] ?? null;
    const s = stats.q[keyOf(q)] ||= { seen: 0, wrong: 0, last: 0, due: 0, box: 0 };
    s.seen++; s.last = now;
    if (a === null) return; // skipped: seen, but says nothing about accuracy
    const t = stats.topic[`${q.subject}|${q.topic}`] ||= { n: 0, c: 0 };
    // Recent results count more: decay old evidence.
    if (t.n >= 30) { t.n *= 0.9; t.c *= 0.9; }
    t.n++;
    if (a === q.correctAnswer) {
      t.c++;
      if (s.due) { s.box++; s.due = s.box >= 4 ? 0 : now + [1, 3, 7, 21][s.box] * DAY; }
    } else { s.wrong++; s.box = 0; s.due = now + DAY; }
  });
  return stats;
}

export const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function streak(days, now = Date.now()) {
  const set = new Set(days);
  let n = 0;
  const d = new Date(now);
  if (!set.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1); // today not done yet
  while (set.has(dayKey(d.getTime()))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
