// Fails (exit 1) if any question file breaks the schema. Run in CI before deploying.
import { readFileSync } from 'node:fs';
import { problems } from '../js/core/validate.js';

const read = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const ids = new Set(), errors = [];
let total = 0;
for (const f of read('../data/manifest.json').files) {
  for (const q of read(`../data/questions/${f}`)) {
    total++;
    problems(q).forEach(p => errors.push(`${f} ${q.id}: ${p}`));
    if (ids.has(q.id)) errors.push(`${f} ${q.id}: duplicate id`);
    ids.add(q.id);
  }
}
console.log(`${total} questions checked, ${errors.length} problem(s)`);
errors.forEach(e => console.error(e));
process.exitCode = errors.length ? 1 : 0;
