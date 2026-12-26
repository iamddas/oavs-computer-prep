import { loadBank } from './core/bank.js';
import * as store from './core/storage.js';
import { dashboard, result, analytics, syllabus, bookmarks, settings } from './ui/pages.js';
import { renderTest, stopTimer, submitCurrent } from './ui/exam.js';
import { app, esc } from './ui/common.js';

let bank = [];

function paintSwitch() {
  document.querySelectorAll('[data-exam]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.exam === store.prefs.exam)));
}

async function route() {
  stopTimer();
  document.getElementById('dlg').close();
  paintSwitch();
  const [, page = '', arg] = location.hash.split('/');
  try {
    if (page === 'test') return renderTest();
    if (page === 'result') await result(arg);
    else if (page === 'analytics') await analytics();
    else if (page === 'syllabus') await syllabus(bank);
    else if (page === 'bookmarks') await bookmarks();
    else if (page === 'settings') await settings(bank, async () => { bank = await loadBank(); paintSwitch(); });
    else await dashboard(bank);
    window.scrollTo(0, 0);
  } catch (e) {
    app().innerHTML = `<div class="warn">Something went wrong: ${esc(e.message)}</div>`;
    console.error(e);
  }
}

document.querySelectorAll('[data-exam]').forEach(b => b.onclick = () => {
  store.prefs.exam = b.dataset.exam;
  paintSwitch();
  if (location.hash.startsWith('#/result')) location.hash = '#/';
  else if (location.hash !== '#/test') route();
});

(async () => {
  try {
    bank = await loadBank();
    // A test whose time ran out while the page was closed is submitted now.
    const running = store.current.load();
    if (running && Date.now() >= running.endsAt) {
      const id = await submitCurrent();
      history.replaceState(null, '', `#/result/${id}`);
    } else if (running) history.replaceState(null, '', '#/test');
    addEventListener('hashchange', route);
    await route();
  } catch (e) {
    app().innerHTML = `<div class="warn">Could not load: ${esc(e.message)}. Open the app through a web server (see README), not as a local file.</div>`;
    console.error(e);
  }
})();
