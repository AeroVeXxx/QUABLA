export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const escape = (value = '') => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const icons = {
 home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-6h6v6"/>',
 map:'<circle cx="12" cy="12" r="3"/><circle cx="4" cy="5" r="2"/><circle cx="20" cy="7" r="2"/><circle cx="17" cy="20" r="2"/><path d="m6 6 4 4m5 1 3-2m-4 6 2 3"/>',
 tree:'<rect x="9" y="3" width="6" height="4" rx="1"/><path d="M12 7v5m-8 4v-4h16v4m-8-4v4"/><rect x="2" y="16" width="4" height="4" rx="1"/><rect x="10" y="16" width="4" height="4" rx="1"/><rect x="18" y="16" width="4" height="4" rx="1"/>',
 catalog:'<path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/>',
 formula:'<path d="M18 4H6l7 8-7 8h12M18 4v3m0 10v3"/>',
 glossary:'<path d="M12 5v15M3 4h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5v15h-5a4 4 0 0 0-4 2 4 4 0 0 0-4-2H3z"/>',
 route:'<circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 18h8a3 3 0 1 0 0-6H9a3 3 0 1 1 0-6h8"/>',
 bookmark:'<path d="M6 4h12v16l-6-4-6 4z"/>',
 history:'<path d="M3 12a9 9 0 1 1 2.5 6M3 12V6m0 6h6m3-5v5l3 2"/>',
 notes:'<path d="M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h4"/>',
 search:'<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 moon:'<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="m9 3-.8 2.4-2.3 1-2.4-.4L2 9l1.7 2v2L2 15l1.5 3 2.4-.4 2.3 1L9 21h6l.8-2.4 2.3-1 2.4.4 1.5-3-1.7-2v-2L22 9l-1.5-3-2.4.4-2.3-1L15 3z"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>', up:'<path d="M6 18 18 6M8 6h10v10"/>',
 chevron:'<path d="m9 5 7 7-7 7"/>', menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 panel:'<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M9 4v16"/>',
 filter:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="var(--surface)"/><circle cx="15" cy="12" r="2" fill="var(--surface)"/><circle cx="10" cy="18" r="2" fill="var(--surface)"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>', plus:'<path d="M12 5v14M5 12h14"/>',
 minus:'<path d="M5 12h14"/>', reset:'<circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>',
 copy:'<rect x="8" y="8" width="12" height="12" rx="1"/><path d="M16 8V4H4v12h4"/>',
 link:'<path d="m10 14 4-4m-6 6-1 1a3 3 0 0 1-4-4l4-4a3 3 0 0 1 4 0m5-1 1-1a3 3 0 0 0-4-4L9 7"/>',
 dice:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 8h.01M16 16h.01M12 12h.01" stroke-width="3"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>'
};
export const icon = name => '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[name] || '')+'</svg>';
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
