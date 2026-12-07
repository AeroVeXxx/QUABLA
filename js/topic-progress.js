import {all} from './graph-layout.js';
import {readingStatus} from './state.js';
import {readingMark,trackedArticle} from './reading-status.js';
import {$,$$,escape,icon,iconButton,playIcon} from './ui.js';

const e=escape;
const queueRank={reading:0,planned:1,'':2};

export function topicProgress(topic){
  const articles=topic.children.map(node=>node.article);
  const remaining=articles.filter(a=>readingStatus(a.id)!=='read')
    .sort((a,b)=>queueRank[readingStatus(a.id)]-queueRank[readingStatus(b.id)]);
  const read=articles.length-remaining.length;
  const started=read>0||remaining.some(a=>readingStatus(a.id)==='reading');
  return {read,total:articles.length,remaining,started};
}
export const topicInProgress=topic=>{
  const {started,read,total}=topicProgress(topic);
  return started&&read<total;
};

const progressSummary=({read,total})=>read+' з '+total+' прочитано';
const progressLabel=(topic,progress)=>topic.title+' · '+progressSummary(progress)+' · Що залишилося';
const percent=({read,total})=>total?(100*read/total)+'%':'0%';
const complete=({read,total})=>total>0&&read===total;
const progressFace=data=>complete(data)?icon('reading-read'):data.read+'/'+data.total;

export function progressButton(topic){
  const data=topicProgress(topic),label=e(progressLabel(topic,data));
  return '<button type="button" class="topic-progress" data-progress-topic="'+e(topic.id)+'" data-d="'+topic.d+'"'+
    (complete(data)?' data-complete':'')+
    ' title="'+label+'" aria-label="'+label+'" style="--topic-progress:'+percent(data)+'"><span class="topic-progress-face" aria-hidden="true">'+progressFace(data)+'</span></button>';
}

export function updateProgressButtons(root,topic){
  const value=topicProgress(topic),label=progressLabel(topic,value);
  for(const button of $$('[data-progress-topic]',root)){
    if(button.dataset.progressTopic!==topic.id)continue;
    const face=$('.topic-progress-face',button),done=complete(value);
    button.style.setProperty('--topic-progress',percent(value));
    if(done!==button.hasAttribute('data-complete')){
      button.toggleAttribute('data-complete',done);
      face.innerHTML=progressFace(value);
      if(done)playIcon($('svg',face));
    }else if(!done)face.textContent=progressFace(value);
    button.title=label;
    button.setAttribute('aria-label',label);
  }
}

export function mountProgressPanel(panel,workspace,onClose=()=>{}){
  const controller=new AbortController();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  panel.innerHTML='<header class="topic-remaining-header"><div><p><span class="topic-remaining-trophy" title="Олімпіадна підготовка" hidden>'+icon('trophy')+'</span><span class="topic-remaining-caption">Залишилося прочитати</span></p><h2 id="topic-remaining-title" tabindex="-1"></h2></div>'+
    iconButton('close','Закрити статті теми','topic-progress-close')+'</header>'+
    '<div class="topic-remaining-tools"><div class="topic-remaining-progress"><span class="topic-remaining-completion" hidden>'+readingMark('read')+'</span><meter aria-label="Частка прочитаних статей" min="0" max="1" value="0"></meter><p class="topic-remaining-count" role="status"></p></div>'+
    '<div class="topic-list-filters" role="group" aria-label="Список статей теми">'+
    '<button type="button" class="btn small" data-topic-list="all">Усі статті</button><button type="button" class="btn small" data-topic-list="remaining">Непрочитані</button></div></div>'+
    '<div class="topic-remaining-items"></div><footer class="topic-remaining-footer"><button type="button" class="text-link" data-topic-relations>'+icon('link')+'Зв’язки теми</button></footer>';
  const heading=$('h2',panel), caption=$('.topic-remaining-caption',panel), trophy=$('.topic-remaining-trophy',panel);
  const counter=$('.topic-remaining-count',panel), meter=$('meter',panel), items=$('.topic-remaining-items',panel);
  const completion=$('.topic-remaining-completion',panel);
  const filters=$$('[data-topic-list]',panel);
  let selected,opener,view,listMotion;
  if(panel.id){
    heading.id=panel.id+'-title';
    panel.setAttribute('aria-labelledby',heading.id);
  }

  function render(animateCompletion=false){
    const data=topicProgress(selected);
    const showingAll=view==='all';
    const articles=showingAll?selected.children.map(node=>node.article):data.remaining;
    caption.textContent=showingAll?'Статті теми':'Залишилося прочитати';
    trophy.hidden=!selected.olympiad;
    heading.textContent=selected.title;
    counter.textContent=progressSummary(data);
    meter.value=data.total?data.read/data.total:0;
    const done=complete(data),justCompleted=completion.hidden&&done;
    meter.toggleAttribute('data-complete',done);
    completion.hidden=!done;
    if(justCompleted&&animateCompletion)playIcon($('svg',completion));
    for(const filter of filters)filter.setAttribute('aria-pressed',String(filter.dataset.topicList===view));
    items.innerHTML=articles.length?'<ul class="tracked-list">'+articles.map(a=>trackedArticle(a,a.estimatedReadingTime+' хв')).join('')+'</ul>':
      '<p class="empty">Усі статті цієї теми прочитано.</p>';
  }
  function animateItems(){
    listMotion?.cancel();
    if(reduced.matches)return;
    listMotion=items.firstElementChild?.animate?.(
      [{opacity:.58,translate:'0 6px'},{opacity:1,translate:'0 0'}],
      {duration:245,easing:'cubic-bezier(.22,.74,.28,1)'}
    );
  }
  function close(restore=false){
    if(panel.hidden)return false;
    listMotion?.cancel();
    panel.hidden=true;workspace.removeAttribute('data-progress-open');
    onClose();
    if(restore&&opener?.isConnected)opener.focus({preventScroll:true});
    opener=null;selected=null;
    return true;
  }
  panel.onclick=event=>{
    if(event.target.closest('[data-action="topic-progress-close"]')){close(true);return;}
    const filter=event.target.closest('[data-topic-list]');
    if(filter&&filter.dataset.topicList!==view){view=filter.dataset.topicList;render();animateItems();}
  };
  reduced.addEventListener('change',event=>{if(event.matches)listMotion?.cancel();},{signal:controller.signal});
  document.addEventListener('readingchange',event=>{
    const topic=all.get(event.detail.id)?.parent;
    if(!topic)return;
    updateProgressButtons(workspace,topic);
    if(topic!==selected)return;
    const focused=items.contains(document.activeElement);
    render(true);
    if(focused){
      const trigger=$('[data-reading-for="'+event.detail.id+'"] .reading-trigger',items);
      (trigger||heading).focus({preventScroll:true});
    }
  },{signal:controller.signal});
  return {
    open(topic,trigger,{allArticles=false,anchor,focus=true}={}){
      if(!topic)return;
      const replacing=!panel.hidden&&selected!==topic;
      opener=trigger;selected=topic;
      view=allArticles?'all':'remaining';
      panel.dataset.d=topic.d;
      const stage=panel.parentElement;
      panel.toggleAttribute('data-on-left',Boolean(anchor&&anchor.x>stage.clientWidth*.57));
      panel.toggleAttribute('data-on-top',Boolean(anchor&&anchor.y>stage.clientHeight*.58));
      panel.hidden=false;workspace.setAttribute('data-progress-open','');
      render();
      items.scrollTop=0;
      if(replacing)animateItems();
      if(focus)heading.focus({preventScroll:true});
    },
    close,
    dispose(){controller.abort();listMotion?.cancel();}
  };
}

export function mountProgressNodes(layer){
  const buttons=new Map();
  return (markers,selected)=>{
    const visible=new Set();
    for(const {n,left,top,metrics,progressSize=40,progressInset=5,muted=false} of markers){
      if(n.depth!==3)continue;
      visible.add(n);
      if(!buttons.has(n)){
        const template=document.createElement('template');
        template.innerHTML=progressButton(n);
        const button=template.content.firstElementChild;
        layer.append(button);buttons.set(n,button);
      }
      const button=buttons.get(n);
      button.style.setProperty('--map-progress-size',progressSize+'px');
      button.style.transform='translate('+(left+metrics.width-progressSize-progressInset)+'px,'+(top+(metrics.height-progressSize)/2)+'px)';
      button.classList.toggle('node-progress-selected',selected(n));
      button.classList.toggle('node-progress-muted',muted);
    }
    for(const [n,button] of buttons){
      if(!visible.has(n)){button.remove();buttons.delete(n);}
    }
  };
}
