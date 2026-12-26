// node tools/test.mjs — generator correctness, selection rules, scoring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GENERATORS, generate } from '../js/generators/index.js';
import { pageFaults, roundRobinWaiting } from '../js/generators/cs.js';
import { buildTest, keyOf, dailyPlan, apportion } from '../js/core/selector.js';
import { score, updateStats, streak, dayKey } from '../js/core/scoring.js';
import { moduleOf } from '../js/config/syllabus.js';

const read = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const bank = read('../data/manifest.json').files.flatMap(f => read(`../data/questions/${f}`));
let tests = 0;
const t = (name, fn) => { fn(); tests++; console.log('ok', name); };

t('known answers for numerical helpers', () => {
  const ref = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1];
  assert.equal(pageFaults(ref, 3, 'FIFO'), 15);
  assert.equal(pageFaults(ref, 3, 'LRU'), 12);
  assert.equal(pageFaults(ref, 3, 'OPT'), 9);
  assert.equal(roundRobinWaiting([24, 3, 3], 4), 5.67);
});

t('every generator yields a valid question (500 seeds each)', () => {
  for (const g of GENERATORS) {
    assert.ok(moduleOf(g.subject, g.topic), `${g.key}: topic ${g.topic} not in syllabus`);
    let ok = 0;
    for (let s = 1; s <= 500; s++) {
      const q = generate(g, s * 2654435761 >>> 0);
      if (!q) continue;
      ok++;
      assert.equal(new Set(q.options).size, 4, g.key);
      assert.ok(q.correctAnswer >= 0 && q.correctAnswer < 4, g.key);
      assert.ok(!q.options.some(o => /NaN|undefined|Infinity/.test(o)) && !/NaN|undefined/.test(q.question + q.explanation), `${g.key} seed ${s}`);
    }
    assert.ok(ok > 450, `${g.key} failed too often (${ok}/500)`);
  }
});

t('full mock follows the pattern with no duplicates (300 papers)', () => {
  for (let i = 0; i < 300; i++) {
    const examId = i % 2 ? 'computer-teacher' : 'pgt-computer-science';
    const test = buildTest(i % 3 ? 'full' : 'pyp', { examId, bank, seed: i * 99991 + 7, now: Date.parse('2026-12-26') });
    const count = {};
    test.questions.forEach(q => { count[q.subject] = (count[q.subject] || 0) + 1; assert.equal(q.verified, true); });
    assert.deepEqual(count, { English: 20, Odia: 20, 'Current Affairs': 30, Reasoning: 30, 'Computer Science': 100 }, test.warnings.join());
    assert.equal(new Set(test.questions.map(q => q.id)).size, 200);
    assert.equal(new Set(test.questions.map(q => q.question + (q.code || '') + (q.svg || '') + [...q.options].sort())).size, 200);
    assert.equal(test.durationMin, 200);
  }
});

t('today test is 20 questions; study plan totals 50', () => {
  const test = buildTest('today', { examId: 'computer-teacher', bank, seed: 5 });
  assert.equal(test.questions.length, 20);
  assert.equal(Object.values(dailyPlan({})).reduce((a, b) => a + b), 50);
  assert.equal([...apportion(10, [{ name: 'a', weight: 1, available: 2 }, { name: 'b', weight: 1, available: 99 }]).values()].reduce((a, b) => a + b), 10);
});

t('weak topics get picked more often, strong ones are not excluded', () => {
  const stats = { topic: {}, q: {} };
  bank.filter(q => q.subject === 'Computer Science').forEach(q => {
    stats.topic[`${q.subject}|${q.topic}`] = { n: 10, c: moduleOf(q.subject, q.topic) === 'Operating Systems' ? 1 : 9 };
  });
  let weak = 0, weakFresh = 0, strong = 0;
  for (let i = 0; i < 100; i++) {
    for (const q of buildTest('cs', { examId: 'computer-teacher', bank, stats, seed: i + 1 }).questions) {
      const m = moduleOf(q.subject, q.topic);
      if (m === 'Operating Systems') weak++; else if (m === 'Database Management Systems') strong++;
    }
    for (const q of buildTest('cs', { examId: 'computer-teacher', bank, seed: i + 1 }).questions) if (moduleOf(q.subject, q.topic) === 'Operating Systems') weakFresh++;
  }
  assert.ok(weak > weakFresh * 1.3, `weak ${weak} vs fresh ${weakFresh}`);
  assert.ok(strong > 50);
});

t('scoring, qualifying, merit and revision', () => {
  const test = buildTest('full', { examId: 'pgt-computer-science', bank, seed: 11, now: Date.parse('2026-12-26') });
  const answers = test.questions.map((q, i) => i % 4 === 0 ? null : i % 4 === 1 ? (q.correctAnswer + 1) % 4 : q.correctAnswer);
  const r = score(test, answers, 100);
  assert.equal(r.skipped, 50); assert.equal(r.wrong, 50); assert.equal(r.correct, 100);
  assert.equal(r.marks, 87.5);
  assert.equal(r.merit.max, 160); assert.equal(r.merit.weight, 70);
  assert.equal(r.qualifying.combined.marks, Math.round((r.subjects.English.marks + r.subjects.Odia.marks) * 100) / 100);
  const now = Date.now();
  const stats = updateStats({}, test, answers, now);
  const wrongStatic = test.questions.find((q, i) => i % 4 === 1 && !q.id.startsWith('GEN-'));
  assert.ok(stats.q[keyOf(wrongStatic)].due > now);
  const rev = buildTest('revision', { examId: 'pgt-computer-science', bank, stats, seed: 3, now: Date.parse('2026-12-26') });
  assert.ok(rev.questions.length > 0 && rev.questions.every(q => stats.q[keyOf(q)].due));
});

t('study streak', () => {
  const now = Date.parse('2026-12-26T12:00:00');
  assert.equal(streak([dayKey(now - 86400000), dayKey(now - 2 * 86400000)], now), 2);
  assert.equal(streak([dayKey(now - 3 * 86400000)], now), 0);
});

console.log(`${tests} test groups passed`);
