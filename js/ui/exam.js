// CBT screen. State lives in localStorage so a refresh restores it; time is an absolute end stamp.
import * as store from '../core/storage.js';
import { score, updateStats } from '../core/scoring.js';
import { app, esc, fmtTime, confirmBox, stem, optionHtml } from './common.js';

let timer = null;
let submitting = null;

export const stopTimer = () => { clearInterval(timer); timer = null; };

export function startTest(test) {
  const n = test.questions.length, now = Date.now();
  store.current.save({ test, answers: Array(n).fill(null), marked: Array(n).fill(false), visited: Array(n).fill(false), idx: 0, startedAt: now, endsAt: now + test.durationMin * 60000 });
  if (location.hash === '#/test') renderTest(); else location.hash = '#/test';
}

export function submitCurrent() {
  return submitting ||= (async () => {
    const st = store.current.load();
    if (!st) return null;
    const { test, answers } = st;
    const now = Date.now(), at = Math.min(now, st.endsAt);
    const result = score(test, answers, Math.round((at - st.startedAt) / 1000));
    const history = await store.get('history', []);
    if (!history.some(h => h.id === test.id)) {
      history.unshift({ id: test.id, examId: test.examId, type: test.type, title: test.title, date: at, result, questions: test.questions, answers });
      // Keep full papers for the latest 30 tests; older entries keep their scores.
      history.slice(30).forEach(h => { delete h.questions; delete h.answers; });
      await store.set('history', history.slice(0, 300));
      const key = `stats:${test.examId}`;
      await store.set(key, updateStats(await store.get(key, {}), test, answers, at));
    }
    store.current.clear();
    return test.id;
  })().finally(() => { submitting = null; });
}

async function finish() {
  stopTimer();
  const id = await submitCurrent();
  location.hash = id ? `#/result/${id}` : '#/';
}

export function renderTest() {
  stopTimer();
  const st = store.current.load();
  if (!st) { location.hash = '#/'; return; }
  if (Date.now() >= st.endsAt) { finish(); return; }
  const { test } = st, i = st.idx, q = test.questions[i];
  st.visited[i] = true;
  store.current.save(st);

  const status = k => st.marked[k] ? (st.answers[k] != null ? 'am' : 'mk') : st.answers[k] != null ? 'an' : st.visited[k] ? 'na' : 'nv';
  const NAMES = { nv: 'Not Visited', na: 'Not Answered', an: 'Answered', mk: 'Marked for Review', am: 'Answered and Marked for Review' };
  const count = s => test.questions.filter((_, k) => status(k) === s).length;

  app().innerHTML = `
    <div class="cbt-head card">
      <div><strong>${esc(test.title)}</strong><div class="muted">${esc(q.subject)} · Question ${i + 1} of ${test.questions.length} · +1 / −0.25</div></div>
      <div class="timer" role="timer" aria-label="Time left"></div>
    </div>
    ${test.warnings.map(w => `<div class="warn">${esc(w)}</div>`).join('')}
    <div class="cbt">
      <section class="card">
        <h2>Question ${i + 1}</h2>
        ${stem(q)}
        <div role="radiogroup" aria-label="Options">
          ${q.options.map((o, k) => `<label class="opt"><input type="radio" name="opt" value="${k}" ${st.answers[i] === k ? 'checked' : ''}><span>${'ABCD'[k]}.</span><span>${optionHtml(q, o)}</span></label>`).join('')}
        </div>
        <div class="actions">
          <button id="prev" ${i ? '' : 'disabled'}>Previous</button>
          <button id="next" class="primary">Save and Next</button>
          <button id="mark">${st.marked[i] ? 'Unmark Review' : 'Mark for Review'}</button>
          <button id="clear">Clear Response</button>
          <button id="bm">Bookmark</button>
          <button id="submit">Submit Test</button>
        </div>
      </section>
      <aside class="card">
        <h2>Questions</h2>
        <div class="palette">${test.questions.map((_, k) => `<button class="q ${status(k)} ${k === i ? 'cur' : ''}" data-q="${k}" aria-label="Question ${k + 1}: ${NAMES[status(k)]}">${k + 1}</button>`).join('')}</div>
        <ul class="legend">${Object.entries(NAMES).map(([s, label]) => `<li><span class="q ${s}"></span>${label}: ${count(s)}</li>`).join('')}</ul>
      </aside>
    </div>`;

  const root = app(), $ = s => root.querySelector(s);
  const update = fn => { const s = store.current.load(); if (s) { fn(s); store.current.save(s); } };
  const go = k => { update(s => { s.idx = Math.max(0, Math.min(k, s.test.questions.length - 1)); }); renderTest(); };

  root.querySelectorAll('input[name=opt]').forEach(el => el.onchange = () => {
    update(s => { s.answers[i] = +el.value; });
    renderTest();
    root.querySelector(`input[name=opt][value="${el.value}"]`)?.focus({ preventScroll: true });
  });
  root.querySelectorAll('[data-q]').forEach(b => b.onclick = () => go(+b.dataset.q));
  $('#prev').onclick = () => go(i - 1);
  $('#next').onclick = () => go(i + 1);
  $('#mark').onclick = () => { update(s => { s.marked[i] = !s.marked[i]; }); renderTest(); };
  $('#clear').onclick = () => { update(s => { s.answers[i] = null; }); renderTest(); };
  $('#bm').onclick = async e => {
    const list = await store.get('bookmarks', []);
    if (!list.some(b => b.id === q.id)) await store.set('bookmarks', [q, ...list]);
    e.target.textContent = 'Bookmarked';
  };
  $('#submit').onclick = async () => {
    const s = store.current.load();
    if (!s) return;
    const open = s.answers.filter(a => a == null).length;
    if (await confirmBox(`Submit the test? ${open} question(s) are unanswered.`)) finish();
  };

  const clock = $('.timer');
  const tick = () => {
    const left = (st.endsAt - Date.now()) / 1000;
    clock.textContent = fmtTime(Math.ceil(left));
    clock.classList.toggle('low', left < 120);
    if (left <= 0) { document.getElementById('dlg').close(); finish(); }
  };
  tick();
  timer = setInterval(tick, 500);
}
