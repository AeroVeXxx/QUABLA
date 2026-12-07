import {areas,byDiscipline,byId,disciplines,glossary} from './data.js';
import {inLevel} from './graph-layout.js';
import {emptyMapScope,matchesMapArticle,matchesMapNode} from './map-scope.js';
import {readingLabels,readingStatus} from './state.js';
import {find,normalize} from './search.js';
import {markReadingFilter,readingFilters,readingMark,trackedArticle} from './reading-status.js';
import {$,escape,icon,iconButton} from './ui.js';
import {progressButton,topicInProgress} from './topic-progress.js';
import {getInterfaceLanguage,translateText} from './interface-language.js';

const topics=inLevel(2);
const e=escape;
const indexes=new Map();
function topicIndex(){
  const language=getInterfaceLanguage();
  if(!indexes.has(language)){
    const both=values=>normalize(values.flatMap(value=>[value,translateText(value)]).join(' '));
    indexes.set(language,topics.map(n=>({
      n,title:normalize(translateText(n.title)),
      context:both([n.title,n.parent.title,byDiscipline[n.d].title,...(n.olympiad?['Олімпіади','Олімпіадна підготовка']:[])]),
      materials:n.children.map(({article:a})=>both([a.title,...a.keywords,
        ...glossary.filter(([, ,id])=>id===a.id).flatMap(([term,definition])=>[term,definition])]))
    })));
  }
  return indexes.get(language);
}

export function discoverTopics(query,scope=emptyMapScope){
  const q=normalize(query), terms=q.match(/[\p{L}\p{N}]+/gu)||[];
  return topicIndex().filter(({n})=>matchesMapNode(n,scope)).map(({n,title,context,materials})=>{
    const matches=text=>terms.every(term=>text.includes(term));
    const score=title===q?5:title.startsWith(q)?4:title.includes(q)?3:matches(context)?2:
      materials.some(material=>matches(context+' '+material))?1:0;
    return {n,score};
  }).filter(({score})=>score>0).sort((a,b)=>b.score-a.score).map(({n})=>n);
}

const sectionGroupMarkup=disciplines.map(({id,title})=>{
  const sections=areas.filter(area=>area.discipline===id&&area.topicGroups.length);
  return '<fieldset class="map-section-group" data-d="'+id+'"><legend><i class="dot" aria-hidden="true"></i>'+e(title)+'</legend>'+
    sections.map(area=>'<label class="map-section-option"><input type="checkbox" data-map-section value="'+e(area.id)+'">'+
      '<span>'+e(area.title)+'</span><span class="map-scope-count" aria-hidden="true">'+area.topicGroups.length+'</span></label>').join('')+'</fieldset>';
}).join('');

export function mountMapDiscovery(root,results,onSelect,onFilter,onSection){
  root.innerHTML='<div class="map-finder-tools"><div class="map-finder-top" role="search" aria-label="Пошук на карті">'+
    '<label class="map-finder-input">'+icon('search')+'<input id="map-find-query" type="search" aria-label="Знайти тему або статтю" placeholder="Знайти тему або статтю"></label>'+
    '</div><button type="button" class="btn small map-sections-toggle" aria-expanded="false" aria-controls="map-sections">'+
      'Розділи<span class="map-sections-count" aria-hidden="true"></span>'+icon('chevron')+'</button>'+
    '<section class="map-sections-panel" id="map-sections" aria-labelledby="map-sections-title" hidden>'+
      '<header><h2 id="map-sections-title">Розділи наук</h2>'+
      '<button type="button" class="btn small" data-sections-clear disabled>Скинути</button>'+
      iconButton('close','Закрити розділи','close-map-sections')+'</header>'+
      '<div class="map-section-groups">'+sectionGroupMarkup+'</div></section><div class="map-finder-actions">'+
      '<button class="btn small" type="button" data-finder="topics" aria-expanded="false" aria-controls="map-finder-results">Список тем</button>'+
      '<button class="btn small" type="button" data-finder="progress" aria-label="Теми в процесі" aria-pressed="false">'+readingMark('reading')+'<span>У процесі</span></button>'+
      '<button class="btn small map-tool-icon" type="button" data-finder="articles" aria-label="Статті теми" title="Статті теми">'+icon('catalog')+'<span>Статті теми</span></button>'+
      '<button class="btn small map-tool-icon" type="button" data-topic-relations aria-label="Зв’язки теми" title="Зв’язки теми">'+icon('link')+'<span>Зв’язки теми</span></button>'+
      '<details class="map-reading-tools"><summary class="map-tool-icon" aria-label="Читання" title="Читання">'+icon('bookmark')+'<span>Читання</span></summary><div>'+readingFilters()+'</div></details>'+
    '</div></div>'+
    '<section class="map-finder-results" id="map-finder-results" aria-label="Результати на карті" hidden>'+
    '<div class="map-finder-result-header"><p class="map-finder-count" role="status"></p><button class="btn small" type="button" data-finder="close">'+icon('close')+'Закрити</button></div>'+
    '<div class="map-finder-items"></div></section>';
  const search=$('#map-find-query',root), view=$('.map-finder-results',root);
  results.append(view);
  const out=$('.map-finder-items',view), counter=$('.map-finder-count',view);
  const readingMenu=$('.map-reading-tools',root);
  const topicsButton=$('[data-finder="topics"]',root);
  const sectionsToggle=$('.map-sections-toggle',root), sectionsCount=$('.map-sections-count',sectionsToggle);
  const sectionsPanel=$('#map-sections',root), clearSections=$('[data-sections-clear]',sectionsPanel);
  const sectionGroups=sectionsPanel.querySelectorAll('.map-section-group'), sectionOptions=sectionsPanel.querySelectorAll('[data-map-section]');
  const controller=new AbortController();
  const on=(target,event,handler)=>target.addEventListener(event,handler,{signal:controller.signal});
  let selectedTopic,scope,browse='',status='',inProgress=false,dismissed=false;

  function showSections(open,restoreFocus=false){
    sectionsPanel.hidden=!open;
    sectionsToggle.setAttribute('aria-expanded',String(open));
    if(restoreFocus)sectionsToggle.focus({preventScroll:true});
  }
  on(sectionsToggle,'click',()=>showSections(sectionsPanel.hidden));
  on(sectionsPanel,'change',event=>{if(event.target.matches('[data-map-section]'))onSection(event.target.value);});
  on(clearSections,'click',()=>{
    onSection('');
    const first=$('.map-section-group:not([hidden]) input',sectionsPanel);
    (first||sectionsToggle).focus({preventScroll:true});
  });
  on($('[data-action="close-map-sections"]',sectionsPanel),'click',()=>showSections(false,true));
  on(document,'pointerdown',event=>{
    if(!sectionsPanel.hidden&&!sectionsPanel.contains(event.target)&&!sectionsToggle.contains(event.target)&&
      !event.target.closest('[data-map-scope],[data-map-olympiad]'))showSections(false);
  });
  on(document,'keydown',event=>{
    if(event.key!=='Escape'||sectionsPanel.hidden||event.defaultPrevented)return;
    event.preventDefault();showSections(false,true);
  });

  function markScope(next){
    for(const group of sectionGroups)group.hidden=next.disciplines.size>0&&!next.disciplines.has(group.dataset.d);
    for(const option of sectionOptions)option.checked=next.sections.has(option.value);
    const count=next.sections.size;
    sectionsCount.textContent=count||'';
    sectionsToggle.setAttribute('aria-label',count?'Розділи · вибрано '+count:'Розділи');
    sectionsToggle.toggleAttribute('data-active',Boolean(count));
    clearSections.disabled=!count;
  }

  function markMode(){
    $('[data-finder="articles"]',root).setAttribute('aria-pressed',String(browse==='articles'));
    $('[data-finder="progress"]',root).setAttribute('aria-pressed',String(inProgress));
    readingMenu.toggleAttribute('data-active',Boolean(status));
    topicsButton.setAttribute('aria-expanded',String(browse==='topics'&&!dismissed));
  }
  function reset(){
    browse='';status='';search.value='';inProgress=false;dismissed=false;
    readingMenu.open=false;
    showSections(false);
    markReadingFilter(root,status);
    markMode();
    view.hidden=true;onFilter(false);
  }
  function render(){
    if(!selectedTopic)return;
    const query=search.value.trim(), querying=Boolean(query);
    markMode();
    onFilter(inProgress);
    const showing=!dismissed&&(querying||browse||status);
    view.hidden=!showing;
    if(!showing)return;
    const foundTopics=status||browse==='articles'?[]:discoverTopics(query,scope).filter(topic=>!inProgress||topicInProgress(topic));
    const foundArticles=browse==='topics'&&!querying?[]:browse==='articles'?selectedTopic.children.map(n=>n.article):
      find(query).map(({id})=>byId[id]);
    const matches=foundArticles.filter(a=>matchesMapArticle(a,scope)&&(!status||readingStatus(a.id)===status));
    counter.textContent=browse==='articles'?selectedTopic.title+' · '+matches.length:
      status?readingLabels[status]+' · '+matches.length:
      querying?'Теми ('+foundTopics.length+') · Статті ('+matches.length+')':'Теми ('+foundTopics.length+')';
    out.innerHTML=(foundTopics.length?'<section class="map-finder-group">'+(querying?'<h2>Теми</h2>':'')+
      '<ul class="map-finder-topics">'+foundTopics.map(topic=>'<li data-d="'+topic.d+'"><button type="button" data-find-topic="'+e(topic.id)+'">'+
      '<span><small>'+e(byDiscipline[topic.d].title+' · '+topic.parent.title)+'</small><strong>'+e(topic.title)+'</strong></span>'+
      (topic.olympiad?'<span class="map-finder-olympiad" title="Олімпіадна підготовка">'+icon('trophy')+'</span>':icon('arrow'))+'</button>'+progressButton(topic)+'</li>').join('')+
      '</ul></section>':'')+(matches.length?'<section class="map-finder-group">'+(browse!=='articles'&&!status?'<h2>Статті</h2>':'')+
      '<ul class="tracked-list">'+matches.map(a=>trackedArticle(a,a.subcategory+' · '+byDiscipline[a.discipline].title)).join('')+'</ul></section>':'')||
      '<p class="empty">'+(status?'Статей із цим статусом не знайдено.':'За цим запитом нічого не знайдено.')+'</p>';
    if(browse==='articles'&&matches.length)out.insertAdjacentHTML('afterbegin','<div class="map-finder-detail"><button type="button" class="text-link" data-map="topic-detail">'+icon('map')+'Детальна карта статей</button></div>');
  }
  search.oninput=()=>{browse='';dismissed=false;render();};
  search.onkeydown=event=>{
    if(event.key==='Escape'&&!view.hidden){event.preventDefault();dismissed=true;render();}
    if(event.key==='Enter'&&!view.hidden){event.preventDefault();$('button[data-find-topic], .tracked-article > a',out)?.click();}
  };
  function clickFinder(event){
    const topic=event.target.closest('[data-find-topic]');
    if(topic){dismissed=true;render();onSelect(topic.dataset.findTopic);return;}
    const mark=event.target.closest('[data-reading-filter]');
    if(mark){
      status=mark.dataset.readingFilter;
      dismissed=false;
      readingMenu.open=false;
      $('summary',readingMenu).focus({preventScroll:true});
      markReadingFilter(root,status);render();return;
    }
    const action=event.target.closest('[data-finder]')?.dataset.finder;
    if(!action)return;
    if(action==='close'){dismissed=true;browse='';render();return;}
    if(action==='topics'){
      if(browse==='topics'&&!dismissed){browse='';dismissed=true;}
      else{browse='topics';status='';dismissed=false;markReadingFilter(root,status);}
      render();return;
    }
    if(action==='progress'){inProgress=!inProgress;render();return;}
    dismissed=browse==='articles'&&!dismissed;
    browse='articles';
    render();
  }
  root.onclick=clickFinder;view.onclick=clickFinder;
  document.addEventListener('interfacechange',render,{signal:controller.signal});
  document.addEventListener('readingchange',event=>{
    if(inProgress)onFilter(true);
    if(!status||view.hidden)return;
    const focused=out.contains(document.activeElement);
    render();
    if(focused){
      const trigger=$('[data-reading-for="'+event.detail.id+'"] .reading-trigger',out);
      (trigger||search).focus({preventScroll:true});
    }
  },{signal:controller.signal});
  return {
    update(topic,nextScope,focus){
      const changed=selectedTopic!==topic||scope!==nextScope;
      if(scope!==nextScope)markScope(nextScope);
      selectedTopic=topic;scope=nextScope;
      if(focus)reset();
      else if(changed)render();
    },
    closeResults(){dismissed=true;browse='';render();},
    clearProgress(){inProgress=false;render();},
    dispose(){controller.abort();}
  };
}
