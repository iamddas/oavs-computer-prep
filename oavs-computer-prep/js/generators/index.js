import { rng, int, pick, shuffle } from '../core/rng.js';
import { CS } from './cs.js';
import { REASONING } from './reasoning.js';

export const GENERATORS = [...CS, ...REASONING];

/** Build one question from a generator. Returns null if 4 distinct options cannot be formed. */
export function generate(gen, seed) {
  const r = rng(seed);
  const q = gen.make(r, { int: (a, b) => int(r, a, b), pick: a => pick(r, a), shuffle: a => shuffle(r, a) });
  const answer = String(q.answer);
  const wrong = [...new Set(q.wrong.map(String))].filter(w => w !== answer);
  if (wrong.length < 3) return null;
  const options = shuffle(r, [answer, ...shuffle(r, wrong).slice(0, 3)]);
  return {
    id: `GEN-${gen.key}-${seed}`,
    exam: ['computer-teacher', 'pgt-computer-science'],
    subject: gen.subject, topic: gen.topic, subtopic: gen.key,
    question: q.question, options, correctAnswer: options.indexOf(answer),
    explanation: q.explanation, difficulty: gen.difficulty,
    questionType: gen.type, sourceType: 'Generated Model Question', sourceUrl: '', year: null, verified: true,
    ...(q.svg ? { svg: q.svg } : {}), ...(q.optionSvg ? { optionSvg: q.optionSvg } : {})
  };
}

/** Numbers near the answer, for distractors. */
export function near(answer, deltas = [1, -1, 2, -2, 3, 4, -3, 5]) {
  return deltas.map(d => answer + d).filter(v => v >= 0);
}
