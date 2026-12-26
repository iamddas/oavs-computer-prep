export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const app = () => document.getElementById('app');
export const fmtTime = sec => {
  const s = Math.max(0, Math.floor(sec)), h = Math.floor(s / 3600);
  return `${h ? h + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
export const fmtDate = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export function confirmBox(text) {
  const d = document.getElementById('dlg');
  document.getElementById('dlg-text').textContent = text;
  d.returnValue = '';
  d.showModal();
  return new Promise(res => d.addEventListener('close', () => res(d.returnValue === 'ok'), { once: true }));
}

// q.svg / q.optionSvg only ever come from the built-in generators (bank files may not carry markup).
const isGenerated = q => q.id.startsWith('GEN-');
export const stem = q => `<p>${esc(q.question)}</p>`
  + (q.code ? `<pre><code>${esc(q.code)}</code></pre>` : '')
  + (isGenerated(q) && q.svg ? `<div class="figs">${q.svg}</div>` : '');
export const optionHtml = (q, o) => isGenerated(q) && String(o).startsWith('<svg ') ? o : esc(o);
export const sourceLink = q => /^https?:\/\//.test(q.sourceUrl || '')
  ? ` · <a href="${esc(q.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(q.sourceName || 'source')}</a>` : '';
