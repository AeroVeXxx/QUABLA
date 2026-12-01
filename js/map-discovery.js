import {byDiscipline,byId} from './data.js';
import {inLevel} from './graph-layout.js';
import {readingLabels,readingStatus} from './state.js';
import {find,normalize} from './search.js';
import {markReadingFilter,readingFilters,trackedArticle} from './reading-status.js';
import {$,escape,icon} from './ui.js';
import {progressButton,topicInProgress} from './topic-progress.js';

const topics=inLevel(2);
const e=escape;
const topicIndex=topics.map(n=>({
  n,title:normalize(n.title),
  context:normalize([n.title,n.parent.title,byDiscipline[n.d].title].join(' ')),
  materials:n.children.map(({article:a})=>normalize([a.title,...a.keywords].join(' ')))
}));

export function discoverTopics(query,discipline=''){
  const q=normalize(query), terms=q.match(/[\p{L}\p{N}]+/gu)||[];
  return topicIndex.filter(({n})=>!discipline||n.d===discipline).map(({n,title,context,materials})=>{
    const matches=text=>terms.every(term=>text.includes(term));
    const score=title===q?5:title.startsWith(q)?4:title.includes(q)?3:matches(context)?2:
      materials.some(material=>matches(context+' '+material))?1:0;
    return {n,score};
  }).filter(({score})=>score>0).sort((a,b)=>b.score-a.score).map(({n})=>n);
}

export function mountMapDiscovery(root,results,onSelect,onFilter){
  root.innerHTML='<div class="map-finder-tools"><div class="map-finder-top" role="search" aria-label="Пошук на карті">'+
    '<label class="map-finder-input">'+icon('search')+'<input id="map-find-query" type="search" aria-label="Знайти тему або статтю" placeholder="Знайти тему або статтю"></label>'+
    '<button class="btn small" type="button" data-finder="topics">Усі теми</button>'+
    '<button class="btn small" type="button" data-finder="progress" aria-label="Теми в процесі" aria-pressed="false">У процесі</button>'+
    '<button class="btn small" type="button" data-finder="articles">'+icon('catalog')+'Статті теми</button>'+
    '<button class="btn small" type="button" data-topic-relations>'+icon('link')+'Зв’язки теми</button>'+
    '<details class="map-reading-tools"><summary>'+icon('bookmark')+'Читання</summary><div>'+readingFilters()+'</div></details>'+
    '</div></div><section class="map-finder-results" aria-label="Результати на карті" hidden>'+
    '<div class="map-finder-result-header"><p class="map-finder-count" role="status"></p><button class="btn small" type="button" data-finder="close">'+icon('close')+'Закрити</button></div>'+
    '<div class="map-finder-items"></div></section>';
  const search=$('#map-find-query',root), view=$('.map-finder-results',root);
  results.append(view);
  const out=$('.map-finder-items',view), counter=$('.map-finder-count',view);
  const readingMenu=$('.map-reading-tools',root);
  const controller=new AbortController();
  let selectedTopic,scope='',browse='',status='',inProgress=false,dismissed=false;

  function markMode(){
    $('[data-finder="articles"]',root).setAttribute('aria-pressed',String(browse==='articles'));
    $('[data-finder="progress"]',root).setAttribute('aria-pressed',String(inProgress));
    readingMenu.toggleAttribute('data-active',Boolean(status));
  }
  function reset(){
    browse='';status='';search.value='';inProgress=false;dismissed=false;
    readingMenu.open=false;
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
    const foundArticles=browse==='articles'?selectedTopic.children.map(n=>n.article):
      find(query,scope).map(({id})=>byId[id]);
    const matches=foundArticles.filter(a=>!status||readingStatus(a.id)===status);
    counter.textContent=browse==='articles'?selectedTopic.title+' · '+matches.length:
      status?readingLabels[status]+' · '+matches.length:
      querying?'Теми ('+foundTopics.length+') · Статті ('+matches.length+')':'Теми ('+foundTopics.length+')';
    out.innerHTML=(foundTopics.length?'<section class="map-finder-group">'+(querying?'<h2>Теми</h2>':'')+
      '<ul class="map-finder-topics">'+foundTopics.map(topic=>'<li data-d="'+topic.d+'"><button type="button" data-find-topic="'+e(topic.id)+'">'+
      '<span><small>'+e(byDiscipline[topic.d].title+' · '+topic.parent.title)+'</small><strong>'+e(topic.title)+'</strong></span>'+icon('arrow')+'</button>'+progressButton(topic)+'</li>').join('')+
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
    if(action==='topics'){reset();return;}
    if(action==='progress'){inProgress=!inProgress;render();return;}
    dismissed=browse==='articles'&&!dismissed;
    browse='articles';
    render();
  }
  root.onclick=clickFinder;view.onclick=clickFinder;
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
    update(topic,discipline,focus){
      const changed=selectedTopic!==topic||scope!==discipline;
      selectedTopic=topic;scope=discipline;
      if(focus)reset();
      else if(changed)render();
    },
    closeResults(){dismissed=true;browse='';render();},
    clearProgress(){inProgress=false;render();},
    dispose(){controller.abort();}
  };
}
