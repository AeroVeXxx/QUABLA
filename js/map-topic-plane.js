import {disciplines} from './data.js';
import {inLevel} from './graph-layout.js';
import {topicEdges} from './topic-network.js';
import {topicInProgress,topicProgress} from './topic-progress.js';

export const mapTopics=inLevel(2);
export const topicLabelsScale=.86;
const columnOffsets=[0,9,4,12,6];
const degree=new Map(mapTopics.map(n=>[n,0]));
for(const {source,topic} of topicEdges){
  const weight=source.d===topic.d?1:2;
  degree.set(source,degree.get(source)+weight);
  degree.set(topic,degree.get(topic)+weight);
}

const groups=disciplines.map(d=>({...d,topics:mapTopics.filter(n=>n.d===d.id).sort((a,b)=>degree.get(b)-degree.get(a))}));

function wrapTitle(text,maxWidth,measure){
  const lines=[];
  let line='';
  for(const word of text.split(' ')){
    const next=line?line+' '+word:word;
    if(measure(next)<=maxWidth){line=next;continue;}
    if(line)lines.push(line);
    line='';
    if(measure(word)<=maxWidth*1.22){line=word;continue;}
    for(const letter of word){
      if(line&&measure(line+letter)>maxWidth){lines.push(line);line='';}
      line+=letter;
    }
  }
  if(line)lines.push(line);
  return lines;
}

export function layoutTopicPlane(ctx,width,height){
  const narrow=width<590;
  const fontSize=narrow?11:12, progressSize=narrow?17:24, lineHeight=fontSize+2;
  const textLeft=narrow?9:15, textRight=progressSize+7;
  const verticalPadding=narrow?4:6;
  ctx.font='650 '+fontSize+'px "Golos Text", sans-serif';
  const widths=new Map();
  function measure(text){
    if(!widths.has(text))widths.set(text,ctx.measureText(text).width);
    return widths.get(text);
  }

  function pack(virtualWidth,across,regionWidth,gap,columns){
    const columnWidth=regionWidth/columns;
    const maxText=columnWidth-7-textLeft-textRight;
    const points=new Map(), regions=[];
    let y=0;
    for(let index=0;index<groups.length;index+=across){
      let nextY=y;
      groups.slice(index,index+across).forEach((group,regionIndex)=>{
        const x=regionIndex*(regionWidth+gap);
        regions.push({...group,x:x+regionWidth/2,y:y+11});
        const lengths=Array.from({length:columns},(_,i)=>y+18+columnOffsets[i%columnOffsets.length]);
        for(const n of group.topics){
          const lines=wrapTitle(n.title,maxText,measure);
          const textWidth=Math.ceil(Math.min(maxText,Math.max(...lines.map(measure))));
          const size={width:textWidth+textLeft+textRight,
            height:Math.max(progressSize,lines.length*lineHeight)+verticalPadding,lines,textWidth};
          const column=lengths.indexOf(Math.min(...lengths));
          const drift=(degree.get(n)%3-1)*Math.min(5,(columnWidth-size.width-5)/2);
          points.set(n,{x:x+columnWidth*(column+.5)+drift,y:lengths[column]+size.height/2,size});
          lengths[column]+=size.height+(narrow?4:5);
        }
        nextY=Math.max(nextY,...lengths);
      });
      y=nextY+gap;
    }
    return {points,regions,width:virtualWidth,height:y-gap};
  }

  function fitAt(scale){
    const virtualWidth=width/scale;
    const bands=width>=670?[2]:width>=500?[2,1]:[1];
    const minColumnWidth=textLeft+textRight+7+(narrow?76:80);
    for(const across of bands){
      const gap=narrow?9:22;
      const regionWidth=(virtualWidth-gap*(across-1))/across;
      const preferred=regionWidth<250?2:3;
      for(const columns of [preferred,preferred+1,preferred+2,preferred-1]){
        if(regionWidth/columns<minColumnWidth)continue;
        const candidate=pack(virtualWidth,across,regionWidth,gap,columns);
        if(candidate.height*scale<=height)return candidate;
      }
    }
    return null;
  }

  let scale=1,best=fitAt(scale);
  if(!best){
    let low=0,high=1;
    for(let step=0;step<7;step++){
      const next=(low+high)/2;
      const candidate=fitAt(next);
      if(candidate){best=candidate;low=next;}
      else high=next;
    }
    scale=low;
  }
  if(!best){
    best=pack(width,1,width,9,1);
    scale=Math.min(1,height/best.height);
  }
  const centered=({x,y})=>({x:(x-best.width/2)*scale,y:(y-best.height/2)*scale});
  const points=new Map([...best.points].map(([n,point])=>[n,{...point,...centered(point)}]));
  const regions=best.regions.map(region=>({...region,...centered(region)}));
  const edges=topicEdges.map(edge=>{
    const a=points.get(edge.source),b=points.get(edge.topic);
    return {edge,cost:Math.hypot(a.x-b.x,a.y-b.y)/(1+Math.min(edge.evidence.length,5)*.13)};
  }).sort((a,b)=>a.cost-b.cost).map(({edge})=>edge);
  return {points,regions,edges,scale,fontSize,lineHeight,progressSize,textLeft,
    bounds:[-best.width*scale/2,-best.height*scale/2,best.width*scale/2,best.height*scale/2]};
}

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

export function drawTopicPlane(ctx,{screen,width,height,zoom,color,discipline,started,type,chosen,over,layout}){
  const topics=mapTopics.filter(n=>matchesTopic(n,discipline,started));
  const visible=new Set(topics);
  const connections=layout.edges.filter(({source,topic,evidence})=>visible.has(source)&&visible.has(topic)&&
    (!type||type==='all'||(type==='cross'?source.d!==topic.d:evidence.some(item=>item.type===type))));
  const active=edge=>edge.source===chosen||edge.topic===chosen;
  const focus=new Set(connections.filter(active).flatMap(({source,topic})=>[source,topic]));
  const project=node=>{const {x,y}=layout.points.get(node);return screen(x,y);};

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
  for(const edge of ambientEdges(connections))if(!active(edge))edgePath(edge,chosen ? .095 : .31);
  ctx.lineWidth=2;
  for(const edge of connections)if(active(edge))edgePath(edge,.93);
  ctx.globalAlpha=1;

  const compact=zoom<topicLabelsScale;
  const factor=layout.scale*Math.min(zoom,1.2);
  ctx.font='700 '+(compact?11:11*factor)+'px "Golos Text", sans-serif';ctx.textAlign='center';
  for(const region of layout.regions){
    if(!topics.some(n=>n.d===region.id))continue;
    const [x,y]=screen(region.x,region.y);
    ctx.fillStyle=color[region.id];ctx.globalAlpha=chosen&&chosen.d!==region.id ? .4 : .86;
    ctx.fillText(region.title,x,y);
  }

  const markers=[],hits=[];
  const font='650 '+layout.fontSize*factor+'px "Golos Text", sans-serif';
  const lineHeight=layout.lineHeight*factor;
  for(const n of topics){
    const [x,y]=project(n);
    const base=layout.points.get(n).size;
    const size={width:base.width*factor,height:base.height*factor};
    const left=x-size.width/2,top=y-size.height/2;
    if(left+size.width<0||left>width||top+size.height<0||top>height)continue;
    const emphasized=n===chosen||focus.has(n)||n===over;
    ctx.globalAlpha=chosen&&!emphasized ? .32 : 1;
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
    ctx.fillStyle=n===chosen?color.fields[n.d]:color.alt;
    ctx.beginPath();ctx.roundRect(left,top,size.width,size.height,6);ctx.fill();
    if(!emphasized)ctx.strokeStyle=color.line;
    ctx.stroke();
    ctx.fillStyle=color[n.d];ctx.beginPath();ctx.arc(left+layout.textLeft*factor*.52,y,Math.max(1.25,2.3*factor),0,Math.PI*2);ctx.fill();
    ctx.font=font;ctx.textAlign='left';ctx.fillStyle=color.ink;
    base.lines.forEach((line,i)=>ctx.fillText(line,left+layout.textLeft*factor,
      y-(base.lines.length-1)*lineHeight/2+4*factor+i*lineHeight,base.textWidth*factor));
    const muted=Boolean(chosen&&!emphasized);
    markers.push({n,left,top,metrics:size,progressSize:layout.progressSize*factor,progressInset:5*factor,muted});
    hits.push({n,x:left,y:top,w:size.width,h:size.height});
  }
  ctx.globalAlpha=1;
  return {markers,hits,empty:topics.length===0};
}
