import {disciplines,relations} from './data.js';
import {$,articleLink,escape,icon,iconButton} from './ui.js';

const e=escape;
const pairMarkup=({source,target,type})=>'<li><a href="'+articleLink(source.id)+'">'+e(source.title)+'</a>'+
  '<span class="topic-network-kind">'+e(relations[type].label)+'</span><a href="'+articleLink(target.id)+'">'+e(target.title)+'</a></li>';

function nodeMarkup({topic,evidence,via,note}){
  return '<details class="topic-relation-node"><summary><span><strong>'+e(topic.title)+'</strong>'+
    '<small>'+e(via?'Через «'+via.topic.title+'»':topic.parent.title)+'</small></span>'+icon('chevron')+'</summary>'+
    '<div class="topic-relation-evidence">'+(note?'<p>'+e(note)+'</p>':'')+
    '<ol>'+[...(via?.evidence||[]),...evidence].map(pairMarkup).join('')+'</ol>'+
    '<button type="button" class="text-link" data-relations-next="'+e(topic.id)+'">Зв’язки цієї теми '+icon('arrow')+'</button></div></details>';
}

export function mountTopicRelations(dialog,getConnections){
  dialog.innerHTML='<header class="topic-relations-header"><h2 id="topic-relations-title">Зв’язки теми</h2><div class="topic-relations-actions">'+
    iconButton('arrow','Повернутися до попередньої теми','topic-relations-back')+
    iconButton('close','Закрити зв’язки теми','topic-relations-close')+'</div></header><div class="topic-relations-body"></div>';
  const body=$('.topic-relations-body',dialog), back=$('[data-action="topic-relations-back"]',dialog), close=$('[data-action="topic-relations-close"]',dialog);
  const trail=[];
  let type, links;

  function render(){
    const topic=trail.at(-1);
    links=getConnections(topic,type);
    const groups=disciplines.map(d=>({d,links:links.filter(link=>link.topic.d===d.id)})).filter(entry=>entry.links.length);
    body.innerHTML='<div class="topic-relations-hub" data-d="'+topic.d+'"><h3 tabindex="-1">'+e(topic.title)+'</h3><p>'+e(topic.parent.title)+'</p></div>'+
      (groups.length?'<div class="topic-relations-groups" data-lanes="'+groups.length+'">'+groups.map(({d,links})=>
        '<section class="topic-relations-lane" data-d="'+d.id+'"><h4>'+e(d.title)+'</h4>'+links.map(nodeMarkup).join('')+'</section>').join('')+'</div>':
        '<p class="empty">Немає зв’язків з іншими дисциплінами за цим фільтром.</p>');
    back.hidden=trail.length===1;
    dialog.scrollTop=0;
  }

  dialog.onclick=event=>{
    const action=event.target.closest('button');
    if(!action)return;
    if(action===close){dialog.close();return;}
    if(action===back)trail.pop();
    else{
      const next=links.find(({topic})=>topic.id===action.dataset.relationsNext);
      if(!next)return;
      trail.push(next.topic);
    }
    render();
    $('h3',body).focus({preventScroll:true});
  };
  close.autofocus=true;

  return {
    open(topic,relationType){
      trail.length=0;
      trail.push(topic);
      type=relationType;
      render();
      if(!dialog.open)dialog.showModal();
    }
  };
}
