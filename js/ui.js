import {translateText} from './interface-language.js';

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const escape = (value = '') => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export const trophyPath='M6.5 3h11v2H21a1 1 0 0 1 1 1v1.5c0 3-2.16 5-5.4 5.2-.8 1.36-2.13 2.35-3.6 2.58V19h3'+
  'a1 1 0 0 1 0 2H8a1 1 0 0 1 0-2h3v-3.72c-1.47-.23-2.8-1.22-3.6-2.58C4.16 12.5 2 10.5 2 7.5V6a1 1 0 0 1 1-1h3.5z'+
  'M4 7v.5c0 1.7.98 2.72 2.66 3.05-.1-.48-.16-1.01-.16-1.55V7z'+
  'M17.5 7v2c0 .54-.06 1.07-.16 1.55C19.02 10.22 20 9.2 20 7.5V7z';
const icons = {
 home:'<path d="m3.5 10 8.5-6.5 8.5 6.5v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2zM9.5 20v-6h5v6"/>',
 map:'<g class="icon-map-arm"><path d="m7.3 7.3 3.4 3.4"/><circle cx="5.5" cy="5.5" r="2.5"/></g>'+
   '<g class="icon-map-arm"><path d="m14.5 11 2.5-2"/><circle cx="19" cy="7.5" r="2.5"/></g>'+
   '<g class="icon-map-arm"><path d="m13.85 14.6 1.8 2.8"/><circle cx="17" cy="19.5" r="2.5"/></g>'+
   '<circle class="icon-map-hub" cx="12.5" cy="12.5" r="2.5" fill="currentColor" fill-opacity="0"/>',
 tree:'<rect x="3" y="3" width="5" height="5" rx="1"/><path d="M5.5 8v9a2 2 0 0 0 2 2h5m-7-6h7"/><g class="icon-tree-tips"><rect x="12.5" y="10.5" width="8.5" height="5" rx="1"/><path d="M12.5 19H21"/></g>',
 catalog:'<rect x="5" y="3.5" width="14" height="17" rx="1.5"/><path class="icon-note-lines" d="M8.5 8h7m-7 4h7m-7 4h4.5"/>',
 formula:'<path d="M18.5 4.5H5.5l6.5 7.5-6.5 7.5h13m0-15V7m0 10v2.5"/>',
 glossary:'<path d="M12 7Q8.3 4 3.5 5.2v13Q8.3 17 12 19.8 15.7 17 20.5 18.2v-13Q15.7 4 12 7Zm0 0v12.8"/>'+
   '<path d="M6 9q1.8-.15 3.5.85m-3.5 3.15q1.8-.15 3.5.85m5-4q1.7-1 3.5-.85m-3.5 4.85q1.7-1 3.5-.85" stroke-width="1.3" stroke-opacity=".64"/>'+
   '<path class="icon-atlas-highlight" d="M6 13q1.8-.15 3.5.85" pathLength="1" stroke-width="1.8" opacity="0"/>'+
   '<path class="icon-atlas-highlight" d="M14.5 13.85q1.7-1 3.5-.85" pathLength="1" stroke-width="1.8" opacity="0"/>',
 lab:'<g class="icon-flask"><path d="M9 3h6m-5.5 0v6l-5.1 8.7a2 2 0 0 0 1.7 3h11.8a2 2 0 0 0 1.7-3L14.5 9V3M7.4 13h9.2"/>'+
   '<circle cx="11" cy="16.8" r=".9" fill="currentColor" stroke="none"/></g>'+
   '<path class="icon-flask-drop" d="M18 5.4c-.8 1.1-1.3 1.8-1.3 2.45a1.3 1.3 0 0 0 2.6 0c0-.65-.5-1.35-1.3-2.45Z" fill="var(--physics)" stroke="none" opacity="0"/>',
 pendulum:'<path d="M4 4h16M5 15.5a8 8 0 0 0 9.2 4.1"/><g class="icon-pendulum-arm"><path d="m12 4 4.4 10.7"/><circle cx="17.5" cy="17.1" r="2.6"/></g>',
 heat:'<path d="M3.5 18.5h17"/><path class="icon-heat-wave" d="M6.5 14.5c-3-3.2 3-4.4 0-8"/><path class="icon-heat-wave" d="M12 14.5c-3-3.2 3-4.4 0-8"/><path class="icon-heat-wave" d="M17.5 14.5c-3-3.2 3-4.4 0-8"/>',
 resonance:'<path d="M4 4v16h16M5 16c3 0 4-1 5-3l2-6c.7-2 2-2 2.7 0l2 6c.7 2 1.7 3 3.3 3"/><circle cx="13.35" cy="5.5" r=".9" fill="currentColor" stroke="none"/>',
 interference:'<path d="M3 9c2-4.7 4.2-4.7 6.2 0s4.2 4.7 6.2 0S19.6 4.3 21 9M3 15c2-4.7 4.2-4.7 6.2 0s4.2 4.7 6.2 0 4.2-4.7 5.6 0"/>',
 rc:'<path d="M3 12h6m6 0h6M9 6v12m6-12v12M4 5h3M5.5 3.5v3M17 5h3"/>',
 library:'<rect class="icon-library-neighbor" x="3.9" y="7.3" width="4" height="12.7" rx=".7"/>'+
   '<g class="icon-library-book"><rect x="9.9" y="5.5" width="4.2" height="14.5" rx=".7"/><path d="M11 9.5h2m-2 2.6h2" stroke-width="1.15"/></g>'+
   '<rect class="icon-library-neighbor" x="16.1" y="8.7" width="4" height="11.3" rx=".7"/><path d="M2.5 20h19"/>',
 route:'<circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 18h8a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h8"/><circle class="icon-route-marker" cx="0" cy="0" r="2" fill="var(--brand)" stroke="none" opacity="0"/>',
 bookmark:'<path d="M6 20V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v14l-6-3.5z"/>',
 'reading-unset':'<circle cx="12" cy="12" r="8.5" stroke-dasharray="2.15 2.3"/><path d="M9 12h6m-3-3v6"/>',
 'reading-all':'<path d="M8 6.5h12m-12 5.5h12m-12 5.5h12M4 6.5h.01M4 12h.01M4 17.5h.01"/>',
 'reading-planned':'<path d="M7 20V5.8C7 4.8 7.8 4 8.8 4h6.4c1 0 1.8.8 1.8 1.8V20l-5-3.4z"/><path d="M10 8h4" stroke-width="1.4"/>',
 'reading-current':'<path d="M12 6.8C9.4 4.8 6.9 4.6 3.6 5.6v12.2c3.3-1 5.8-.8 8.4 1.2 2.6-2 5.1-2.2 8.4-1.2V5.6c-3.3-1-5.8-.8-8.4 1.2Zm0 0v12.2"/>'+
   '<path class="icon-reading-line" d="M6.5 10.8c1-.14 2-.03 2.9.27m5.2 0c.9-.3 1.9-.41 2.9-.27" stroke-width="1.55"/>'+
   '<path class="icon-reading-line" d="M6.5 14c1-.14 2-.03 2.9.27m5.2 0c.9-.3 1.9-.41 2.9-.27" stroke-width="1.55" stroke-opacity=".66"/>',
 'reading-read':'<path class="icon-reading-check" d="m5.5 12.2 4.4 4.5 8.6-9" pathLength="1" stroke-width="2.2"/>',
 history:'<path d="M3 12a9 9 0 1 1 2.5 6M3 12V6m0 6h6"/><path class="icon-history-hands" d="M12 7v5l3 2"/>',
 notes:'<path d="M5 3h14v18H5z"/><path class="icon-note-lines" d="M8 8h8m-8 4h8m-8 4h4"/>',
 search:'<circle cx="10.75" cy="10.75" r="6.25"/><path d="m15.2 15.2 4.3 4.3"/>',
 globe:'<circle cx="12" cy="12" r="8.5"/><ellipse class="icon-globe-meridian" cx="12" cy="12" rx="3.7" ry="8.5"/><path d="M3.5 12h17"/>',
 theme:'<defs><mask id="theme-cutout" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24" stroke="none">'+
   '<rect width="24" height="24" fill="white"/><circle class="icon-theme-cutout" cx="16.1" cy="7.9" r="7.8" fill="black"/>'+
   '</mask></defs><g mask="url(#theme-cutout)"><circle class="icon-theme-disc" cx="12" cy="12" r="8.4" fill="currentColor" stroke="none"/></g>'+
   '<path class="icon-theme-rays" d="M12 2.5v2m0 15v2m-9.5-9.5h2m15 0h2M5.3 5.3l1.4 1.4m10.6 10.6 1.4 1.4m-13.4 0 1.4-1.4m10.6-10.6 1.4-1.4"/>',
 settings:'<path class="icon-gear-teeth" d="M10 3.5h4l.6 2.5 1.8 1 2.5-.7 2 3.4-1.9 1.8v2l1.9 1.8-2 3.4-2.5-.7-1.8 1-.6 2.5h-4l-.6-2.5-1.8-1-2.5.7-2-3.4 1.9-1.8v-2L3.1 9.7l2-3.4 2.5.7 1.8-1z"/><circle cx="12" cy="12.5" r="2.6"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>', up:'<path d="M6 18 18 6M8 6h10v10"/>',
 play:'<path d="M8 5v14l11-7z"/>', pause:'<path d="M9 5v14M15 5v14"/>',
 chevron:'<path d="m9 5 7 7-7 7"/>',
 menu:'<path class="icon-menu-line" d="M4 6h16"/><path class="icon-menu-line" d="M4 12h16"/><path class="icon-menu-line" d="M4 18h16"/>',
 panel:'<rect x="3" y="4" width="18" height="16" rx="1"/><path class="icon-panel-divider" d="M9 4v16"/>',
 filter:'<g class="icon-slider"><path class="icon-slider-track" d="M4 6h16" stroke-dasharray="3 4 9"/><circle class="icon-slider-knob" cx="9" cy="6" r="2"/></g>'+
   '<g class="icon-slider"><path class="icon-slider-track" d="M4 12h16" stroke-dasharray="9 4 3"/><circle class="icon-slider-knob" cx="15" cy="12" r="2"/></g>'+
   '<g class="icon-slider"><path class="icon-slider-track" d="M4 18h16" stroke-dasharray="5 4 7"/><circle class="icon-slider-knob" cx="11" cy="18" r="2"/></g>',
 close:'<path d="m6.5 6.5 11 11m-11 0 11-11"/>', plus:'<path d="M12 5.5v13m-6.5-6.5h13"/>',
 minus:'<path d="M5.5 12h13"/>', reset:'<path class="icon-reset-frame" d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9m6 0h3.5A1.5 1.5 0 0 1 20 5.5V9m0 6v3.5a1.5 1.5 0 0 1-1.5 1.5H15m-6 0H5.5A1.5 1.5 0 0 1 4 18.5V15"/><circle cx="12" cy="12" r="2.35"/>',
 copy:'<rect class="icon-copy-front" x="8" y="8" width="12" height="12" rx="1"/><path d="M16 8V4H4v12h4"/>',
 link:'<path class="icon-link-end" d="m8 16-1 1a3 3 0 0 1-4-4l4-4a3 3 0 0 1 4 0"/><path class="icon-link-end" d="m16 8 1-1a3 3 0 0 0-4-4L9 7"/><path d="m10 14 4-4"/>',
 dice:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 8h.01M16 16h.01M12 12h.01" stroke-width="3"/>',
 trophy:'<path d="'+trophyPath+'" fill="currentColor" fill-rule="evenodd" stroke="none"/>',
 info:'<circle cx="12" cy="12" r="9"/><path class="icon-info-mark" d="M12 11v6m0-10h.01"/>'
};
export const icon = name => {
  const glyph=Object.hasOwn(icons,name)?name:'';
  return '<svg class="icon" data-icon="'+glyph+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="icon-glyph">'+(icons[glyph]||'')+'</g></svg>';
};
export function playIcon(glyph,restart=false){
  if(!glyph||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  if(!glyph.hasAttribute('data-icon-playing')){
    glyph.setAttribute('data-icon-playing','');
    return;
  }
  if(restart){
    for(const animation of glyph.getAnimations({subtree:true})){
      if(!animation.animationName?.startsWith('icon-motion-'))continue;
      animation.currentTime=0;
      if(animation.playState==='finished')animation.play();
    }
  }
}
export const iconButton = (glyph, label, action, attrs = '') => '<button type="button" class="icon-btn" title="'+escape(label)+'" aria-label="'+escape(label)+'" data-action="'+action+'" '+attrs+'>'+icon(glyph)+'</button>';
export const articleLink = (id, anchor = '') => '#/article/'+encodeURIComponent(id)+(anchor ? '?at='+encodeURIComponent(anchor) : '');
const texLabels=/\\text\{(нове|для спектра сигналу|залишок часу| з |можливо)\}/g;
function renderMath(node) {
  if(node.dataset.rendered||!window.katex)return;
  node.dataset.rendered='true';
  const tex=node.dataset.tex.replace(texLabels,(_,label)=>'\\text{'+translateText(label)+'}');
  window.katex.render(tex,node,{displayMode:node.classList.contains('display-math'),throwOnError:false,trust:false,strict:'ignore'});
}
export function refreshMathLanguage(){
  for(const node of $$('[data-tex][data-rendered]')){
    if(!node.dataset.tex.match(texLabels))continue;
    delete node.dataset.rendered;
    renderMath(node);
  }
}
export function math(root = document, immediate = false) {
  const items = $$('[data-tex]:not([data-rendered])', root);
  if (immediate || items.length < 14 || !('IntersectionObserver' in window)) { items.forEach(renderMath); return; }
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { renderMath(entry.target); observer.unobserve(entry.target); }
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
