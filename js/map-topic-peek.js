import {getInterfaceLanguage,translateText} from './interface-language.js';
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const crossesPanel=(x,y,w,h,panel)=>Boolean(panel&&
  x<panel.x+panel.w&&x+w>panel.x&&y<panel.y+panel.h&&y+h>panel.y);

function crowding(markers,node,left,top,width,height){
  let covered=0,nearby=0;
  for(const marker of markers){
    if(marker.n===node)continue;
    const dx=marker.cx-clamp(marker.cx,left,left+width);
    const dy=marker.cy-clamp(marker.cy,top,top+height);
    const distance=Math.hypot(dx,dy),hitRadius=marker.w/2;
    if(distance<=marker.r)covered++;
    if(distance<hitRadius)nearby+=1-distance/hitRadius;
  }
  return {covered,nearby};
}

export function mountTopicPeek(layer,signal){
  const template=layer.querySelector('template');
  const previews=new Map();

  function remove(node){
    previews.get(node).element.remove();
    previews.delete(node);
  }

  layer.addEventListener('transitionend',event=>{
    if(event.propertyName!=='clip-path'||!event.target.matches('.map-peek-shape'))return;
    const element=event.target.parentElement;
    if(element.hasAttribute('data-open'))return;
    for(const [node,preview] of previews){
      if(preview.element===element){remove(node);break;}
    }
  },{signal});

  function add(node){
    const element=template.content.firstElementChild.cloneNode(true);
    const shape=element.querySelector('.map-peek-shape');
    const content=element.querySelector('.map-peek-content');
    const title=element.querySelector('.map-peek-title');
    const more=element.querySelector('.map-peek-more'),caption=more.querySelector('span');
    element.dataset.d=node.d;
    element.dataset.peekTopic=node.id;
    element.setAttribute('data-preparing','');
    if(node.olympiad)element.querySelector('.map-peek-olympiad').hidden=false;
    const language=getInterfaceLanguage();
    title.textContent=translateText(node.title);
    layer.append(element);
    previews.set(node,{element,shape,content,title,more,caption,language,anchorX:0,anchorY:0,opensRight:true});
  }

  return {
    draw(markers,over,{width,height,insets,reduced,selection},{remaining,expanded,origin}){
      if(!over&&!previews.size)return;
      const positions=new Map(markers.map(marker=>[marker.n,marker]));
      const anchor=positions.get(over);
      if(anchor&&!previews.has(over)&&!crossesPanel(anchor.cx,anchor.cy,1,1,selection))add(over);
      const margin=8;
      const language=getInterfaceLanguage();
      let bounds;
      for(const [node,preview] of previews){
        const {element,shape,content,title,more,caption}=preview;
        if(preview.language!==language){preview.language=language;title.textContent=translateText(node.title);}
        const point=positions.get(node),open=node===over,wasOpen=element.hasAttribute('data-open');
        if(!point||(!open&&reduced)){remove(node);continue;}
        const {cx:x,cy:y}=point;
        if(x<0||x>width||y<0||y>height||crossesPanel(x,y,1,1,selection)){remove(node);continue;}
        element.style.left=x+'px';
        element.style.top=y+'px';
        if(open){
          more.hidden=!remaining;
          if(remaining){
            const label=expanded?'Згорнути':'Ще '+remaining;
            if(preview.captionSource!==label){
              preview.captionSource=label;
              caption.textContent=label;
              more.setAttribute('aria-label',expanded?'Згорнути додаткові зв’язки':'Показати додаткові зв’язки ('+remaining+')');
              more.setAttribute('aria-expanded',String(expanded));
            }
          }
          element.style.setProperty('--peek-limit',Math.min(176,Math.floor(width*.43))+'px');
          const openWidth=content.offsetWidth,openHeight=content.offsetHeight;
          if(!wasOpen){
            const onNode=origin&&Math.hypot(origin.x-x,origin.y-y)<=point.w/2;
            preview.anchorX=onNode?origin.x-x:0;
            preview.anchorY=onNode?origin.y-y:0;
          }
          const anchorX=x+preview.anchorX,anchorY=y+preview.anchorY;
          const minLeft=Math.min(margin,x,anchorX),maxLeft=Math.max(width-openWidth-margin,x-openWidth,anchorX-openWidth);
          const openToLeft=clamp(Math.max(x,anchorX)-openWidth+6,minLeft,maxLeft);
          const openToRight=clamp(Math.min(x,anchorX)-6,minLeft,maxLeft);
          const [top,bottom]=insets;
          const upper=Math.min(top,y),lower=Math.max(height-bottom,y);
          let topEdge=clamp(anchorY-title.offsetHeight/2,Math.min(upper,height-openHeight),Math.max(upper,lower-openHeight));
          if(crossesPanel(openToRight,topEdge,openWidth,openHeight,selection)&&
              crossesPanel(openToLeft,topEdge,openWidth,openHeight,selection)){
            const above=selection.y-openHeight-4,below=selection.y+selection.h+4;
            if(anchorY<selection.y&&above>=0)topEdge=above;
            else if(anchorY>selection.y+selection.h&&below+openHeight<=height)topEdge=below;
          }
          const rightBlocked=crossesPanel(openToRight,topEdge,openWidth,openHeight,selection);
          const leftBlocked=crossesPanel(openToLeft,topEdge,openWidth,openHeight,selection);
          if(rightBlocked!==leftBlocked)preview.opensRight=!rightBlocked;
          else if(!wasOpen){
            const leftCrowding=crowding(markers,node,openToLeft,topEdge,openWidth,openHeight);
            const rightCrowding=crowding(markers,node,openToRight,topEdge,openWidth,openHeight);
            const difference=rightCrowding.covered-leftCrowding.covered||rightCrowding.nearby-leftCrowding.nearby;
            preview.opensRight=difference===0?x+openWidth<=width-margin||x<width/2:difference<0;
          }
          const left=preview.opensRight?openToRight:openToLeft;
          element.style.setProperty('--peek-left',(left-x)+'px');
          element.style.setProperty('--peek-top',(topEdge-y)+'px');
          element.style.setProperty('--peek-width',openWidth+'px');
          element.style.setProperty('--peek-height',openHeight+'px');
          element.style.setProperty('--peek-origin',clamp(anchorX-left,0,openWidth)+'px');
          if(node.olympiad){
            element.style.setProperty('--peek-trophy-x',clamp(point.r+4.5,6-x,width-x-6)+'px');
            element.style.setProperty('--peek-trophy-y',Math.max(8-y,Math.min(-point.r-2,topEdge-y-3))+'px');
          }
          if(element.hasAttribute('data-preparing')){
            // Resolve the collapsed clip before enabling its transition.
            shape.getBoundingClientRect();
            element.removeAttribute('data-preparing');
          }
          bounds={x:left,y:topEdge,w:openWidth,h:openHeight};
        }
        content.inert=!open;
        element.toggleAttribute('data-open',open);
        if(!open&&wasOpen&&!shape.getAnimations().length)remove(node);
      }
      return bounds;
    },
    clear(){
      for(const node of previews.keys())remove(node);
    }
  };
}
