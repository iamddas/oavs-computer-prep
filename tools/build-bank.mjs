// Builds data/questions/*.json from tools/source. Run: node tools/build-bank.mjs
// Output-prediction snippets are executed; C/Java need `javac`/`java`, Python needs `python`.
import { writeFileSync, mkdtempSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { rng, shuffle } from '../js/core/rng.js';
import cs1 from './source/cs1.mjs';
import cs2 from './source/cs2.mjs';
import cs3 from './source/cs3.mjs';
import { concept, output } from './source/programming.mjs';
import english from './source/english.mjs';
import odia from './source/odia.mjs';
import gk from './source/static-gk.mjs';

const out = new URL('../data/questions/', import.meta.url);
mkdirSync(out, { recursive: true });
const DIFF = { E: 'Easy', M: 'Medium', H: 'Hard' };
const BOTH = ['computer-teacher', 'pgt-computer-science'];
let seed = 1;

function record(id, subject, topic, subtopic, question, opts, explanation, d, type, extra = {}) {
  const options = shuffle(rng(seed++ * 7919), opts);
  return { id, exam: BOTH, subject, topic, subtopic, question, options, correctAnswer: options.indexOf(opts[0]),
    explanation, difficulty: DIFF[d], questionType: type, sourceType: 'Model Question', sourceUrl: '', year: null, verified: true, ...extra };
}
const id = (p, i) => `${p}${String(i + 1).padStart(3, '0')}`;
const save = (name, list) => { writeFileSync(new URL(name, out), JSON.stringify(list, null, 1)); console.log(name, list.length); };

const cs = [...cs1, ...cs2, ...cs3].map((q, i) => record(id('CS', i), 'Computer Science', q[0], '', q[1], q[2], q[3], q[4], q[5] || 'Conceptual'));

const prog = concept.map((q, i) => record(id('PL', i), 'Computer Science', q[0] === 'C' ? 'C Programming' : q[0], q[0], q[1], q[2], q[3], q[4], 'Conceptual'));

const work = mkdtempSync(join(tmpdir(), 'oavs-'));
function run(snippet, n) {
  const opts = { cwd: work, encoding: 'utf8', timeout: 30000 };
  if (snippet.lang === 'python') return execFileSync('python', ['-I', '-c', snippet.code], opts);
  const cls = `Q${n}`;
  writeFileSync(join(work, `${cls}.java`), `public class ${cls}{${snippet.javaMembers || ''}public static void main(String[] argv){${snippet.java}}}`);
  execFileSync('javac', [`${cls}.java`], opts);
  return execFileSync('java', ['-cp', work, cls], opts);
}
const quarantine = [];
const LANG = { c: 'C', python: 'Python', java: 'Java' };
output.forEach((s, i) => {
  const q = record(id('OP', i), 'Computer Science', s.lang === 'c' ? 'C Programming' : LANG[s.lang], LANG[s.lang],
    `What is the output of this ${LANG[s.lang]}${s.lang === 'python' ? ' 3' : ''} code?`, s.options, s.exp, s.d, 'Output-based', { code: s.code });
  try {
    const got = run(s, i).replace(/\r/g, '').trim();
    if (got !== s.options[0]) throw new Error(`key "${s.options[0]}" but program printed "${got}"`);
    prog.push(q);
  } catch (e) {
    quarantine.push({ ...q, verified: false, reason: String(e.message).slice(0, 300) });
  }
});

save('computer-science.json', cs);
save('programming.json', prog);
save('english.json', english.map((q, i) => record(id('EN', i), 'English', q[0], '', q[1], q[2], q[3], q[4], 'Application')));
save('odia.json', odia.map((q, i) => record(id('OD', i), 'Odia', q[0], '', q[1], q[2], q[3], q[4], 'Application')));
save('static-gk.json', gk.map((q, i) => record(id('GK', i), 'Current Affairs', 'Static GK (fallback)', '', q[0], q[1], q[2], 'E', 'Conceptual')));
writeFileSync(new URL('../data/quarantine.json', import.meta.url), JSON.stringify(quarantine, null, 1));
console.log('quarantined', quarantine.length);
if (!existsSync(new URL('current-affairs.json', out))) save('current-affairs.json', []);
if (quarantine.length) { quarantine.forEach(q => console.log(q.id, q.reason)); process.exitCode = 1; }
