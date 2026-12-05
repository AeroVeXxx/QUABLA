import {getInterfaceLanguage,translateText} from './interface-language.js';
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const intersects=(a,b,gap)=>a.x<b.x+b.w+gap&&a.x+a.w+gap>b.x&&a.y<b.y+b.h+gap&&a.y+a.h+gap>b.y;

function placeLabel(x,y,w,h,radius,bounds,occupied,compact){
  const {left,right,top,bottom}=bounds;
  if(w>right-left||h>bottom-top)return;
  const reach=compact?58:105,spacing=compact?4:3;
  const fits=(x,y)=>{
    const rect={x,y,w,h};
    return occupied.some(other=>intersects(rect,other,spacing))?null:rect;
  };

  // Keep the label next to its endpoint when possible, then use nearby gaps.
  for(const extra of [0,9,18,29,43]){
    const gap=radius+5+extra;
    const east=x+gap,west=x-w-gap,north=y-h-gap,south=y+gap;
    const middle=x-w/2,level=y-h/2;
    for(const [px,py] of [[east,level],[west,level],[middle,south],[middle,north],
      [x,south],[x-w,south],[x,north],[x-w,north],
      [east,y],[west,y],[east,y-h],[west,y-h],[east,south],[west,south],[east,north],[west,north]]){
      const rect=fits(clamp(Math.round(px),left,right-w),clamp(Math.round(py),top,bottom-h));
      if(rect)return rect;
    }
  }

  let best,distance=Infinity;
  for(let py=Math.max(top,Math.ceil(y-h-reach));py<=Math.min(bottom-h,y+reach);py+=4){
    for(let px=Math.max(left,Math.ceil(x-w-reach));px<=Math.min(right-w,x+reach);px+=4){
      const distanceToBox=Math.hypot(clamp(x,px,px+w)-x,clamp(y,py,py+h)-y);
      if(distanceToBox>reach)continue;
      const score=distanceToBox**2+.12*((px+w/2-x)**2+(py+h/2-y)**2);
      if(score>=distance)continue;
      const rect=fits(px,py);
      if(rect){best=rect;distance=score;}
    }
  }
  return best;
}

export function mountTopicLabels(layer,overflow){
  const list=overflow.querySelector('.map-overflow-list');
  const summary=overflow.querySelector('summary');
  const overflowCount=summary.querySelector('span');
  const placed=new Set();
  let key='',overflowKey='';
  function showOverflow(markers){
    const ids=markers.length?getInterfaceLanguage()+'|'+markers.map(({n})=>n.id).join('|'):'';
    if(ids===overflowKey)return;
    overflowKey=ids;
    overflow.hidden=!markers.length;
    if(overflow.hidden)overflow.open=false;
    overflowCount.textContent=markers.length?'Назви '+markers.length:'';
    summary.setAttribute('aria-label','Інші пов’язані теми · '+markers.length);
    list.replaceChildren(...markers.map(({n})=>{
      const button=document.createElement('button'),dot=document.createElement('i');
      button.type='button';button.dataset.relatedTopic=n.id;button.dataset.d=n.d;
      dot.className='dot';dot.setAttribute('aria-hidden','true');
      button.append(dot,n.title);
      return button;
    }));
  }
  function clear(){
    if(!key&&!layer.inert)return;
    key='';layer.replaceChildren();
    layer.inert=false;
    layer.removeAttribute('data-leaving');
    placed.clear();
    showOverflow([]);
  }

  return {
    clear,
    draw(markers,peek,{width,height,insets,radius,fontVersion,selection}){
      if(!markers.length){
        if(key){
          key='';placed.clear();showOverflow([]);
          layer.inert=true;
          layer.setAttribute('data-leaving','');
        }
        return placed;
      }
      const [top,bottom]=insets;
      const compact=width<560;
      const bounds={left:8,right:width-8,top,bottom:height-bottom};
      const visible=markers.map(({n,x,y,w,h,secondary})=>({n,x:x+w/2,y:y+h/2,secondary}))
        .filter(({x,y})=>x>=0&&x<=width&&y>=bounds.top-radius&&y<=bounds.bottom+radius);
      const nextKey=JSON.stringify([bounds,peek,radius,fontVersion,selection,markers.map(({n,x,y,secondary})=>[n.id,x,y,secondary])]);
      if(nextKey===key)return placed;
      key=nextKey;
      const previouslyPlaced=new Set(placed);
      placed.clear();
      layer.inert=false;
      layer.removeAttribute('data-leaving');

      layer.toggleAttribute('data-compact',compact);
      layer.style.setProperty('--topic-label-limit',Math.min(158,Math.floor(width*.39))+'px');
      const fragment=document.createDocumentFragment();
      const labels=visible.map(({n,x,y,secondary})=>{
        const element=document.createElement('span'),text=document.createElement('button'),stem=document.createElement('i');
        element.className='map-topic-label';
        element.dataset.d=n.d;
        element.toggleAttribute('data-secondary',secondary);
        element.toggleAttribute('data-already-placed',previouslyPlaced.has(n));
        element.style.left=x+'px';element.style.top=y+'px';
        stem.setAttribute('aria-hidden','true');
        text.type='button';text.dataset.relatedTopic=n.id;
        text.title=translateText('Показати зв’язки цієї теми');
        text.className='map-topic-label-text';text.textContent=translateText(n.title);
        element.append(stem,text);
        fragment.append(element);
        return {n,element,text,stem,x,y,secondary};
      });
      layer.replaceChildren(fragment);
      const anchors=new Map(visible.map(({n,x,y})=>[n,{x:x-radius,y:y-radius,w:2*radius,h:2*radius}]));
      const occupied=[peek,selection].filter(Boolean);
      const reserved=[...occupied,...visible.filter(label=>!label.secondary).map(({n})=>anchors.get(n))];
      const measured=labels.map(label=>{
        const {width:w,height:h}=label.text.getBoundingClientRect();
        return {...label,w:Math.ceil(w),h:Math.ceil(h)};
      });
      measured.sort((a,b)=>Number(a.secondary)-Number(b.secondary)||b.w*b.h-a.w*a.h);
      function putLabel({n,text,stem,x,y,w,h},obstacles){
        const rect=placeLabel(x,y,w,h,radius,bounds,obstacles,compact);
        if(!rect)return;
        placed.add(n);
        occupied.push(rect);
        text.style.left=(rect.x-x)+'px';text.style.top=(rect.y-y)+'px';
        const dx=clamp(x,rect.x,rect.x+w)-x,dy=clamp(y,rect.y,rect.y+h)-y;
        stem.style.width=Math.hypot(dx,dy)+'px';
        stem.style.transform='rotate('+Math.atan2(dy,dx)+'rad)';
        return rect;
      }
      for(const label of measured){
        if(label.secondary&&occupied.some(rect=>intersects(rect,anchors.get(label.n),0)))continue;
        if(label.secondary)reserved.push(anchors.get(label.n));
        const rect=putLabel(label,reserved);
        if(rect)reserved.push(rect);
      }
      if(compact){
        for(const n of placed)occupied.push(anchors.get(n));
        for(const label of measured){
          if(placed.has(label.n))continue;
          const anchor=anchors.get(label.n);
          if(occupied.some(rect=>intersects(rect,anchor,0)))continue;
          if(putLabel(label,[...occupied,anchor]))occupied.push(anchor);
        }
      }
      for(const {n,element} of measured)if(!placed.has(n))element.remove();
      showOverflow(markers.filter(({n})=>!placed.has(n)));
      return placed;
    }
  };
}
