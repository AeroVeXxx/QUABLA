import {levels} from './data.js';
import {$,escape,equation,math} from './ui.js';
import {readingLabels,readingStatus} from './state.js';
import {readingMark,updateReadingMark} from './reading-status.js';

export function mapCards(layer){
  const mounted=new Map();
  const fit=expression=>{
    const slot=expression.parentElement;
    const scale=Math.min(1,(slot.clientWidth-16)/Math.max(1,expression.offsetWidth),
      (slot.clientHeight-6)/Math.max(1,expression.offsetHeight));
    expression.style.transform='scale('+scale+')';
  };
  const sizes=new ResizeObserver(entries=>entries.forEach(({target})=>fit(target)));
  function draw(markers,selected){
    const visible=new Set(), measure=[];
    for(const {n,left,top,metrics} of markers){
      visible.add(n.id);
      let card=mounted.get(n.id);
      if(!card){
        const node=document.createElement('article');
        node.className='map-detail-card';
        node.dataset.d=n.d;
        node.dataset.nodeId=n.id;
        node.innerHTML='<strong class="map-card-title">'+escape(n.title)+'</strong><span class="map-card-mark" hidden>'+readingMark('')+'</span>'+
          '<div class="map-card-slot"><div class="map-card-expression">'+equation(n.article.formulas[0].tex,true)+'</div></div>'+
          '<span class="map-card-level">'+escape(levels[n.article.level])+'</span>';
        layer.append(node);
        math(node,true);
        const statusBadge=$('.map-card-mark',node);
        card={node,expression:$('.map-card-expression',node),badge:statusBadge,mark:$('.reading-mark',statusBadge),width:0};
        sizes.observe(card.expression);
        mounted.set(n.id,card);
      }
      const {node}=card;
      const status=readingStatus(n.id);
      if(card.status!==status){
        card.badge.hidden=!status;
        card.badge.title=readingLabels[status]||'';
        updateReadingMark(card.mark,status,Boolean(status)&&card.status!==undefined);
        card.status=status;
      }
      if(card.width!==metrics.width){
        card.width=metrics.width;
        node.style.width=metrics.width+'px';
        measure.push(card.expression);
      }
      node.style.height=metrics.height+'px';
      node.style.transform='translate('+left+'px,'+top+'px)';
      node.classList.toggle('is-selected',selected(n));
    }
    for(const [id,card] of mounted){
      if(!visible.has(id)){
        sizes.unobserve(card.expression);
        card.node.remove();mounted.delete(id);
      }
    }
    measure.forEach(fit);
  }
  return {draw,dispose:()=>sizes.disconnect()};
}
