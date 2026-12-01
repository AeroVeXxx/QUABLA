import {disciplines} from './data.js';
import {inLevel} from './graph-layout.js';
import {topicEdges} from './topic-network.js';
import {topicInProgress,topicProgress} from './topic-progress.js';

export const mapTopics=inLevel(2);
const positions=new Map();
const offsets=[0,22,-15,29,-20,12,-8];
const regions=[];
const degree=new Map(mapTopics.map(n=>[n,0]));
for(const {source,topic} of topicEdges){
  const weight=source.d===topic.d?1:2;
  degree.set(source,degree.get(source)+weight);
  degree.set(topic,degree.get(topic)+weight);
}

for(const [i,d] of disciplines.entries()){
  const x=i%2===0?-370:370;
  const top=i<2?-285:126;
  const group=mapTopics.filter(n=>n.d===d.id).sort((a,b)=>degree.get(b)-degree.get(a));
  const slots=group.map((_,j)=>({
    x:x+(j%3-1)*229+offsets[(i+j)%offsets.length],
    y:top+Math.floor(j/3)*72+(j%3)*8+offsets[(j*2+i)%offsets.length]*.34
  }));
  const cost=point=>Math.abs(point.x)*.72+Math.abs(point.y);
  slots.sort((a,b)=>cost(a)-cost(b));
  group.forEach((topic,j)=>positions.set(topic,slots[j]));
  regions.push({...d,x,y:top-54});
}

export const topicPoint=node=>positions.get(node)||node;
export const topicLabelsScale=.64;
const xs=[...positions.values()].map(point=>point.x);
const ys=[...positions.values(),...regions].map(point=>point.y);
export const topicBounds=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
const closeEdges=topicEdges.map(edge=>{
  const a=topicPoint(edge.source),b=topicPoint(edge.topic);
  return {edge,cost:Math.hypot(a.x-b.x,a.y-b.y)/(1+Math.min(edge.evidence.length,5)*.13)};
}).sort((a,b)=>a.cost-b.cost).map(({edge})=>edge);

export function matchesTopic(node,discipline,started){
  return (!discipline||node.d===discipline)&&(!started||topicInProgress(node));
}

function ambientEdges(edges){
  const pairs=new Set(),covered=new Set(),result=new Set();
  for(const edge of edges){
    const {source,topic}=edge;
    if(source.d===topic.d)continue;
    const pair=[source.d,topic.d].sort().join('|');
    if(pairs.has(pair))continue;
    pairs.add(pair);covered.add(source);covered.add(topic);result.add(edge);
  }
  for(const edge of edges){
    if(covered.has(edge.source)&&covered.has(edge.topic))continue;
    covered.add(edge.source);covered.add(edge.topic);result.add(edge);
  }
  return result;
}

export function drawTopicPlane(ctx,{screen,width,height,zoom,color,discipline,started,type,chosen,over,metrics}){
  const topics=mapTopics.filter(n=>matchesTopic(n,discipline,started));
  const visible=new Set(topics);
  const connections=closeEdges.filter(({source,topic,evidence})=>visible.has(source)&&visible.has(topic)&&
    (!type||type==='all'||(type==='cross'?source.d!==topic.d:evidence.some(item=>item.type===type))));
  const active=edge=>edge.source===chosen||edge.topic===chosen;
  const focus=new Set(connections.filter(active).flatMap(({source,topic})=>[source,topic]));
  const project=node=>{const {x,y}=topicPoint(node);return screen(x,y);};

  const [gridX,gridY]=screen(0,0),spacing=zoom<.65?32:26;
  ctx.fillStyle=color.line;ctx.globalAlpha=.19;
  ctx.beginPath();
  for(let x=gridX%spacing;x<width;x+=spacing)for(let y=gridY%spacing;y<height;y+=spacing)ctx.rect(x,y,1,1);
  ctx.fill();ctx.globalAlpha=1;

  function edgePath({source,topic},alpha){
    const [x,y]=project(source),[u,v]=project(topic);
    if(Math.max(x,u)<0||Math.min(x,u)>width||Math.max(y,v)<0||Math.min(y,v)>height)return;
    const gradient=ctx.createLinearGradient(x,y,u,v);
    gradient.addColorStop(0,color[source.d]);gradient.addColorStop(1,color[topic.d]);
    ctx.strokeStyle=gradient;ctx.globalAlpha=alpha;
    ctx.beginPath();ctx.moveTo(x,y);
    if(Math.abs(u-x)>Math.abs(v-y))ctx.bezierCurveTo((x+u)/2,y,(x+u)/2,v,u,v);
    else ctx.bezierCurveTo(x,(y+v)/2,u,(y+v)/2,u,v);
    ctx.stroke();
  }
  ctx.lineWidth=1.25;
  for(const edge of ambientEdges(connections))if(!active(edge))edgePath(edge,chosen?.095:.31);
  ctx.lineWidth=2;
  for(const edge of connections)if(active(edge))edgePath(edge,.93);
  ctx.globalAlpha=1;

  ctx.font='650 12px "Golos Text", sans-serif';ctx.textAlign='center';
  for(const region of regions){
    if(!topics.some(n=>n.d===region.id))continue;
    const [x,y]=screen(region.x,region.y);
    ctx.fillStyle=color[region.id];ctx.globalAlpha=chosen&&chosen.d!==region.id?.4:.86;
    ctx.fillText(region.title,x,y);
  }

  const markers=[],hits=[],labels=[];
  topics.sort((a,b)=>Number(b===chosen)-Number(a===chosen)||Number(focus.has(b))-Number(focus.has(a)));
  for(const n of topics){
    const [x,y]=project(n);
    if(x<-95||x>width+95||y<-25||y>height+25)continue;
    const size=metrics(n), left=x-size.width/2, top=y-size.height/2;
    const compact=zoom<topicLabelsScale||labels.some(b=>left<b.left+b.width+5&&left+size.width+5>b.left&&top<b.top+b.height+5&&top+size.height+5>b.top);
    const emphasized=n===chosen||focus.has(n)||n===over;
    ctx.globalAlpha=chosen&&!emphasized?.32:1;
    ctx.strokeStyle=color[n.d];ctx.lineWidth=n===chosen?2:1;
    if(compact){
      const radius=n===chosen?8:5;
      ctx.fillStyle=color[n.d];ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
      if(n===chosen){ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.stroke();}
      const {read,total}=topicProgress(n);
      if(total&&read===total){
        ctx.strokeStyle=color.complete;ctx.lineWidth=1.8;
        ctx.beginPath();ctx.moveTo(x+6,y-3);ctx.lineTo(x+8,y-1);ctx.lineTo(x+12,y-7);ctx.stroke();
      }
      hits.push({n,x:x-12,y:y-12,w:24,h:24});
      continue;
    }
    labels.push({left,top,width:size.width,height:size.height});
    ctx.fillStyle=n===chosen?color.fields[n.d]:color.alt;
    ctx.beginPath();ctx.roundRect(left,top,size.width,size.height,6);ctx.fill();
    if(!emphasized)ctx.strokeStyle=color.line;
    ctx.stroke();
    ctx.fillStyle=color[n.d];ctx.beginPath();ctx.arc(left+10,y,2.5,0,Math.PI*2);ctx.fill();
    ctx.font=size.font;ctx.textAlign='left';ctx.fillStyle=color.ink;
    size.lines.forEach((line,i)=>ctx.fillText(line,left+17,y-(size.lines.length-1)*7+4+i*14));
    const muted=Boolean(chosen&&!emphasized);
    markers.push({n,left,top,metrics:size,progressSize:25,muted});
    hits.push({n,x:left,y:top,w:size.width,h:size.height});
  }
  ctx.globalAlpha=1;
  return {markers,hits,empty:topics.length===0};
}
