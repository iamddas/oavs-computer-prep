const near = (a, d = [1, -1, 2, -2, 3, -3, 4, 5, 6]) => d.map(x => a + x);
const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const g = (key, topic, difficulty, make) => ({ key, subject: 'Reasoning', topic, difficulty, type: 'Application', make });
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const L = i => AZ[((i % 26) + 26) % 26];
const caesar = (w, k) => [...w].map(c => L(AZ.indexOf(c) + k)).join('');
const NAMES = ['Amit', 'Bina', 'Chinmay', 'Deepa', 'Esha', 'Farid', 'Gita', 'Hari'];
const WORDS = ['PLANT', 'BRAIN', 'CLOUD', 'RIVER', 'SMART', 'TEACH', 'LIGHT', 'MOUSE', 'PRINT', 'STACK', 'QUEUE', 'CHAIR'];

/* ---------- figure helpers (non-verbal) ---------- */
const svg = body => `<svg viewBox="0 0 100 100" width="88" height="88" fill="none" stroke="currentColor" stroke-width="4" aria-hidden="true"><rect x="2" y="2" width="96" height="96" stroke-width="1.5"/>${body}</svg>`;
// An asymmetric "flag" so that every rotation and reflection is visibly different.
const FLAG = '<path d="M35 80V20L70 32L35 46M35 80H55"/><circle cx="68" cy="66" r="6" fill="currentColor"/>';
const tf = (t, body = FLAG) => svg(`<g transform="translate(50 50) ${t} translate(-50 -50)">${body}</g>`);
const shape = (n, fill) => {
  const s = {
    circle: '<circle cx="50" cy="50" r="24"/>', square: '<rect x="28" y="28" width="44" height="44"/>',
    triangle: '<path d="M50 24L76 72H24Z"/>', diamond: '<path d="M50 22L76 50L50 78L24 50Z"/>'
  }[n];
  return svg(fill ? s.replace('/>', ' fill="currentColor"/>') : s);
};
const dots = n => svg(Array.from({ length: n }, (_, i) => `<circle cx="${25 + (i % 3) * 25}" cy="${25 + Math.floor(i / 3) * 25}" r="7" fill="currentColor"/>`).join(''));
const labelled = (figs) => ({ answer: figs[0], wrong: figs.slice(1) });

export const REASONING = [
  g('series-ap', 'Number series', 'Easy', (r, h) => {
    const a = h.int(2, 20), d = h.int(3, 12), s = [0, 1, 2, 3, 4].map(i => a + i * d), v = a + 5 * d;
    return { question: `Find the next term: ${s.join(', ')}, ?`, answer: v, wrong: near(v), explanation: `Common difference is ${d}.` };
  }),
  g('series-2nd', 'Number series', 'Medium', (r, h) => {
    let v = h.int(1, 10); const d = h.int(2, 6), k = h.int(1, 4), s = [v];
    for (let i = 0; i < 5; i++) { v += d + i * k; s.push(v); }
    const ans = s.pop();
    return { question: `Find the missing term: ${s.join(', ')}, ?`, answer: ans, wrong: near(ans, [k, -k, 1, -1, 2, -2, d]), explanation: `Differences are ${d}, ${d + k}, ${d + 2 * k}, … increasing by ${k}.` };
  }),
  g('series-mix', 'Number series', 'Hard', (r, h) => {
    const s = [h.int(2, 6)], c = h.int(1, 3);
    for (let i = 0; i < 5; i++) s.push(s[i] * 2 + c);
    const ans = s.pop();
    return { question: `What comes next: ${s.join(', ')}, ?`, answer: ans, wrong: near(ans, [c, -c, 2, -2, 4, -8, 8]), explanation: `Each term = previous × 2 + ${c}.` };
  }),
  g('alpha', 'Alphabet series', 'Easy', (r, h) => {
    const s = h.int(0, 6), d = h.int(2, 4), ans = L(s + 4 * d);
    return { question: `Next letter: ${[0, 1, 2, 3].map(i => L(s + i * d)).join(', ')}, ?`, answer: ans, wrong: near(s + 4 * d).map(L), explanation: `Each step moves ${d} letters forward.` };
  }),
  g('coding', 'Coding-decoding', 'Medium', (r, h) => {
    const [w1, w2] = h.shuffle(WORDS), k = h.int(1, 5), ans = caesar(w2, k);
    return { question: `In a code, ${w1} is written as ${caesar(w1, k)}. How is ${w2} written in the same code?`, answer: ans, wrong: [caesar(w2, -k), caesar(w2, k + 1), caesar(w2, k - 1), [...ans].reverse().join('')], explanation: `Every letter is shifted ${k} place(s) forward.` };
  }),
  g('direction', 'Direction', 'Medium', (r, h) => {
    const [t] = h.pick([[[3, 4, 5]], [[6, 8, 10]], [[5, 12, 13]], [[8, 15, 17]], [[9, 12, 15]], [[7, 24, 25]]]);
    const [a, b, c] = t, [d1, d2] = h.pick([['north', 'east'], ['south', 'west'], ['east', 'south'], ['west', 'north']]);
    const n = h.pick(NAMES);
    return { question: `${n} walks ${a} km towards ${d1}, then turns and walks ${b} km towards ${d2}. How far is ${n} from the starting point (straight line)?`, answer: `${c} km`, wrong: [a + b, c + 1, c - 1, Math.abs(b - a), c + 3].map(x => `${x} km`), explanation: `The legs are perpendicular: √(${a}² + ${b}²) = ${c} km.` };
  }),
  g('turns', 'Direction', 'Easy', (r, h) => {
    const D = ['North', 'East', 'South', 'West']; let f = h.int(0, 3); const start = D[f];
    const turns = Array.from({ length: 4 }, () => h.pick(['right', 'left', 'right']));
    turns.forEach(t => { f = (f + (t === 'right' ? 1 : 3)) % 4; });
    return { question: `A person facing ${start} turns ${turns.join(', then ')} (90° each). Which direction is the person facing now?`, answer: D[f], wrong: D.filter(x => x !== D[f]), explanation: `Applying the turns in order ends facing ${D[f]}.` };
  }),
  g('ranking', 'Ranking', 'Easy', (r, h) => {
    const top = h.int(5, 25), bottom = h.int(5, 25), ans = top + bottom - 1, n = h.pick(NAMES);
    return { question: `In a class, ${n} ranks ${ord(top)} from the top and ${ord(bottom)} from the bottom. How many students are in the class?`, answer: ans, wrong: near(ans), explanation: `Total = ${top} + ${bottom} − 1 = ${ans}.` };
  }),
  g('blood', 'Blood relations', 'Medium', (r, h) => {
    const [m, m2] = h.shuffle(['Amit', 'Chinmay', 'Farid', 'Hari']), [w, w2] = h.shuffle(['Bina', 'Deepa', 'Esha', 'Gita']);
    const cases = [
      [`${m} is the brother of ${w}. ${w} is the mother of ${m2}. How is ${m} related to ${m2}?`, 'Maternal uncle', ['Father', 'Grandfather', 'Brother', 'Cousin'], 'A mother’s brother is a maternal uncle.'],
      [`${m} is the father of ${m2}. ${w} is the daughter of ${m2}. How is ${m} related to ${w}?`, 'Grandfather', ['Father', 'Uncle', 'Brother', 'Great-grandfather'], 'The father of one’s parent is a grandfather.'],
      [`${w} is the sister of ${m}. ${m} is the father of ${w2}. How is ${w} related to ${w2}?`, 'Paternal aunt', ['Mother', 'Maternal aunt', 'Sister', 'Grandmother'], 'A father’s sister is a paternal aunt.']
    ];
    const [q, ans, wrong, exp] = h.pick(cases);
    return { question: q, answer: ans, wrong, explanation: exp };
  }),
  g('seating', 'Seating arrangements', 'Medium', (r, h) => {
    const p = h.shuffle(NAMES).slice(0, 5), [A, B, C, D, E] = p, i = h.pick([0, 2, 4]);
    return { question: `Five friends sit in a row facing north. ${B} is immediately right of ${A}. ${C} is immediately right of ${B}. ${D} is immediately right of ${C}. ${E} is immediately right of ${D}. Who is ${['at the left end', '', 'in the middle', '', 'at the right end'][i]}?`, answer: p[i], wrong: p.filter((_, j) => j !== i), explanation: `Left to right: ${p.join(', ')}.` };
  }),
  g('syllogism', 'Syllogism', 'Medium', (r, h) => {
    const [x, y, z] = h.shuffle(['pens', 'books', 'chairs', 'trees', 'cars', 'keys', 'lamps', 'coins']);
    const t = h.pick([
      { p: [`All ${x} are ${y}.`, `All ${y} are ${z}.`], a: `All ${x} are ${z}.`, w: [`All ${z} are ${x}.`, `No ${x} are ${z}.`, `All ${y} are ${x}.`], e: 'Universal affirmatives chain: x ⊂ y ⊂ z.' },
      { p: [`All ${x} are ${y}.`, `No ${y} are ${z}.`], a: `No ${x} are ${z}.`, w: [`All ${x} are ${z}.`, `Some ${z} are ${x}.`, `All ${y} are ${x}.`], e: 'x lies inside y, and y is disjoint from z.' },
      { p: [`Some ${x} are ${y}.`, `All ${y} are ${z}.`], a: `Some ${x} are ${z}.`, w: [`All ${x} are ${z}.`, `No ${x} are ${z}.`, `All ${z} are ${y}.`], e: 'The x that are y must also be z.' }
    ]);
    return { question: `Statements: ${t.p.join(' ')} Which conclusion definitely follows?`, answer: t.a, wrong: t.w, explanation: t.e };
  }),
  g('conclusion', 'Statement and conclusion', 'Medium', (r, h) => {
    const [a, b] = h.shuffle(NAMES);
    return { question: `Statement: Every student who passed the test attended the revision class. ${a} passed the test. ${b} attended the revision class. Which conclusion definitely follows?`, answer: `${a} attended the revision class.`, wrong: [`${b} passed the test.`, `${b} did not pass the test.`, `Everyone who attended the class passed.`], explanation: '"Passed → attended" holds; the converse does not.' };
  }),
  g('analogy-num', 'Analogy', 'Easy', (r, h) => {
    const a = h.int(3, 9), b = a + h.int(2, 6), p = h.pick([2, 3]), f = x => x ** p;
    return { question: `${a} : ${f(a)} :: ${b} : ?`, answer: f(b), wrong: [f(b) + b, f(b) - b, f(b - 1), f(b + 1), f(b) + 1], explanation: `The second number is the first raised to the power ${p}.` };
  }),
  g('analogy-letter', 'Analogy', 'Medium', (r, h) => {
    const s = h.int(0, 8), t = s + h.int(4, 12), k = h.int(2, 4), w = i => L(i) + L(i + k);
    return { question: `${w(s)} : ${w(s + 1)} :: ${w(t)} : ?`, answer: w(t + 1), wrong: [w(t + 2), w(t - 1), L(t) + L(t + k + 1), L(t + 1) + L(t + k)], explanation: 'Each letter of the pair moves forward by one.' };
  }),
  g('classify', 'Classification', 'Easy', (r, h) => {
    const set = h.pick([
      { c: 'prime numbers', in: [11, 13, 17, 19, 23, 29, 31, 37, 41], out: [21, 27, 33, 39, 49, 51, 57] },
      { c: 'perfect squares', in: [16, 25, 36, 49, 64, 81, 121, 144], out: [50, 72, 90, 110, 130] },
      { c: 'multiples of 7', in: [14, 21, 28, 35, 42, 56, 63, 77], out: [24, 32, 45, 54, 66, 74] }
    ]);
    const odd = h.pick(set.out);
    return { question: 'Choose the odd one out.', answer: odd, wrong: h.shuffle(h.pick([0, 1].map(m => set.in.filter(x => x % 2 === m)).filter(x => x.length >= 3))).slice(0, 3), explanation: `The other three are ${set.c}; ${odd} is not.` };
  }),
  g('puzzle-age', 'Logical puzzles', 'Medium', (r, h) => {
    const c = h.int(6, 14), m = h.int(3, 4), y = h.int(3, 8), total = c * m + c + 2 * y, [a, b] = h.shuffle(NAMES);
    return { question: `${a} is ${m} times as old as ${b}. After ${y} years, the sum of their ages will be ${total}. What is ${b}'s present age?`, answer: c, wrong: near(c), explanation: `${m + 1}x + ${2 * y} = ${total} → x = ${c}.` };
  }),

  /* ---------- non-verbal ---------- */
  g('mirror', 'Mirror images', 'Medium', (r, h) => {
    const rot = h.pick([0, 90, 180, 270]);
    const figs = [tf(`scale(-1 1) rotate(${rot})`), tf(`rotate(${rot})`), tf(`scale(1 -1) rotate(${rot})`), tf(`rotate(${rot + 180})`)];
    return { question: 'Which option is the mirror image of the figure (mirror placed vertically on the right)?', svg: tf(`rotate(${rot})`), ...labelled(figs), explanation: 'A vertical mirror swaps left and right but keeps top and bottom.' };
  }),
  g('fig-series', 'Figure series', 'Medium', (r, h) => {
    const s = h.pick([0, 45, 90]), step = h.pick([45, 90, -90]), f = i => tf(`rotate(${s + i * step})`);
    return { question: 'The figures rotate by a fixed rule. Which comes next?', svg: [0, 1, 2].map(f).join(' '), ...labelled([f(3), tf(`rotate(${s + 3 * step + 180})`), tf(`scale(-1 1) rotate(${s + 3 * step})`), tf(`rotate(${s + 3 * step + 135})`)]), explanation: `Each figure turns ${Math.abs(step)}° ${step > 0 ? 'clockwise' : 'anticlockwise'}.` };
  }),
  g('dot-pattern', 'Pattern recognition', 'Easy', (r, h) => {
    const a = h.int(1, 3), d = h.int(1, 2), n = a + 3 * d;
    return { question: 'Which figure comes next in the pattern?', svg: [0, 1, 2].map(i => dots(a + i * d)).join(' '), ...labelled([dots(n), dots(n - 1), dots(n < 9 ? n + 1 : n - 3), dots(n > 2 ? n - 2 : n + 2)]), explanation: `The dot count increases by ${d}; next is ${n}.` };
  }),
  g('matrix', 'Figure matrices', 'Medium', (r, h) => {
    const [a, b, c, d] = h.shuffle(['circle', 'square', 'triangle', 'diamond']);
    const row = (x) => [shape(x, false), shape(x, true)].join(' ');
    return { question: `Complete the matrix. Row 1 and row 2 follow the same rule; choose the missing figure in row 2.`, svg: `${row(a)}<br>${shape(b, false)} ?`, ...labelled([shape(b, true), shape(c, true), shape(b, false), shape(d, true)]), explanation: 'The second column is the filled version of the first.' };
  }),
  g('completion', 'Figure completion', 'Medium', (r, h) => {
    const corner = h.int(0, 3), q = i => `<g transform="rotate(${i * 90} 50 50)"><path d="M14 46A32 32 0 0 1 46 14M28 46L46 28"/></g>`;
    const three = [0, 1, 2, 3].filter(i => i !== corner).map(q).join('');
    const piece = (i, extra = '') => svg(q(i) + extra);
    return { question: 'Which piece completes the symmetrical figure?', svg: svg(three), ...labelled([piece(corner), piece((corner + 1) % 4), piece((corner + 2) % 4), piece((corner + 3) % 4)]), explanation: 'The figure has four-fold rotational symmetry; the missing quadrant is the rotation that fills the gap.' };
  }),
  g('paper', 'Paper folding', 'Medium', (r, h) => {
    const x = h.pick([18, 30]), y = h.pick([20, 35, 65, 80]);
    const hole = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="6"/>`;
    const sheet = pts => svg('<path d="M50 2V98" stroke-dasharray="4" stroke-width="1.5"/>' + pts.map(p => hole(...p)).join(''));
    return { question: 'A square sheet is folded right-half over left-half and punched as shown. How does it look when unfolded?', svg: svg(`<path d="M50 2V98"/>${hole(x, y)}`), ...labelled([sheet([[x, y], [100 - x, y]]), sheet([[x, y], [x, 100 - y]]), sheet([[x, y], [100 - x, 100 - y]]), sheet([[x, y]])]), explanation: 'Unfolding reflects the hole across the vertical fold line.' };
  }),
  g('embedded', 'Embedded figures', 'Medium', (r, h) => {
    const P = { Z: 'M30 30H70L30 70H70', T: 'M25 30H75M50 30V75', L: 'M30 25V75H72', U: 'M28 28V72H72V28' };
    const key = h.pick(Object.keys(P)), target = svg(`<path d="${P[key]}"/>`);
    const noise = { Z: 'M30 30V70M70 30V70', T: 'M25 75H75M25 30V75', L: 'M30 25H72V75', U: 'M28 28H72M50 28V72' }[key];
    const others = Object.keys(P).filter(k => k !== key);
    return { question: 'Which of the given figures is hidden (embedded) inside this figure?', svg: svg(`<path d="${P[key]}"/><path d="${noise}"/>`), ...labelled([target, ...others.map(k => svg(`<path d="${P[k]}" transform="rotate(45 50 50)"/>`))]), explanation: `The ${key}-shaped path appears unchanged in the figure; the other options are tilted and do not occur.` };
  }),
  g('dice', 'Dice', 'Medium', (r, h) => {
    const n = h.int(1, 6);
    return { question: `On a standard die (opposite faces add to 7), which number is opposite ${n}?`, answer: 7 - n, wrong: [1, 2, 3, 4, 5, 6].filter(x => x !== 7 - n && x !== n), explanation: `7 − ${n} = ${7 - n}.` };
  })
];
