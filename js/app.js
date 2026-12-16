import { hasSeenWelcome, rememberWelcome } from "./welcome-visit.js";
import{articles as e,byDiscipline as t,byId as a,disciplines as n,formulas as i,loadArticle as s}from"./data.js";import{getState as o,update as c,toggle as l,importState as d,setPreferences as m,setColorTheme as p,canPersist as f,readingLabels as g,readingStatus as h,syncReading as b,toggleReadingStatus as v}from"./state.js";import{$ as y,$$ as w,icon as E,iconButton as L,articleLink as k,copy as T,toast as A,math as C,refreshMathLanguage as j,playIcon as S}from"./ui.js";import{home as O,heading as x,footer as q,navlink as M}from"./home.js";import{labs as V}from"./lab-links.js";import{refreshReadingControls as z}from"./reading-status.js";import{languages as J,languagesByNativeSpeakers as K,setInterfaceLanguage as W,translateText as F}from"./interface-language.js";import{loadContentLocale as $}from"./localized-content.js";const G=y("#main"),X=y("#shell"),Y=y("#topbar"),Z=y("#sidebar"),_=y("#mobile-nav");const ee=matchMedia("(prefers-reduced-motion: reduce)");const te=matchMedia("(prefers-color-scheme: dark)");document.addEventListener("interfacechange",j);const ae=matchMedia("(max-width: 620px)");const ne="button,a[href],summary,label,[role=button]";let ie=0,se=0,re,oe,ce,le,ue;const de={welcome:"Знайомство",problems:"Задачі",home:"Огляд",map:"Дерево знань",lab:"Лабораторія",formulas:"Атлас формул",glossary:"Глосарій",routes:"Маршрути читання",library:"Моя бібліотека",settings:"Налаштування",about:"Про проєкт",support:"Допомога"};const showsGraph=e=>!["articles","tree"].includes(e.get("view"));const me=[["map","Карта","map"],["atlas","Атлас","glossary"],["lab","Лабораторія","lab"],["problems","Задачі","problems"],["library","Бібліотека","library"]].map(([e,t,a])=>'<a href="#/'+e+'" aria-label="'+t+'" title="'+t+'">'+E(a)+"<span>"+t+"</span></a>").join("");const pe=[["Огляд",[["#/map","Карта знань","map"],["#/atlas","Огляд атласу","glossary"],["#/lab","Лабораторія","lab"],["#/problems","Задачі","problems"]]],["Дисципліни",n.map(e=>["#/discipline/"+e.id,e.title,"",e.id])],["Довідники",[["#/formulas","Атлас формул","reference-formulas"],["#/glossary","Глосарій","reference-glossary"],["#/routes","Маршрути читання","reference-routes"]]],["Особисте",[["#/library","Бібліотека","library"],["#/library/reading","Читання","glossary"],["#/library/history","Історія","history"],["#/library/notes","Нотатки","notes"]]]];const fe='<details class="language-menu" id="site-language"><summary class="btn small language-trigger" aria-label="Мова інтерфейсу" title="Мова інтерфейсу">'+E("globe")+'<span data-language-code></span></summary><div class="language-options"><div role="group" aria-label="Мова інтерфейсу">'+K.map(e=>'<button type="button" data-action="language" data-locale="'+e+'" lang="'+e+'" data-original-language aria-pressed="false">'+J[e]+"<span>"+languageCode(e)+"</span></button>").join("")+"</div></div></details>";function languageCode(e){return e==="uk"?"UA":e.split("-")[0].toUpperCase()}const themeAction=e=>e==="light"?"Темна тема":"Світла тема";function updateThemeControl(e){const t=y("[data-action=theme]",Y);if(t&&t.dataset.theme!==e){const a=themeAction(e);t.dataset.theme=e;t.setAttribute("aria-label",a);t.title=a}const a=y("#theme-choice");if(a)a.value=o().prefs.theme}function updateLanguageControl(){const e=o().prefs.language;const t=y("[data-language-code]",Y);if(t)t.textContent=languageCode(e);for(const t of w("[data-locale]",Y))t.setAttribute("aria-pressed",String(t.dataset.locale===e))}function updatePageTitle({name:e,id:n,params:i}=ce??{}){if(!e)return;const s=e==="home"||e==="atlas"?"Атлас знань":e==="map"&&showsGraph(i)?"Карта знань":a[n]?.title||t[n]?.title||(e==="lab"?V[n]?.title:null)||de[e]||"Сторінку не знайдено";document.title=F(s)+" · QUABLA"}function readRoute(){const e=location.hash.startsWith("#/")?location.hash.slice(2):location.hash.slice(1);const t=e.indexOf("?");const a=(t>=0?e.slice(0,t):e).replace(/\/$/,"");let n;try{n=a.split("/").filter(Boolean).map(decodeURIComponent)}catch{n=["missing"]}const[i="home",s=""]=n;const r=new URLSearchParams(t>=0?e.slice(t+1):"");if(!a){if(!r.size&&(ce?.name==="welcome"||!ce&&!hasSeenWelcome()))return{name:"welcome",id:"",parts:["welcome"],params:r,href:"#/welcome"};history.replaceState(history.state,"","#/map"+(r.size?"?"+r:""));return{name:"map",id:"",parts:["map"],params:r,href:"#/map"}}if(i==="catalog"&&!s){r.set("view","articles");history.replaceState(history.state,"","#/map?"+r);return{name:"map",id:s,parts:["map"],params:r,href:"#/map"}}return{name:i,id:s,parts:n,params:r,href:"#/"+a}}function updateNavigation(e=ce){if(!e)return;const t=document.documentElement.dataset.theme;const n=o().prefs.menuSide==="left";const i=e.name==="map"&&showsGraph(e.params);Y.toggleAttribute("data-map-route",i);const navLink=([t,n,i,s])=>{const r=e.href===t||e.name==="article"&&s===a[e.id]?.discipline||e.name==="lab"&&t==="#/lab"||e.name==="problems"&&t==="#/problems";return'<a class="nav-link" href="'+t+'" title="'+n+'" aria-label="'+n+'"'+(i?.startsWith("reference-")?" data-reference-link":"")+(s?' data-d="'+s+'"':"")+(r?' aria-current="page"':"")+">"+(s?'<i class="dot"></i>':E(i))+"<span>"+n+"</span></a>"};const s='<a class="brand" href="#/welcome" aria-label="QUABLA · Знайомство">'+'<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true" focusable="false">'+'<use class="brand-mark-frame" href="assets/branding/mark.svg#quabla-frame"></use>'+'<use class="brand-letter" href="assets/branding/mark.svg#quabla-letter"></use></svg><strong data-original-language>QUABLA</strong></a>';Z.innerHTML='<div class="sidebar-head">'+s+L("close","Закрити меню","nav")+"</div>"+'<button type="button" class="nav-link menu-side-switch" data-action="menu-side">'+E("panel")+"<span>Перенести меню "+(n?"праворуч":"ліворуч")+"</span></button>"+'<nav aria-label="Повна навігація">'+pe.map(([e,t])=>'<section class="nav-group"><h2>'+e+"</h2>"+t.map(navLink).join("")+"</section>").join("")+'</nav><div class="sidebar-bottom">'+navLink(["#/support","Допомога","help"])+navLink(["#/settings","Налаштування","settings"])+navLink(["#/about","Про проєкт","info"])+"</div>";const r=X.classList.contains("nav-open");const c=e.name==="map"&&e.params.get("view")==="articles"?e.params.get("q")||"":"";const l=e.name==="map"?"map":e.name==="lab"?"lab":e.name==="library"?"library":e.name==="problems"?"problems":["home","atlas","discipline","article","formulas","glossary","routes"].includes(e.name)?"atlas":"";const u='<button class="masthead-menu" type="button" data-action="nav" aria-label="Відкрити меню" aria-haspopup="dialog" aria-expanded="'+r+'" aria-controls="sidebar">'+E("menu")+"<span>Меню</span></button>";const d=n?"left":"right";if(Y.dataset.layout!==d){Y.dataset.layout=d;Y.innerHTML='<div class="topbar-start">'+(n?u:"")+s+'<nav class="primary-nav" aria-label="Головні розділи">'+me+'</nav></div><div class="topbar-actions">'+'<form class="site-search" role="search" aria-label="Пошук у QUABLA"><label class="sr-only" for="site-query">Стаття, поняття або формула</label><input id="site-query" name="q" type="search" placeholder="Стаття, поняття або формула"><button type="submit" class="icon-btn" aria-label="Пошук">'+E("search")+"</button></form>"+'<a class="icon-btn search-compact" href="#/map?view=articles&search=1" title="Пошук статей" aria-label="Пошук статей">'+E("search")+"</a>"+fe+L("theme",themeAction(t),"theme")+(n?"":u)+"</div>";updateLanguageControl()}if(!_.firstElementChild)_.innerHTML=me;updateThemeControl(t);for(const e of w(".primary-nav a,.mobile-nav a",X)){if(e.hash==="#/"+l)e.setAttribute("aria-current","location");else e.removeAttribute("aria-current")}const m=y("#site-query",Y);if(document.activeElement!==m)m.value=c}function setNav(e,t=false){if(e)oe=document.activeElement;X.classList.toggle("nav-open",e);y("button[data-action=nav]",Y)?.setAttribute("aria-expanded",String(e));document.body.classList.toggle("nav-visible",e);G.inert=e;Y.inert=e;_.inert=e;if(!e&&Z.contains(document.activeElement))document.activeElement.blur();Z.inert=!e;Z.setAttribute("aria-hidden",String(!e));if(e)requestAnimationFrame(()=>{if(X.classList.contains("nav-open"))y("[data-action=nav]",Z)?.focus()});else if(t){(oe?.isConnected?oe:y("button[data-action=nav]",Y))?.focus()}}
const unknownView = async () => {
  const { notFound } = await import("./pages.js");
  return () => { G.innerHTML = notFound(); };
};
async function prepareView({ name, id, params, parts }) {
  if (parts.length > 2 || (id && !["discipline", "library", "article", "lab", "problems"].includes(name))) {
    return unknownView();
  }
  if (name === "welcome") {
    const { renderWelcome } = await import("./site-intro.js");
    return () => {
      const dispose = renderWelcome(G);
      rememberWelcome();
      return dispose;
    };
  }
  if (name === "home" || name === "atlas") return () => { G.innerHTML = O(); };
  if (name === "map") {
    if (!showsGraph(params)) {
      const { renderExplorer } = await import("./topic-tree.js");
      return () => renderExplorer(G, params);
    }
    const [{ renderMap, warmTopicPlane }, { openNodeSearch }] = await Promise.all([
      import("./map.js"), import("./palette.js"),
    ]);
    const flatLayout = warmTopicPlane();
    if (params.get("projection") === "3d") void flatLayout.catch(console.error);
    else await flatLayout;
    return () => renderMap(G, params, openNodeSearch);
  }
  if (name === "article" && Object.hasOwn(a, id)) {
    const requested = params.get("compare");
    const compare = requested !== id && Object.hasOwn(a, requested) ? requested : null;
    const disciplines = compare ? [a[id].discipline, a[compare].discipline] : [a[id].discipline];
    const [article, companion, { renderReader }] = await Promise.all([
      s(id), compare ? s(compare) : null, import("./reader.js"), $(o().prefs.language, disciplines),
    ]);
    return () => renderReader(G, article, companion, params);
  }
  if (name === "problems") {
    const { renderProblems } = await import("./problems.js");
    return () => renderProblems(G, id, params);
  }
  if (name === "lab" && (!id || Object.hasOwn(V, id))) {
    const { renderLab } = await import("./labs.js");
    return () => renderLab(G, id);
  }
  if (name === "support") {
    const { renderSupport } = await import("./support.js");
    return () => renderSupport(G, params);
  }
  const pages = await import("./pages.js");
  if (name === "discipline" && Object.hasOwn(t, id)) return () => pages.catalog(G, id, params);
  if (name === "formulas") return () => pages.atlas(G);
  if (name === "glossary") return () => pages.lexicon(G, params);
  if (name === "routes") return () => pages.readingRoutes(G, params);
  if (name === "library") return () => pages.library(G, id);
  if (name === "settings") return () => pages.settings(G);
  if (name === "about") return () => pages.about(G);
  return () => { G.innerHTML = pages.notFound(); };
}
function renderError(e){console.error(e);document.title=F("Виникла помилка завантаження")+" · QUABLA";G.innerHTML='<div class="page">'+x("Виникла помилка завантаження","Перевірте підключення до статичного сервера або поверніться на карту.")+'<div class="actions"><button class="btn primary" data-action="retry">Повторити</button><a class="btn" href="#/map">До карти</a></div>'+q()+"</div>"}
const routeEntrances = new Map([
  ["map", { opacity: .38, scale: ".985" }],
  ["atlas", { opacity: .35, translate: "-10px 0" }],
  ["problems", { opacity: .32, translate: "0 9px" }],
]);
async function render({focus:e=false}={}){const t=++ie;le?.skipTransition();setNav(false);const a=readRoute();let n;const i=setTimeout(()=>{if(t===ie)G.setAttribute("aria-busy","true")},150);try{let e;do{e=o().prefs.language;if(a.name!=="welcome")await $(e)}while(e!==o().prefs.language&&t===ie);if(t!==ie)return;W(e);if(!ce&&a.name!=="welcome")updateNavigation(a);n=await prepareView(a)}catch(e){if(t!==ie)return;W(o().prefs.language);n=()=>renderError(e)}finally{clearTimeout(i)}if(t!==ie)return;G.removeAttribute("aria-busy");const mapHandoff=ce?.name==="welcome"&&a.name==="map"&&!a.params.size;const s=Boolean(ce)&&!ee.matches&&!document.hidden&&!mapHandoff;const commit=()=>{if(t!==ie)return;ue?.cancel();re?.(a);re=null;ce=a;G.dataset.route=a.name==="home"?"atlas":a.name;updateNavigation();updatePageTitle(a);y("#skip").hidden=false;if(e)G.focus({preventScroll:true});window.scrollTo({top:0,behavior:"instant"});try{const e=n();if(typeof e==="function")re=e;C(G)}catch(e){renderError(e)}};if(s&&!ae.matches&&document.startViewTransition){const e=document.startViewTransition(commit);le=e;e.ready.catch(()=>{});await e.finished.catch(()=>{});if(le===e)le=null}else{commit();if(s)ue=G.animate?.([routeEntrances.get(G.dataset.route)??{opacity:.69},{opacity:1,translate:"0 0",scale:"1"}],{duration:245,easing:"cubic-bezier(.22,.72,.24,1)"})}if(t===ie&&s&&routeEntrances.has(G.dataset.route))playActiveRouteIcon()}ee.addEventListener("change",e=>{if(e.matches){le?.skipTransition();ue?.cancel();for(const e of w("[data-icon-playing]"))e.removeAttribute("data-icon-playing")}});function playControlIcons(e,t=false){if(ee.matches||!e?.isConnected||e.matches(":disabled,[aria-disabled=true]"))return;for(const a of e.querySelectorAll("svg[data-icon]")){if(a.closest(ne)===e)S(a,t)}}document.addEventListener("pointerover",e=>{if(e.pointerType==="touch")return;const t=e.target.closest(ne);if(t&&!t.contains(e.relatedTarget))playControlIcons(t)});document.addEventListener("focusin",e=>{if(e.target.matches(":focus-visible"))playControlIcons(e.target.closest(ne))});
function playActiveRouteIcon() {
  for (const link of w(".primary-nav [aria-current], .mobile-nav [aria-current]", X)) {
    if (link.getClientRects().length) playControlIcons(link, true);
  }
}
document.addEventListener("pointerdown", event => {
  if (event.pointerType === "touch") playControlIcons(event.target.closest("[data-reference-link]"));
});
document.addEventListener("click", event => {
  const control = event.target.closest(ne);
  if (ce && control?.matches(".primary-nav a, .mobile-nav a") && control.hash !== location.hash &&
      routeEntrances.has(control.hash.slice(2))) return;
  playControlIcons(control, true);
});function finishControlIcon(e){if(e.animationName==="icon-motion-lifecycle"&&e.target.matches("svg[data-icon]"))e.target.removeAttribute("data-icon-playing")}document.addEventListener("animationend",finishControlIcon);document.addEventListener("animationcancel",finishControlIcon);function updateToggle(e,t,a,n,i){w('button[data-action="'+e+'"]').filter(e=>e.dataset.id===t).forEach(e=>{const t=a?n:i;e.setAttribute("aria-pressed",String(a));e.setAttribute("aria-label",t);e.title=t})}function applyPrefs(e){m();updateNavigation();updateLanguageControl();updatePageTitle();if(e)y('[data-action="'+e+'"]',Y)?.focus({preventScroll:true})}async function changeLanguage(e,t){const a=++se;t.open=false;y("summary",t).focus({preventScroll:true});if(o().prefs.language===e)return;try{if(readRoute().name!=="welcome")await $(e);if(a!==se)return;c(t=>t.prefs.language=e);W(e);updateLanguageControl();updatePageTitle();if(readRoute().name==="article")await render()}catch(e){if(a===se)A(e.message)}}function changeTheme(){le?.skipTransition();c(e=>e.prefs.theme=document.documentElement.dataset.theme==="dark"?"light":"dark");updateThemeControl(p())}function importDialog(){const e=document.activeElement,t=document.createElement("dialog");t.setAttribute("aria-labelledby","import-title");t.innerHTML='<form class="paper-card stack"><h2 id="import-title">Імпорт резервної копії</h2><p class="muted">Дані з файлу замінять поточну бібліотеку й налаштування в цьому браузері.</p><label for="backup-input">Файл QUABLA JSON</label><input id="backup-input" name="file" type="file" accept=".json,application/json" required><div class="actions"><button class="btn primary" type="submit">Імпортувати й замінити</button><button class="btn" type="button" data-import-cancel>Скасувати</button></div><p role="status" class="muted"></p></form>';document.body.append(t);y("[data-import-cancel]",t).onclick=()=>t.close();t.onclose=()=>{t.remove();if(e.isConnected)e.focus()};y("form",t).onsubmit=async e=>{e.preventDefault();const a=e.target.elements.file.files[0],n=y("[role=status]",t);if(!a)return;if(a.size>4*1024*1024){n.textContent="Розмір резервної копії має бути до 4 МБ.";return}try{const e=await a.text();if(!t.open)return;d(e);t.close();applyPrefs();await render();A(f()?"Резервну копію відновлено":"Дані відновлено для поточної сесії")}catch(e){n.textContent=e instanceof SyntaxError?"Файл не містить коректного JSON.":e.message}};t.showModal()}document.addEventListener("click",t=>{const n=y("#site-language",Y);if(n?.open&&!n.contains(t.target))n.open=false;const s=t.target.closest("button[data-action]");if(!s)return;const{action:r,id:d,anchor:m,collection:p}=s.dataset;if(r==="nav"){const e=!X.classList.contains("nav-open");setNav(e,!e)}if(r==="menu-side"){setNav(false);c(e=>e.prefs.menuSide=e.prefs.menuSide==="left"?"right":"left");applyPrefs("nav");const e=y("#menu-side-choice");if(e)e.value=o().prefs.menuSide}if(r==="theme")changeTheme();if(r==="language"&&n?.contains(s)&&Object.hasOwn(J,s.dataset.locale)){void changeLanguage(s.dataset.locale,n)}if(r==="import")importDialog();if(r==="retry")render();if(r==="random"){const t=e.filter(e=>e.id!==ce.id);location.hash=k(t[Math.floor(Math.random()*t.length)].id)}if(r==="anchor"&&Object.hasOwn(a,d))T(new URL(k(d,m),location.href).href);if(r==="reading-status"){const e=v(d,s.dataset.status);if(e===null)return;z(d,s);document.dispatchEvent(new CustomEvent("readingchange",{detail:{id:d,status:e}}));A(e?g[e]:"Позначку читання знято")}if(r==="latex"){const e=i.find(e=>e.key===d);if(e)T(e.tex)}if(r==="bookmark"&&Object.hasOwn(a,d)){const e=l("bookmarks",d);updateToggle(r,d,e,"Вилучити закладку","Зберегти статтю");document.dispatchEvent(new Event("librarychange"));A(e?f()?"Статтю збережено":"Закладка збережена для поточної сесії":"Закладку вилучено")}if(r==="formula-save"&&i.some(e=>e.key===d)){const e=l("formulas",d);updateToggle(r,d,e,"Вилучити формулу","Зберегти формулу");document.dispatchEvent(new Event("formulachange"));A(e?"Формулу збережено":"Формулу вилучено")}if(r==="history-remove"||r==="note-remove"||r==="collection-remove"){if(r==="collection-remove")c(e=>{const t=e.collections.find(e=>e.id===p);if(t)t.articles=t.articles.filter(e=>e!==d)});else if(Object.hasOwn(a,d))c(e=>delete e[r==="note-remove"?"notes":"history"][d]);document.dispatchEvent(new Event("librarychange"));A("Запис вилучено")}});function followNavigationLink(event) {
  const link = event.target.closest("a");
  if (!link || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (X.classList.contains("nav-open")) setNav(false, true);
  const href = link.getAttribute("href");
  if (href === location.hash && (href === "#/map" || href === "#/welcome")) {
    event.preventDefault();
    render({ focus: true });
  }
}
Z.addEventListener("click", followNavigationLink);
Y.addEventListener("click", followNavigationLink);
y("#skip").addEventListener("click",e=>{e.preventDefault();G.focus()});window.addEventListener("hashchange",()=>render({focus:true}));window.addEventListener("storage",e=>{for(const t of b(e)){z(t);document.dispatchEvent(new CustomEvent("readingchange",{detail:{id:t,status:h(t)}}))}});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!document.querySelector("dialog[open]")){const t=y("#site-language[open]",Y);if(t){e.preventDefault();t.open=false;y("summary",t).focus({preventScroll:true});return}if(X.classList.contains("nav-open")){e.preventDefault();setNav(false,true);return}const a=y(".show-reader-notes");if(a){a.classList.remove("show-reader-notes");y("[data-action=reader-notes]",a)?.focus()}}if(e.key==="Tab"&&X.classList.contains("nav-open")&&!document.querySelector("dialog[open]")){const t=w("a, button",Z),a=t[0],n=t.at(-1);if(e.shiftKey&&(document.activeElement===a||!Z.contains(document.activeElement))){e.preventDefault();n.focus()}if(!e.shiftKey&&(document.activeElement===n||!Z.contains(document.activeElement))){e.preventDefault();a.focus()}}});Y.addEventListener("submit",e=>{if(!e.target.matches(".site-search"))return;e.preventDefault();const t=e.target.elements.q.value.trim();const a="#/map?view=articles"+(t?"&q="+encodeURIComponent(t):"&search=1");if(location.hash!==a)location.hash=a;else{const e=y("#catalog-query",G);if(!e)return;if(e.value!==t){e.value=t;e.dispatchEvent(new Event("input",{bubbles:true}))}e.focus()}});document.addEventListener("input",e=>{const t=e.target,a=t.dataset?.pref;if(!a)return;const n=t.type==="checkbox"?t.checked:t.type==="range"?+t.value:t.value;c(e=>e.prefs[a]=n);if(a==="theme"){le?.skipTransition();updateThemeControl(p());return}const i=t.nextElementSibling;if(i?.tagName==="OUTPUT")i.value=n;applyPrefs()});te.addEventListener("change",()=>{if(o().prefs.theme==="system")updateThemeControl(p())});
export function startApp(disposePreview) {
  m();
  const route = readRoute();
  if (!disposePreview || route.name !== "welcome" || G.dataset.route !== "welcome") {
    disposePreview?.();
    void render();
    return;
  }
  W(o().prefs.language);
  ce = route;
  re = disposePreview;
  rememberWelcome();
  updateNavigation();
  updatePageTitle(route);
  y("#skip").hidden = false;
  C(G);
}
