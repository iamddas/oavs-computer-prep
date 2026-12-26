import { moduleOf } from '../config/syllabus.js';
import { EXAMS, SUBJECTS } from '../config/exams.js';

/** Returns a list of problems; empty means the question may enter the bank. */
export function problems(q) {
  const p = [];
  if (!q || typeof q !== 'object') return ['not an object'];
  if (typeof q.id !== 'string' || !q.id) p.push('missing id');
  else if (q.id.startsWith('GEN-')) p.push('ids starting GEN- are reserved for built-in generators');
  if (!Array.isArray(q.exam) || !q.exam.length || q.exam.some(e => !EXAMS[e])) p.push('bad exam list');
  if (!SUBJECTS.includes(q.subject)) p.push('unknown subject');
  else if (!moduleOf(q.subject, q.topic)) p.push(`topic "${q.topic}" not in syllabus`);
  if (typeof q.question !== 'string' || !q.question.trim()) p.push('missing question');
  if (!Array.isArray(q.options) || q.options.length !== 4 || new Set(q.options.map(o => String(o).trim())).size !== 4) p.push('needs 4 distinct options');
  if (!Number.isInteger(q.correctAnswer) || q.correctAnswer < 0 || q.correctAnswer > 3) p.push('correctAnswer must be 0-3');
  if (typeof q.explanation !== 'string' || !q.explanation.trim()) p.push('missing explanation');
  if (!['Easy', 'Medium', 'Hard'].includes(q.difficulty)) p.push('bad difficulty');
  if (!q.sourceType) p.push('missing sourceType');
  if (typeof q.verified !== 'boolean') p.push('verified must be true/false');
  if (q.sourceType === 'Previous Year' && (!q.year || !(q.sourceUrl || q.sourceName))) p.push('previous-year question needs year and source');
  if (q.subject === 'Current Affairs' && q.topic !== 'Static GK (fallback)') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(q.publishedDate || '')) p.push('current affairs needs publishedDate');
    if (!/^https?:\/\//.test(q.sourceUrl || '')) p.push('current affairs needs sourceUrl');
  }
  if (q.svg || q.optionSvg) p.push('markup fields are not allowed in bank files');
  return p;
}
