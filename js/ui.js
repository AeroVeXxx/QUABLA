export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const escape = (value = '') => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const icons = {
 home:'<path d="m3.5 10 8.5-6.5 8.5 6.5v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2zM9.5 20v-6h5v6"/>',
 map:'<path d="m7.7 7.1 3 3.3m3.8.4 2.2-1.7m-3.1 5 2 3.1"/><circle cx="5.5" cy="5.5" r="2.5"/><circle cx="12.5" cy="12.5" r="2.5"/><circle cx="19" cy="7.5" r="2.5"/><circle cx="17" cy="19.5" r="2.5"/>',
 tree:'<rect x="3" y="3" width="5" height="5" rx="1"/><path d="M5.5 8v9a2 2 0 0 0 2 2h5m-7-6h7"/><rect x="12.5" y="10.5" width="8.5" height="5" rx="1"/><path d="M12.5 19H21"/>',
 catalog:'<rect x="5" y="3.5" width="14" height="17" rx="1.5"/><path d="M8.5 8h7m-7 4h7m-7 4h4.5"/>',
 formula:'<path d="M18.5 4.5H5.5l6.5 7.5-6.5 7.5h13m0-15V7m0 10v2.5"/>',
 glossary:'<path d="M12 6.5c-2.5-2-5-2.5-8.5-1.5v13c3.5-1 6-.5 8.5 1.5 2.5-2 5-2.5 8.5-1.5V5c-3.5-1-6-.5-8.5 1.5ZM12 6.5v13"/>',
 lab:'<path d="M9 3h6m-5.5 0v6l-5.1 8.7a2 2 0 0 0 1.7 3h11.8a2 2 0 0 0 1.7-3L14.5 9V3M7.4 13h9.2"/><circle cx="11" cy="16.8" r=".9" fill="currentColor" stroke="none"/>',
 pendulum:'<path d="M4 4h16m-8 0 4.4 10.7M5 15.5a8 8 0 0 0 9.2 4.1"/><circle cx="17.5" cy="17.1" r="2.6"/>',
 heat:'<path d="M3.5 18.5h17M6.5 14.5c-3-3.2 3-4.4 0-8m5.5 8c-3-3.2 3-4.4 0-8m5.5 8c-3-3.2 3-4.4 0-8"/>',
 library:'<rect x="3.5" y="4.5" width="4.5" height="15" rx="1"/><rect x="8" y="4.5" width="4.5" height="15" rx="1"/><path d="m14.1 6.1 4.5-1.3 4 13.7-4.5 1.3z"/>',
 route:'<circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 18h8a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h8"/>',
 bookmark:'<path d="M6 20V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v14l-6-3.5z"/>',
 history:'<path d="M3 12a9 9 0 1 1 2.5 6M3 12V6m0 6h6m3-5v5l3 2"/>',
 notes:'<path d="M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h4"/>',
 search:'<circle cx="10.75" cy="10.75" r="6.25"/><path d="m15.2 15.2 4.3 4.3"/>',
 globe:'<circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="3.7" ry="8.5"/><path d="M3.5 12h17"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 moon:'<path d="M20.4 14.1A8.6 8.6 0 0 1 9.9 3.6 8.5 8.5 0 1 0 20.4 14.1Z"/>',
 settings:'<path d="M10 3.5h4l.6 2.5 1.8 1 2.5-.7 2 3.4-1.9 1.8v2l1.9 1.8-2 3.4-2.5-.7-1.8 1-.6 2.5h-4l-.6-2.5-1.8-1-2.5.7-2-3.4 1.9-1.8v-2L3.1 9.7l2-3.4 2.5.7 1.8-1z"/><circle cx="12" cy="12.5" r="2.6"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>', up:'<path d="M6 18 18 6M8 6h10v10"/>',
 chevron:'<path d="m9 5 7 7-7 7"/>', menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 panel:'<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M9 4v16"/>',
 filter:'<path d="M4 6h3m4 0h9M4 12h9m4 0h3M4 18h5m4 0h7"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="11" cy="18" r="2"/>',
 close:'<path d="m6.5 6.5 11 11m-11 0 11-11"/>', plus:'<path d="M12 5.5v13m-6.5-6.5h13"/>',
 minus:'<path d="M5.5 12h13"/>', reset:'<path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9m6 0h3.5A1.5 1.5 0 0 1 20 5.5V9m0 6v3.5a1.5 1.5 0 0 1-1.5 1.5H15m-6 0H5.5A1.5 1.5 0 0 1 4 18.5V15"/><circle cx="12" cy="12" r="2.35"/>',
 copy:'<rect x="8" y="8" width="12" height="12" rx="1"/><path d="M16 8V4H4v12h4"/>',
 link:'<path d="m10 14 4-4m-6 6-1 1a3 3 0 0 1-4-4l4-4a3 3 0 0 1 4 0m5-1 1-1a3 3 0 0 0-4-4L9 7"/>',
 dice:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 8h.01M16 16h.01M12 12h.01" stroke-width="3"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>'
};
export const icon = name => '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[name] || '')+'</svg>';
export const iconButton = (glyph, label, action, attrs = '') => '<button type="button" class="icon-btn" title="'+escape(label)+'" aria-label="'+escape(label)+'" data-action="'+action+'" '+attrs+'>'+icon(glyph)+'</button>';
export const articleLink = (id, anchor = '') => '#/article/'+encodeURIComponent(id)+(anchor ? '?at='+encodeURIComponent(anchor) : '');
export function math(root = document, immediate = false) {
  const render = node => {
    if (node.dataset.rendered) return;
    node.dataset.rendered = 'true';
    if (!window.katex) return;
    window.katex.render(node.dataset.tex, node, {displayMode:node.classList.contains('display-math'), throwOnError:false, trust:false, strict:'ignore'});
  };
  const items = $$('[data-tex]:not([data-rendered])', root);
  if (immediate || items.length < 14 || !('IntersectionObserver' in window)) { items.forEach(render); return; }
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { render(entry.target); observer.unobserve(entry.target); }
  }), {rootMargin:'240px'});
  items.forEach(node => observer.observe(node));
}
export const equation = (tex, display = false) => '<'+(display?'div':'span')+' class="'+(display?'display-math':'inline-math')+'" data-tex="'+escape(tex)+'">'+escape(tex)+'</'+(display?'div':'span')+'>';
export const prose = (text, plain = escape) => text.split(/(\$[^$]+\$)/g).map(part => part.startsWith('$') && part.endsWith('$') ? equation(part.slice(1,-1)) : plain(part)).join('');
let toastTimer;
export function toast(message) {
  const target = $('#toast');
  target.textContent = message;
  target.classList.add('shown');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => target.classList.remove('shown'), 2700);
}
export async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Скопійовано'); }
  catch {
    const area = document.createElement('textarea');
    area.value = text; document.body.append(area); area.select();
    const copied = document.execCommand('copy'); area.remove();
    toast(copied ? 'Скопійовано' : 'Браузер обмежив доступ до буфера обміну');
  }
}
export const slug = text => text.trim().toLocaleLowerCase('uk').replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'');
