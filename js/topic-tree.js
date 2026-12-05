import {areas,articles,byDiscipline,disciplines} from './data.js';
import {catalog} from './pages.js';
import {footer} from './home.js';
import {normalize} from './search.js';
import {$,$$,articleLink,escape,icon} from './ui.js';
import {readingControls} from './reading-status.js';
import {translateText} from './interface-language.js';

const sectionUrl=area=>'#/discipline/'+area.discipline+'?section='+encodeURIComponent(area.title);
const published=areas.filter(area=>area.topicGroups.length);
const byScience=new Map(disciplines.map(d=>[d.id,published.filter(area=>area.discipline===d.id)]));
const totals={topics:published.reduce((sum,area)=>sum+area.topicGroups.length,0),articles:articles.length};
const pluralRules=new Intl.PluralRules('uk');
const plural=(n,forms)=>n+' '+forms[pluralRules.select(n)];
const counts=({topics,articles})=>plural(topics,{one:'тема',few:'теми',many:'тем',other:'тем'})+' · '+plural(articles,{one:'стаття',few:'статті',many:'статей',other:'статей'});

export function renderExplorer(root,parameters){
  const articleView=parameters.get('view')==='articles';
  const searchView=articleView&&(parameters.has('q')||parameters.has('search'));
  root.innerHTML='<div class="page knowledge-page"><header class="knowledge-header">'+
    '<div><h1>'+(searchView?'Пошук статей':'Дерево знань')+'</h1><p class="knowledge-count" aria-live="polite">'+counts(totals)+'</p></div>'+
    (searchView?'<a class="btn small" href="#/map">'+icon('map')+'До карти</a>':
      '<button type="button" class="btn small knowledge-toggle" aria-controls="knowledge-diagram"></button>')+'</header>'+
    '<div class="knowledge-body"></div>'+footer()+'</div>';
  const body=$('.knowledge-body',root);
  if(searchView){
    const cleanup=catalog(body,null,parameters,{embedded:true});
    $('#catalog-query',body)?.focus({preventScroll:true});
    return cleanup;
  }
  return renderBranches(body,parameters,$('.knowledge-count',root),$('.knowledge-toggle',root),articleView);
}

function renderBranches(root,parameters,status,toggle,showAll){
  const initial=parameters.get('discipline');
  let active=Object.hasOwn(byDiscipline,initial)?initial:'';
  let searching=false,revealMatches=true;
  const expanded=new Set([...byScience.values()].map(sections=>sections[0]?.id).filter(Boolean));
  root.innerHTML='<div class="knowledge-tools"><div class="knowledge-filters" role="group" aria-label="Фільтр дисциплін">'+
    '<button type="button" class="btn small" data-science="">Усі дисципліни</button>'+
    disciplines.map(({id,title})=>'<button type="button" class="btn small" data-science="'+id+'" data-d="'+id+'"><i aria-hidden="true"></i>'+title+'</button>').join('')+
    '</div><div class="knowledge-actions"><label class="knowledge-search">'+icon('search')+
    '<input type="search" aria-label="Пошук у дереві" placeholder="Знайти в дереві"></label>'+
    '<a class="knowledge-map-link" href="#/map">'+icon('map')+'Карта знань</a></div></div>'+
    '<div id="knowledge-diagram" class="knowledge-diagram"></div>';
  const diagram=$('.knowledge-diagram',root), search=$('.knowledge-search input',root), presets=$$('[data-science]',root);

  function transferredRow(event){
    const summary=event.target.closest('[data-branch]>summary');
    return summary&&!summary.contains(event.relatedTarget)?summary:null;
  }
  diagram.addEventListener('pointerover',event=>{
    const summary=transferredRow(event);
    if(!summary)return;
    const {left,width}=summary.getBoundingClientRect();
    if(!width)return;
    const origin=Math.max(0,Math.min(100,100*(event.clientX-left)/width));
    summary.style.setProperty('--tree-origin',origin+'%');
    if(event.pointerType!=='touch')summary.setAttribute('data-revealing','');
  });
  diagram.addEventListener('pointerout',event=>transferredRow(event)?.removeAttribute('data-revealing'));
  diagram.addEventListener('click',event=>{
    event.target.closest('[data-branch]>summary')?.parentElement.setAttribute('data-branch-motion','');
  });

  function updateToggle(){
    toggle.setAttribute('aria-expanded',String(showAll));
    toggle.innerHTML=showAll?icon('minus')+'Згорнути все':icon('plus')+'Усі статті';
  }
  function setExpanded(open){
    showAll=open;
    revealMatches=open;
    expanded.clear();
    if(open){
      for(const area of published){
        expanded.add(area.id);
        for(const topic of area.topicGroups)expanded.add(topic.id);
      }
    }
    for(const detail of $$('details[data-branch]',diagram)){
      detail.removeAttribute('data-branch-motion');
      detail.open=open;
    }
    updateToggle();
  }
  function refresh(){
    if(!searching){
      for(const node of $$('details[data-branch]',diagram)){
        if(node.open)expanded.add(node.dataset.branch);
        else expanded.delete(node.dataset.branch);
      }
    }
    const terms=normalize(search.value).split(' ').filter(Boolean);
    searching=terms.length>0;
    const openBranch=id=>expanded.has(id)||(searching&&revealMatches);
    let topics=0,articles=0;
    const lanes=disciplines.filter(d=>!active||d.id===active).map(d=>{
      const sections=byScience.get(d.id).map(area=>{
        const matches=area.topicGroups.map(topic=>{
          const items=searching?topic.articles.filter(a=>{
            const path=normalize([d.title,area.title,topic.title,a.title].flatMap(value=>[value,translateText(value)]).join(' '));
            return terms.every(term=>path.includes(term));
          }):topic.articles;
          if(!items.length)return '';
          topics++;
          articles+=items.length;
          return topicMarkup(topic,items,openBranch(topic.id));
        }).filter(Boolean);
        if(!matches.length)return '';
        return '<li><details class="knowledge-area" data-branch="'+escape(area.id)+'"'+(openBranch(area.id)?' open':'')+'>'+
          summary(area.title,matches.length,'Тем')+'<div class="knowledge-reveal"><ul class="knowledge-topics">'+matches.join('')+'</ul>'+
          '<a class="knowledge-more" href="'+sectionUrl(area)+'">Розділ у каталозі'+icon('up')+'</a></div></details></li>';
      }).filter(Boolean);
      if(!sections.length)return '';
      return '<li class="knowledge-lane" data-d="'+d.id+'"><section>'+
        '<h2 class="knowledge-science"><i aria-hidden="true"></i>'+d.title+'</h2>'+
        '<ul class="knowledge-areas">'+sections.join('')+'</ul></section></li>';
    }).filter(Boolean);
    status.textContent=counts({topics,articles});
    diagram.dataset.lanes=lanes.length;
    diagram.innerHTML=lanes.length?'<div class="knowledge-root">'+icon('tree')+'<span>Галузі знань</span></div>'+
      '<ul class="knowledge-lanes">'+lanes.join('')+'</ul>':
      '<p class="empty">За цим запитом тем і статей не знайдено.</p>';
    for(const button of presets)button.setAttribute('aria-pressed',String(button.dataset.science===active));
  }
  toggle.onclick=()=>setExpanded(!showAll);
  search.oninput=()=>{revealMatches=true;refresh();};
  for(const button of presets)button.onclick=()=>{
    active=button.dataset.science;
    history.replaceState(history.state,'','#/map?view=tree'+(active?'&discipline='+encodeURIComponent(active):''));
    refresh();
  };
  if(showAll)setExpanded(true);
  else updateToggle();
  refresh();
  const refreshSearch=()=>{if(search.value.trim())refresh();};
  document.addEventListener('interfacechange',refreshSearch);
  return ()=>document.removeEventListener('interfacechange',refreshSearch);
}

function summary(title,count,label){
  return '<summary>'+icon('chevron')+'<span>'+escape(title)+'</span><span class="knowledge-number" aria-label="'+label+': '+count+'">'+count+'</span></summary>';
}
function topicMarkup(topic,items,open){
  return '<li><details class="knowledge-topic" data-branch="'+escape(topic.id)+'"'+(open?' open':'')+'>'+
    summary(topic.title,items.length,'Статей')+'<div class="knowledge-reveal"><ul class="knowledge-leaves">'+items.map(a=>
      '<li class="knowledge-leaf"><a href="'+articleLink(a.id)+'"><span>'+escape(a.title)+'</span>'+icon('arrow')+'</a>'+readingControls(a,true)+'</li>').join('')+'</ul>'+
    '<a class="knowledge-more" href="#/map?focus='+encodeURIComponent(topic.id)+'">Тема на карті'+icon('up')+'</a></div></details></li>';
}
