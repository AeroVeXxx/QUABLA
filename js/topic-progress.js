import {all} from './graph-layout.js';
import {readingStatus} from './state.js';
import {trackedArticle} from './reading-status.js';
import {$,$$,escape,iconButton} from './ui.js';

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

export function progressButton(topic){
  const data=topicProgress(topic),label=e(progressLabel(topic,data));
  return '<button type="button" class="topic-progress" data-progress-topic="'+e(topic.id)+'" data-d="'+topic.d+'"'+
    (complete(data)?' data-complete':'')+
    ' title="'+label+'" aria-label="'+label+'" style="--topic-progress:'+percent(data)+'"><span>'+data.read+'/'+data.total+'</span></button>';
}

export function updateProgressButtons(root,topic){
  const value=topicProgress(topic),label=progressLabel(topic,value);
  for(const button of $$('[data-progress-topic]',root)){
    if(button.dataset.progressTopic!==topic.id)continue;
    button.style.setProperty('--topic-progress',percent(value));
    button.toggleAttribute('data-complete',complete(value));
    $('span',button).textContent=value.read+'/'+value.total;
    button.title=label;
    button.setAttribute('aria-label',label);
  }
}

export function mountProgressPanel(panel,workspace,container,onClose=()=>{}){
  const controller=new AbortController();
  panel.innerHTML='<header class="topic-remaining-header"><div><p>Залишилося прочитати</p><h2 id="topic-remaining-title" tabindex="-1"></h2></div>'+
    iconButton('close','Закрити список статей','topic-progress-close')+'</header>'+
    '<p class="topic-remaining-count" role="status"></p><div class="topic-remaining-items"></div><div class="topic-remaining-connections"></div>';
  const heading=$('h2',panel), counter=$('.topic-remaining-count',panel), items=$('.topic-remaining-items',panel);
  let selected, opener;
  if(panel.id){
    heading.id=panel.id+'-title';
    panel.setAttribute('aria-labelledby',heading.id);
  }

  function render(){
    const data=topicProgress(selected);
    heading.textContent=selected.title;
    counter.textContent=progressSummary(data);
    items.innerHTML=data.remaining.length?'<ul class="tracked-list">'+data.remaining.map(a=>trackedArticle(a,a.estimatedReadingTime+' хв')).join('')+'</ul>':
      '<p class="empty">Усі статті цієї теми прочитано.</p>';
  }
  function close(restore=false){
    if(panel.hidden)return false;
    panel.hidden=true;workspace.removeAttribute('data-progress-open');
    if(restore&&opener?.isConnected)opener.focus({preventScroll:true});
    opener=null;selected=null;
    onClose();
    return true;
  }
  panel.onclick=event=>{
    if(event.target.closest('[data-action="topic-progress-close"]'))close(true);
  };
  document.addEventListener('readingchange',event=>{
    const topic=all.get(event.detail.id)?.parent;
    if(!topic)return;
    updateProgressButtons(container,topic);
    if(topic!==selected)return;
    const focused=items.contains(document.activeElement);
    render();
    if(focused){
      const trigger=$('[data-reading-for="'+event.detail.id+'"] .reading-trigger',items);
      (trigger||heading).focus({preventScroll:true});
    }
  },{signal:controller.signal});
  return {
    open(topic,trigger,connections=''){
      if(!topic)return;
      opener=trigger;selected=topic;
      const bounds=workspace.getBoundingClientRect(), anchor=trigger?.getBoundingClientRect();
      panel.toggleAttribute('data-on-left',Boolean(anchor&&anchor.left+anchor.width/2>bounds.left+bounds.width/2));
      panel.hidden=false;workspace.setAttribute('data-progress-open','');
      render();
      $('.topic-remaining-connections',panel).innerHTML=connections;
      heading.focus({preventScroll:true});
    },
    close,
    dispose(){controller.abort();}
  };
}

export function mountProgressNodes(layer){
  const buttons=new Map();
  return (markers,selected)=>{
    const visible=new Set();
    for(const {n,left,top,metrics} of markers){
      if(n.depth!==3)continue;
      visible.add(n);
      if(!buttons.has(n)){
        const template=document.createElement('template');
        template.innerHTML=progressButton(n);
        const button=template.content.firstElementChild;
        layer.append(button);buttons.set(n,button);
      }
      const button=buttons.get(n);
      button.style.transform='translate('+(left+metrics.width-45)+'px,'+(top+(metrics.height-40)/2)+'px)';
      button.classList.toggle('node-progress-selected',selected(n));
    }
    for(const [n,button] of buttons){
      if(!visible.has(n)){button.remove();buttons.delete(n);}
    }
  };
}
