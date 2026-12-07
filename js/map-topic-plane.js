import {disciplines} from './data.js';
import {inLevel} from './graph-layout.js';
import {topicEdges} from './topic-network.js';
import {topicInProgress} from './topic-progress.js';
import {matchesMapNode} from './map-scope.js';
import {trophyPath} from './ui.js';

export const mapTopics=inLevel(2);
export const topicPulseDuration=640;
const degree=new Map(mapTopics.map(n=>[n,0]));
for(const {source,topic} of topicEdges){
  degree.set(source,degree.get(source)+1);
  degree.set(topic,degree.get(topic)+1);
}
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const fieldPins=[[-84,-46],[64,-78],[-64,70],[80,54]];
let trophyMarker;

function networkPositions(){
  const pins=new Map(disciplines.map(({id},i)=>[id,fieldPins[i]]));
  const goldenAngle=Math.PI*(3-Math.sqrt(5));
  const points=mapTopics.map((n,i)=>{
    const angle=i*goldenAngle,r=24*Math.sqrt(i+1);
    const [ax,ay]=pins.get(n.d);
    return {n,x:r*Math.cos(angle),y:r*Math.sin(angle),ax,ay,dx:0,dy:0};
  });
  const byNode=new Map(points.map(point=>[point.n,point]));
  const links=topicEdges.map(({source,topic,evidence})=>({
    a:byNode.get(source),b:byNode.get(topic),
    strength:(.082+.012*Math.min(4,evidence.length))/Math.sqrt(Math.min(degree.get(source),degree.get(topic)))
  }));
  for(let step=0;step<190;step++){
    for(const p of points){
      p.dx=.009*(p.ax-p.x)-.006*p.x;
      p.dy=.009*(p.ay-p.y)-.006*p.y;
    }
    for(let i=0;i<points.length;i++){
      const a=points[i];
      for(let j=i+1;j<points.length;j++){
        const b=points[j],x=b.x-a.x,y=b.y-a.y;
        const d2=x*x+y*y+180,force=480/(d2*Math.sqrt(d2));
        a.dx-=x*force;a.dy-=y*force;b.dx+=x*force;b.dy+=y*force;
      }
    }
    for(const {a,b,strength} of links){
      const x=b.x-a.x,y=b.y-a.y,len=Math.hypot(x,y)||1;
      const spring=(len-49)/len*strength;
      a.dx+=x*spring;a.dy+=y*spring;b.dx-=x*spring;b.dy-=y*spring;
    }
    const cooling=1-.73*step/190;
    for(const p of points){p.x+=clamp(p.dx,-18,18)*cooling;p.y+=clamp(p.dy,-18,18)*cooling;}
  }
  return points;
}

let network;
export function layoutTopicPlane(width,height){
  network??=networkPositions();
  const spanX=Math.min(1480,width*.96),spanY=Math.min(830,Math.max(107,height*.94));
  const xs=network.map(p=>p.x),ys=network.map(p=>p.y);
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const coordinates=network.map(({n,x,y})=>({n,x:spanX*((x-x0)/(x1-x0)-.5),y:spanY*((y-y0)/(y1-y0)-.5)}));
  const gap=clamp(Math.sqrt(spanX*spanY/coordinates.length)*.7,8,24);
  const gapSquared=gap*gap;
  // Resolve close pairs again after fitting to the aspect ratio of the viewport.
  for(let step=0;step<24;step++)for(let i=0;i<coordinates.length;i++){
    const a=coordinates[i];
    for(let j=i+1;j<coordinates.length;j++){
      const b=coordinates[j],x=b.x-a.x,y=b.y-a.y,distanceSquared=x*x+y*y;
      if(distanceSquared>=gapSquared)continue;
      const d=Math.sqrt(distanceSquared);
      const push=(gap-d)/2,dx=d?x/d:1,dy=d?y/d:0;
      a.x=clamp(a.x-dx*push,-spanX/2,spanX/2);a.y=clamp(a.y-dy*push,-spanY/2,spanY/2);
      b.x=clamp(b.x+dx*push,-spanX/2,spanX/2);b.y=clamp(b.y+dy*push,-spanY/2,spanY/2);
    }
  }
  const points=new Map(coordinates.map(({n,x,y})=>[n,{x,y}]));
  return {points,gap,bounds:[-spanX/2,-spanY/2,spanX/2,spanY/2]};
}

export function matchesTopic(node,scope,started){
  return matchesMapNode(node,scope)&&(!started||topicInProgress(node));
}

function keyBridges(ranked,limit,coverDisciplines){
  const chosen=new Set(),pairs=new Set(),nodes=new Set();
  function add(edge){
    chosen.add(edge);
    nodes.add(edge.source);nodes.add(edge.topic);
  }
  if(coverDisciplines)for(const {edge} of ranked){
    const pair=[edge.source.d,edge.topic.d].sort().join(':');
    if(pairs.has(pair))continue;
    pairs.add(pair);add(edge);
  }
  for(const {edge} of ranked){
    if(chosen.size>=limit)break;
    if(!nodes.has(edge.source)||!nodes.has(edge.topic))add(edge);
  }
  for(const {edge} of ranked){
    if(chosen.size>=limit)break;
    add(edge);
  }
  return chosen;
}

export function createTopicMotion(){
  let previous,enteredAt,dim=0;
  const opacity=new Map(),edges=new Map(),bridges=new Map(),centres=new Map(),reveals=new Map();
  return (over,view,labelled,time,reduced,selectionPulse,waitingForIntro)=>{
    const {visible,connections,secondary,primaryBridges}=view;
    const elapsed=clamp(time-(previous??time),8,40);
    const step=reduced?1:1-Math.exp(-elapsed/64);
    if(!waitingForIntro)enteredAt??=time;
    if(reduced||over)enteredAt=-Infinity;
    const arrival=enteredAt===undefined?0:clamp((time-enteredAt)/540,0,1);
    const pulseTime=selectionPulse?Math.max(0,time-selectionPulse.start):Infinity;
    const pulse=!reduced&&pulseTime<topicPulseDuration?{node:selectionPulse.node,time:pulseTime}:null;
    const signals=pulse?new Map():null;
    if(pulse){
      connections.slice(0,3).forEach((edge,index)=>{
        const position=(pulseTime-74-34*index)/430;
        if(position>0&&position<1)signals.set(edge,position);
      });
    }
    let running=(!waitingForIntro&&arrival<1)||Boolean(pulse);
    function approach(current,target){
      const next=current+(target-current)*step;
      if(Math.abs(next-target)<.012)return target;
      running=true;
      return next;
    }
    function followEdges(current,targets){
      for(const edge of targets.keys())if(!current.has(edge))current.set(edge,0);
      for(const [edge,value] of current){
        const next=approach(value,targets.get(edge)??0);
        if(next)current.set(edge,next);else current.delete(edge);
      }
    }
    for(const node of mapTopics){
      const target=Number(visible.has(node));
      opacity.set(node,approach(opacity.get(node)??target,target));
    }
    previous=time;
    dim=approach(dim,Number(!!over));

    const targets=new Map(connections.map(edge=>{
      const named=labelled.has(edge.source===over?edge.topic:edge.source);
      const intensity=secondary.has(edge)?(named?.53:.27):(named?1:.66);
      if(!reveals.has(edge))reveals.set(edge,{from:over,start:time,progress:0});
      return [edge,intensity];
    }));
    followEdges(edges,targets);
    for(const [edge,reveal] of reveals){
      if(!edges.has(edge)){reveals.delete(edge);continue;}
      const fraction=reduced?1:clamp((time-reveal.start)/245,0,1);
      reveal.progress=1-(1-fraction)**2;
      if(fraction<1)running=true;
    }
    const extraOpacity=.25/Math.max(1,Math.sqrt(view.bridges.length/48));
    followEdges(bridges,new Map(view.bridges.map(edge=>[edge,primaryBridges.has(edge)?.57:extraOpacity])));
    const highlights=new Map();
    for(const [edge,intensity] of edges){
      for(const node of [edge.source,edge.topic])highlights.set(node,Math.max(highlights.get(node)??0,intensity));
    }
    if(over&&!centres.has(over))centres.set(over,0);
    for(const [node,current] of centres){
      const next=approach(current,Number(node===over));
      if(next)centres.set(node,next);else centres.delete(node);
    }
    return {dim,opacity,edges,bridges,highlights,centres,reveals,arrival,pulse,signals,running};
  };
}

export function projectTopicPlane({screen,width,height,zoom,scope,started,type,over,expanded,showAllBridges,layout}){
  const visible=new Set(mapTopics.filter(n=>matchesTopic(n,scope,started)));
  const comparingSections=scope.sections.size>1;
  const comparingDisciplines=scope.disciplines.size>1;
  const comparing=comparingSections||comparingDisciplines;
  const neighbors=[],rankedBridges=[];
  if(comparing||visible.has(over))for(const edge of topicEdges){
    const {source,topic,evidence}=edge,cross=source.d!==topic.d;
    if(!visible.has(source)||!visible.has(topic))continue;
    if(type==='cross'&&!cross)continue;
    const count=!type||type==='all'||type==='cross'?evidence.length:evidence.filter(item=>item.type===type).length;
    if(!count)continue;
    const score=count+2*Number(!!edge.note);
    if(comparingDisciplines?cross:comparingSections&&source.parent!==topic.parent)rankedBridges.push({edge,score});
    if(source===over||topic===over){
      const neighbor=source===over?topic:source;
      neighbors.push({edge,neighbor,score,cross});
    }
  }
  neighbors.sort((a,b)=>b.score-a.score||Number(b.cross)-Number(a.cross)||a.neighbor.title.localeCompare(b.neighbor.title,'uk'));
  const limit=width<560?4:6;
  rankedBridges.sort((a,b)=>b.score-a.score);
  const primaryBridges=keyBridges(rankedBridges,width<560?6:10,comparingDisciplines);
  const bridgeTotal=rankedBridges.length;
  const bridges=showAllBridges?rankedBridges.map(({edge})=>edge):[...primaryBridges];
  const remaining=Math.max(0,neighbors.length-limit);
  const displayed=expanded?neighbors:neighbors.slice(0,limit);
  const connections=displayed.map(({edge})=>edge),secondary=new Set(connections.slice(limit));
  const positions=new Map(),onscreen=[],hits=[];
  const radius=clamp(Math.min(layout.gap*.21,4.7)*zoom**.38,2.65,7.35);
  for(const n of mapTopics){
    const {x,y}=layout.points.get(n);
    const [cx,cy]=screen(x,y),half=14;
    const r=radius*(.67+.32*Math.min(1,Math.sqrt(degree.get(n)/10)));
    const marker={n,x:cx-half,y:cy-half,w:half*2,h:half*2,cx,cy,r};
    positions.set(n,marker);
    if(cx>=-half&&cx<=width+half&&cy>=-half&&cy<=height+half){
      onscreen.push(marker);
      if(visible.has(n))hits.push(marker);
    }
  }
  const related=displayed.map(({edge,neighbor})=>({...positions.get(neighbor),secondary:secondary.has(edge)}));
  return {positions,onscreen,related,hits,connections,secondary,remaining,bridges,primaryBridges,bridgeTotal,visible,radius,comparing,empty:!visible.size};
}

export function drawTopicPlane(ctx,{width,height,color,chosen,motion,view,previewed}){
  const {positions,onscreen,hits,primaryBridges}=view;
  const dot=(x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);};
  function paintTrophy({n,cx,cy},r,weight=1){
    if(!n.olympiad||n===previewed)return;
    const scale=clamp(r*1.95,9,12)*weight/24;
    const x=cx+r+4.5, y=cy-r-2;
    trophyMarker??=new Path2D(trophyPath);
    ctx.save();
    ctx.translate(x-12*scale,y-12*scale);
    ctx.scale(scale,scale);
    ctx.fillStyle=color.olympiad;
    ctx.fill(trophyMarker,'evenodd');
    ctx.restore();
  }
  function edgePath({source,topic},opacity,lineWidth,reveal,signal){
    const {cx:x,cy:y}=positions.get(source),{cx:u,cy:v}=positions.get(topic);
    if(Math.max(x,u)<0||Math.min(x,u)>width||Math.max(y,v)<0||Math.min(y,v)>height)return;
    const bend=source.d===topic.d?.06:.11;
    const cx=(x+u)/2+(v-y)*bend,cy=(y+v)/2+(x-u)*bend;
    const progress=reveal?.progress??1;
    if(progress<=0)return;
    const reversed=reveal?.from===topic;
    const [startX,startY,endX,endY]=reversed?[u,v,x,y]:[x,y,u,v];
    const controlX=startX+(cx-startX)*progress,controlY=startY+(cy-startY)*progress;
    const tailX=cx+(endX-cx)*progress,tailY=cy+(endY-cy)*progress;
    const gradient=ctx.createLinearGradient(x,y,u,v);
    gradient.addColorStop(0,color[source.d]);gradient.addColorStop(1,color[topic.d]);
    ctx.strokeStyle=gradient;
    ctx.lineWidth=lineWidth;
    ctx.globalAlpha=opacity;
    ctx.beginPath();ctx.moveTo(startX,startY);
    ctx.quadraticCurveTo(controlX,controlY,controlX+(tailX-controlX)*progress,controlY+(tailY-controlY)*progress);
    ctx.stroke();
    if(signal!==undefined){
      const position=reveal?.from===motion.pulse.node?Math.min(signal,progress):1-signal;
      if(position>progress)return;
      const rest=1-position;
      const sx=rest*rest*startX+2*rest*position*cx+position*position*endX;
      const sy=rest*rest*startY+2*rest*position*cy+position*position*endY;
      ctx.globalAlpha=opacity*Math.min(1,signal*6,(1-signal)*7);
      ctx.fillStyle=color[motion.pulse.node.d];dot(sx,sy,2.5);ctx.fill();
    }
  }
  const alphaFor=edge=>Math.min(motion.opacity.get(edge.source),motion.opacity.get(edge.topic));
  for(const primary of [false,true])for(const [edge,intensity] of motion.bridges){
    if(primaryBridges.has(edge)!==primary)continue;
    const opacity=intensity*(1-motion.dim)*alphaFor(edge);
    if(opacity>.01)edgePath(edge,opacity,primary?1.15:.85);
  }
  for(const [edge,intensity] of motion.edges){
    const opacity=.96*intensity*alphaFor(edge);
    if(opacity>.01)edgePath(edge,opacity,.9+.9*intensity,motion.reveals.get(edge),motion.signals?.get(edge));
  }

  for(const marker of onscreen){
    const {n,cx,cy,r:baseRadius}=marker;
    const alpha=motion.opacity.get(n);
    if(!alpha||n===chosen)continue;
    const centre=motion.centres.get(n)??0;
    const emphasis=Math.max(centre,motion.highlights.get(n)??0);
    const distance=motion.arrival<1?Math.min(1,Math.hypot((cx-width/2)/(width/2),(cy-height/2)/(height/2))):0;
    const entry=clamp((motion.arrival-distance*.48)/.52,0,1);
    const weight=1-(1-entry)**2;
    const r=baseRadius*(.82+.18*alpha+.16*emphasis)*(.52+.48*weight);
    if(centre>.01){
      ctx.globalAlpha=.24*alpha*centre;
      ctx.strokeStyle=color[n.d];ctx.lineWidth=1;
      dot(cx,cy,r+3+3*centre);ctx.stroke();
    }
    ctx.globalAlpha=alpha*(.22+.78*weight)*(.93+.07*emphasis)*(1-.62*motion.dim*(1-emphasis));
    ctx.fillStyle=color[n.d];dot(cx,cy,r);ctx.fill();
    paintTrophy(marker,r,.68+.32*weight);
  }
  const selected=hits.find(({n})=>n===chosen);
  if(selected){
    const {cx:x,cy:y,r}=selected;
    ctx.fillStyle=color[chosen.d];ctx.strokeStyle=color[chosen.d];ctx.lineWidth=1;
    ctx.globalAlpha=1;dot(x,y,r);ctx.fill();
    ctx.globalAlpha=.84;dot(x,y,r+4);ctx.stroke();
    if(motion.pulse?.node===chosen){
      const elapsed=motion.pulse.time/topicPulseDuration;
      ctx.globalAlpha=.64*(1-elapsed)**1.7;
      ctx.lineWidth=1.25;
      dot(x,y,r+5+26*(1-(1-elapsed)**2));ctx.stroke();
    }
    ctx.globalAlpha=1;paintTrophy(selected,r);
  }
  ctx.globalAlpha=1;
}
