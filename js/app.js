import {articles,byDiscipline,byId,disciplines,formulas,loadArticle,validateCatalog} from './data.js';
import {getState,update,toggle,exportState,importState,setPreferences,canPersist,readingLabels,readingStatus,syncReading,toggleReadingStatus} from './state.js';
import {$,$$,icon,iconButton,articleLink,copy,toast,math,refreshMathLanguage,playIcon} from './ui.js';
import {home,heading,footer,navlink} from './home.js';
import {catalog,atlas,lexicon,readingRoutes,library,settings,about,notFound} from './pages.js';
import {openNodeSearch} from './palette.js';
import {labs} from './lab-links.js';
import {refreshReadingControls} from './reading-status.js';
import {languages,setInterfaceLanguage,translateText} from './interface-language.js';
import {loadContentLocale} from './localized-content.js';

const main=$('#main'),shell=$('#shell'), topbar=$('#topbar'), side=$('#sidebar'), mobileNav=$('#mobile-nav');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
document.addEventListener('interfacechange',refreshMathLanguage);
const mobileLayout=matchMedia('(max-width: 620px)');
const iconControls='button,a[href],summary,label,[role=button]';
let renderToken=0,languageToken=0,cleanup,navReturn,current,routeTransition,routeFade,themeTransition;
const titles={home:'Огляд',map:'Дерево знань',lab:'Лабораторія',formulas:'Атлас формул',glossary:'Глосарій',routes:'Маршрути читання',library:'Моя бібліотека',settings:'Налаштування',about:'Про проєкт'};
const showsGraph=params=>!['articles','tree'].includes(params.get('view'));
const primaryLinks=[['map','Карта','map'],['atlas','Атлас','glossary'],['lab','Лабораторія','lab'],['library','Бібліотека','library']]
  .map(([id,label,glyph])=>'<a href="#/'+id+'" aria-label="'+label+'" title="'+label+'">'+icon(glyph)+'<span>'+label+'</span></a>').join('');
mobileNav.innerHTML=primaryLinks;
const navGroups=[
 ['Огляд',[['#/map','Карта знань','map'],['#/atlas','Огляд атласу','glossary'],['#/lab','Лабораторія','lab']]],
 ['Дисципліни',disciplines.map(d=>['#/discipline/'+d.id,d.title,'',d.id])],
 ['Довідники',[['#/formulas','Атлас формул','formula'],['#/glossary','Глосарій','glossary'],['#/routes','Маршрути читання','route']]],
 ['Особисте',[['#/library','Бібліотека','library'],['#/library/reading','Читання','glossary'],['#/library/history','Історія','history'],['#/library/notes','Нотатки','notes']]]
];
const languageMenu='<details class="language-menu" id="site-language"><summary class="btn small language-trigger" aria-label="Мова інтерфейсу" title="Мова інтерфейсу">'+
  icon('globe')+'<span data-language-code></span></summary><div class="language-options"><div role="group" aria-label="Мова інтерфейсу">'+
  Object.entries(languages).map(([code,label])=>'<button type="button" data-action="language" data-locale="'+code+'" lang="'+code+'" data-original-language aria-pressed="false">'+label+'<span>'+languageCode(code)+'</span></button>').join('')+
  '</div></div></details>';
function languageCode(code){return code==='uk'?'UA':code.split('-')[0].toUpperCase();}
function updateLanguageControl(){
  const language=getState().prefs.language;
  const code=$('[data-language-code]',topbar);
  if(code)code.textContent=languageCode(language);
  for(const option of $$('[data-locale]',topbar))option.setAttribute('aria-pressed',String(option.dataset.locale===language));
}
function updatePageTitle({name,id,params}=current??{}){
  if(!name)return;
  const title=name==='home'||name==='atlas'?'Атлас знань':name==='map'&&showsGraph(params)?'Карта знань':
    byId[id]?.title||byDiscipline[id]?.title||(name==='lab'?labs[id]?.title:null)||titles[name]||'Сторінку не знайдено';
  document.title=translateText(title)+' · QUABLA';
}
function readRoute() {
  const hash=location.hash.startsWith('#/')?location.hash.slice(2):location.hash.slice(1);
  const at=hash.indexOf('?');
  const path=(at>=0?hash.slice(0,at):hash).replace(/\/$/,'');
  let parts;
  try{parts=path.split('/').filter(Boolean).map(decodeURIComponent);}catch{parts=['missing'];}
  const [name='home',id='']=parts;
  const params=new URLSearchParams(at>=0?hash.slice(at+1):'');
  if(!path){
    history.replaceState(history.state,'','#/map'+(params.size?'?'+params:''));
    return {name:'map',id:'',parts:['map'],params,href:'#/map'};
  }
  if(name==='catalog'&&!id){
    params.set('view','articles');
    history.replaceState(history.state,'','#/map?'+params);
    return {name:'map',id,parts:['map'],params,href:'#/map'};
  }
  return {name,id,parts,params,href:'#/'+path};
}
function updateNavigation(route=current){
  if(!route)return;
  const paper=document.documentElement.dataset.theme==='light';
  const menuLeft=getState().prefs.menuSide==='left';
  const graphView=route.name==='map'&&showsGraph(route.params);
  topbar.toggleAttribute('data-map-route',graphView);
  const navLink=([href,label,glyph,disc])=>{
    const active=route.href===href||(route.name==='article'&&disc===byId[route.id]?.discipline)||(route.name==='lab'&&href==='#/lab');
    return '<a class="nav-link" href="'+href+'" title="'+label+'" aria-label="'+label+'"'+(disc?' data-d="'+disc+'"':'')+(active?' aria-current="page"':'')+'>'+(disc?'<i class="dot"></i>':icon(glyph))+'<span>'+label+'</span></a>';
  };
  const brand='<a class="brand" href="#/map" aria-label="QUABLA · Карта знань">'+
    '<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true" focusable="false">'+
    '<use class="brand-mark-frame" href="assets/branding/mark.svg#quabla-frame"></use>'+
    '<use href="assets/branding/mark.svg#quabla-letter"></use></svg><strong>QUABLA</strong></a>';
  side.innerHTML='<div class="sidebar-head">'+brand+iconButton('menu','Закрити меню','nav','data-menu-close')+'</div>'+
    '<button type="button" class="nav-link menu-side-switch" data-action="menu-side">'+icon('panel')+'<span>Перенести меню '+(menuLeft?'праворуч':'ліворуч')+'</span></button>'+
    '<nav aria-label="Повна навігація">'+navGroups.map(([label,items])=>'<section class="nav-group"><h2>'+label+'</h2>'+items.map(navLink).join('')+'</section>').join('')+'</nav><div class="sidebar-bottom">'+
    navLink(['#/settings','Налаштування','settings'])+navLink(['#/about','Про проєкт','info'])+'</div>';
  const open=shell.classList.contains('nav-open');
  const query=route.name==='map'&&route.params.get('view')==='articles'?route.params.get('q')||'':'';
  const themeLabel=paper?'Темна тема':'Світла тема';
  const primary=route.name==='map'?'map':route.name==='lab'?'lab':route.name==='library'?'library':
    ['home','atlas','discipline','article','formulas','glossary','routes'].includes(route.name)?'atlas':'';
  const menu='<button class="masthead-menu" type="button" data-action="nav" aria-label="Відкрити меню" aria-haspopup="dialog" aria-expanded="'+open+'" aria-controls="sidebar">'+icon('menu')+'<span>Меню</span></button>';
  const layout=(paper?'light':'dark')+(menuLeft?'-left':'-right');
  if(topbar.dataset.layout!==layout){
    topbar.dataset.layout=layout;
    topbar.innerHTML='<div class="topbar-start">'+(menuLeft?menu:'')+brand+'<nav class="primary-nav" aria-label="Головні розділи">'+
      primaryLinks+
      '</nav></div><div class="topbar-actions">'+
      '<form class="site-search" role="search" aria-label="Пошук у QUABLA"><label class="sr-only" for="site-query">Стаття, поняття або формула</label><input id="site-query" name="q" type="search" placeholder="Стаття, поняття або формула"><button type="submit" class="icon-btn" aria-label="Пошук">'+icon('search')+'</button></form>'+
      '<a class="icon-btn search-compact" href="#/map?view=articles&search=1" title="Пошук статей" aria-label="Пошук статей">'+icon('search')+'</a>'+
      languageMenu+iconButton(paper?'moon':'sun',themeLabel,'theme')+(menuLeft?'':menu)+'</div>';
    updateLanguageControl();
  }
  for(const tab of $$('.primary-nav a,.mobile-nav a',shell)){
    if(tab.hash==='#/'+primary)tab.setAttribute('aria-current','location');
    else tab.removeAttribute('aria-current');
  }
  const search=$('#site-query',topbar);
  if(document.activeElement!==search)search.value=query;
}
function setNav(open,returnFocus=false){
  if(open)navReturn=document.activeElement;
  shell.classList.toggle('nav-open',open);
  $('button[data-action=nav]',topbar)?.setAttribute('aria-expanded',String(open));
  document.body.classList.toggle('nav-visible',open);
  main.inert=open;
  topbar.inert=open;
  mobileNav.inert=open;
  if(!open&&side.contains(document.activeElement))document.activeElement.blur();
  side.inert=!open;
  side.setAttribute('aria-hidden',String(!open));
  if(open)requestAnimationFrame(()=>{if(shell.classList.contains('nav-open'))$('[data-action=nav]',side)?.focus();});
  else if(returnFocus){(navReturn?.isConnected?navReturn:$('button[data-action=nav]',topbar))?.focus();}
}
async function prepareView({name,id,params,parts}){
  const markup=html=>()=>{main.innerHTML=html();};
  if(parts.length>2||id&&!['discipline','library','article','lab'].includes(name))return markup(notFound);
  if(name==='home'||name==='atlas')return markup(home);
  if(name==='map'){
    if(showsGraph(params)){
      const {renderMap}=await import('./map.js');
      return ()=>renderMap(main,params,openNodeSearch);
    }
    const {renderExplorer}=await import('./topic-tree.js');
    return ()=>renderExplorer(main,params);
  }
  if(name==='article'&&Object.hasOwn(byId,id)){
    const compare=params.get('compare'),otherId=compare!==id&&Object.hasOwn(byId,compare)?compare:null;
    const groups=otherId?[byId[id].discipline,byId[otherId].discipline]:[byId[id].discipline];
    const [article,other,{renderReader}]=await Promise.all([
      loadArticle(id),otherId?loadArticle(otherId):null,import('./reader.js'),loadContentLocale(getState().prefs.language,groups)
    ]);
    return ()=>renderReader(main,article,other,params);
  }
  if(name==='lab'&&(!id||Object.hasOwn(labs,id))){
    const {renderLab}=await import('./labs.js');
    return ()=>renderLab(main,id);
  }
  if(name==='discipline'&&Object.hasOwn(byDiscipline,id))return ()=>catalog(main,id,params);
  if(name==='formulas')return ()=>atlas(main);
  if(name==='glossary')return ()=>lexicon(main,params);
  if(name==='routes')return ()=>readingRoutes(main,params);
  if(name==='library')return ()=>library(main,id);
  if(name==='settings')return ()=>settings(main);
  if(name==='about')return ()=>about(main);
  return markup(notFound);
}
function renderError(error){
  console.error(error);
  main.innerHTML='<div class="page">'+heading('Виникла помилка завантаження','Перевірте підключення до статичного сервера або поверніться на карту.')+'<div class="actions"><button class="btn primary" data-action="retry">Повторити</button><a class="btn" href="#/map">До карти</a></div>'+footer()+'</div>';
}
async function render({focus=false}={}){
  const token=++renderToken;
  routeTransition?.skipTransition();
  if(themeTransition){
    themeTransition.skipTransition();
    themeTransition=null;
    document.documentElement.removeAttribute('data-theme-transition');
  }
  setNav(false);
  const route=readRoute();
  if(!current)updateNavigation(route);
  let mount;
  const busy=setTimeout(()=>{if(token===renderToken)main.setAttribute('aria-busy','true');},150);
  try {
    let language;
    do{
      language=getState().prefs.language;
      await loadContentLocale(language);
    }while(language!==getState().prefs.language&&token===renderToken);
    if(token!==renderToken)return;
    setInterfaceLanguage(language);
    mount=await prepareView(route);
  } catch(error) {
    mount=()=>renderError(error);
  } finally {
    clearTimeout(busy);
  }
  if(token!==renderToken)return;
  main.removeAttribute('aria-busy');
  const animate=Boolean(current)&&!reducedMotion.matches&&!document.hidden;
  const commit=()=>{
    if(token!==renderToken)return;
    routeFade?.cancel();
    cleanup?.();cleanup=null;
    current=route;
    updateNavigation();
    updatePageTitle(route);
    if(focus)main.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
    try{
      const dispose=mount();
      if(typeof dispose==='function')cleanup=dispose;
      math(main);
    }catch(error){renderError(error);}
  };
  // Use a live fade on phones so the dock stays tappable through each transition.
  if(animate&&!mobileLayout.matches&&document.startViewTransition){
    const transition=document.startViewTransition(commit);
    routeTransition=transition;
    transition.ready.catch(()=>{});
    await transition.finished.catch(()=>{});
    if(routeTransition===transition)routeTransition=null;
  }else{
    commit();
    if(animate)routeFade=main.animate?.([{opacity:.69},{opacity:1}],{duration:220,easing:'ease-out'});
  }
}
reducedMotion.addEventListener('change',event=>{
  if(event.matches){
    routeTransition?.skipTransition();routeFade?.cancel();themeTransition?.skipTransition();
    for(const glyph of $$('[data-icon-playing]'))glyph.removeAttribute('data-icon-playing');
  }
});
function playControlIcons(control){
  if(reducedMotion.matches||!control?.isConnected||control.matches(':disabled,[aria-disabled=true]'))return;
  for(const glyph of control.querySelectorAll('svg[data-icon]:not([data-icon-playing])')){
    if(glyph.closest(iconControls)===control)playIcon(glyph);
  }
}
document.addEventListener('pointerover',event=>{
  if(event.pointerType==='touch')return;
  const control=event.target.closest(iconControls);
  if(control&&!control.contains(event.relatedTarget))playControlIcons(control);
});
document.addEventListener('focusin',event=>{
  if(event.target.matches(':focus-visible'))playControlIcons(event.target.closest(iconControls));
});
document.addEventListener('click',event=>playControlIcons(event.target.closest(iconControls)));
function finishControlIcon(event){
  if(event.animationName.startsWith('icon-motion-'))event.target.closest('svg[data-icon]')?.removeAttribute('data-icon-playing');
}
document.addEventListener('animationend',finishControlIcon);
document.addEventListener('animationcancel',finishControlIcon);
function updateToggle(action,id,active,activeLabel,inactiveLabel){
  $$('button[data-action="'+action+'"]').filter(button=>button.dataset.id===id).forEach(button=>{
    const label=active?activeLabel:inactiveLabel;
    button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-label',label);button.title=label;
  });
}
function applyPrefs(returnAction){
  setPreferences();updateNavigation();updateLanguageControl();updatePageTitle();
  if(returnAction)$('[data-action="'+returnAction+'"]',topbar)?.focus({preventScroll:true});
}
async function changeLanguage(locale,switcher){
  const token=++languageToken;
  switcher.open=false;
  $('summary',switcher).focus({preventScroll:true});
  if(getState().prefs.language===locale)return;
  try{
    await loadContentLocale(locale);
    if(token!==languageToken)return;
    update(s=>s.prefs.language=locale);
    setInterfaceLanguage(locale);
    updateLanguageControl();updatePageTitle();
    if(readRoute().name==='article')await render();
  }catch(error){
    if(token===languageToken)toast(error.message);
  }
}
function changeTheme(){
  const root=document.documentElement;
  function applyTheme(){
    update(s=>s.prefs.theme=root.dataset.theme==='dark'?'light':'dark');
    applyPrefs('theme');
    playControlIcons($('[data-action=theme]',topbar));
    const select=$('#theme-choice');
    if(select)select.value=getState().prefs.theme;
  }
  if(reducedMotion.matches||document.hidden||!document.startViewTransition||routeTransition||themeTransition){
    themeTransition?.skipTransition();
    applyTheme();
    return;
  }
  root.setAttribute('data-theme-transition','');
  const transition=document.startViewTransition(async()=>{
    applyTheme();
    // Wait for the canvas to paint the new palette before taking the new frame.
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  themeTransition=transition;
  transition.ready.catch(()=>{});
  transition.finished.catch(()=>{}).then(()=>{
    if(themeTransition!==transition)return;
    themeTransition=null;
    root.removeAttribute('data-theme-transition');
  });
}
function importDialog(){
  const initial=document.activeElement, node=document.createElement('dialog');
  node.setAttribute('aria-labelledby','import-title');
  node.innerHTML='<form class="paper-card stack"><h2 id="import-title">Імпорт резервної копії</h2><p class="muted">Дані з файлу замінять поточну бібліотеку й налаштування в цьому браузері.</p><label for="backup-input">Файл QUABLA JSON</label><input id="backup-input" name="file" type="file" accept=".json,application/json" required><div class="actions"><button class="btn primary" type="submit">Імпортувати й замінити</button><button class="btn" type="button" data-import-cancel>Скасувати</button></div><p role="status" class="muted"></p></form>';
  document.body.append(node);
  $('[data-import-cancel]',node).onclick=()=>node.close();
  node.onclose=()=>{node.remove();if(initial.isConnected)initial.focus();};
  $('form',node).onsubmit=async event=>{
    event.preventDefault();
    const file=event.target.elements.file.files[0], status=$('[role=status]',node);
    if(!file)return;
    if(file.size>4*1024*1024){status.textContent='Розмір резервної копії має бути до 4 МБ.';return;}
    try{
      const content=await file.text();if(!node.open)return;
      importState(content);node.close();applyPrefs();await render();toast(canPersist()?'Резервну копію відновлено':'Дані відновлено для поточної сесії');
    }catch(error){status.textContent=error instanceof SyntaxError?'Файл не містить коректного JSON.':error.message;}
  };
  node.showModal();
}
document.addEventListener('click',event=>{
  const switcher=$('#site-language',topbar);
  if(switcher?.open&&!switcher.contains(event.target))switcher.open=false;
  const button=event.target.closest('button[data-action]');
  if(!button)return;
  const {action,id,anchor,collection}=button.dataset;
  if(action==='nav'){const open=!shell.classList.contains('nav-open');setNav(open,!open);}
  if(action==='menu-side'){
    setNav(false);
    update(s=>s.prefs.menuSide=s.prefs.menuSide==='left'?'right':'left');
    applyPrefs('nav');
    const choice=$('#menu-side-choice');
    if(choice)choice.value=getState().prefs.menuSide;
  }
  if(action==='theme')changeTheme();
  if(action==='language'&&switcher?.contains(button)&&Object.hasOwn(languages,button.dataset.locale)){
    void changeLanguage(button.dataset.locale,switcher);
  }
  if(action==='export'){exportState();toast('Резервну копію експортовано');}
  if(action==='import')importDialog();
  if(action==='retry')render();
  if(action==='random'){
    const pool=articles.filter(a=>a.id!==current.id);
    location.hash=articleLink(pool[Math.floor(Math.random()*pool.length)].id);
  }
  if(action==='anchor'&&Object.hasOwn(byId,id))copy(new URL(articleLink(id,anchor),location.href).href);
  if(action==='reading-status'){
    const status=toggleReadingStatus(id,button.dataset.status);
    if(status===null)return;
    refreshReadingControls(id,button);
    document.dispatchEvent(new CustomEvent('readingchange',{detail:{id,status}}));
    toast(status?readingLabels[status]:'Позначку читання знято');
  }
  if(action==='latex'){const f=formulas.find(f=>f.key===id);if(f)copy(f.tex);}
  if(action==='bookmark'&&Object.hasOwn(byId,id)){
    const active=toggle('bookmarks',id);
    updateToggle(action,id,active,'Вилучити закладку','Зберегти статтю');
    document.dispatchEvent(new Event('librarychange'));toast(active?(canPersist()?'Статтю збережено':'Закладка збережена для поточної сесії'):'Закладку вилучено');
  }
  if(action==='formula-save'&&formulas.some(f=>f.key===id)){
    const active=toggle('formulas',id);
    updateToggle(action,id,active,'Вилучити формулу','Зберегти формулу');
    document.dispatchEvent(new Event('formulachange'));toast(active?'Формулу збережено':'Формулу вилучено');
  }
  if(action==='history-remove'||action==='note-remove'||action==='collection-remove'){
    if(action==='collection-remove')update(s=>{const c=s.collections.find(c=>c.id===collection);if(c)c.articles=c.articles.filter(a=>a!==id);});
    else if(Object.hasOwn(byId,id))update(s=>delete s[action==='note-remove'?'notes':'history'][id]);
    document.dispatchEvent(new Event('librarychange'));toast('Запис вилучено');
  }
});
function followMapLink(event){
  const link=event.target.closest('a');
  if(!link)return;
  if(shell.classList.contains('nav-open'))setNav(false,true);
  if(link.getAttribute('href')==='#/map'&&location.hash==='#/map'){
    event.preventDefault();render({focus:true});
  }
}
side.addEventListener('click',followMapLink);
topbar.addEventListener('click',followMapLink);
$('#skip').addEventListener('click',event=>{event.preventDefault();main.focus();});
window.addEventListener('hashchange',()=>render({focus:true}));
window.addEventListener('storage',event=>{
  for(const id of syncReading(event)){
    refreshReadingControls(id);
    document.dispatchEvent(new CustomEvent('readingchange',{detail:{id,status:readingStatus(id)}}));
  }
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!document.querySelector('dialog[open]')){
    const switcher=$('#site-language[open]',topbar);
    if(switcher){event.preventDefault();switcher.open=false;$('summary',switcher).focus({preventScroll:true});return;}
    if(shell.classList.contains('nav-open')){event.preventDefault();setNav(false,true);return;}
    const reader=$('.show-reader-notes');if(reader){reader.classList.remove('show-reader-notes');$('[data-action=reader-notes]',reader)?.focus();}
  }
  if(event.key==='Tab'&&shell.classList.contains('nav-open')&&!document.querySelector('dialog[open]')){
    const controls=$$('a, button',side), first=controls[0],last=controls.at(-1);
    if(event.shiftKey&&(document.activeElement===first||!side.contains(document.activeElement))){event.preventDefault();last.focus();}
    if(!event.shiftKey&&(document.activeElement===last||!side.contains(document.activeElement))){event.preventDefault();first.focus();}
  }
});
topbar.addEventListener('submit',event=>{
  if(!event.target.matches('.site-search'))return;
  event.preventDefault();
  const query=event.target.elements.q.value.trim();
  const next='#/map?view=articles'+(query?'&q='+encodeURIComponent(query):'&search=1');
  if(location.hash!==next)location.hash=next;
  else{
    const input=$('#catalog-query',main);
    if(!input)return;
    if(input.value!==query){
      input.value=query;
      input.dispatchEvent(new Event('input',{bubbles:true}));
    }
    input.focus();
  }
});
document.addEventListener('input',event=>{
  const input=event.target, key=input.dataset?.pref;if(!key)return;
  const value=input.type==='checkbox'?input.checked:input.type==='range'?+input.value:input.value;
  update(s=>s.prefs[key]=value);
  const out=input.nextElementSibling;if(out?.tagName==='OUTPUT')out.value=value;
  applyPrefs();
});
matchMedia('(prefers-color-scheme: light)').addEventListener('change',()=>{if(getState().prefs.theme==='system')applyPrefs();});
setPreferences();
const catalogIssues=validateCatalog();
if(catalogIssues.length)console.error('Проблеми в каталозі QUABLA',catalogIssues);
render();
