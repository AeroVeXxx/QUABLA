import{areas as t,byDiscipline as e,byId as a,disciplines as s,glossary as n}from"./data.js";import{inLevel as i}from"./graph-layout.js";import{emptyMapScope as r,matchesMapArticle as o,matchesMapNode as l}from"./map-scope.js";import{readingLabels as c,readingStatus as d}from"./state.js";import{find as p,normalize as u}from"./search.js";import{markReadingFilter as f,readingFilters as m,readingMark as g,trackedArticle as b}from"./reading-status.js";import{$ as h,escape as v,icon as y,iconButton as k}from"./ui.js";import{progressButton as S,topicInProgress as j}from"./topic-progress.js";import{getInterfaceLanguage as x,translateText as w}from"./interface-language.js";const A=i(2);const M=v;const E=new Map;
const glossaryTerms = new Map();
for (const [term, definition, article] of n) {
  const terms = glossaryTerms.get(article) ?? [];
  terms.push(term, definition);
  glossaryTerms.set(article, terms);
}
function topicIndex(){const t=x();if(!E.has(t)){const both=t=>u(t.flatMap(t=>[t,w(t)]).join(" "));E.set(t,A.map(t=>({n:t,title:u(w(t.title)),context:both([t.title,t.parent.title,e[t.d].title,...t.olympiad?["Олімпіади","Олімпіадна підготовка"]:[]]),materials:t.children.map(({article:t})=>both([t.title,...t.keywords,...(glossaryTerms.get(t.id)??[])]))})))}return E.get(t)}export function discoverTopics(t,e=r){const a=u(t);if(!a)return A.filter(topic=>l(topic,e));const s=a.match(/[\p{L}\p{N}]+/gu)||[];return topicIndex().filter(({n:t})=>l(t,e)).map(({n:t,title:e,context:n,materials:i})=>{const matches=t=>s.every(e=>t.includes(e));const r=e===a?5:e.startsWith(a)?4:e.includes(a)?3:matches(n)?2:i.some(t=>matches(n+" "+t))?1:0;return{n:t,score:r}}).filter(({score:t})=>t>0).sort((t,e)=>e.score-t.score).map(({n:t})=>t)}const L=s.map(({id:e,title:a})=>{const s=t.filter(t=>t.discipline===e&&t.topicGroups.length);return'<fieldset class="map-section-group" data-d="'+e+'"><legend><i class="dot" aria-hidden="true"></i>'+M(a)+"</legend>"+s.map(t=>'<label class="map-section-option"><input type="checkbox" data-map-section value="'+M(t.id)+'">'+"<span>"+M(t.title)+'</span><span class="map-scope-count" aria-hidden="true">'+t.topicGroups.length+"</span></label>").join("")+"</fieldset>"}).join("");export function mountMapDiscovery(t,s,n,i,r){t.innerHTML='<div class="map-finder-tools"><div class="map-finder-top" role="search" aria-label="Пошук на карті">'+'<label class="map-finder-input">'+y("search")+'<input id="map-find-query" type="search" aria-label="Знайти тему або статтю" placeholder="Знайти тему або статтю"></label>'+'</div><button type="button" class="btn small map-sections-toggle" aria-expanded="false" aria-controls="map-sections">'+'Розділи<span class="map-sections-count" aria-hidden="true"></span>'+y("chevron")+"</button>"+'<section class="map-sections-panel" id="map-sections" aria-labelledby="map-sections-title" hidden>'+'<header><h2 id="map-sections-title">Розділи наук</h2>'+'<button type="button" class="btn small" data-sections-clear disabled>Скинути</button>'+k("close","Закрити розділи","close-map-sections")+"</header>"+'<div class="map-section-groups">'+L+'</div></section><div class="map-finder-actions">'+'<button class="btn small" type="button" data-finder="topics" aria-expanded="false" aria-controls="map-finder-results">Список тем</button>'+'<button class="btn small" type="button" data-finder="progress" aria-label="Теми в процесі" aria-pressed="false">'+g("reading")+"<span>У процесі</span></button>"+'<button class="btn small map-tool-icon" type="button" data-finder="articles" aria-label="Статті теми" title="Статті теми">'+y("catalog")+"<span>Статті теми</span></button>"+'<button class="btn small map-tool-icon" type="button" data-topic-relations aria-label="Зв’язки теми" title="Зв’язки теми">'+y("link")+"<span>Зв’язки теми</span></button>"+'<details class="map-reading-tools"><summary class="map-tool-icon" aria-label="Читання" title="Читання">'+y("bookmark")+"<span>Читання</span></summary><div>"+m()+"</div></details>"+"</div></div>"+'<section class="map-finder-results" id="map-finder-results" aria-label="Результати на карті" hidden>'+'<div class="map-finder-result-header"><p class="map-finder-count" role="status"></p><button class="btn small" type="button" data-finder="close">'+y("close")+"Закрити</button></div>"+'<div class="map-result-types" role="group" aria-label="Результати на карті" hidden><button type="button" data-result-type="topics" aria-pressed="true"><span>Теми</span><b aria-hidden="true"></b></button><button type="button" data-result-type="articles" aria-pressed="false"><span>Статті</span><b aria-hidden="true"></b></button></div><div class="map-finder-items"></div></section>';const l=h("#map-find-query",t),u=h(".map-finder-results",t);s.append(u);const v=h(".map-finder-items",u),x=h(".map-finder-count",u);const w=h(".map-reading-tools",t);const A=h('[data-finder="topics"]',t);const E=h(".map-sections-toggle",t),T=h(".map-sections-count",E);const q=h("#map-sections",t),D=h("[data-sections-clear]",q);const F=q.querySelectorAll(".map-section-group"),B=q.querySelectorAll("[data-map-section]");const C=new AbortController;const on=(t,e,a)=>t.addEventListener(e,a,{signal:C.signal});let H,z,G="",I="",P=false,N=false;
const narrowFinder = matchMedia("(max-width: 760px)");
const resultTypes = h(".map-result-types", u);
const initialResults = 24;
let resultType = "topics", resultsShown = initialResults;
on(narrowFinder, "change", render);

function openTopics() {
  G = "topics";
  I = "";
  N = false;
  w.open = false;
  showSections(false);
  f(t, I);
  resultType = "topics";
  resultsShown = initialResults;
  render();
  u.scrollTop = 0;
}
function showSections(t,e=false){q.hidden=!t;E.setAttribute("aria-expanded",String(t));if(e)E.focus({preventScroll:true})}on(E,"click",()=>showSections(q.hidden));on(q,"change",t=>{if(t.target.matches("[data-map-section]"))r(t.target.value)});on(D,"click",()=>{r("");const t=h(".map-section-group:not([hidden]) input",q);(t||E).focus({preventScroll:true})});on(h('[data-action="close-map-sections"]',q),"click",()=>showSections(false,true));on(document,"pointerdown",t=>{if(!q.hidden&&!q.contains(t.target)&&!E.contains(t.target)&&!t.target.closest("[data-map-scope],[data-map-olympiad]"))showSections(false)});on(document,"keydown",t=>{if(t.key!=="Escape"||q.hidden||t.defaultPrevented)return;t.preventDefault();showSections(false,true)});function markScope(t){for(const e of F)e.hidden=t.disciplines.size>0&&!t.disciplines.has(e.dataset.d);for(const e of B)e.checked=t.sections.has(e.value);const e=t.sections.size;T.textContent=e||"";E.setAttribute("aria-label",e?"Розділи · вибрано "+e:"Розділи");E.toggleAttribute("data-active",Boolean(e));D.disabled=!e}function markMode(){h('[data-finder="articles"]',t).setAttribute("aria-pressed",String(G==="articles"));h('[data-finder="progress"]',t).setAttribute("aria-pressed",String(P));w.toggleAttribute("data-active",Boolean(I));A.setAttribute("aria-expanded",String(G==="topics"&&!N))}function reset(){G="";I="";l.value="";P=false;N=false;resultType="topics";resultsShown=initialResults;w.open=false;showSections(false);f(t,I);markMode();u.hidden=true;i(false)}
function render() {
  if (!H) return;
  const query = l.value.trim();
  const searching = Boolean(query);
  markMode();
  i(P);
  u.hidden = N || !(searching || G || I);
  if (u.hidden) return;

  const topics = I || G === "articles" ? [] : discoverTopics(query, z).filter(topic => !P || j(topic));
  const found = G === "topics" && !searching ? [] : G === "articles"
    ? H.children.map(({ article }) => article)
    : p(query).map(({ id }) => a[id]);
  const articles = found.filter(article => o(article, z) && (!I || d(article.id) === I));
  x.textContent = G === "articles" ? H.title + " · " + articles.length : I ? c[I] + " · " + articles.length
    : "Теми (" + topics.length + ")" + (searching ? " · Статті (" + articles.length + ")" : "");

  const splitResults = narrowFinder.matches && searching && !I && G !== "articles";
  resultTypes.hidden = !splitResults;
  if (splitResults) {
    for (const button of resultTypes.querySelectorAll("[data-result-type]")) {
      const type = button.dataset.resultType;
      button.setAttribute("aria-pressed", String(type === resultType));
      h("b", button).textContent = type === "topics" ? topics.length : articles.length;
    }
  }
  const topicResults = !splitResults || resultType === "topics" ? topics : [];
  const articleResults = !splitResults || resultType === "articles" ? articles : [];
  const limit = narrowFinder.matches ? resultsShown : Infinity;
  const topicRows = topicResults.slice(0, limit).map(topic =>
    '<li data-d="' + topic.d + '"><button type="button" data-find-topic="' + M(topic.id) + '">' +
    "<span><small>" + M(e[topic.d].title + " · " + topic.parent.title) + "</small><strong>" + M(topic.title) + "</strong></span>" +
    (topic.olympiad ? '<span class="map-finder-olympiad" title="Олімпіадна підготовка">' + y("trophy") + "</span>" : y("arrow")) +
    "</button>" + S(topic) + "</li>").join("");
  const articleRows = articleResults.slice(0, limit).map(article =>
    b(article, article.subcategory + " · " + e[article.discipline].title)).join("");
  v.innerHTML = (topicRows ? '<section class="map-finder-group">' + (searching && !splitResults ? "<h2>Теми</h2>" : "") +
    '<ul class="map-finder-topics">' + topicRows + "</ul></section>" : "") +
    (articleRows ? '<section class="map-finder-group">' + (G !== "articles" && !I && !splitResults ? "<h2>Статті</h2>" : "") +
    '<ul class="tracked-list">' + articleRows + "</ul></section>" : "") ||
    '<p class="empty">' + (I ? "Статей із цим статусом не знайдено." : "За цим запитом нічого не знайдено.") + "</p>";
  if (topicResults.length > limit || articleResults.length > limit) {
    v.insertAdjacentHTML("beforeend", '<button type="button" class="btn small map-finder-more" data-finder="more">Показати ще</button>');
  }
  if (G === "articles" && articleRows) v.insertAdjacentHTML("afterbegin",
    '<div class="map-finder-detail"><button type="button" class="text-link" data-map="topic-detail">' + y("map") + "Детальна карта статей</button></div>");
}
l.oninput=()=>{G="";N=false;resultsShown=initialResults;render();u.scrollTop=0};l.onkeydown=t=>{if(t.key==="Escape"&&!u.hidden){t.preventDefault();N=true;render()}if(t.key==="Enter"&&!u.hidden){t.preventDefault();h("button[data-find-topic], .tracked-article > a",v)?.click()}};function clickFinder(e){
  const type = e.target.closest("[data-result-type]")?.dataset.resultType;
  if (type) {
    resultType = type;
    resultsShown = initialResults;
    render();
    return;
  }
  const topic = e.target.closest("[data-find-topic]");
  if (topic) {
    if (!narrowFinder.matches) {
      N = true;
      render();
    }
    n(topic.dataset.findTopic, topic);
    return;
  }
  const s=e.target.closest("[data-reading-filter]");if(s){I=s.dataset.readingFilter;N=false;w.open=false;h("summary",w).focus({preventScroll:true});f(t,I);render();return}const i=e.target.closest("[data-finder]")?.dataset.finder;if(!i)return;if(i==="close"){N=true;G="";render();return}if(i==="topics"){
  if(G==="topics"&&!N){G="";N=true;render()}else openTopics();
  return;
}
if(i==="more"){
  const previous = resultsShown;
  resultsShown += initialResults;
  render();
  const cards = v.querySelectorAll("[data-find-topic], .tracked-article > a");
  cards[previous]?.focus({preventScroll:true});
  return;
}if(i==="progress"){P=!P;render();return}N=G==="articles"&&!N;G="articles";render()}t.onclick=clickFinder;if(!t.contains(u))u.onclick=clickFinder;document.addEventListener("interfacechange",render,{signal:C.signal});document.addEventListener("readingchange",t=>{if(P)i(true);if(!I||u.hidden)return;const e=v.contains(document.activeElement);render();if(e){const e=h('[data-reading-for="'+t.detail.id+'"] .reading-trigger',v);(e||l).focus({preventScroll:true})}},{signal:C.signal});return {
  openTopics,
  update(topic, scope, clear) {
    const scopeChanged = z !== scope;
    const needsTopic = H !== topic && (!H || G === "articles");
    if (scopeChanged) markScope(scope);
    H = topic;
    z = scope;
    if (clear) reset();
    else if (scopeChanged || needsTopic) render();
  },
  closeResults(){N=true;G="";render()},
  clearProgress(){P=false;render()},
  dispose(){C.abort()},
}}