import {areas,disciplines,edges,relations} from './data.js';

export const layoutVersion = 5;
export const colors={math:'--math',physics:'--physics',cs:'--cs',program:'--program'};
export const all=new Map();
const levels=[[],[],[],[]];
const roots=[[-244,-142],[244,-142],[-244,142],[244,142]];
function add(node,parent=null){
  node.parent=parent;
  node.depth=parent?parent.depth+1:1;
  node.children=[];
  parent?.children.push(node);
  levels[node.depth-1].push(node);
  all.set(node.id,node);
  return node;
}

for(const [index,discipline] of disciplines.entries()){
  const [x,y]=roots[index], sx=Math.sign(x), sy=Math.sign(y);
  const branch=areas.filter(a=>a.discipline===discipline.id).sort((a,b)=>Number(Boolean(b.articles.length))-Number(Boolean(a.articles.length)));
  const root=add({id:discipline.id,title:discipline.title,d:discipline.id,x,y,count:branch.reduce((count,a)=>count+a.articles.length,0),
    olympiad:branch.some(area=>area.articles.some(article=>article.olympiad))});
  let shiftY=38;
  for(let start=0;start<branch.length;start+=2){
    const row=branch.slice(start,start+2).map(area=>{
      const topics=area.topicGroups;
      const sizes=topics.map(topic=>Math.max(136,Math.ceil(topic.articles.length/3)*86+46));
      return {area,topics,sizes,height:Math.max(136,sizes.reduce((sum,n)=>sum+n,0))};
    });
    const rowHeight=Math.max(...row.map(entry=>entry.height));
    row.forEach(({area,topics,sizes,height},column)=>{
      const ax=x+sx*column*420, ay=y+sy*(shiftY+rowHeight/2);
      const section=add({id:area.id,title:area.title,d:root.d,x:ax,y:ay,count:area.articles.length,area,
        olympiad:area.articles.some(article=>article.olympiad)},root);
      let cursor=-height/2;
      topics.forEach(({id,title,articles:items},topicIndex)=>{
        const ty=ay+sy*(cursor+sizes[topicIndex]/2);
        const topic=add({id,title,d:root.d,x:ax,y:ty,count:items.length,olympiad:items.some(article=>article.olympiad)},section);
        cursor+=sizes[topicIndex];
        items.forEach((article,i)=>{
          const rowStart=Math.floor(i/3)*3;
          const columns=Math.min(3,items.length-rowStart), rowCount=Math.ceil(items.length/3);
          const lx=ax+sx*(i%3-(columns-1)/2)*126;
          const ly=ty+sy*(Math.floor(i/3)-(rowCount-1)/2)*86;
          add({id:article.id,title:article.title,d:root.d,x:lx,y:ly,article,olympiad:article.olympiad},topic);
        });
      });
    });
    shiftY+=rowHeight+120;
  }
}

const ladders=[1,1,2,3,3];
export const disciplineNodes=levels[0];
export const detailNames=['Теми за дисциплінами','Розділи','Тематичні гілки','Статті за темами','Картки статей'];
export const detailAt=z=>z<.78?0:z<1.3?1:z<2.02?2:z<3.25?3:4;
export const zoomFor=[.63,.94,1.56,2.32,3.68];
export const descendants=node=>node.children;
export const inLevel=index=>levels[ladders[index]];
const boundsOf=boxes=>boxes.reduce(([x1,y1,x2,y2],[a,b,c,d])=>[Math.min(x1,a),Math.min(y1,b),Math.max(x2,c),Math.max(y2,d)],[Infinity,Infinity,-Infinity,-Infinity]);
const intersects=(a,b)=>a[2]>=b[0]&&a[0]<=b[2]&&a[3]>=b[1]&&a[1]<=b[3];
function makeIndex(items,boxOf){
  function build(entries){
    const box=boundsOf(entries.map(e=>e.box));
    if(entries.length<=8)return {box,entries};
    const axis=box[2]-box[0]>=box[3]-box[1]?0:1;
    entries.sort((a,b)=>a.box[axis]+a.box[axis+2]-b.box[axis]-b.box[axis+2]);
    const mid=entries.length>>1;
    return {box,left:build(entries.slice(0,mid)),right:build(entries.slice(mid))};
  }
  const root=build(items.map(item=>({item,box:boxOf(item)})));
  return box=>{
    const matches=[];
    function query(node){
      if(!intersects(node.box,box))return;
      if(node.entries){
        for(const entry of node.entries)if(intersects(entry.box,box))matches.push(entry.item);
      }else{query(node.left);query(node.right);}
    }
    query(root);
    return matches;
  };
}
const nodeIndexes=levels.map(nodes=>makeIndex(nodes,n=>[n.x,n.y,n.x,n.y]));
export const visibleNodes=(index,bounds)=>nodeIndexes[ladders[index]](bounds);
function ancestor(node,depth){while(node?.depth>depth)node=node.parent;return node;}
const edgeBounds=({a,b})=>[Math.min(a.x,b.x),Math.min(a.y,b.y),Math.max(a.x,b.x),Math.max(a.y,b.y)];
const edgeIndexes=levels.map((_,level)=>{
  const pairs=new Map();
  for(const [from,to,type] of edges){
    const a=ancestor(all.get(from),level+1), b=ancestor(all.get(to),level+1);
    if(!a||!b||a===b)continue;
    const id=a.id<b.id?a.id+'|'+b.id:b.id+'|'+a.id;
    if(!pairs.has(id))pairs.set(id,{a,b,type,types:new Set(),cross:a.d!==b.d,count:0});
    const edge=pairs.get(id);
    edge.types.add(type);
    edge.count++;
  }
  return makeIndex([...pairs.values()],edgeBounds);
});
export const visibleEdges=(index,bounds)=>edgeIndexes[ladders[index]](bounds);
const bounds=boundsOf([...all.values()].map(n=>[n.x,n.y,n.x,n.y]));
export const graphBounds=[bounds[0]-132,bounds[1]-90,bounds[2]+132,bounds[3]+90];
export const overviewBounds=boundsOf(levels[1].filter(node=>node.count).map(n=>[n.x,n.y,n.x,n.y]));
export const edgeStyle=type=>relations[type]?.dash??[];
