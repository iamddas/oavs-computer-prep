// Computer Science numerical generators: every answer is computed, never typed.
const near = (a, d = [1, -1, 2, -2, 3, 4, -3, 5, 6]) => d.map(x => a + x).filter(v => v >= 0);
const g = (key, topic, difficulty, make, type = 'Numerical') => ({ key, subject: 'Computer Science', topic, difficulty, type, make });

export function pageFaults(refs, frames, policy) {
  const mem = [];
  let faults = 0;
  refs.forEach((p, i) => {
    const at = mem.indexOf(p);
    if (at >= 0) { if (policy === 'LRU') { mem.splice(at, 1); mem.push(p); } return; }
    faults++;
    if (mem.length === frames) {
      if (policy === 'OPT') {
        const next = mem.map(x => { const j = refs.indexOf(x, i + 1); return j < 0 ? Infinity : j; });
        mem.splice(next.indexOf(Math.max(...next)), 1);
      } else mem.shift();
    }
    mem.push(p);
  });
  return faults;
}

const avg = a => +(a.reduce((s, x) => s + x, 0) / a.length).toFixed(2);

export function roundRobinWaiting(bursts, q) {
  const left = bursts.slice(), done = [];
  let t = 0;
  while (left.some(x => x > 0)) left.forEach((x, i) => {
    if (x <= 0) return;
    const run = Math.min(q, x); t += run; left[i] -= run;
    if (left[i] === 0) done[i] = t;
  });
  return avg(done.map((c, i) => c - bursts[i]));
}

const waitInOrder = order => { let t = 0; return avg(order.map(b => { const w = t; t += b; return w; })); };
const nearF = a => [a + 1, a - 1, a + 0.5, a + 2, a - 0.5, a + 1.5].filter(v => v >= 0).map(v => +v.toFixed(2));

export const CS = [
  g('dec2bin', 'Number systems', 'Easy', (r, h) => {
    const n = h.int(20, 250), b = x => x.toString(2);
    return { question: `What is the binary equivalent of decimal ${n}?`, answer: b(n), wrong: near(n).map(b), explanation: `Repeated division by 2 gives ${n} = ${b(n)}₂.` };
  }),
  g('hex2dec', 'Number systems', 'Easy', (r, h) => {
    const n = h.int(26, 500), x = n.toString(16).toUpperCase();
    return { question: `The hexadecimal number ${x} equals which decimal number?`, answer: n, wrong: near(n, [16, -16, 1, -1, 10, -10]), explanation: `Expand in powers of 16: ${x}₁₆ = ${n}₁₀.` };
  }),
  g('twos', 'Complements', 'Medium', (r, h) => {
    const n = h.int(2, 120), f = v => (v & 255).toString(2).padStart(8, '0');
    return { question: `What is the 8-bit 2's complement representation of −${n}?`, answer: f(-n), wrong: [f(~n), f(n), f(-n + 1), f(-n - 2), f(n | 128)], explanation: `+${n} = ${f(n)}. Invert (${f(~n)}) and add 1 → ${f(-n)}.` };
  }),
  g('hosts', 'Subnetting', 'Medium', (r, h) => {
    const p = h.int(20, 29), v = 2 ** (32 - p) - 2;
    return { question: `How many usable host addresses does an IPv4 /${p} subnet provide (traditional subnetting)?`, answer: v, wrong: [v + 2, v + 1, 2 ** (31 - p) - 2, 2 ** (33 - p) - 2, v - 2], explanation: `Host bits = ${32 - p}; usable = 2^${32 - p} − 2 = ${v} (network and broadcast excluded).` };
  }),
  g('netaddr', 'Subnetting', 'Hard', (r, h) => {
    const p = h.int(26, 28), size = 2 ** (32 - p), net = h.int(1, Math.floor(250 / size) - 1) * size, host = net + h.int(1, size - 2);
    const ip = x => `192.168.10.${x}`;
    return { question: `What is the network address of the host ${ip(host)}/${p}?`, answer: ip(net), wrong: [ip(net + size - 1), ip(net + 1), ip(net - size), ip(host), ip(0), ip(net + size)].filter(x => !x.includes('-') && !/\.(25[6-9]|2[6-9]\d)$/.test(x)), explanation: `Block size for /${p} is ${size}. The multiple of ${size} at or below ${host} is ${net}.` };
  }),
  g('fcfs', 'CPU scheduling', 'Medium', (r, h) => {
    const b = [h.int(2, 12), h.int(2, 12), h.int(2, 12), h.int(2, 12)], a = waitInOrder(b);
    return { question: `Processes P1–P4 arrive at time 0 in that order with CPU bursts ${b.join(', ')} ms. What is the average waiting time under FCFS?`, answer: a, wrong: [waitInOrder([...b].sort((x, y) => x - y)), ...nearF(a)], explanation: `Each process waits for the total burst of those before it; the average is ${a} ms.` };
  }),
  g('sjf', 'CPU scheduling', 'Medium', (r, h) => {
    const b = [h.int(2, 12), h.int(2, 12), h.int(2, 12), h.int(2, 12)], s = [...b].sort((x, y) => x - y), a = waitInOrder(s);
    return { question: `Four processes, all arriving at time 0, have CPU bursts ${b.join(', ')} ms. What is the average waiting time under non-preemptive SJF?`, answer: a, wrong: [waitInOrder(b), ...nearF(a)], explanation: `Run in order ${s.join(', ')}; average waiting time = ${a} ms.` };
  }),
  g('rr', 'CPU scheduling', 'Hard', (r, h) => {
    const b = [h.int(3, 10), h.int(3, 10), h.int(3, 10)], q = h.int(2, 4), a = roundRobinWaiting(b, q);
    return { question: `P1, P2, P3 arrive at time 0 (queued in that order) with bursts ${b.join(', ')} ms. With Round Robin, time quantum ${q} ms and no context-switch cost, what is the average waiting time?`, answer: a, wrong: [waitInOrder(b), ...nearF(a)], explanation: `Simulate quanta of ${q} ms; waiting = completion − burst. Average = ${a} ms.` };
  }),
  ...['FIFO', 'LRU', 'OPT'].map(pol => g(`page-${pol}`, 'Page replacement', pol === 'FIFO' ? 'Medium' : 'Hard', (r, h) => {
    const refs = Array.from({ length: 12 }, () => h.int(1, 5)), a = pageFaults(refs, 3, pol);
    const name = pol === 'OPT' ? 'Optimal' : pol;
    return { question: `Using ${name} page replacement with 3 initially empty frames, how many page faults occur for the reference string ${refs.join(' ')}?`, answer: a, wrong: near(a), explanation: `Tracing the string with ${name} replacement gives ${a} faults (first-time loads included).` };
  })),
  g('sstf', 'Disk scheduling', 'Hard', (r, h) => {
    const set = new Set(); while (set.size < 6) set.add(h.int(0, 199));
    const req = [...set], start = h.int(40, 160);
    const move = list => list.reduce((s, x, i) => s + Math.abs(x - (i ? list[i - 1] : start)), 0);
    const left = req.slice(), order = []; let cur = start;
    while (left.length) { left.sort((a, b) => Math.abs(a - cur) - Math.abs(b - cur) || a - b); cur = left.shift(); order.push(cur); }
    const a = move(order);
    return { question: `The disk head is at cylinder ${start}. Pending requests: ${req.join(', ')}. What is the total head movement under SSTF (ties go to the lower cylinder)?`, answer: a, wrong: [move(req), a + 10, a - 10, a + 24, a - 16].filter(x => x > 0), explanation: `SSTF order: ${order.join(' → ')}. Total movement = ${a} cylinders.` };
  }),
  g('paging-bits', 'Paging', 'Medium', (r, h) => {
    const la = h.pick([24, 28, 32]), off = h.pick([10, 11, 12, 13]), v = la - off;
    return { question: `A system has ${la}-bit logical addresses and a page size of ${2 ** (off - 10)} KB. How many bits form the page number?`, answer: v, wrong: [off, la, v + 1, v - 1, v + 2], explanation: `Offset = log₂(${2 ** off}) = ${off} bits; page number = ${la} − ${off} = ${v} bits.` };
  }),
  g('eat', 'Cache memory', 'Medium', (r, h) => {
    const c = h.pick([5, 10, 20]), m = h.pick([100, 150, 200]), hit = h.pick([80, 90, 95]);
    const a = +((hit / 100) * c + (1 - hit / 100) * (c + m)).toFixed(2);
    return { question: `Cache access time is ${c} ns, main memory access time is ${m} ns and the hit ratio is ${hit}%. If main memory is accessed only after a cache miss, what is the effective access time?`, answer: `${a} ns`, wrong: [(hit / 100) * c + (1 - hit / 100) * m, a + c, a + 10, a - 5, m].map(x => `${+x.toFixed(2)} ns`), explanation: `EAT = ${c} + (1 − ${hit / 100}) × ${m} = ${a} ns.` };
  }),
  g('pipeline', 'Pipelining', 'Medium', (r, h) => {
    const k = h.int(4, 6), n = h.int(20, 100), a = k + n - 1;
    return { question: `An ideal ${k}-stage pipeline (one clock per stage, no stalls) executes ${n} instructions. How many clock cycles are needed?`, answer: a, wrong: [k * n, n, n + k, a - 1, n * k - 1], explanation: `The first instruction takes ${k} cycles and each later one adds 1: ${k} + ${n} − 1 = ${a}.` };
  }),
  g('leaves', 'Binary trees', 'Medium', (r, h) => {
    const two = h.int(8, 40), a = two + 1;
    return { question: `A non-empty binary tree has ${two} nodes with exactly two children. How many leaf nodes does it have?`, answer: a, wrong: [two, two - 1, 2 * two, two + 2], explanation: `In any binary tree, leaves = (nodes of degree 2) + 1 = ${a}.` };
  }),
  g('bsearch', 'Searching algorithms', 'Easy', (r, h) => {
    const n = h.int(20, 5000), a = Math.floor(Math.log2(n)) + 1;
    return { question: `What is the maximum number of element probes binary search needs in a sorted array of ${n} elements?`, answer: a, wrong: near(a).concat(n), explanation: `Worst case = ⌊log₂ ${n}⌋ + 1 = ${a}.` };
  }),
  g('edges', 'Graphs', 'Easy', (r, h) => {
    const n = h.int(6, 25), a = n * (n - 1) / 2;
    return { question: `What is the number of edges in a complete undirected simple graph with ${n} vertices?`, answer: a, wrong: [n * (n - 1), n * (n + 1) / 2, n - 1, a - n, a + 1], explanation: `n(n−1)/2 = ${n}×${n - 1}/2 = ${a}.` };
  }),
  g('cqueue', 'Circular queues', 'Medium', (r, h) => {
    const n = h.int(8, 20), front = h.int(3, n - 1), rear = h.int(0, front - 1), a = (rear - front + n) % n + 1;
    return { question: `A circular queue uses an array of size ${n} (indices 0–${n - 1}). FRONT = ${front} points to the first element and REAR = ${rear} to the last. How many elements are in the queue?`, answer: a, wrong: [front - rear, a - 1, a + 1, n - a, n], explanation: `Count = (REAR − FRONT + ${n}) mod ${n} + 1 = ${a}.` };
  }),
  g('postfix', 'Stacks', 'Medium', (r, h) => {
    const [a, b, c, d] = [h.int(2, 9), h.int(2, 9), h.int(2, 9), h.int(1, 9)], v = (a + b) * c - d;
    return { question: `What is the value of the postfix expression: ${a} ${b} + ${c} * ${d} − ?`, answer: v, wrong: [a + b * c - d, (a + b) * (c - d), (a + b) * c + d, v + 1, v - 2], explanation: `(${a} + ${b}) × ${c} − ${d} = ${v}.` };
  })
];
