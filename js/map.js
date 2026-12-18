import{articles as e,byId as t,byDiscipline as a,disciplines as i,levels as n,linksFrom as o,relations as s,pathBetween as r,studyPaths as l}from"./data.js";import{getState as c,update as p}from"./state.js";import{$ as d,escape as u,icon as m,iconButton as f,equation as h,math as y,articleLink as g,copy as v}from"./ui.js";import{all as b,colors as x,visibleNodes as w,inLevel as T,visibleEdges as M,edgeStyle as k,descendants as z,detailNames as A,detailAt as S,zoomFor as q,graphBounds as H,overviewBounds as j,layoutVersion as P,disciplineNodes as C}from"./graph-layout.js";import{mapCards as I}from"./map-visuals.js";import{defaultTopic as E,preferredTopic as L,topicConnections as R,topicEdges as spatialEdges}from"./topic-network.js";import{mountMapDiscovery as D}from"./map-discovery.js";import{changeDiscipline as F,changeOlympiad as O,changeSection as V,emptyMapScope as W,includeMapNode as B,matchesMapNode as N}from"./map-scope.js";import{mountTopicRelations as U}from"./topic-relations-view.js";import{createTopicMotion as G,drawTopicPlane as Y,layoutTopicPlane as K,mapTopics as X,matchesTopic as J,createTopicProjection as Q}from"./map-topic-plane.js";import{mountTopicPeek as $}from"./map-topic-peek.js";import{mountTopicLabels as _}from"./map-topic-labels.js";import{readingControls as ee}from"./reading-status.js";import{mountProgressNodes as te,mountProgressPanel as ae}from"./topic-progress.js";import{getInterfaceLanguage as ie,translateText as ne}from"./interface-language.js";import { createMapSpace, makeMapVolume, projectMapSpace, spaceBasis, spaceFrameOnScreen } from "./map-space.js";
import { buildUniverse } from "./map-universe.js";
import { warmTopicPlane } from "./map-topic-plane.js";

const mapSpaceControls = '<div class="map-view-controls" role="group" aria-label="Вигляд карти" hidden>' +
  '<div class="map-view-switch"><button type="button" data-map="view-flat" aria-pressed="true" aria-label="Площинний вигляд (2D)" title="Площинний вигляд (2D)">2D</button>' +
  '<button type="button" data-map="view-space" aria-pressed="false" aria-label="Просторовий вигляд (3D)" title="Просторовий вигляд (3D)">' +
  '<svg class="icon map-space-cube" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/></svg>3D</button></div>' +
  '<button type="button" class="map-space-pan" data-map="space-pan" aria-pressed="false" aria-label="Переміщати карту" title="Переміщати карту" hidden>' +
  '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M12 4v16M4 12h16M9 7l3-3 3 3m-6 10 3 3 3-3M7 9l-3 3 3 3m10-6 3 3-3 3"/></svg><span>Рухати</span></button>' +
  '<button type="button" class="map-space-pan map-space-motion" data-map="space-motion" aria-pressed="true" aria-label="Рух орбіт" title="Рух орбіт" hidden>' +
  m("pause") + m("play") + '</button>' +
  '<svg class="map-space-orientation" viewBox="0 0 34 34" aria-hidden="true" hidden>' +
  '<path data-map-axis="x"/><path data-map-axis="y"/><path data-map-axis="z"/><circle cx="17" cy="17" r="1.6"/></svg></div>';
let universeModel;
const mapUniverse = () => universeModel ??= buildUniverse(X, spatialEdges);

const oe=u;const clamp=(e,t,a)=>Math.min(a,Math.max(t,e));const se=Object.entries(s).map(([e,t])=>'<option value="'+e+'">'+t.label+"</option>").join("");const re=e.map(e=>'<option value="'+e.id+'">'+oe(e.title)+"</option>").join("");const le=new Intl.PluralRules("uk"),ce={one:"тема",few:"теми",many:"тем"};const pe={one:"зв’язок",few:"зв’язки",many:"зв’язків"};const describeCount=(e,t)=>e+" "+(t[le.select(e)]||t.many);const de={math:"Олімпіадна математика",physics:"Олімпіадна фізика"};const ue='<div class="map-legend" role="group" aria-label="Науки та зв’язки на карті">'+'<div class="map-legend-disciplines">'+i.map(({id:e,title:t})=>'<button type="button" class="btn small map-discipline-filter" data-map-scope="'+e+'" data-d="'+e+'" aria-pressed="false">'+'<i class="map-discipline-key" aria-hidden="true"></i><span>'+oe(t)+"</span></button>").join("")+"</div>"+'<button type="button" class="btn small map-legend-all" data-map-scope="" aria-pressed="true" aria-label="Усі науки й розділи" title="Скинути фільтри карти">Усі</button>'+'<div class="map-legend-olympiads" role="group" aria-label="Олімпіади"><span class="map-olympiad-caption" aria-hidden="true">Олімпіади</span>'+Object.entries(de).map(([e,t])=>'<button type="button" class="btn small map-olympiad-toggle" data-map-olympiad="'+e+'" aria-pressed="false" aria-label="'+t+'" title="'+t+'">'+m("trophy")+"<span>"+oe(a[e].title)+"</span></button>").join("")+"</div></div>";export function renderMap(e,i,u){e.innerHTML='<section class="map-page" aria-label="Інтерактивна карта знань">'+'<header class="map-header"><div class="map-heading"><h1>Карта знань</h1><p id="lod-label" class="sr-only"></p><div class="map-summary"><output class="map-metrics" aria-label="Теми у вибраних розділах або дисциплінах"></output><button type="button" class="map-bridge-sources" title="Звідки взялися зв’язки" aria-haspopup="dialog" hidden></button></div></div>'+'<div class="map-search-tools"><button type="button" class="map-search-trigger" aria-label="Знайти тему або статтю" aria-expanded="false" aria-controls="map-filter-panel">'+m("search")+'<span class="map-search-full">Знайти тему або статтю</span><span class="map-search-short" aria-hidden="true">Пошук</span></button>'+'<button type="button" class="btn small map-browse-trigger" aria-label="Список тем" aria-expanded="false" aria-controls="map-filter-panel">Теми</button>'+'<button type="button" class="btn small map-filter-toggle" aria-expanded="false" aria-controls="map-filter-panel">'+m("filter")+'<span>Фільтри</span></button></div><div class="map-header-actions">'+'<a class="btn small map-tree-link" href="#/map?view=tree" aria-label="Дерево тем" title="Дерево тем">'+m("tree")+"<span>Дерево тем</span></a>"+'<details class="map-options"><summary aria-label="Інструменти карти" title="Інструменти карти">'+m("settings")+'<span>Інструменти</span></summary><div class="map-filters">'+'<select id="relation-filter" aria-label="Тип зв’язку"><option value="">Зв’язки вузла</option><option value="all">Усі зв’язки</option>'+se+"</select>"+'<button type="button" class="btn small" data-map="tree" aria-controls="map-tree" aria-expanded="false">'+m("panel")+"Гілки</button>"+'<button type="button" class="btn small" data-map="path">'+m("route")+"Маршрут</button>"+f("search","Знайти вузол","map-find")+f("info","Типи зв’язків і керування","map-legend")+"</div></details></div>"+ue+"</header>"+'<div class="map-workspace"><div class="map-atmosphere" aria-hidden="true"><div class="map-daylight"><div class="map-sky-glow"></div></div></div><aside id="map-filter-panel" class="map-canvas-tools" aria-labelledby="map-filter-title" hidden>'+'<header class="map-tools-header"><h2 id="map-filter-title">Пошук і фільтри</h2>'+f("close","Закрити панель","close-map-filters")+"</header>"+'<div class="map-discovery-body"></div></aside><div class="map-stage">'+mapSpaceControls+'<canvas id="map-graph" class="main-graph" tabindex="0" aria-label="Полотно карти. Стрілки пересувають камеру, плюс і мінус масштабують. Enter відкриває найближчий вузол."></canvas>'+'<div class="map-detail-layer" aria-hidden="true"></div><div class="map-progress-layer"></div>'+'<div id="map-related-labels" class="map-related-labels" role="group" aria-label="Пов’язані теми карти"></div>'+'<div class="map-peek-layer"><template><div class="map-topic-peek"><div class="map-peek-shape"><div class="map-peek-content" inert><strong class="map-peek-title"></strong>'+'<button class="map-peek-more" type="button" data-action="more-connections" aria-controls="map-related-labels" aria-expanded="false" hidden><span></span>'+m("chevron")+"</button></div></div>"+'<span class="map-peek-olympiad" aria-hidden="true" hidden>'+m("trophy")+"</span></div></template></div>"+'<aside id="map-tree" class="map-tree" aria-label="Дерево знань" hidden><div class="map-tree-head"><h2>Дерево знань</h2>'+f("close","Закрити дерево","map-tree-close")+'</div><div class="map-tree-body"></div></aside>'+'<div class="map-bottom"><div class="map-tools">'+f("minus","Зменшити масштаб","map-out")+'<output id="scale-label" aria-label="Масштаб"></output>'+f("plus","Збільшити масштаб","map-in")+f("reset","Умістити теми на екрані","map-reset")+"</div>"+'<p class="map-gesture"><span class="map-gesture-mouse">Наведіть на точку, щоб побачити зв’язки</span><span class="map-gesture-touch">Торкніться точки, щоб побачити зв’язки</span></p>'+'<button type="button" class="btn small map-topic-back" data-map="topic-back" hidden>'+m("map")+"До карти тем</button>"+'<div class="map-bottom-meta"><details class="map-label-overflow" hidden><summary><span></span>'+m("chevron")+"</summary>"+'<div class="map-overflow-panel"><h2>Інші пов’язані теми</h2><div class="map-overflow-list"></div></div></details>'+'<canvas class="minimap" tabindex="0" role="button" aria-label="Мінікарта. Enter повертає до огляду"></canvas></div></div>'+'<p class="map-progress-empty" role="status" hidden>Немає початих незавершених тем.</p>'+'<aside class="map-panel" aria-label="Вміст вибраного вузла" hidden></aside><aside id="map-spatial-progress" class="topic-remaining" hidden></aside><div class="map-tooltip" aria-hidden="true" hidden><strong></strong><small></small></div></div></div>'+'<dialog class="topic-relations-dialog" aria-labelledby="topic-relations-title"></dialog></section>';const le=d(".map-page",e),de=d("#map-graph",le),me=de.getContext("2d"),fe=d(".minimap",le),he=fe.getContext("2d"),ye=d(".map-panel",le);const ge=d(".map-atmosphere",le),ve=d(".map-sky-glow",ge);const isLightTheme=()=>document.documentElement.dataset.theme==="light";const be=d(".map-stage",le),xe=d(".map-canvas-tools",le),we=d(".map-bottom",le),Te=I(d(".map-detail-layer",le));const Me=d(".map-progress-layer",le),ke=te(Me);const ze=d(".map-topic-back",le),Ae=d(".map-progress-empty",le);const Se=U(d(".topic-relations-dialog",le),R);const qe=d("#map-spatial-progress",le);const He=ae(qe,le,clearTopicState);const je=d(".map-tooltip",le),Pe=d("strong",je),Ce=d("small",je);const Ie=d(".map-peek-layer",le);const Ee=d(".map-related-labels",le);const Le=d(".map-metrics",le);const Re=d(".map-bridge-sources",le);const De=le.querySelectorAll(".map-legend [data-map-scope]");const Fe=le.querySelectorAll("[data-map-olympiad]");const Oe=d(".map-label-overflow",le);const Ve=d("#map-tree",le),We=d(".map-tree-body",Ve),Be=d("[data-map=tree]",le);const Ne=d("#relation-filter",le),Ue=d("#lod-label",le),Ge=d("#scale-label",le);const Ye=d(".map-options",le);const Ke=d(".map-filter-toggle",le),Xe=d(".map-search-trigger",le),Je=matchMedia("(max-width: 760px)");const Qe=matchMedia("(prefers-reduced-motion: reduce)");const Ze=G();const projectTopics=Q();const space=createMapSpace(i.get("projection")==="3d");const $e=new AbortController;const on=(e,t,a,i={})=>e.addEventListener(t,a,{...i,signal:$e.signal});
const tt=$(Ie,$e.signal);const at=_(Ee,Oe);let it=1,nt=1,ot=1,st=0,rt=null,lt=null,ct=[],pt=[],dt=null,ut=null;let mt=false,ft={x:0,y:0},ht=false,yt=0,gt,vt,bt;const xt=b.get(i.get("focus"));let wt=(!xt||xt.depth===3)&&!["from","to","path"].some(e=>i.has(e));const Tt=c().camera;const Mt=!wt&&history.state?.fractalMapVisited===P&&Tt?.layout===P&&Tt.mode==="detail"?Tt:null;let kt={...Mt||{x:0,y:0,z:.63}},zt,At,St="",qt=-1,Ht;let jt="",Pt="",Ct=[];let It=false,Et=false,Lt=null,Rt=true,Dt=new Set,Ft=null;let Ot=E,Vt=W,Wt,Bt=false,Nt;let Ut=null,Gt=null,Yt=0,Kt=null;let Xt=null,Jt=null,Qt=null;let Zt=true,$t,_t,ea,ta=1,aa=Ke;const ia=document.createElement("canvas");const na=new Map;const oa=getComputedStyle(document.documentElement).getPropertyValue("--sans").trim();const makeSegmenter=()=>typeof Intl.Segmenter==="function"?new Intl.Segmenter(ie(),{granularity:"word"}):null;let sa=makeSegmenter();let ra=0;const la=new Map;const cameraState=()=>({...kt,layout:P,mode:wt?"topics":"detail"});function storeCamera(){clearTimeout(Ht);const e=cameraState();Ht=setTimeout(()=>p(t=>t.camera=e),220)}function setTrail(e){pt=e;Dt=new Set(e)}function request(){clearTimeout(orbitTimer);orbitTimer=0;if(!st)st=requestAnimationFrame(draw)}function driftAtmosphere(e){if(!e||space.enabled&&wt||!isLightTheme()||Qe.matches||e.x<0||e.x>=it||e.y<0||e.y>=nt){if(!ge.hasAttribute("data-glowing"))return;ge.style.removeProperty("--sky-drift-x");ge.style.removeProperty("--sky-drift-y");ge.removeAttribute("data-glowing");return}const t=Math.round(clamp(2*e.x/it-1,-1,1)*24);const a=Math.round(clamp(2*e.y/nt-1,-1,1)*17);ge.style.setProperty("--sky-drift-x",t+"px");ge.style.setProperty("--sky-drift-y",a+"px");const i=!ge.hasAttribute("data-glowing");if(i)ve.style.transitionProperty="opacity";ve.style.translate=Math.round(e.x)+"px "+Math.round(e.y)+"px";if(i){ve.getBoundingClientRect();ve.style.removeProperty("transition-property");ge.setAttribute("data-glowing","")}}const topicInsets=()=>[22,we.offsetHeight+27];function framingInsets(e=true){const[t,a]=topicInsets();if(!e||xe.hidden)return{top:t,bottom:a,right:0};if(Je.matches)return{top:Math.max(t,Math.min(xe.offsetTop+xe.offsetHeight+10,nt-a-100)),bottom:a,right:0};return{top:t,bottom:a,right:it-xe.offsetLeft+10}}function fit(e=true){if(wt){const{top:t,bottom:a,right:i}=framingInsets(e);const n=e&&(Vt.disciplines.size||Vt.sections.size||Bt);const o=X.filter(e=>!n||J(e,Vt,Bt)).map(e=>$t.points.get(e));if(!o.length)return{x:i/2,y:(a-t)/2,z:1};const s=o.map(e=>e.x),r=o.map(e=>e.y);const l=Math.min(...s),c=Math.max(...s),p=Math.min(...r),d=Math.max(...r);const u=Je.matches?24:58;const m=clamp(Math.min((it-i-u)/Math.max(80,c-l),(nt-t-a-u)/Math.max(80,d-p)),.22,n?2.25:1.25);return{x:(l+c)/2+i/(2*m),y:(p+d)/2+(a-t)/(2*m),z:m}}const[t,a,i,n]=j;const o=clamp(Math.min((it-72)/(i-t),(nt-252)/(n-a)),.1,.72);return{x:(t+i)/2,y:(a+n)/2-30/o,z:o}}function prepareTopicLayout(spatialOnly = space.enabled && (!$t || $t.spatialOnly)) {
  const [top, bottom] = topicInsets();
  const width = Math.max(66, it - 24), height = Math.max(1, nt - top - bottom);
  if (width !== _t || height !== ea || spatialOnly !== $t?.spatialOnly) {
    _t = width;
    ea = height;
    $t = K(width, height, spatialOnly);
    Rt = true;
  }
  if (!wt) return;
  ta = fit(false).z;
  if (space.enabled) spaceZoom = fitMap(space.overview, false).z;
  if (Zt) {
    const target = fitMap(space.overview);
    if (ut) ut.to = target;
    else kt = target;
  }
}
function resize() {
  const width = be.clientWidth;
  const height = be.clientHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, width <= 760 ? 1.35 : 1.75,
    Math.sqrt(1550000 / Math.max(1, width * height)));
  const stageChanged = !It || width !== it || height !== nt || ratio !== ot;
  const miniWidth = Math.round(fe.clientWidth * ratio);
  const miniHeight = Math.round(fe.clientHeight * ratio);
  const minimapChanged = fe.width !== miniWidth || fe.height !== miniHeight;
  if (!stageChanged && !minimapChanged) return;

  if (stageChanged) {
    it = width;
    nt = height;
    ot = ratio;
    de.width = Math.round(width * ratio);
    de.height = Math.round(height * ratio);
    if (!It && !Mt && !wt) kt = fit();
    prepareTopicLayout();
    It = true;
  }
  if (minimapChanged) {
    fe.width = miniWidth;
    fe.height = miniHeight;
  }
  Rt = true;
  request();
}
function readColors(){At=document.documentElement.dataset.theme;const e=getComputedStyle(document.documentElement);zt=Object.fromEntries(Object.entries({...x,ink:"--ink",quiet:"--quiet",line:"--line",brand:"--brand",alt:"--alt",active:"--active",olympiad:"--olympiad",signal:"--map-signal"}).map(([t,a])=>[t,e.getPropertyValue(a).trim()]));zt.fields=Object.fromEntries(Object.keys(x).map(t=>[t,e.getPropertyValue("--"+t+"-field").trim()]));Rt=true}const screen=(e,t)=>[(e-kt.x)*kt.z+it/2,(t-kt.y)*kt.z+nt/2];function world(e,t){return[(e-it/2)/kt.z+kt.x,(t-nt/2)/kt.z+kt.y]}const filterNode=e=>N(e,Vt);const ca=d(".map-discovery-body",xe);const pa=D(ca,ca,(id,trigger)=>{const topic=b.get(id);if(Je.matches)openFinderTopic(topic,trigger);else locateTopic(topic)},e=>{if(Bt===e)return;if(e)switchToTopics();Bt=e;Rt=true;request()},e=>applyMapScope(V(Vt,e)));
const browseTopicsButton = d(".map-browse-trigger", le);
const finderTitle = d("#map-filter-title", xe);
const finderInput = d("#map-find-query", xe);
const finderResults = d("#map-finder-results", xe);
d(".topic-remaining-header > div", qe).insertAdjacentHTML("afterbegin",
  '<button type="button" class="topic-remaining-back" data-map="finder-back" aria-controls="map-filter-panel" hidden>' +
  m("arrow") + '<span>До списку</span></button>');
const finderBack = d('[data-map="finder-back"]', qe);
const planetArticleList = d(".topic-remaining-items", qe);
planetArticleList.id = "map-planet-article-list";
const closeArticles = d('[data-action="topic-progress-close"]', qe);
closeArticles.insertAdjacentHTML("beforebegin",
  '<button type="button" class="btn map-planet-articles" aria-expanded="false" aria-controls="' +
  planetArticleList.id + '"><span>Статті теми</span>' + m("chevron") + "</button>");
const planetArticles = d(".map-planet-articles", qe);
const systemDetails = document.createElement("div");
systemDetails.className = "map-system-panel";
systemDetails.hidden = true;
d(".topic-remaining-header", qe).after(systemDetails);

function updateSystemDetails(topic) {
  const body = space.enabled && wt && !qe.hidden ? mapUniverse().byTopic.get(topic) : null;
  systemDetails.hidden = !body;
  if (!body) return;
  if (body.star) {
    systemDetails.innerHTML = '<button type="button" data-map="zoom-system">' + m("reset") + "Відкрити систему</button>";
    return;
  }
  const anchors = [body.parent];
  if (body.second) anchors.push(body.second);
  systemDetails.innerHTML = '<span>' + (body.second ? "Спільна орбіта" : "Центр орбіти") + '</span>' +
    anchors.map(({ topic: star }) => '<button type="button" data-related-topic="' + oe(star.id) + '" data-d="' + star.d +
      '"><i class="dot" aria-hidden="true"></i>' + oe(star.title) + '</button>').join("");
}

function zoomToSystem() {
  const body = mapUniverse().byTopic.get(rt);
  if (!space.enabled || !body?.star) return;
  const zoom = zoomLimit(Math.max(kt.z, spaceZoom * (Je.matches ? 2.70 : 2.34)));
  const { x, y } = $t.points.get(rt);
  const [across, down] = projectMapSpace(topicVolume(), { x: 0, y: 0, z: 1 }, space.pose, 0, 0, orbitTime)(x, y, rt);
  const side = qe.hasAttribute("data-on-left") ? -1 : 1;
  const margin = Je.matches ? 0 : side * Math.min(qe.offsetWidth * .69, it * .24);
  moveTo({ x: across + margin / (2 * zoom), y: down, z: zoom }, 460);
}
on(planetArticles, "click", () => {
  const expanded = !qe.hasAttribute("data-planet-expanded");
  setPlanetArticles(expanded);
  request();
});
let finderMode = "filters";
let finderReturn;

function setPlanetArticles(expanded) {
  qe.toggleAttribute("data-planet-expanded", expanded);
  planetArticles.setAttribute("aria-expanded", String(expanded));
}

const spaceControls = d(".map-view-controls", le);
const flatButton = d('[data-map="view-flat"]', spaceControls);
const spaceButton = d('[data-map="view-space"]', spaceControls);
const panButton = d('[data-map="space-pan"]', spaceControls);
const motionButton = d('[data-map="space-motion"]', spaceControls);
const orientation = d(".map-space-orientation", spaceControls);
const axes = Array.from(orientation.querySelectorAll("path"));
const gestureMouse = d(".map-gesture-mouse", le);
const gestureTouch = d(".map-gesture-touch", le);
let spatialLayout, spatialVolume, spaceUI, compassPose;
let spacePan = false, orbitDrag = false;
let progressVersion = 0;
let movingLabels = new Set();
let orbitTimer = 0, orbitTime = 0, lastOrbit, spaceZoom = 1;
let orbitsPaused = false;
let waitingForPlane = false;
const relationsDialog = d(".topic-relations-dialog", le);
let topicOverlay;
const openingSplash = document.querySelector(".app-entrance:not([hidden])");
let sentEntrance = false;
if (openingSplash) on(document, "quabla:entrance-end", request, { once: true });

function updateOrbits(now, blocked) {
  const active = wt && space.enabled && !blocked && !orbitsPaused && !Qe.matches && !document.hidden && !openingSplash?.isConnected;
  if (!active) {
    lastOrbit = undefined;
    return false;
  }
  orbitTime += clamp((now - (lastOrbit ?? now)) / 1000, 0, .065);
  lastOrbit = now;
  return true;
}

function queueOrbits(now) {
  if (!st && !orbitTimer) {
    const interval = Je.matches ? 39 : 32;
    orbitTimer = setTimeout(request, Math.max(7, interval - (performance.now() - now) - 7));
  }
}

on(document, "visibilitychange", () => {
  lastOrbit = undefined;
  if (document.hidden) {
    clearTimeout(orbitTimer);
    orbitTimer = 0;
  } else request();
});

function topicVolume() {
  if (spatialLayout !== $t) {
    spatialLayout = $t;
    spatialVolume = makeMapVolume($t, mapUniverse(), Je.matches);
  }
  return spatialVolume;
}

function panBy(dx, dy) {
  kt.x -= dx / kt.z;
  kt.y -= dy / kt.z;
}

function orbitBetween(from, to, now, duration = 0) {
  const globe = spaceFrameOnScreen(topicVolume(), kt, space.pose, it, nt);
  const span = Math.min(it, nt);
  const radius = clamp(globe.radius, span * .30, span * .71);
  space.orbit(from, to, globe, radius, now, Qe.matches, duration);
}

function fitMap(pose = space.pose, includePanel = true) {
  if (!wt || !space.enabled) return fit();
  const { top, bottom, right } = framingInsets(includePanel);
  const frame = spaceFrameOnScreen(topicVolume(), { x: 0, y: 0, z: 1 }, pose, 0, 0);
  const margin = Je.matches ? 30 : 46;
  const zoom = clamp(Math.min((it - right - margin) / (2 * frame.halfWidth),
    (nt - top - bottom - margin) / (2 * frame.halfHeight)), .25, 2.25);
  return { x: frame.x + right / (2 * zoom), y: frame.y + (bottom - top) / (2 * zoom), z: zoom };
}

let miniUniverse;
function drawMiniUniverse(view, moving) {
  const width = fe.width / ot, height = fe.height / ot;
  if (width < 16 || height < 16) return;
  const { x, y, halfWidth, halfHeight } = spaceFrameOnScreen(topicVolume(), { x: 0, y: 0, z: 1 }, space.pose, 0, 0);
  const k = Math.min((width - 14) / (2 * halfWidth), (height - 12) / (2 * halfHeight));
  const dx = width / 2 - x * k, dy = height / 2 - y * k;
  const changed = !miniUniverse || miniUniverse.visible !== view.visible || miniUniverse.width !== fe.width ||
    miniUniverse.height !== fe.height || miniUniverse.colors !== zt || !moving && miniUniverse.pose !== space.pose;
  const camera = kt.x + "|" + kt.y + "|" + kt.z;
  if (!changed && miniUniverse.camera === camera) return;
  dt = { k, dx, dy };
  if (changed) {
    miniUniverse = { visible: view.visible, width: fe.width, height: fe.height, colors: zt, pose: space.pose };
    Rt = true;
    ia.width = fe.width;
    ia.height = fe.height;
    const brush = ia.getContext("2d");
    brush.setTransform(ot, 0, 0, ot, 0, 0);
    for (const body of mapUniverse().bodies) {
      const { topic } = body;
      if (!view.visible.has(topic) || !body.star && body.reveal > .90 && view.visible.size > 115) continue;
      const mark = view.positions.get(topic);
      const [across, down] = world(mark.cx, mark.cy);
      brush.fillStyle = zt[topic.d];
      brush.globalAlpha = body.star ? .92 : .52;
      const size = body.star ? 2.3 : 1.12;
      brush.fillRect(across * k + dx, down * k + dy, size, size);
    }
  }
  miniUniverse.camera = camera;
  he.setTransform(1, 0, 0, 1, 0, 0);
  he.clearRect(0, 0, fe.width, fe.height);
  he.drawImage(ia, 0, 0);
  he.setTransform(ot, 0, 0, ot, 0, 0);
  const [left, top] = world(0, 0), [right, bottom] = world(it, nt);
  if (left <= x - halfWidth && top <= y - halfHeight && right >= x + halfWidth && bottom >= y + halfHeight) return;
  const x0 = clamp(left * k + dx, 3, width - 3), x1 = clamp(right * k + dx, 3, width - 3);
  const y0 = clamp(top * k + dy, 3, height - 3), y1 = clamp(bottom * k + dy, 3, height - 3);
  if (x1 <= x0 || y1 <= y0) return;
  he.strokeStyle = zt.brand;
  he.strokeRect(x0, y0, x1 - x0, y1 - y0);
}

function updateCompass() {
  const pose = space.pose;
  if (pose === compassPose || orientation.hasAttribute("hidden")) return;
  compassPose = pose;
  const rotate = spaceBasis(pose);
  for (const [index, point] of [[9, 0, 0], [0, -9, 0], [0, 0, 9]].entries()) {
    const [x, y, depth] = rotate(...point);
    const line = axes[index];
    line.setAttribute("d", "M17 17l" + x.toFixed(2) + " " + y.toFixed(2));
    line.setAttribute("opacity", String(.62 + depth / 26));
  }
}

function updateSpaceControls() {
  const spatial = wt && space.enabled;
  const pan = spatial && spacePan;
  const next = [wt, spatial, pan, orbitsPaused, Qe.matches].join("-");
  if (spaceUI !== next) {
    spaceUI = next;
    spaceControls.hidden = !wt;
    le.toggleAttribute("data-spatial", spatial);
    le.toggleAttribute("data-space-pan", pan);
    flatButton.setAttribute("aria-pressed", String(!spatial));
    spaceButton.setAttribute("aria-pressed", String(spatial));
    panButton.hidden = !spatial;
    motionButton.hidden = !spatial || Qe.matches;
    motionButton.setAttribute("aria-pressed", String(!orbitsPaused));
    panButton.setAttribute("aria-pressed", String(pan));
    orientation.toggleAttribute("hidden", !spatial);
    gestureMouse.textContent = spatial ? (pan ? "Перетягніть, щоб пересунути карту" : "Перетягніть, щоб обертати · Shift для переміщення")
      : "Наведіть на точку, щоб побачити зв’язки";
    gestureTouch.textContent = spatial ? (pan ? "Перетягніть, щоб пересунути карту" : "Проведіть, щоб обертати · Два пальці для масштабу")
      : "Торкніться точки, щоб побачити зв’язки";
    de.setAttribute("aria-label", spatial ? (pan ? "Полотно 3D-карти. Стрілки пересувають карту, плюс і мінус масштабують."
      : "Полотно 3D-карти. Стрілки обертають карту, Shift зі стрілками пересуває, плюс і мінус масштабують.")
      : "Полотно карти. Стрілки пересувають камеру, плюс і мінус масштабують. Enter відкриває найближчий вузол.");
  }
  updateCompass();
}

const mapRoute = () => space.enabled ? "#/map?projection=3d" : "#/map";

async function changeDimensions(next) {
  if (!wt || next === space.enabled || waitingForPlane) return;
  if (!next && $t.spatialOnly) {
    waitingForPlane = true;
    flatButton.setAttribute("aria-busy", "true");
    try {
      await warmTopicPlane();
      if ($e.signal.aborted || !wt) return;
      prepareTopicLayout(false);
    } finally {
      waitingForPlane = false;
      flatButton.removeAttribute("aria-busy");
    }
  }
  lastOrbit = undefined;
  driftAtmosphere();
  Zt = false;
  ut = null;
  ht = false;
  if (rt && lt === rt && !Ut) Ut = rt;
  clearHover();
  space.setMode(next, performance.now(), Qe.matches);
  updateSystemDetails(rt);
  if (next) spaceZoom = fitMap(space.overview, false).z;
  const query = new URLSearchParams(location.hash.split("?")[1]);
  if (next) query.set("projection", "3d");
  else query.delete("projection");
  history.replaceState(history.state, "", "#/map" + (query.size ? "?" + query : ""));
  updateSpaceControls();
  request();
}

function openFinderTopic(topic, result, allArticles = true) {
  if (!topic) return;
  finderReturn = {
    mode: finderMode,
    panelScroll: xe.scrollTop,
    listScroll: finderResults.scrollTop,
    topicId: topic.id,
    progress: result.hasAttribute("data-progress-topic"),
  };
  selectTopic(topic, { trigger: aa, allArticles, focus: true, fromFinder: true });
}

function returnToFinder() {
  if (!Je.matches || !finderReturn) return;
  const previous = finderReturn;
  He.close();
  showFilters(true, false, previous.mode);
  const attribute = previous.progress ? "data-progress-topic" : "data-find-topic";
  const row = finderResults.querySelector("[" + attribute + '="' + CSS.escape(previous.topicId) + '"]');
  (row || finderTitle).focus({ preventScroll: true });
  xe.scrollTop = previous.panelScroll;
  finderResults.scrollTop = previous.listScroll;
}
finderTitle.tabIndex = -1;
const viewport = window.visualViewport;

function fitFinderToViewport() {
  if (!viewport || xe.hidden || !Je.matches) return;
  xe.style.setProperty("--map-viewport-height", viewport.height + "px");
  xe.style.setProperty("--map-viewport-top", viewport.offsetTop + "px");
  xe.toggleAttribute("data-keyboard", window.innerHeight - viewport.height > 120);
}

function showFilters(open, remember = false, mode = "filters") {
  if (!open && xe.hidden) return;
  if (!open && xe.contains(document.activeElement)) aa.focus({preventScroll:true});
  const browsing = open && mode !== "filters" && Je.matches;
  xe.hidden = !open;
  xe.toggleAttribute("data-browsing", browsing);
  finderTitle.textContent = !browsing ? "Пошук і фільтри" : mode === "topics" ? "Список тем" : "Пошук на карті";
  Ke.setAttribute("aria-expanded", String(open && !browsing));
  Xe.setAttribute("aria-expanded", String(open && (!browsing || mode === "search")));
  browseTopicsButton.setAttribute("aria-expanded", String(browsing && mode === "topics"));
  if (open) {
    finderMode = mode;
    fitFinderToViewport();
  }
  if (remember) {
    ut = null;
    ht = false;
    Zt = false;
    clearHover();
    if (!Je.matches) p(state => state.prefs.mapFilters = open ? "open" : "closed");
    storeCamera();
  }
  request();
}

if (viewport) {
  on(viewport, "resize", fitFinderToViewport, { passive: true });
  on(viewport, "scroll", fitFinderToViewport, { passive: true });
}
on(Ke, "click", () => {
  aa = Ke;
  showFilters(xe.hidden || xe.hasAttribute("data-browsing"), true);
});
on(Xe, "click", () => {
  aa = Xe;
  showFilters(true, true, "search");
  if (Je.matches) pa.openTopics();
  finderInput.focus({preventScroll:true});
});
on(browseTopicsButton, "click", () => {
  aa = browseTopicsButton;
  showFilters(true, true, "topics");
  pa.openTopics();
  finderTitle.focus({preventScroll:true});
});
on(d("[data-action=close-map-filters]", xe), "click", () => showFilters(false, true));
function switchToTopics(){if(wt)return;wt=true;ut=null;ht=false;if(!Nt)Zt=true;ta=fit(false).z;kt=Nt||fitMap(space.overview);setTrail([]);Lt=null;Ft=null;Rt=true;He.close();closePanel()}function switchToDetails(){if(!wt)return;Nt={...kt};wt=false;Rt=true;clearTopic()}function clearTopicState(){
  finderReturn=undefined;
  rt=null;Ut=null;Jt=null;Gt=null;Qt=null;request()
}function clearTopic(){if(!He.close())clearTopicState()}function selectTopic(topic, { trigger = de, allArticles = true, focus = false, anchor, fromFinder = false, planetSelection = false } = {}) {
  if (!topic) return;
  if (!fromFinder) finderReturn = undefined;
  finderBack.hidden = !fromFinder;
  qe.toggleAttribute("data-finder-selection", fromFinder);
  qe.toggleAttribute("data-planet-selection", planetSelection);
  setPlanetArticles(planetSelection && rt === topic && qe.hasAttribute("data-planet-expanded"));
  showFilters(false);
  ye.hidden = true;
  gt = null;
  if (rt !== topic) {
    Ut = null;
    Jt = null;
    Gt = null;
    Qt = null;
  }
  rt = topic;
  Ot = topic;
  if (space.enabled && wt) {
    Ut = topic;
    Jt = null;
    Qt = { node: topic };
  }
  if (!anchor) {
    const point = wt ? $t.points.get(topic) : topic;
    const project = wt && space.pose.spread > 0 ? projectMapSpace(topicVolume(), kt, space.pose, it, nt, orbitTime) : screen;
    const [x, y] = project(point.x, point.y, topic);
    anchor = { x, y };
  }
  He.open(topic, trigger, { allArticles, focus, anchor });
  updateSystemDetails(topic);
  revealInTree(topic);
  request();
}

function showTopicConnections(topic, { origin, focus = false, preview = false } = {}) {
  ut = null;
  ht = false;
  Zt = false;
  const anchor = origin ?? (topic === lt ? Xt : null);
  clearHover();
  selectTopic(topic, { focus, planetSelection: space.enabled });
  if (preview) {
    Ut = null;
    Jt = null;
    lt = topic;
    Xt = anchor;
  } else {
    Ut = topic;
    Jt = anchor;
  }
  Qt = { node: topic };
}

function locateTopic(topic) {
  if (!topic) return;
  switchToTopics();
  if (!filterNode(topic)) {
    Vt = B(Vt, topic);
    Rt = true;
  }
  if (Bt && !J(topic, Vt, true)) pa.clearProgress();
  Ut = null;
  Gt = null;
  selectTopic(topic, { anchor: { x: it / 2, y: nt / 2 } });
  const { x, y } = $t.points.get(topic);
  const zoom = Math.max(kt.z, ta * 1.15);
  const { top, bottom, right } = framingInsets();
  const [across, down] = space.enabled
    ? projectMapSpace(topicVolume(), { x: 0, y: 0, z: 1 }, space.pose, 0, 0, orbitTime)(x, y, topic)
    : [x, y];
  moveTo({ x: across + right / (2 * zoom), y: down + (bottom - top) / (2 * zoom), z: zoom });
  de.focus({ preventScroll: true });
}
function reset(){Vt=W;Ne.value="";switchToTopics();closePanel();clearTopic();ut=null;ht=false;clearHover();Rt=true;Ot=E;pa.update(Ot,Vt,true);Zt=true;if(space.enabled)space.align(performance.now(),Qe.matches);kt=fitMap(space.overview);storeCamera();request();history.replaceState(history.state,"",mapRoute())}
function centerTopicView(){
  if(!wt){reset();return}
  clearHover();
  if(space.enabled) {
    space.align(performance.now(),Qe.matches);
    spaceZoom = fitMap(space.overview, false).z;
  }
  moveTo(fitMap(space.overview));
  Zt=true;
}function applyMapScope(e){if(e===Vt)return;Vt=e;Rt=true;ut=null;ht=false;Zt=false;clearHover();Ut=null;Jt=null;Gt=null;Qt=null;if(rt&&!filterNode(rt)){clearTopic();ye.hidden=true}if(pt.some(e=>!filterNode(b.get(e)))){setTrail([]);Ft=null}if(!filterNode(Ot))Ot=X.find(filterNode)||E;pa.update(Ot,Vt,false);request()}function moveTo(e,t=520){if(wt)Zt=false;ht=false;if(Qe.matches){kt=e;ut=null;storeCamera();request();return}ut={from:{...kt},to:e,start:performance.now(),duration:t};request()}function jump(e,t,a={}){const i=b.get(e);if(!i)return;if(i.depth===3&&!a.showArticles){locateTopic(i);return}He.close();switchToDetails();if(i.article)Ot=i.parent;else if(i.depth===3)Ot=i;else Ot=i.depth===2?i.children[0]||L(i.d):L(i.d);if(!filterNode(i)){Vt=B(Vt,i);Rt=true}if(a.showPanel===false)ye.hidden=true;else showPanel(i);rt=i;Lt=i.article?i.parent:i;const n=z(i);const o=i.article||!n.length?[i]:n;const s=o.length>2?o[0]:o.reduce((e,t)=>({x:e.x+t.x/o.length,y:e.y+t.y/o.length}),{x:0,y:0});const r=t??q[i.article?4:n.length?i.depth:i.depth-1];const l=!ye.hidden&&it>780?Math.min(175,it*.14):0;const c=!Ve.hidden&&it>900?125:0;const p=!ye.hidden&&it<590?(nt-ye.offsetTop)/2:0;revealInTree(i);moveTo({x:s.x+(l-c)/r,y:s.y+p/r,z:r})}const baseZoom=()=>space.enabled?spaceZoom:ta;const zoomLimit=e=>wt?clamp(e,baseZoom()*.42,baseZoom()*(space.enabled?7:5)):clamp(e,.1,7);function zoomStep(e){const t=ut?.to??kt;clearHover();moveTo({...t,z:zoomLimit(t.z*e)},260)}function zoomIn(){zoomStep(wt?1.25:1.45)}function zoomOut(){zoomStep(wt?1/1.25:.72)}function openTopicProgress(e,t,a=false){if(!e)return;clearHover();selectTopic(e,{allArticles:a,trigger:t,focus:true})}function zoom(factor, x = it / 2, y = nt / 2) {
  if (wt) Zt = false;
  clearHover();
  ut = null;
  ht = false;
  const next = zoomLimit(kt.z * factor);
  const shift = 1 / kt.z - 1 / next;
  kt.x += (x - it / 2) * shift;
  kt.y += (y - nt / 2) * shift;
  kt.z = next;
  storeCamera();
  request();
}
function drawTopicView(now, pose, spaceAnimating, moving, orbiting) {
  const target = Ut || lt;
  const focus = target && J(target, Vt, Bt) && (!moving || pose.spread > 0 && target === Ut) ? target : null;
  const expanded = Boolean(focus && focus === Gt);
  const volume = pose.spread > 0 ? topicVolume() : null;
  const projection = volume ? projectMapSpace(volume, kt, pose, it, nt, orbitTime) : screen;
  const cameraKey = [kt.x, kt.y, kt.z, ...pose.rotation, pose.spread, volume ? orbitTime : 0].join("|");
  const view = projectTopics({
    screen: projection, width: it, height: nt, zoom: kt.z, scope: Vt, started: Bt, progressVersion, type: Ne.value,
    over: focus, chosen: rt, expanded, layout: $t, cameraKey, space: pose.spread,
    universe: volume?.universe, detail: kt.z / spaceZoom,
  });

  const count = describeCount(view.visible.size, ce);
  if (jt !== count) { Le.value = count; jt = count; }
  if (Ct.length !== view.scopeLinks.length) {
    Re.hidden = !view.scopeLinks.length;
    if (view.scopeLinks.length) Re.textContent = describeCount(view.scopeLinks.length, pe);
  }
  Ct = view.scopeLinks;
  ct = view.hits;

  const movingInSpace = moving && pose.spread > 0;
  const overlayKey = focus ? [cameraKey, it, nt, focus.id, expanded, Vt, Ne.value, ra, progressVersion, rt, qe.hidden,
    qe.hasAttribute("data-planet-expanded")] : [null];
  if (!movingInSpace && (!topicOverlay || overlayKey.some((value, i) => value !== topicOverlay.key[i]) || overlayKey.length !== topicOverlay.key.length)) {
    const options = { width: it, height: nt, insets: [Je.matches ? 61 : 57, topicInsets()[1]], radius: view.radius,
      space: pose.spread, reduced: Qe.matches, fontVersion: ra };
    if (!qe.hidden) options.selection = { x: qe.offsetLeft, y: qe.offsetTop, w: qe.offsetWidth, h: qe.offsetHeight };
    const peek = tt.draw(ct, focus, options, { remaining: view.remaining, expanded, origin: focus === Ut ? Jt : Xt });
    movingLabels = at.draw(view.related, peek, options);
    topicOverlay = { key: overlayKey, peek };
  }

  const motion = Ze(focus, view, movingLabels, now, Qe.matches || Boolean(openingSplash?.isConnected), Qt);
  Y(me, { width: it, height: nt, color: zt, chosen: rt, focus, motion, view, dark: At !== "light",
    previewed: topicOverlay?.peek ? focus : null, lift: spaceAnimating && pose.spread > 0 && pose.spread < 1 });
  le.toggleAttribute("data-topic-focus", Boolean(focus));
  Ae.hidden = !view.empty;
  if (view.empty) {
    const message = Bt ? "Немає початих незавершених тем." : Vt.olympiads.size && Vt.olympiads.size === Vt.disciplines.size
      ? "Олімпіадних тем за цими фільтрами немає." : "За цими фільтрами тем немає.";
    if (message !== Pt) { Ae.textContent = message; Pt = message; }
  }
  Te.draw([], selected);
  ke([], selected);
  drawMini(view, moving);
  if (!sentEntrance && openingSplash?.isConnected && !moving && view.hits.length) {
    sentEntrance = true;
    openingSplash.dispatchEvent(new CustomEvent("quabla:map-entrance", {
      detail: { canvas: de, width: it, height: nt, hits: view.hits, colors: zt },
    }));
  }
  if (motion.running) request();
  else if (orbiting && !view.empty) queueOrbits(now);
}

function draw(e){st=0;
const spaceAnimating = space.advance(e, Qe.matches);
const pose = space.pose;
updateSpaceControls();
if (spaceAnimating && wt) request();
if(!zt||At!==document.documentElement.dataset.theme)readColors();if(ut){const t=clamp((e-ut.start)/ut.duration,0,1),a=1-(1-t)**3;for(const e of["x","y","z"]){const from=ut.from[e]??0;kt[e]=from+((ut.to[e]??0)-from)*a;}if(t<1)request();else{ut=null;storeCamera()}}if(ht){ft.x*=.93;ft.y*=.93;panBy(ft.x,ft.y);if(Math.hypot(ft.x,ft.y)<.15){ht=false;storeCamera()}else request()}
const moving = Boolean(spaceAnimating || la.size && mt || ut || ht);
const orbiting = updateOrbits(e, moving || la.size || lt || Ut || rt || !xe.hidden && Je.matches || relationsDialog.open);
le.toggleAttribute("data-space-moving", wt && pose.spread > 0 && moving);
const t=S(kt.z);const a=pt.length>0&&t<3;const i=a?"Маршрут · "+pt.length+" матеріалів":wt?"Між дисциплінами":t===0?A[1]:A[t];if(i!==St){Ue.textContent=i;St=i}const n=Math.round(kt.z/(wt?baseZoom():1)*100)+"%";if(n!==qt){Ge.value=n;qt=n}me.setTransform(ot,0,0,ot,0,0);me.clearRect(0,0,it,nt);ze.hidden=wt;le.toggleAttribute("data-topics",wt);pa.update(Ot,Vt,false);if(Wt!==Vt){Wt=Vt;for(const e of De){const t=e.dataset.mapScope;const a=t?Vt.disciplines.has(t)&&!Vt.olympiads.has(t):!Vt.disciplines.size&&!Vt.sections.size;e.setAttribute("aria-pressed",String(a))}for(const e of Fe)e.setAttribute("aria-pressed",String(Vt.olympiads.has(e.dataset.mapOlympiad)))}Le.hidden=!wt;if(wt){drawTopicView(e,pose,spaceAnimating,moving,orbiting);return}
topicOverlay=undefined;
Re.hidden=true;Ct=[];le.removeAttribute("data-topic-focus");tt.clear();at.clear();Ae.hidden=true;const[o,s]=world(-175,-100),[r,l]=world(it+175,nt+100);const c=[o,s,r,l],p=a?[]:w(t,c).filter(e=>filterNode(e)&&(t>0||e.count));const d=placeNodes(p,t);if(!a&&Lt)drawGroup(d,t);const u=new Map,m=Ne.value;const f=t===0?new Set(d.map(({n:e})=>e)):null;function batch(e,t,a){if(!u.has(e))u.set(e,{opts:t,edges:[]});u.get(e).edges.push(a)}for(const e of a?[]:M(t,c)){const{a:t,b:a,cross:i,types:n}=e;const o=rt===t||rt===a||lt===t||lt===a;if(!o&&!m)continue;if(!filterNode(t)||!filterNode(a)||f&&(!f.has(t)||!f.has(a)))continue;const s=m==="all"||!m?e.type:m;if(m&&m!=="all"&&(s==="cross"?!i:!n.has(s)))continue;const r=o?zt[t.d]:i?zt.brand:zt.quiet;batch(s+r+o,[r,k(s),o?.8:i?.34:.23,o?1.65:1],e)}if(Lt&&!m){for(const{n:e}of d)if(e.parent===Lt)batch("branch",[zt[Lt.d],[],.52,1.3],{a:Lt,b:e})}for(const{opts:e,edges:t}of u.values())drawEdges(t,...e);if(pt.length>1){drawEdges(pt.slice(1).map((e,t)=>({a:b.get(pt[t]),b:b.get(e)})),zt.brand,[],.82,2.4)}ct=[];if(a)drawTrailStops();else for(const e of d)drawNode(e,t);Te.draw(t===4?d:[],selected);ke(t===2?d:[],selected);drawMini()}function drawEdges(e,t,a,i,n){me.strokeStyle=t;me.globalAlpha=i;me.lineWidth=n;me.setLineDash(a);me.beginPath();for(const{a:t,b:a}of e){const[e,i]=screen(t.x,t.y),[n,o]=screen(a.x,a.y);if(Math.max(e,n)<0||Math.min(e,n)>it||Math.max(i,o)<0||Math.min(i,o)>nt)continue;me.moveTo(e,i);me.lineTo(n,o)}me.stroke();me.setLineDash([]);me.globalAlpha=1}function drawTrailStops(){me.textAlign="center";me.font="600 12px "+oa;pt.forEach((e,t)=>{const a=b.get(e),[i,n]=screen(a.x,a.y);if(i<-14||i>it+14||n<-14||n>nt+14)return;const o=a===lt?13:11;me.fillStyle=zt.alt;me.strokeStyle=zt[a.d];me.lineWidth=2;me.beginPath();me.arc(i,n,o,0,Math.PI*2);me.fill();me.stroke();me.fillStyle=zt.ink;me.fillText(String(t+1),i,n+4);ct.push({n:a,x:i-o,y:n-o,w:o*2,h:o*2})})}function truncate(e,t){if(me.measureText(e).width<=t)return e;let a=0,i=e.length;while(a<i){const n=Math.ceil((a+i)/2);if(me.measureText(e.slice(0,n)+"…").width<=t)a=n;else i=n-1}return e.slice(0,a).trimEnd()+"…"}function wrap(e,t,a){const i=[];let n="";const o=sa?[...sa.segment(e)].map(({segment:e})=>e):e.match(/\S+|\s+/g)??[];for(const e of o){const a=n?n+e:e.trimStart();if(n.trim()&&me.measureText(a.trimEnd()).width>t){i.push(n.trimEnd());n=e.trimStart()}else n=a}if(n.trim())i.push(n.trimEnd());return i.length>a?[...i.slice(0,a-1),truncate(i.slice(a-1).join(" "),t)]:i.map(e=>truncate(e,t))}function nodeMetrics(e,t){if(t===4)return{width:Math.min(320,it-24),height:146};const a=t===0,i=(a?"600 12":"650 14")+"px "+oa;const n=e.id+(a?"|overview":"|label");let o=na.get(n);if(!o){me.font=i;const t=wrap(ne(e.title),a?154:205,2);o={lines:t,font:i,width:Math.max(...t.map(e=>me.measureText(e).width))+(e.depth===3?74:28),height:Math.max(e.depth===3?47:0,t.length*(a?14:16)+14)};na.set(n,o)}return o}const selected=e=>e===rt||e===lt||Dt.has(e.id);function placeNodes(e,t){const a=t===0;if(a)e.sort((e,t)=>Number(t===rt)-Number(e===rt)||t.count-e.count);const i=[];for(const n of e){const e=nodeMetrics(n,t),[o,s]=screen(n.x,n.y),{width:r,height:l}=e;const c=o-r/2,p=s-l/2;if(a&&(c<8||c+r>it-8||p<4||p+l>nt-4||i.some(e=>c<e.left+e.metrics.width+6&&c+r+6>e.left&&p<e.top+e.metrics.height+5&&p+l+5>e.top)))continue;i.push({n:n,left:c,top:p,metrics:e})}return i}function drawNode({n:e,left:t,top:a,metrics:i},n){const{width:o,height:s,font:r,lines:l}=i;ct.push({n:e,x:t,y:a,w:o,h:s});if(n===4)return;const c=selected(e);me.textAlign="left";me.strokeStyle=c?zt[e.d]:zt.line;me.fillStyle=c?zt.active:zt.alt;me.lineWidth=c?2:1;me.beginPath();me.roundRect(t,a,o,s,6);me.fill();me.stroke();me.fillStyle=zt[e.d];me.beginPath();me.roundRect(t+6,a+7,3,s-14,1);me.fill();me.fillStyle=e.count===0?zt.quiet:zt.ink;me.font=r;const p=n===0?14:16;const d=a+(s-l.length*p)/2;l.forEach((e,a)=>me.fillText(e,t+15,d+p-2+a*p))}function drawGroup(e,t){if(!e.some(({n:e})=>e.parent===Lt))return;const a=Lt;let i=Infinity,n=Infinity,o=-Infinity,s=-Infinity;for(const e of a.children){if(e.count===0)continue;const{width:a,height:r}=nodeMetrics(e,t),[l,c]=screen(e.x,e.y);i=Math.min(i,l-a/2);o=Math.max(o,l+a/2);n=Math.min(n,c-r/2);s=Math.max(s,c+r/2)}if(!Number.isFinite(i))return;me.font="650 14px "+oa;me.textAlign="left";const r=truncate(ne(a.title),Math.min(246,it-45));const l=Math.max(o-i+28,me.measureText(r).width+30);const c=s-n+52;me.fillStyle=zt.fields[a.d];me.strokeStyle=zt[a.d];me.lineWidth=1;me.beginPath();me.roundRect(i-14,n-38,l,c,11);me.globalAlpha=.38;me.fill();me.globalAlpha=.62;me.stroke();me.globalAlpha=1;me.fillStyle=zt[a.d];me.fillText(r,i,n-16)}function drawMini(view, moving){if(view?.space){drawMiniUniverse(view, moving);return}miniUniverse=undefined;const e=fe.width/ot,t=fe.height/ot,[a,i,n,o]=wt?$t.bounds:H;if(Rt){const s=Math.min((e-14)/(n-a),(t-14)/(o-i)),r=(e-(a+n)*s)/2,l=(t-(i+o)*s)/2;dt={k:s,dx:r,dy:l};ia.width=fe.width;ia.height=fe.height;const c=ia.getContext("2d");c.setTransform(ot,0,0,ot,0,0);for(const e of wt?X:T(3)){const{x:t,y:a}=wt?$t.points.get(e):e;const i=wt?J(e,Vt,Bt):filterNode(e);c.fillStyle=zt[e.d];c.globalAlpha=i?.8:.12;c.fillRect(t*s+r-1,a*s+l-1,2,2)}Rt=false}const{k:s,dx:r,dy:l}=dt;he.setTransform(1,0,0,1,0,0);he.clearRect(0,0,fe.width,fe.height);he.drawImage(ia,0,0);he.setTransform(ot,0,0,ot,0,0);
const[c,p]=world(0,0);const[d,u]=world(it,nt);if(c<=a&&p<=i&&d>=n&&u>=o)return;const m=clamp(c*s+r,3,e-3),f=clamp(p*s+l,3,t-3);const h=clamp(d*s+r,3,e-3),y=clamp(u*s+l,3,t-3);if(h<=m||y<=f)return;he.strokeStyle=zt.brand;he.strokeRect(m,f,h-m,y-f)}function hitMarker(e,t,touchRadius=0){if(!wt)return ct.findLast(a=>e>=a.x&&e<=a.x+a.w&&t>=a.y&&t<=a.y+a.h);if(space.pose.spread>0){const front=ct.findLast(mark=>(e-mark.cx)**2+(t-mark.cy)**2<=mark.r**2);if(front)return front}let a,i=Infinity;for(const n of ct){const o=n.w/2;const s=(e-n.x-o)**2+(t-n.y-n.h/2)**2;if(s<=Math.max(o,touchRadius)**2&&s<i){a=n;i=s}}return a}const hit=(e,t,touchRadius)=>hitMarker(e,t,touchRadius)?.n;function cancelHoverTimer(){clearTimeout(Yt);Yt=0;Kt=null}function clearHover(){if(Gt===lt&&lt!==Ut)Gt=null;cancelHoverTimer();lt=null;Xt=null;je.hidden=true;de.style.cursor=""}function topicHover(e,t){if(e===lt){cancelHoverTimer();return}if(!lt){lt=e;Xt=t;request();return}if(Yt&&Kt===e)return;cancelHoverTimer();Kt=e;Yt=setTimeout(()=>{if(Gt===lt&&lt!==Ut)Gt=null;lt=e;Xt=e?t:null;cancelHoverTimer();request()},e?70:170)}function hoverAt({x:e,y:t}){if(wt&&Oe.open)return;const i=hitMarker(e,t),n=i?.n||null;if(wt){de.style.cursor=n?"pointer":"";if(!Ut)topicHover(n,{x:e,y:t});return}if(n!==lt)request();if(!n){clearHover();return}if(n!==lt||je.hidden){je.dataset.d=n.d;Pe.textContent=n.title;Ce.textContent=n.depth===3?n.parent.title:n.article?a[n.d].title:n.count?n.count+" матеріалів":"Заплановано"}lt=n;je.hidden=false;de.style.cursor="pointer";const o=je.offsetWidth,s=je.offsetHeight;je.style.left=clamp(e+14,8,Math.max(8,it-o-8))+"px";je.style.top=clamp(t+13,8,Math.max(8,nt-s-8))+"px"}const local=(e,t=de)=>{const a=t.getBoundingClientRect();return{x:e.clientX-a.left,y:e.clientY-a.top}};const da=new Map;function buildTree(){function nodeMarkup(e){const t='<button type="button" class="tree-node" data-map-id="'+oe(e.id)+'">'+oe(e.title)+"</button>";if(!e.children.length)return'<li data-node="'+oe(e.id)+'">'+t+(e.count===0?"<small>Заплановано</small>":"")+"</li>";return'<li data-node="'+oe(e.id)+'" data-d="'+e.d+'"><details><summary><span>'+oe(e.title)+"</span> <small>"+e.count+'</small></summary><ul><li class="tree-locate"><button data-map-id="'+oe(e.id)+'" type="button">Показати гілку на карті</button></li>'+e.children.map(nodeMarkup).join("")+"</ul></details></li>"}We.innerHTML='<ul class="tree-roots">'+C.map(nodeMarkup).join("")+"</ul>";for(const e of We.querySelectorAll("[data-node]"))da.set(e.dataset.node,e)}let ua;function revealInTree(e){if(!da.size)return;ua?.removeAttribute("aria-current");ua=da.get(e.id)?.querySelector("button");ua?.setAttribute("aria-current","true");for(let t=e;t;t=t.parent){const e=da.get(t.id)?.querySelector(":scope > details");if(e)e.open=true}}function showTree(e,t=false){if(e&&!da.size)buildTree();Ve.hidden=!e;Be.setAttribute("aria-expanded",String(e));if(e){if(rt)revealInTree(rt);d("[data-action=map-tree-close]",Ve).focus({preventScroll:true})}else if(t)Be.focus({preventScroll:true});if(pt.length&&S(kt.z)<3)fitTrail()}function closePanel(){ye.hidden=true;rt=null;vt=null;request();if(gt?.isConnected)gt.focus();gt=null}function activate(e,t=false){je.hidden=true;if(wt&&e.depth===3){showTopicConnections(e,{focus:t});return}if(e.article){ut=null;ht=false;clearHover();He.close();rt=e;Ot=e.parent;Lt=e.parent;gt=de;showPanel(e);const[a,i]=screen(e.x,e.y);ye.toggleAttribute("data-on-left",a>it*.57);ye.toggleAttribute("data-on-top",i>nt*.58);revealInTree(e);request();if(t)d("h2",ye)?.focus({preventScroll:true});return}jump(e.id)}function showPanel(e){ye.hidden=false;ye.toggleAttribute("data-article",Boolean(e.article));ye.removeAttribute("data-on-left");ye.removeAttribute("data-on-top");const i='<div class="close-panel">'+f("close","Закрити панель","map-close")+"</div>";if(!e.article){const t=e.depth===2?e:e.depth===3?e.parent:null;const n="#/discipline/"+e.d+(t?"?section="+encodeURIComponent(t.title)+(e.depth===3?"&topic="+encodeURIComponent(e.title):""):"");ye.innerHTML=i+'<span class="tag" data-d="'+e.d+'">'+a[e.d].title+"</span><h2>"+oe(e.title)+"</h2>"+(e.count===0?"<p>Напрям заплановано. Статті ще готуються.</p>":"<ul>"+z(e).map(e=>'<li><button type="button" class="text-link" data-map-id="'+oe(e.id)+'">'+oe(e.title)+"</button>"+(!e.count&&!e.article?" · заплановано":"")+"</li>").join("")+"</ul>")+'<div class="actions"><a class="btn small" href="'+n+'">'+(e.depth===1?"Сторінка дисципліни":e.depth===2?"Відкрити розділ":"Відкрити напрям")+"</a></div>";return}const r=e.article,l=c().bookmarks.includes(r.id);const p=r.background.map(e=>"<li>"+oe(e)+"</li>").join("")+r.prerequisites.map(e=>'<li><a href="'+g(e)+'">'+oe(t[e].title)+"</a></li>").join("");ye.innerHTML='<header class="map-article-heading">'+i+'<span class="tag" data-d="'+e.d+'">'+a[e.d].title+" · "+oe(r.category)+'</span><h2 tabindex="-1">'+oe(r.title)+'</h2><p class="meta">'+oe(n[r.level])+" · "+r.estimatedReadingTime+" хв</p></header>"+'<div class="actions map-article-actions"><a class="btn primary" href="'+g(r.id)+'">Читати статтю'+m("arrow")+"</a>"+f("bookmark",l?"Вилучити закладку":"Зберегти статтю","bookmark",'data-id="'+r.id+'" aria-pressed="'+l+'"')+(Ft?'<button class="btn small" type="button" data-map="guide-back">До маршруту</button>':"")+"</div><p>"+oe(r.summary)+"</p>"+'<div class="map-panel-reading"><span>Статус читання</span>'+ee(r,true)+"</div>"+(r.formulas[0]?"<details><summary>Формула</summary>"+h(r.formulas[0].tex,true)+"</details>":"")+(p?"<details><summary>Попередні знання</summary><ul>"+p+"</ul></details>":"")+"<details><summary>Пов’язані поняття</summary><ul>"+o(r.id).map(e=>'<li><button type="button" class="text-link" data-map-id="'+e.id+'">'+oe(t[e.id].title)+"</button><br>"+s[e.type].label+"</li>").join("")+"</ul></details>";y(ye)}function openRoute(e="",a=""){Ft=null;He.close();ye.removeAttribute("data-article");ye.hidden=false;ye.innerHTML='<div class="close-panel">'+f("close","Закрити панель","map-close")+'</div><h2>Маршрут між поняттями</h2><form id="path-form"><label>Початок<select name="from" required><option value="">Виберіть статтю</option>'+re+'</select></label><label>Кінець<select name="to" required><option value="">Виберіть статтю</option>'+re+'</select></label><button class="btn small primary" type="submit">Знайти маршрут</button></form><div id="path-result" role="status"></div>';const i=d("#path-form",ye);i.elements.from.value=e;i.elements.to.value=a;i.onsubmit=e=>{e.preventDefault();setTrail(r(i.elements.from.value,i.elements.to.value));request();const a=d("#path-result",ye);if(!pt.length){a.textContent="Між цими поняттями шлях не знайдено.";return}switchToDetails();Vt=W;Ne.value="";Rt=true;Lt=null;a.innerHTML="<ol>"+pt.map(e=>'<li><button type="button" class="text-link" data-map-id="'+e+'">'+oe(t[e].title)+"</button></li>").join("")+"</ol>";fitTrail()};if(e&&a)i.requestSubmit()}function fitTrail(){const e=pt.map(e=>b.get(e)),t=e.map(e=>e.x),a=e.map(e=>e.y);const i=Math.min(...t),n=Math.max(...t),o=Math.min(...a),s=Math.max(...a);const r=Ve.hidden||it<900?26:318,l=it>780?351:26;const c=it<600?125:86,p=it<600?Math.min(nt*.55,nt-225):72;const d=clamp(Math.min((it-r-l)/Math.max(220,n-i),(nt-c-p)/Math.max(160,s-o)),.12,2.7);moveTo({x:(i+n)/2+(l-r)/(2*d),y:(o+s)/2+(p-c)/(2*d),z:d})}function openStudyPath(e){switchToDetails();Vt=W;Ne.value="";Rt=true;Lt=null;Ft=e;setTrail(e.ids);fitTrail();ye.hidden=false;ye.removeAttribute("data-article");ye.innerHTML='<div class="close-panel">'+f("close","Закрити панель","map-close")+"</div><h2>"+oe(e.title)+"</h2><p>"+oe(e.description)+'</p><ol class="path-map-list">'+e.ids.map((a,i)=>'<li data-d="'+t[a].discipline+'"><button type="button" class="text-link" data-map-id="'+a+'">'+oe(t[a].title)+"</button><p>"+oe(e.notes[i])+"</p></li>").join("")+'</ol><a class="btn small" href="#/routes?path='+e.id+'">Усі кроки маршруту</a>'}const legend=()=>{He.close();ye.hidden=false;ye.removeAttribute("data-article");ye.innerHTML='<div class="close-panel">'+f("close","Закрити панель","map-close")+"</div><h2>Зв’язки та керування</h2><ul>"+Object.entries(s).map(([e,t])=>'<li><svg class="map-key" viewBox="0 0 26 6" style="border:0" aria-hidden="true"><path d="M0 3h26" stroke="var(--brand)" stroke-width="2" stroke-dasharray="'+k(e).join(" ")+'"/></svg>'+t.label+"</li>").join("")+'</ul><p>Наведіть вказівник на тему, щоб побачити її зв’язки. Коліщатко, щипок або кнопки змінюють масштаб. Перетягуйте полотно чи рухайтеся стрілками. Натисніть Enter, щоб вибрати вузол у центрі.</p><div class="actions"><a class="btn small" href="#/map">До дерева знань</a></div>'};function context(e,t){He.close();vt=e;ye.hidden=false;ye.removeAttribute("data-article");gt=t;ye.innerHTML='<div class="close-panel">'+f("close","Закрити меню вузла","map-close")+"</div><h2>"+oe(e.title)+'</h2><div class="actions"><button class="btn small" data-map="center-node">Центрувати</button><button class="btn small" data-map="copy-node">Копіювати посилання</button>'+(e.article?'<a class="btn small primary" href="'+g(e.id)+'">Читати</a>':"")+"</div>";d('[data-map="center-node"]',ye).focus()}on(le,"click",e=>{const t=e.target.closest("button");if(!t)return;if(t.hasAttribute("data-map-scope")){applyMapScope(F(Vt,t.dataset.mapScope));return}if(t.hasAttribute("data-map-olympiad")){applyMapScope(O(Vt,t.dataset.mapOlympiad));return}if(t===Re){Se.openBridges(Ct);return}if(t.dataset.action==="more-connections"){const e=b.get(t.closest("[data-peek-topic]").dataset.peekTopic);if(Ut!==e&&lt!==e)showTopicConnections(e);Gt=Gt===e?null:e;if(Gt)Qt={node:e};request();return}if(t.dataset.relatedTopic){const a=b.get(t.dataset.relatedTopic);if(a&&wt){Oe.open=false;showTopicConnections(a,{focus:e.detail===0,preview:e.detail!==0&&e.pointerType!=="touch"})}return}if(t.dataset.progressTopic){
  const topic=b.get(t.dataset.progressTopic);
  if(Je.matches&&finderResults.contains(t)){openFinderTopic(topic,t,false);return}
  pa.closeResults();
  openTopicProgress(topic,Me.contains(t)?t:de);
  return
}
if(t===finderBack){returnToFinder();return}if(t.hasAttribute("data-topic-relations")){Se.open(Ot,Ne.value);return}if(t.dataset.mapId){const e=b.get(t.dataset.mapId);if(e){if(Ve.contains(t)&&it<900)showTree(false);jump(e.id)}return}const a=t.dataset.map||t.dataset.action;if(Ye.contains(t))Ye.open=false;if(a==="tree")showTree(Ve.hidden,!Ve.hidden);if(a==="map-tree-close")showTree(false,true);if(a==="guide-back"&&Ft)openStudyPath(Ft);if (a === "view-flat" || a === "view-space") { void changeDimensions(a === "view-space").catch(console.error); return; }
if (a === "space-pan") {
  spacePan = !spacePan;
  clearHover();
  updateSpaceControls();
  request();
  return;
}
if (a === "zoom-system") { zoomToSystem(); return; }
if (a === "space-motion") {
  orbitsPaused = !orbitsPaused;
  lastOrbit = undefined;
  updateSpaceControls();
  request();
  return;
}
if(a==="map-out")zoomOut();if(a==="map-in")zoomIn();if(a==="topic-detail"){jump(Ot.id,undefined,{showArticles:true,showPanel:false});requestAnimationFrame(()=>de.focus({preventScroll:true}))}if(a==="topic-back"){if(Nt){switchToTopics();selectTopic(Ot)}else locateTopic(Ot);history.replaceState(history.state,"",mapRoute())}if(a==="map-reset")centerTopicView();if(a==="map-close")closePanel();if(a==="map-find")u(e=>jump(e));if(a==="map-legend"){gt=t;legend();d(".close-panel button",ye).focus()}if(a==="path"){gt=t;openRoute(rt?.article?rt.id:"");d("select",ye).focus()}if(a==="center-node"&&vt)jump(vt.id);if(a==="copy-node"&&vt){const e=new URL(location.href);e.hash="/map?focus="+encodeURIComponent(vt.id);v(e.href)}});on(Ne,"change",request);on(document,"readingchange",()=>{progressVersion++;if(Bt)Rt=true;request()});function wheel(e){e.preventDefault();const t=local(e),a=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?nt:1);zoom(Math.exp(clamp(-a*.002,-.45,.45)),t.x,t.y)}for(const e of[de,Ie,Ee])on(e,"wheel",wheel,{passive:false});function startPointer(e){if(e.button!==0||e.target.closest("button"))return;const t=local(e);const a=e.target.closest("[data-peek-topic]");if(!la.size){
  orbitDrag=wt&&space.enabled&&!spacePan&&!e.shiftKey;
  space.freeze(performance.now());
  const hoveredPlanet = wt && space.pose.spread > .7 && lt && ct.find(mark => mark.n === lt);
  const insidePlanet = hoveredPlanet && Math.hypot(t.x - hoveredPlanet.cx, t.y - hoveredPlanet.cy) <= hoveredPlanet.inspect;
  bt = a ? b.get(a.dataset.peekTopic) : insidePlanet ? hoveredPlanet.n : hit(t.x, t.y, e.pointerType === "touch" ? 14 : 0);
}else orbitDrag=false;if(!wt||la.size)clearHover();de.setAttribute("data-pointer","");de.focus({preventScroll:true});de.setPointerCapture(e.pointerId);la.set(e.pointerId,t);if(la.size===1){mt=false;Et=false;ft={x:0,y:0};yt=0;if(e.pointerType==="touch")driftAtmosphere(t)}else{mt=true;driftAtmosphere()}ut=null;ht=false;de.classList.add("dragging");request()}on(de,"pointerdown",startPointer);on(Ie,"pointerdown",startPointer);on(de,"blur",()=>de.removeAttribute("data-pointer"));on(de,"pointermove",e=>{const t=local(e);if(!la.has(e.pointerId)){if(!la.size&&e.pointerType!=="touch")hoverAt(t);return}const a=la.get(e.pointerId);if(la.size===2){const i=[...la.entries()].find(([t])=>t!==e.pointerId)[1];const n=Math.hypot(a.x-i.x,a.y-i.y),o=Math.hypot(t.x-i.x,t.y-i.y);const s={x:(a.x+i.x)/2,y:(a.y+i.y)/2};const r={x:(t.x+i.x)/2,y:(t.y+i.y)/2};panBy(r.x-s.x,r.y-s.y);if(n>5)zoom(o/n,r.x,r.y);Et=false}else if(la.size===1){const e=t.x-a.x,i=t.y-a.y;if(!mt&&Math.hypot(e,i)<4)return;if(!mt)clearHover();if(wt&&(e||i))Zt=false;mt=true;if(orbitDrag)orbitBetween(a,t,performance.now());else panBy(e,i);ft.x=ft.x*.55+e*.45;ft.y=ft.y*.55+i*.45;Et=true;yt=performance.now()}la.set(e.pointerId,t);request()});function release(e){if(!la.delete(e.pointerId)||la.size)return;if(e.pointerType==="touch"||e.type==="pointercancel")driftAtmosphere();de.classList.remove("dragging");const t=bt;bt=null;if(e.type==="pointerup"&&!mt){if(t&&wt)showTopicConnections(t,{origin:local(e),preview:e.pointerType!=="touch"});else if(t)activate(t);else if(wt&&(rt||Oe.open)){Oe.open=false;clearHover();clearTopic()}}if(e.type==="pointerup"&&mt&&Et&&!Qe.matches&&performance.now()-yt<90&&Math.hypot(ft.x,ft.y)>1){
  if (orbitDrag) {
    const from = local(e);
    const to = { x: from.x + clamp(ft.x * 3.2, -38, 38), y: from.y + clamp(ft.y * 3.2, -38, 38) };
    orbitBetween(from, to, performance.now(), 260);
  } else ht = true;
}
orbitDrag=false;storeCamera();request()}on(de,"pointerup",release);on(de,"pointercancel",release);on(de,"lostpointercapture",release);on(be,"pointermove",e=>{if(la.size<2&&(e.pointerType!=="touch"||la.has(e.pointerId)))driftAtmosphere(local(e,be))});on(be,"pointerleave",()=>{driftAtmosphere();if(wt&&lt){clearHover();request()}});on(window,"blur",()=>{driftAtmosphere();if(wt&&lt){clearHover();request()}});on(Qe,"change",()=>{if(Qe.matches){driftAtmosphere();Qt=null;ht=false;if(ut){kt=ut.to;ut=null;storeCamera()}}request()});const inTopicOverlay=e=>Ie.contains(e)||Ee.contains(e)||Oe.contains(e);on(de,"pointerleave",e=>{if(Oe.open||inTopicOverlay(e.relatedTarget))cancelHoverTimer();else{clearHover();request()}});on(Ie,"pointerout",e=>{const t=e.target.closest("[data-peek-topic]");if(!t||t.contains(e.relatedTarget)||la.size)return;if(inTopicOverlay(e.relatedTarget))cancelHoverTimer();else if(e.relatedTarget===de)hoverAt(local(e));else{clearHover();request()}});on(Ee,"pointerover",cancelHoverTimer);on(Ee,"focusin",cancelHoverTimer);on(Ee,"pointerleave",e=>{if(inTopicOverlay(e.relatedTarget))return;if(e.relatedTarget===de)hoverAt(local(e));else{clearHover();request()}});on(Oe,"pointerenter",cancelHoverTimer);on(Oe,"focusin",cancelHoverTimer);on(Oe,"pointerleave",e=>{if(Oe.open||inTopicOverlay(e.relatedTarget))return;if(e.relatedTarget===de)hoverAt(local(e));else{clearHover();request()}});on(de,"contextmenu",e=>{const t=local(e),a=hit(t.x,t.y);if(a){e.preventDefault();context(a,de)}});on(de,"keydown",e=>{de.removeAttribute("data-pointer");const t={ArrowLeft:[-60,0],ArrowRight:[60,0],ArrowUp:[0,-60],ArrowDown:[0,60]};if(t[e.key]){e.preventDefault();ut=null;ht=false;clearHover();if(wt)Zt=false;const [dx,dy]=t[e.key];
if(wt&&space.enabled&&!spacePan&&!e.shiftKey)space.rotate(dx*.57,dy*.57,performance.now(),Qe.matches,230);
else panBy(-dx,-dy);
storeCamera();request()}if(e.key==="+"||e.key==="="){e.preventDefault();zoomIn()}if(e.key==="-"){e.preventDefault();zoomOut()}if(e.key==="Home"){e.preventDefault();centerTopicView()}if(e.key==="Enter"||e.key==="ContextMenu"||e.shiftKey&&e.key==="F10"){e.preventDefault();const t=ct.slice().sort((e,t)=>Math.hypot(e.x+e.w/2-it/2,e.y+e.h/2-nt/2)-Math.hypot(t.x+t.w/2-it/2,t.y+t.h/2-nt/2))[0]?.n;if(t&&e.key==="Enter")activate(t,true);else if(t)context(t,de)}});on(document,"keydown",e=>{if(e.defaultPrevented||e.key!=="Escape"||document.querySelector("dialog[open]"))return;if(!xe.hidden&&(xe.contains(document.activeElement)||document.activeElement===Ke||document.activeElement===Xe||document.activeElement===browseTopicsButton)){e.preventDefault();showFilters(false,true);return}if(Oe.open){Oe.open=false;d("summary",Oe).focus({preventScroll:true});return}if(lt){clearHover();request()}if(He.close(true))return;if(!Ve.hidden&&Ve.contains(document.activeElement))showTree(false,true);else if(!ye.hidden)closePanel();else if(!Ve.hidden)showTree(false,true);else if(rt){clearTopic();de.focus({preventScroll:true})}});on(window,"pagehide",()=>p(e=>e.camera=cameraState()));on(fe,"keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();centerTopicView()}});on(fe,"click",e=>{if(!dt)return;const t=local(e,fe);moveTo({x:(t.x-dt.dx)/dt.k,y:(t.y-dt.dy)/dt.k,z:kt.z})});showFilters(!Je.matches&&c().prefs.mapFilters==="open");const ma=new ResizeObserver(resize);ma.observe(be);ma.observe(fe);resize();const refreshFonts=()=>{ra++;na.clear();prepareTopicLayout();request()};on(document,"interfacechange",()=>{sa=makeSegmenter();ra++;na.clear();request()});if(document.fonts){on(document.fonts,"loadingdone",refreshFonts);document.fonts.ready.then(()=>{if(!$e.signal.aborted)refreshFonts()})}const fa=new MutationObserver(()=>{if(!isLightTheme())driftAtmosphere();request()});fa.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});const ha=i.get("from"),ya=i.get("to");if(xt){if(xt.depth===3)locateTopic(xt);else if(Mt){rt=xt;showPanel(xt);if(xt.article)Ot=xt.parent}else jump(xt.id)}if(ha&&ya&&t[ha]&&t[ya])openRoute(ha,ya);const ga=l.find(e=>e.id===i.get("path"));if(ga)openStudyPath(ga);history.replaceState({...history.state,fractalMapVisited:P},"");if(st)cancelAnimationFrame(st);draw(performance.now());return()=>{$e.abort();ma.disconnect();fa.disconnect();Te.dispose();pa.dispose();He.dispose();cancelAnimationFrame(st);clearTimeout(orbitTimer);clearTimeout(Ht);cancelHoverTimer();p(e=>e.camera=cameraState())}}
export { warmTopicPlane } from "./map-topic-plane.js";
