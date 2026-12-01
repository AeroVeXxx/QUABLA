import {levels} from './data.js';
import {$,escape,equation,math} from './ui.js';
import {readingLabels,readingStatus} from './state.js';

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
        node.innerHTML='<strong class="map-card-title">'+escape(n.title)+'</strong><span class="map-card-mark reading-dot" hidden></span>'+
          '<div class="map-card-slot"><div class="map-card-expression">'+equation(n.article.formulas[0].tex,true)+'</div></div>'+
          '<span class="map-card-level">'+escape(levels[n.article.level])+'</span>';
        layer.append(node);
        math(node,true);
        card={node,expression:$('.map-card-expression',node),mark:$('.map-card-mark',node),width:0};
        sizes.observe(card.expression);
        mounted.set(n.id,card);
      }
      const {node}=card;
      const status=readingStatus(n.id);
      if(card.status!==status){
        card.status=status;card.mark.hidden=!status;card.mark.dataset.reading=status;
        card.mark.title=readingLabels[status]||'';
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
