import { EXAMS } from '../config/exams.js';
import { SYLLABUS } from '../config/syllabus.js';
import * as store from '../core/storage.js';
import { buildTest, dailyPlan, weakTopics, isRecent, TEST_TYPES } from '../core/selector.js';
import { streak, dayKey } from '../core/scoring.js';
import { importQuestions, loadBank } from '../core/bank.js';
import { startTest } from './exam.js';
import { app, esc, fmtTime, fmtDate, confirmBox, stem, optionHtml, sourceLink } from './common.js';

const examHistory = async id => (await store.get('history', [])).filter(h => h.examId === id);
const stat = (label, value) => `<div class="stat"><b>${value}</b><span>${label}</span></div>`;
const pct = (c, n) => n ? Math.round(100 * c / n) : 0;

function bySubject(stats) {
  const out = {};
  for (const [k, v] of Object.entries(stats.topic || {})) {
    const s = out[k.split('|')[0]] ||= { n: 0, c: 0 };
    s.n += v.n; s.c += v.c;
  }
  return Object.entries(out).map(([name, v]) => ({ name, acc: pct(v.c, v.n) })).sort((a, b) => a.acc - b.acc);
}

async function launch(type, bank) {
  const examId = store.prefs.exam;
  const running = store.current.load();
  if (running && !await confirmBox('A test is already in progress. Discard it and start a new one? (Cancel keeps it.)')) return;
  const test = buildTest(type, { examId, bank, stats: await store.get(`stats:${examId}`, {}), seed: crypto.getRandomValues(new Uint32Array(1))[0] });
  if (!test.questions.length) {
    await confirmBox(type === 'weak' ? 'No weak topics yet. Take a few tests first.'
      : type === 'revision' ? 'No wrong answers waiting for revision.'
      : 'No verified questions are available for this test yet.');
    return;
  }
  startTest(test);
}

export async function dashboard(bank) {
  const examId = store.prefs.exam, exam = EXAMS[examId];
  const history = await examHistory(examId);
  const stats = await store.get(`stats:${examId}`, {});
  const attempted = history.reduce((s, h) => s + h.result.correct + h.result.wrong, 0);
  const correct = history.reduce((s, h) => s + h.result.correct, 0);
  const best = history.length ? Math.max(...history.map(h => h.result.percentage)) : null;
  const subjects = bySubject(stats);
  const weak = weakTopics(stats, 6);
  const today = history.filter(h => dayKey(h.date) === dayKey());
  const doneToday = today.reduce((s, h) => s + h.result.correct + h.result.wrong, 0);
  const seenKeys = new Set(Object.keys(stats.q || {}));
  const own = bank.filter(q => q.exam.includes(examId) && q.topic !== 'Static GK (fallback)');
  const progress = pct(own.filter(q => seenKeys.has(q.id)).length, own.length);
  const plan = dailyPlan(stats);
  const ca = bank.filter(q => q.subject === 'Current Affairs' && q.publishedDate && isRecent(q)).sort((a, b) => b.publishedDate.localeCompare(a.publishedDate));
  const running = store.current.load();

  app().innerHTML = `
    ${running ? `<div class="warn">Test in progress: ${esc(running.test.title)}. <a href="#/test">Resume</a></div>` : ''}
    <section class="card">
      <h1>${esc(exam.name)}</h1>
      <p class="muted">${exam.totalQuestions} questions · ${exam.totalMarks} marks · ${exam.durationMin} minutes · +1 / −0.25</p>
      ${exam.meta.verified ? '' : `<div class="warn">Exam pattern <strong>not confirmed against the official notice</strong>. ${esc(exam.meta.note)} <a href="${esc(exam.meta.source)}" target="_blank" rel="noopener noreferrer">Source</a>, effective ${esc(exam.meta.effectiveDate)}.</div>`}
      <div class="actions">
        <button class="primary big" data-type="today">Start Today's Mock Test</button>
        <button class="big" data-type="full">Start Full-Length Mock Test</button>
      </div>
      <h3>Practice</h3>
      <div class="actions">
        ${[['cs', 'Computer Science Practice'], ['english', 'English Practice'], ['odia', 'Odia Practice'], ['reasoning', 'Reasoning Practice'], ['current', 'Current Affairs Practice'], ['weak', 'Weak Topic Practice'], ['revision', 'Revision Test'], ['weekly', 'Weekly Assessment'], ['pyp', 'Exam-Pattern Mock']].map(([t, l]) => `<button data-type="${t}">${l}</button>`).join('')}
      </div>
      <p class="muted">No verified previous-year papers are loaded, so the exam-pattern mock uses model questions.</p>
    </section>
    <div class="stats">
      ${stat('Bank covered', `${progress}%`)}
      ${stat('Questions attempted', attempted)}
      ${stat('Tests completed', history.length)}
      ${stat('Average accuracy', `${pct(correct, attempted)}%`)}
      ${stat('Best score', best == null ? '—' : `${best}%`)}
      ${stat('Study streak (days)', streak((await store.get('history', [])).map(h => dayKey(h.date))))}
    </div>
    <div class="grid">
      <section class="card">
        <h2>Today's study plan</h2>
        <table>${Object.entries(plan).map(([s, n]) => `<tr><td>${s}</td><td>${n} questions</td></tr>`).join('')}</table>
        <p class="muted">${doneToday} answered today</p>
        <progress max="50" value="${Math.min(50, doneToday)}" aria-label="Daily study progress"></progress>
        <button class="primary" data-type="daily">Start Study Session</button>
      </section>
      <section class="card">
        <h2>Strengths and weaknesses</h2>
        ${subjects.length ? `<table>${subjects.map(s => `<tr><td>${s.name}</td><td class="${s.acc < 60 ? 'bad' : s.acc >= 75 ? 'good' : ''}">${s.acc}% ${s.acc < 60 ? '(weak)' : s.acc >= 75 ? '(strong)' : ''}</td></tr>`).join('')}</table>` : '<p class="muted">Take a test to see your subject accuracy.</p>'}
        ${weak.length ? `<h3>Weak topics</h3><p>${weak.map(w => `${esc(w.topic)} (${Math.round(w.acc * 100)}%)`).join(' · ')}</p>` : ''}
      </section>
      <section class="card">
        <h2>Current affairs</h2>
        ${ca.length ? `<p>${ca.length} dated questions from the last six months. Latest: ${fmtDate(ca[0].publishedDate)}.</p>` : '<p class="muted">No recent dated items. Add new ones to the bank (see README).</p>'}
        <div class="actions"><button data-type="caDay" ${ca.length ? '' : 'disabled'}>Daily Quiz</button><button data-type="caMonth" ${ca.length ? '' : 'disabled'}>Monthly Quiz</button></div>
      </section>
      <section class="card">
        <h2>Recent tests</h2>
        ${history.length ? `<div class="scroll"><table>${history.slice(0, 8).map(h => `<tr><td>${fmtDate(h.date)}</td><td><a href="#/result/${esc(h.id)}">${esc(h.title)}</a></td><td>${h.result.marks}/${h.result.maxMarks}</td></tr>`).join('')}</table></div>` : '<p class="muted">Nothing yet.</p>'}
      </section>
    </div>`;
  app().querySelectorAll('[data-type]').forEach(b => b.onclick = () => launch(b.dataset.type, bank));
}

const review = (questions, answers) => questions.map((q, i) => {
  const a = answers[i];
  const verdict = a == null ? '<span class="muted">Not attempted</span>' : a === q.correctAnswer ? '<span class="good">Correct</span>' : '<span class="bad">Incorrect</span>';
  return `<details class="card" data-kind="${a == null ? 'skip' : a === q.correctAnswer ? 'ok' : 'bad'}"><summary>${i + 1}. ${verdict} · ${esc(q.subject)} · ${esc(q.topic)}</summary>
    ${stem(q)}
    <ol type="A">${q.options.map((o, k) => `<li class="${k === q.correctAnswer ? 'good' : k === a ? 'bad' : ''}">${optionHtml(q, o)}${k === q.correctAnswer ? ' ✓ correct' : ''}${k === a ? ' (your answer)' : ''}</li>`).join('')}</ol>
    <p><strong>Explanation:</strong> ${esc(q.explanation)}</p>
    <p class="muted">${esc(q.sourceType)}${q.publishedDate ? ' · published ' + fmtDate(q.publishedDate) : ''}${sourceLink(q)}</p>
    <button data-bm="${i}">Bookmark</button></details>`;
}).join('');

export async function result(id) {
  const h = (await store.get('history', [])).find(x => x.id === id);
  if (!h) { app().innerHTML = '<p>Result not found. <a href="#/">Back to dashboard</a></p>'; return; }
  const r = h.result, exam = EXAMS[h.examId];
  const est = (await store.get('estimates', {}))[h.examId] || {};
  const q = r.qualifying;
  const status = x => `<span class="${x.pass ? 'good' : 'bad'}">${x.marks} (min ${x.min}) — ${x.pass ? 'Qualified' : 'Not qualified'}</span>`;
  const others = exam.selection.filter(s => s.key !== 'cbt');

  app().innerHTML = `
    <h1>${esc(h.title)} — result</h1><p class="muted">${esc(exam.name)} · ${fmtDate(h.date)}</p>
    <div class="stats">
      ${stat('Total marks', `${r.marks}/${r.maxMarks}`)}${stat('Correct', r.correct)}${stat('Incorrect', r.wrong)}
      ${stat('Unattempted', r.skipped)}${stat('Accuracy', `${r.accuracy}%`)}${stat('Percentage', `${r.percentage}%`)}${stat('Time taken', fmtTime(r.timeTakenSec))}
    </div>
    <div class="grid">
      <section class="card"><h2>Qualifying section (Part I)</h2>
        ${q ? `<table><tr><td>English</td><td>${status(q.english)}</td></tr><tr><td>Odia</td><td>${status(q.odia)}</td></tr><tr><td>Combined</td><td>${status(q.combined)}</td></tr></table>
          <p class="${q.passed ? 'good' : 'bad'}"><strong>${q.passed ? 'Part I qualified' : 'Part I not qualified'}</strong></p>`
          : '<p class="muted">Qualifying status is shown only when the full 20 English + 20 Odia section is set.</p>'}
      </section>
      <section class="card"><h2>Merit (Parts II and III)</h2>
        ${r.merit ? `<p>${r.merit.marks} / ${r.merit.max} marks. Part I marks are not counted.</p>
          ${r.merit.weighted == null ? '<p class="muted">The weighted selection score is shown for full-length mocks only.</p>' : `<p><strong>CBT contribution: ${r.merit.weighted} of ${r.merit.weight}</strong></p>`}` : '<p class="muted">No merit-section questions in this test.</p>'}
        ${r.merit?.weighted != null ? `<h3>Practice estimate (your own guesses)</h3>
          ${others.map(s => `<label>${s.label} (0–${s.weight}) <input type="number" min="0" max="${s.weight}" step="0.5" data-est="${s.key}" value="${esc(est[s.key] ?? '')}" style="width:6rem"></label><br>`).join('')}
          <p id="estTotal"></p>` : ''}
      </section>
    </div>
    <section class="card scroll"><h2>Subject-wise marks</h2>
      <table><tr><th>Subject</th><th>Correct</th><th>Wrong</th><th>Skipped</th><th>Marks</th><th>Accuracy</th></tr>
      ${Object.entries(r.subjects).map(([s, v]) => `<tr><td>${s}</td><td>${v.correct}</td><td>${v.wrong}</td><td>${v.skipped}</td><td>${v.marks}/${v.total}</td><td>${v.accuracy}%</td></tr>`).join('')}</table></section>
    <section class="card scroll"><details><summary><strong>Topic-wise accuracy</strong></summary>
      <table><tr><th>Topic</th><th>Correct / set</th><th>Accuracy of attempted</th></tr>
      ${Object.entries(r.topics).sort((a, b) => a[1].accuracy - b[1].accuracy).map(([k, v]) => `<tr><td>${esc(k.replace('|', ' — '))}</td><td>${v.correct}/${v.total}</td><td>${v.correct + v.wrong ? v.accuracy + '%' : '—'}</td></tr>`).join('')}</table></details></section>
    <p><a class="btn" href="#/">Back to dashboard</a></p>
    ${h.questions ? `<h2>Answer review</h2>${review(h.questions, h.answers)}` : '<p class="muted">The question paper of this older test is no longer stored.</p>'}`;

  const total = () => {
    const el = app().querySelector('#estTotal');
    if (!el) return;
    const extra = others.reduce((s, o) => s + Math.min(o.weight, Math.max(0, +(est[o.key] || 0))), 0);
    el.textContent = `Estimated selection score: ${Math.round((r.merit.weighted + extra) * 100) / 100} / 100 (estimate, not a result)`;
  };
  app().querySelectorAll('[data-est]').forEach(i => i.oninput = async () => {
    est[i.dataset.est] = i.value;
    total();
    const all = await store.get('estimates', {});
    await store.set('estimates', { ...all, [h.examId]: est });
  });
  total();
  app().querySelectorAll('[data-bm]').forEach(b => b.onclick = async () => {
    const item = h.questions[+b.dataset.bm];
    const list = await store.get('bookmarks', []);
    if (!list.some(x => x.id === item.id)) await store.set('bookmarks', [item, ...list]);
    b.textContent = 'Bookmarked';
  });
}

export async function analytics() {
  const examId = store.prefs.exam;
  const stats = await store.get(`stats:${examId}`, {});
  const history = await examHistory(examId);
  const days = {};
  history.forEach(h => { const d = days[dayKey(h.date)] ||= { c: 0, n: 0, tests: 0 }; d.c += h.result.correct; d.n += h.result.correct + h.result.wrong; d.tests++; });
  const topics = Object.entries(stats.topic || {}).map(([k, v]) => ({ k, n: Math.round(v.n), acc: pct(v.c, v.n) })).sort((a, b) => a.acc - b.acc);
  const due = Object.values(stats.q || {}).filter(s => s.due);
  app().innerHTML = `
    <h1>Performance — ${esc(EXAMS[examId].name)}</h1>
    <div class="stats">${stat('Items awaiting revision', due.length)}${stat('Due now', due.filter(s => s.due <= Date.now()).length)}${stat('Topics practised', topics.length)}</div>
    <section class="card scroll"><h2>Daily improvement</h2>
      ${history.length ? `<table><tr><th>Day</th><th>Tests</th><th>Answered</th><th>Accuracy</th><th></th></tr>${Object.entries(days).sort().reverse().slice(0, 30).map(([d, v]) => `<tr><td>${d}</td><td>${v.tests}</td><td>${v.n}</td><td>${pct(v.c, v.n)}%</td><td><progress max="100" value="${pct(v.c, v.n)}"></progress></td></tr>`).join('')}</table>` : '<p class="muted">No tests yet.</p>'}
    </section>
    <section class="card scroll"><h2>Topic accuracy (weakest first)</h2>
      ${topics.length ? `<table><tr><th>Topic</th><th>Recent attempts</th><th>Accuracy</th></tr>${topics.map(t => `<tr><td>${esc(t.k.replace('|', ' — '))}</td><td>${t.n}</td><td class="${t.acc < 60 ? 'bad' : ''}">${t.acc}%</td></tr>`).join('')}</table>` : '<p class="muted">No data yet.</p>'}
    </section>`;
}

export async function syllabus(bank) {
  const count = {};
  bank.forEach(q => { count[`${q.subject}|${q.topic}`] = (count[`${q.subject}|${q.topic}`] || 0) + 1; });
  app().innerHTML = `<h1>Syllabus</h1><p class="muted">Numbers are stored questions per topic. Numerical and reasoning questions are also generated at test time. Cross-check this list with the official OAVS syllabus.</p>` +
    Object.entries(SYLLABUS).map(([subject, mods]) => `<section class="card"><h2>${subject}</h2>${mods.map(m => `<details><summary>${esc(m.name)}</summary><p>${m.topics.map(t => `${esc(t)} <span class="muted">(${count[`${subject}|${t}`] || 0})</span>`).join(' · ')}</p></details>`).join('')}</section>`).join('');
}

export async function bookmarks() {
  const list = await store.get('bookmarks', []);
  app().innerHTML = `<h1>Bookmarks</h1>${list.length ? list.map((q, i) => `<details class="card"><summary>${esc(q.subject)} · ${esc(q.topic)} — ${esc(q.question.slice(0, 80))}</summary>${stem(q)}
    <ol type="A">${q.options.map((o, k) => `<li class="${k === q.correctAnswer ? 'good' : ''}">${optionHtml(q, o)}${k === q.correctAnswer ? ' ✓' : ''}</li>`).join('')}</ol><p>${esc(q.explanation)}</p><button data-rm="${i}">Remove</button></details>`).join('') : '<p class="muted">No bookmarks yet.</p>'}`;
  app().querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { list.splice(+b.dataset.rm, 1); await store.set('bookmarks', list); bookmarks(); });
}

export async function settings(bank, reload) {
  app().innerHTML = `<h1>Your data</h1>
    <section class="card"><h2>Backup</h2><p class="muted">Everything is stored only in this browser. Export regularly.</p>
      <div class="actions"><button id="exp" class="primary">Export backup</button><label class="btn">Restore backup <input type="file" id="res" accept="application/json" hidden></label></div></section>
    <section class="card"><h2>Import questions</h2><p>A JSON array in the README schema (for example, typed from an official paper). Items with <code>"verified": false</code> are stored but never used in tests.</p>
      <label class="btn">Choose JSON file <input type="file" id="imp" accept="application/json" hidden></label></section>
    <p id="msg" role="status"></p><p class="muted">${bank.length} stored questions loaded.</p>`;
  const msg = t => { app().querySelector('#msg').textContent = t; };
  const read = async e => { const f = e.target.files[0]; e.target.value = ''; return f ? JSON.parse(await f.text()) : null; };
  app().querySelector('#exp').onclick = async () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(await store.exportBackup())], { type: 'application/json' }));
    a.download = `oavs-backup-${dayKey()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    msg('Backup exported.');
  };
  app().querySelector('#res').onchange = async e => {
    try {
      const data = await read(e);
      if (!data || !await confirmBox('Restore this backup? It replaces your current history and settings.')) return;
      await store.restoreBackup(data);
      await reload();
      msg('Backup restored.');
    } catch (err) { msg(`Restore failed: ${err.message}`); }
  };
  app().querySelector('#imp').onchange = async e => {
    try {
      const data = await read(e);
      if (!data) return;
      const r = await importQuestions(data);
      await reload();
      msg(`Imported ${r.added} (${r.unverified} unverified, not used in tests). Rejected ${r.rejected.length}. ${r.rejected.slice(0, 5).join(' | ')}`);
    } catch (err) { msg(`Import failed: ${err.message}`); }
  };
}
export { TEST_TYPES, loadBank };
