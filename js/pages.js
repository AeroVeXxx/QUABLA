import {articles,areas,byId,byDiscipline,disciplines,levels,glossary,routes,studyPaths,formulas,stats} from './data.js';
import {getState,canPersist,update} from './state.js';
import {find,fullSearch,normalize} from './search.js';
import {$,escape,icon,iconButton,articleLink,math,toast,slug,prose} from './ui.js';
import {heading,footer,tile,navlink,studyCard,studyFields} from './home.js';
import {formulaBody} from './reader.js';
import {labForPath,labLink} from './lab-links.js';
import {readingFilters,markReadingFilter,trackedArticle} from './reading-status.js';
import {getInterfaceLanguage,translateText} from './interface-language.js';
const e=escape;
const directions=disciplines.map(d=>'<option value="'+d.id+'">'+d.title+'</option>').join('');
const levelOpts=levels.slice(1).map((label,i)=>'<option value="'+(i+1)+'">'+label+'</option>').join('');
const empty=message=>'<div class="empty">'+e(message)+'</div>';
export const notFound=()=>'<div class="page">'+heading('Сторінку не знайдено','Можливо, адресу введено з помилкою або матеріал ще не опубліковано.')+'<a class="btn primary" href="#/map">До дерева знань</a>'+footer()+'</div>';
export function catalog(root,discipline,parameters,{embedded=false}={}){
  const d=byDiscipline[discipline], area=areas.find(a=>a.discipline===discipline&&a.title===parameters.get('section'));
  if(d&&parameters.has('section')&&!area){root.innerHTML=notFound();return;}
  const topic=parameters.get('topic'), selectedTopic=area?.topicGroups.find(group=>group.title===topic);
  const disciplineUrl='#/discipline/'+discipline;
  const sectionUrl=area?disciplineUrl+'?section='+encodeURIComponent(area.title):'';
  const title=selectedTopic?.title||area?.title||d?.title||'Каталог статей';
  const crumbs=area?[[disciplineUrl,d.title],...(selectedTopic?[[sectionUrl,area.title]]:[]),['',title]]:[['',title]];
  const description=area?area.articles.length?'':'У цьому розділі заплановано матеріали. Пов’язані статті вже доступні на сторінці дисципліни.':d?.description||'';
  let categories='';
  if(d&&!area)categories='<div class="category-list" aria-label="Наукові розділи">'+areas.filter(a=>a.discipline===discipline).map(a=>'<a href="#/discipline/'+discipline+'?section='+encodeURIComponent(a.title)+'" class="btn small">'+e(a.title)+' <span class="meta quiet">'+(a.articles.length||'Заплановано')+'</span></a>').join('')+'</div>';
  if(area?.articles.length)categories='<div class="category-list" aria-label="Наукові напрями">'+area.topicGroups.map(group=>'<a href="'+sectionUrl+'&topic='+encodeURIComponent(group.title)+'" class="btn small"'+(topic===group.title?' aria-current="page"':'')+'>'+e(group.title)+'</a>').join('')+(parameters.has('topic')?'<a class="btn small" href="'+sectionUrl+'">Усі напрями</a>':'')+'</div>';
  if(area?.planned.length)categories+='<details class="planned-topics"'+(!area.articles.length?' open':'')+'><summary>Заплановані теми · '+area.planned.length+'</summary><ul>'+area.planned.map(topic=>'<li>'+e(topic)+'</li>').join('')+'</ul></details>';
  const filters=area&&!area.articles.length?'<a class="btn" href="#/discipline/'+discipline+'">До матеріалів дисципліни</a>':
    '<div class="filters"><input id="catalog-query" type="search" aria-label="Пошук у каталозі" placeholder="Пошук у каталозі…">'+
    (d?'':'<select id="disc-filter" aria-label="Дисципліна"><option value="">Усі дисципліни</option>'+directions+'</select>')+
    '<select id="level-filter" aria-label="Рівень"><option value="">Усі рівні</option>'+levelOpts+'</select><select id="order-filter" aria-label="Сортування"><option value="">Тематичний порядок</option><option value="name">За назвою</option><option value="reading">За часом читання</option></select></div><p id="catalog-count" class="results-meta" role="status"></p><div id="catalog-results" class="'+(embedded?'explorer-results':'article-grid')+'"></div>';
  root.innerHTML=embedded?filters:'<div class="page">'+heading(title,description,crumbs)+categories+filters+footer()+'</div>';
  if(area&&!area.articles.length)return;
  const q=$('#catalog-query',root), disc=$('#disc-filter',root), level=$('#level-filter',root),order=$('#order-filter',root),out=$('#catalog-results',root);
  q.value=parameters.get('q')||'';
  if(disc&&byDiscipline[parameters.get('discipline')])disc.value=parameters.get('discipline');
  let time,seq=0;
  function paint(results){
    const items=results.map(r=>byId[r.id]).filter(a=>(!area||a.category===area.title)&&(!topic||a.subcategory===topic)&&(!level.value||a.level===+level.value));
    if(order.value==='name')items.sort((a,b)=>translateText(a.title).localeCompare(translateText(b.title),getInterfaceLanguage()));
    if(order.value==='reading')items.sort((a,b)=>a.estimatedReadingTime-b.estimatedReadingTime);
    $('#catalog-count',root).textContent='Результатів: '+items.length+(q.value||level.value||disc?.value?' · застосовано фільтри':'');
    out.innerHTML=items.length?(embedded?'<ul class="tracked-list">'+items.map(a=>trackedArticle(a,a.subcategory+' · '+a.estimatedReadingTime+' хв')).join('')+'</ul>':items.map(tile).join('')):empty('За цими фільтрами матеріалів немає.');
  }
  function refresh(){
    const id=++seq,query=q.value,filter=d?.id||disc?.value||'';
    paint(find(query,filter));clearTimeout(time);
    if(query.trim())time=setTimeout(async()=>{const results=await fullSearch(query,filter);if(id===seq&&out.isConnected)paint(results);},140);
  }
  q.oninput=refresh;if(disc)disc.onchange=refresh;level.onchange=refresh;order.onchange=refresh;refresh();
  document.addEventListener('interfacechange',refresh);
  return ()=>{clearTimeout(time);document.removeEventListener('interfacechange',refresh);};
}
export function atlas(root){
  root.innerHTML='<div class="page">'+heading('Атлас формул','Основні співвідношення зі статей, умови застосовності й пояснення позначень.',[['','Атлас формул']])+
    '<div class="filters"><input id="formula-query" type="search" aria-label="Пошук формул" placeholder="Назва, символ або LaTeX…"><select id="formula-disc" aria-label="Дисципліна"><option value="">Усі дисципліни</option>'+directions+'</select><select id="formula-category" aria-label="Науковий розділ"><option value="">Усі розділи</option></select><label><input id="formula-favorite" type="checkbox"> Лише збережені</label></div><p id="formula-count" class="results-meta" role="status"></p><div id="formula-results" class="formula-grid"></div>'+footer()+'</div>';
  const q=$('#formula-query'), d=$('#formula-disc'), c=$('#formula-category'),saved=$('#formula-favorite'),out=$('#formula-results');
  const cats=()=>{
    const selected=c.value;
    c.innerHTML='<option value="">Усі розділи</option>'+areas.filter(a=>a.articles.length&&(!d.value||a.discipline===d.value)).map(a=>'<option value="'+e(a.id)+'">'+e(a.title)+'</option>').join('');
    if([...c.options].some(option=>option.value===selected))c.value=selected;
  };
  const refresh=()=>{
    const text=normalize(q.value);
    const items=formulas.filter(f=>(!d.value||f.article.discipline===d.value)&&(!c.value||f.article.discipline+':'+f.article.category===c.value)&&(!saved.checked||getState().formulas.includes(f.key))&&
      (!text||normalize([f.name,f.tex,f.meaning,f.plain,f.article.title,...f.article.keywords,...f.symbols.flat()]
        .flatMap(value=>[value,translateText(value)]).join(' ')).includes(text)));
    $('#formula-count').textContent='Формул: '+items.length;
    out.innerHTML=items.map(f=>'<article class="paper-card formula-card discipline" data-d="'+f.article.discipline+'"><span class="tag"><i class="dot"></i>'+e(byDiscipline[f.article.discipline].title)+' · '+e(f.article.category)+'</span><h2>'+e(f.name)+'</h2>'+formulaBody(f,f.article)+
      '<details><summary>Умови застосовності</summary><p>'+prose(translateText(f.conditions))+'</p></details>'+
      '<details><summary>Пов’язані формули</summary>'+f.article.relatedArticles.slice(0,3).map(id=>'<div>'+navlink(articleLink(id,'formula'),byId[id].formulas[0].name)+'</div>').join('')+'</details>'+navlink(articleLink(f.article.id,f.id),f.article.title,'arrow')+'</article>').join('')||empty('Формул за цими умовами немає.');
    math(out);
  };
  q.oninput=refresh;d.onchange=()=>{cats();refresh();};c.onchange=refresh;saved.onchange=refresh;
  const changes=()=>{if(saved.checked)refresh();};document.addEventListener('formulachange',changes);
  document.addEventListener('interfacechange',refresh);
  cats();refresh();return()=>{
    document.removeEventListener('formulachange',changes);
    document.removeEventListener('interfacechange',refresh);
  };
}
export function lexicon(root,parameters){
  root.innerHTML='<div class="page">'+heading('Глосарій','Короткі означення з переходами до розгорнутих статей.',[['','Глосарій']])+'<div class="filters"><input id="term-query" type="search" aria-label="Пошук терміна" placeholder="Пошук терміна…"><select id="term-disc" aria-label="Дисципліна"><option value="">Усі дисципліни</option>'+directions+'</select></div><dl id="term-results" class="glossary"></dl>'+footer()+'</div>';
  const q=$('#term-query'),d=$('#term-disc'),out=$('#term-results');
  q.value=parameters.get('q')||'';
  function refresh(){
    const key=normalize(q.value);
    out.innerHTML=glossary.filter(([term,def,id])=>(!d.value||byId[id].discipline===d.value)&&
      normalize([term,def,translateText(term),translateText(def)].join(' ')).includes(key))
      .sort((a,b)=>translateText(a[0]).localeCompare(translateText(b[0]),getInterfaceLanguage()))
      .map(([term,def,id])=>'<div class="paper-card"><dt>'+e(term)+'</dt><dd>'+e(def)+'</dd><dd>'+navlink(articleLink(id,'definition'),byId[id].title,'arrow')+'</dd></div>').join('')||empty('Термінів за цими умовами немає.');
  }
  q.oninput=refresh;d.onchange=refresh;refresh();
  document.addEventListener('interfacechange',refresh);
  return ()=>document.removeEventListener('interfacechange',refresh);
}
export function readingRoutes(root,parameters){
  const path=studyPaths.find(item=>item.id===parameters.get('path'));
  if(path){
    const lab=labForPath(path.id);
    root.innerHTML='<div class="page">'+heading(path.title,path.description,[['#/routes','Маршрути читання'],['',path.title]])+
    '<div class="study-description">'+studyFields(path).map(id=>'<span class="tag" data-d="'+id+'"><i class="dot"></i>'+byDiscipline[id].title+'</span>').join('')+'</div>'+
    '<div class="actions"><a class="btn small" href="#/map?path='+path.id+'">'+icon('map')+'Відкрити маршрут на карті</a>'+(lab?'<a class="btn primary small" href="'+labLink(lab[0])+'">Відкрити модель</a>':'')+'</div>'+
    '<ol class="study-steps">'+path.ids.map((id,i)=>'<li data-d="'+byId[id].discipline+'"><span class="ordinal" aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span><div><span class="tag">'+byDiscipline[byId[id].discipline].title+'</span><h2><a href="'+articleLink(id)+'">'+e(byId[id].title)+'</a></h2><p>'+e(path.notes[i])+'</p></div></li>').join('')+'</ol>'+footer()+'</div>';
    return;
  }
  root.innerHTML='<div class="page">'+heading('Маршрути читання','Послідовності статей, що розкривають тему від ключових означень до застосувань.',[['','Маршрути читання']])+
    '<section class="home-section"><div class="section-head"><h2>Від теорії до реалізації</h2></div><div class="study-grid">'+studyPaths.map(studyCard).join('')+'</div></section>'+
    '<section class="home-section"><div class="section-head"><h2>Тематичні добірки</h2></div>'+
    '<div class="route-grid">'+routes.map(r=>'<article class="paper-card" id="'+slug(r.title)+'"><h3>'+e(r.title)+'</h3><p>'+e(r.description)+'</p><ol>'+r.ids.map(id=>'<li><a href="'+articleLink(id)+'">'+e(byId[id].title)+'</a></li>').join('')+'</ol><a class="btn small" href="'+articleLink(r.ids[0])+'">Почати читання</a></article>').join('')+'</div></section>'+footer()+'</div>';
}
const libraryTabs=[['','Закладки'],['reading','Читання'],['collections','Колекції'],['history','Історія'],['notes','Нотатки'],['formulas','Формули']];
const libpath=name=>'#/library'+(name?'/'+name:'');
export function library(root,tab=''){
  if(!libraryTabs.some(([key])=>key===tab)){root.innerHTML=notFound();return;}
  const name=libraryTabs.find(([key])=>key===tab)[1];
  root.innerHTML='<div class="page">'+heading('Моя бібліотека','Збережені матеріали, особисті нотатки й місце, де ви зупинилися.',[['','Моя бібліотека']])+
    (!canPersist()?'<p class="empty">Браузер обмежив локальне збереження. Ви можете експортувати дані поточної сесії.</p>':'')+
    '<nav aria-label="Розділи бібліотеки" class="tabs">'+libraryTabs.map(([key,label])=>'<a href="'+libpath(key)+'"'+(key===tab?' aria-current="page"':'')+'>'+label+'</a>').join('')+'</nav>'+
    '<h2 class="sr-only">'+name+'</h2>'+(tab==='collections'?'<form id="make-collection" class="collection-form"><input name="name" required maxlength="100" aria-label="Назва нової колекції" placeholder="Назва нової колекції"><button class="btn small primary">Створити колекцію</button></form>':
    '<div class="filters"><input id="library-query" type="search" aria-label="Пошук серед збереженого" placeholder="Фільтрувати матеріали…"><select id="library-disc" aria-label="Дисципліна"><option value="">Усі дисципліни</option>'+directions+'</select><select id="library-sort" aria-label="Порядок сортування"><option value="recent">За останньою дією</option><option value="title">За назвою</option></select></div>')+
    (tab==='reading'?'<div id="library-reading-filter">'+readingFilters()+'</div>':'')+
    '<div id="library-results" class="stack"></div><div class="actions" style="margin-top:20px"><button type="button" class="btn small" data-action="export">Експорт JSON</button><button type="button" class="btn small" data-action="import">Імпорт резервної копії</button></div>'+footer()+'</div>';
  const out=$('#library-results'),q=$('#library-query'),disc=$('#library-disc'),sort=$('#library-sort');
  const readingFilter=$('#library-reading-filter');
  let selectedStatus='';
  const refresh=()=>{
    const state=getState(), search=normalize(q?.value||''),d=disc?.value||'';
    const locale=getInterfaceLanguage();
    function filtered(ids){
      const filtered=ids.filter(id=>(!d||byId[id].discipline===d)&&(!search||
        normalize(byId[id].title+' '+translateText(byId[id].title)+' '+(state.notes[id]||'')).includes(search)));
      if(sort?.value==='title')filtered.sort((a,b)=>translateText(byId[a].title).localeCompare(translateText(byId[b].title),locale));
      return filtered;
    }
    if(tab==='collections'){
      out.innerHTML=state.collections.map(c=>'<article class="paper-card"><h3 data-original-language>'+e(c.name)+'</h3><p>'+c.articles.length+' матеріалів</p>'+
        '<form class="collection-form" data-collection-name="'+e(c.id)+'"><input name="name" required maxlength="100" aria-label="Назва колекції '+e(c.name)+'" value="'+e(c.name)+'"><button class="btn small" type="submit">Перейменувати</button><button class="btn small" type="button" data-collection-delete="'+e(c.id)+'">Видалити колекцію</button></form>'+
        (c.articles.map(id=>'<div class="list-row">'+navlink(articleLink(id),byId[id].title)+iconButton('close','Вилучити статтю з колекції','collection-remove','data-collection="'+e(c.id)+'" data-id="'+id+'"')+'</div>').join('')||'<p>Додавайте матеріали з панелі нотаток у статті.</p>')+'</article>').join('')||empty('Створіть першу колекцію, щоб упорядкувати матеріали за темами.');
      return;
    }
    if(tab==='formulas'){
      const records=state.formulas.map(id=>formulas.find(f=>f.key===id)).filter(f=>f&&(!d||f.article.discipline===d)&&
        normalize([f.name,translateText(f.name),f.tex,f.article.title,translateText(f.article.title)].join(' ')).includes(search));
      if(sort.value==='title')records.sort((a,b)=>translateText(a.name).localeCompare(translateText(b.name),locale));
      out.innerHTML=records.map(f=>'<article class="paper-card formula-card discipline" data-d="'+f.article.discipline+'"><h2>'+e(f.name)+'</h2>'+formulaBody(f,f.article)+navlink(articleLink(f.article.id,f.id),f.article.title,'arrow')+'</article>').join('')||empty('Збережених формул за цими умовами немає.');
      math(out);return;
    }
    if(tab==='reading'){
      const ids=Object.keys(state.reading).filter(id=>!selectedStatus||state.reading[id].status===selectedStatus)
        .sort((a,b)=>state.reading[b].time-state.reading[a].time);
      const items=filtered(ids);
      out.innerHTML=items.length?'<ul class="tracked-list">'+items.map(id=>trackedArticle(byId[id],byId[id].subcategory)).join('')+'</ul>':
        empty('Статей із таким статусом не знайдено. Позначте матеріал у статті або на карті.');
      return;
    }
    if(tab==='history'){
      const items=filtered(Object.keys(state.history).sort((a,b)=>state.history[b].time-state.history[a].time));
      out.innerHTML=items.map(id=>'<div class="list-row"><div>'+navlink(articleLink(id),byId[id].title)+'<p class="meta quiet">'+
        new Date(state.history[id].time).toLocaleString(locale,{dateStyle:'medium',timeStyle:'short'})+
        ' · '+translateText(state.history[id].progress+'% прочитано')+'</p></div>'+iconButton('close','Прибрати запис з історії','history-remove','data-id="'+id+'"')+'</div>').join('')||empty('Тут з’являться відкриті статті й прогрес читання.');
      return;
    }
    if(tab==='notes'){
      const items=filtered([...new Set([...Object.keys(state.notes),...Object.keys(state.highlights).filter(key=>state.highlights[key].length)])].sort((a,b)=>(state.history[b]?.time||0)-(state.history[a]?.time||0)));
      out.innerHTML=items.map(id=>'<article class="paper-card"><h3>'+e(byId[id].title)+'</h3>'+
        (state.notes[id]?'<p class="stored-note">'+e(state.notes[id])+'</p>':'')+
        (state.highlights[id]?.length?'<ul>'+state.highlights[id].map(h=>'<li data-original-language>'+e(h.quote)+'</li>').join('')+'</ul>':'')+
        '<div class="actions">'+navlink(articleLink(id),'Відкрити статтю','arrow')+(state.notes[id]?iconButton('close','Вилучити нотатку','note-remove','data-id="'+id+'"'):'')+'</div></article>').join('')||empty('Збережіть нотатку чи виділіть фрагмент під час читання статті.');
      return;
    }
    out.innerHTML=filtered(state.bookmarks).map(id=>'<div class="list-row"><div>'+navlink(articleLink(id),byId[id].title)+'<p class="meta quiet">'+e(byDiscipline[byId[id].discipline].title)+'</p></div>'+iconButton('bookmark','Вилучити закладку','bookmark','aria-pressed="true" data-id="'+id+'"')+'</div>').join('')||empty('Збережіть статтю через кнопку закладки в режимі читання або на карті.');
  };
  const controller=new AbortController(), {signal}=controller;
  if(tab!=='collections')document.addEventListener('interfacechange',refresh,{signal});
  if(q)q.oninput=refresh;if(disc)disc.onchange=refresh;if(sort)sort.onchange=refresh;
  if(readingFilter){
    readingFilter.addEventListener('click',event=>{
      const item=event.target.closest('[data-reading-filter]');
      if(!item)return;
      selectedStatus=item.dataset.readingFilter;markReadingFilter(readingFilter,selectedStatus);refresh();
    },{signal});
    document.addEventListener('readingchange',event=>{
      const focused=out.contains(document.activeElement);
      refresh();
      if(focused){
        const row=$('[data-reading-for="'+event.detail.id+'"] .reading-trigger',out);
        (row||$('[aria-pressed=true]',readingFilter)).focus({preventScroll:true});
      }
    },{signal});
  }
  $('#make-collection')?.addEventListener('submit',event=>{
    event.preventDefault();
    const input=event.target.elements.name,name=input.value.trim();
    if(!name)return;
    if(getState().collections.length>=100){toast('Досягнуто межу в 100 колекцій');return;}
    const id=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
    update(state=>state.collections.push({id,name,articles:[]}));input.value='';refresh();toast('Колекцію створено');
  },{signal});
  out.addEventListener('submit',event=>{
    const form=event.target;
    if(!form.dataset.collectionName)return;
    event.preventDefault();
    const c=getState().collections.find(c=>c.id===form.dataset.collectionName);
    const name=form.elements.name.value.trim();
    if(c&&name){update(()=>c.name=name);refresh();toast('Назву збережено');}
  },{signal});
  out.addEventListener('click',event=>{
    const button=event.target.closest('[data-collection-delete]');
    if(!button)return;
    const id=button.dataset.collectionDelete;
    update(state=>state.collections=state.collections.filter(c=>c.id!==id));
    refresh();toast('Колекцію видалено');
  },{signal});
  document.addEventListener('librarychange',refresh,{signal});
  document.addEventListener('formulachange',refresh,{signal});
  refresh();return()=>controller.abort();
}
export function settings(root){
 const p=getState().prefs;
 function range(key,label,description,min,max,step){
   return '<div class="setting-row"><div><label for="setting-'+key+'">'+label+'</label><p>'+description+'</p></div><div><input type="range" id="setting-'+key+'" data-pref="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+p[key]+'"> <output for="setting-'+key+'">'+p[key]+'</output></div></div>';
 }
 root.innerHTML='<div class="page"><div class="settings-page">'+heading('Налаштування','Тема, параметри читання та керування локальними даними.',[['','Налаштування']])+
   '<div class="setting-row"><div><label for="theme-choice">Тема</label><p>Темне, світле або системне оформлення.</p></div><select id="theme-choice" data-pref="theme">'+[['dark','Темна'],['light','Світла'],['system','За системою']].map(([v,label])=>'<option value="'+v+'"'+(p.theme===v?' selected':'')+'>'+label+'</option>').join('')+'</select></div>'+
   '<div class="setting-row"><div><label for="menu-side-choice">Сторона меню</label><p>Розташування кнопки меню та панелі навігації.</p></div><select id="menu-side-choice" data-pref="menuSide"><option value="left"'+(p.menuSide==='left'?' selected':'')+'>Ліворуч</option><option value="right"'+(p.menuSide==='right'?' selected':'')+'>Праворуч</option></select></div>'+
   range('font','Розмір тексту','Розмір основного тексту статей у пікселях.',16,30,1)+range('leading','Міжрядковий інтервал','Співвідношення висоти рядка до розміру шрифту.',1.35,2.15,.05)+range('width','Ширина колонки','Максимальна ширина основного тексту у знаках.',49,86,1)+
   '<div class="setting-row"><div><label for="setting-focus">Режим концентрації</label><p>Згортає зміст та пов’язані поняття в режимі читання.</p></div><input id="setting-focus" type="checkbox" data-pref="focus"'+(p.focus?' checked':'')+'></div>'+
   '<div class="setting-row"><div><label for="setting-compact">Компактна навігація</label><p>Показує основні розділи іконками у верхній панелі на широкому екрані.</p></div><input id="setting-compact" type="checkbox" data-pref="compact"'+(p.compact?' checked':'')+'></div>'+
   '<div class="setting-row"><div><strong>Резервна копія</strong><p>'+ (canPersist()?'Дані прив’язані до цього браузера й адреси сайту.':'Постійне сховище обмежено браузером.')+'</p></div><div class="actions"><button class="btn small" data-action="export">Експорт JSON</button><button class="btn small" data-action="import">Імпорт JSON</button></div></div>'+
   '<div class="setting-row"><div><strong>Керування картою</strong><p>Переміщення <kbd>↑ ↓ ← →</kbd> · масштаб <kbd>+</kbd> <kbd>−</kbd> · закрити панель <kbd>Esc</kbd></p></div></div></div>'+footer()+'</div>';
}
export function about(root){
 root.innerHTML='<div class="page">'+heading('Про QUABLA','Архітектура знань',[['','Про проєкт']])+
  '<div class="stack"><article class="paper-card"><h3>Досліджуйте зв’язки</h3><p>QUABLA — українська енциклопедія з математики, фізики, інформатики й програмування. Видимі зв’язки між поняттями ведуть від означень і доведень до наукових застосувань.</p></article>'+
  '<article class="paper-card"><h3>Колекція</h3><p>'+stats.articles+' статті, '+stats.sections+' наукові напрями й '+stats.connections+' зв’язків між матеріалами. Бібліографію й умови застосовності подано в самих статтях. Розділи в підготовці позначено в каталозі.</p></article>'+
  '<article class="paper-card"><h3>Особистий простір</h3><p>Закладки, нотатки, виділення, позиції читання й налаштування зберігаються у вашому браузері. Особисті дані можна перенести через резервну копію JSON.</p></article>'+
  '<article class="paper-card"><h3>Технології та шрифти</h3><p>Карту побудовано через Canvas, ілюстрації — через SVG, а формули відтворює локальна бібліотека KaTeX. Шрифти Inter і JetBrains Mono поширюються за SIL Open Font License.</p></article></div>'+footer()+'</div>';
}
