import {escape} from './ui.js';

export const degrees=Math.PI/180;
export const range=(key,label,value,min,max,step=1,unit='')=>({key,label,value,min,max,step,unit});
export const point=(origin,length,angle)=>[origin[0]+length*Math.cos(angle),origin[1]+length*Math.sin(angle)];
export const middle=(a,b,t=.5)=>a.map((value,i)=>value+(b[i]-value)*t);
const xy=point=>point.map(value=>Number(value.toFixed(2))).join(' ');
export const path=(d,style='shape')=>`<path class="ld-${style}" d="${d}"/>`;
export const line=(a,b,style)=>path(`M${xy(a)} L${xy(b)}`,style);
export const poly=(points,style,closed=false)=>path(`M${points.map(xy).join(' L')}${closed?' Z':''}`,style);
export const dot=([x,y],r=3,style='dot')=>`<circle class="ld-${style}" cx="${x}" cy="${y}" r="${r}"/>`;
export const ellipse=([x,y],rx,ry,style='shape')=>`<ellipse class="ld-${style}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
export const rect=([x,y],width,height,style='fill')=>`<rect class="ld-${style}" x="${x}" y="${y}" width="${width}" height="${height}" rx="3"/>`;
export const label=([x,y],value,align='middle')=>`<text class="ld-label" x="${x}" y="${y}" text-anchor="${align}">${escape(String(value))}</text>`;
export const arc=(center,r,from,to,style='accent')=>path(`M${xy(point(center,r,from))} A${r} ${r} 0 ${Math.abs(to-from)>Math.PI?1:0} ${to>from?1:0} ${xy(point(center,r,to))}`,style);

export function arrow(start,end,style='accent'){
  const length=Math.hypot(end[0]-start[0],end[1]-start[1]);
  if(length<1)return '';
  const angle=Math.atan2(end[1]-start[1],end[0]-start[0]);
  const head=Math.min(9,length*.38);
  return line(start,end,style)+poly([point(end,head,angle+2.65),end,point(end,head,angle-2.65)],style);
}

export function fit(points,width=298,height=136,center=[210,106]){
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const scale=Math.min(width/(maxX-minX||1),height/(maxY-minY||1));
  return points.map(([x,y])=>[center[0]+scale*(x-(minX+maxX)/2),center[1]-scale*(y-(minY+maxY)/2)]);
}

export function segmentLabel(a,b,value,offset=14){
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
  return label(point(middle(a,b),offset,angle+Math.PI/2),value);
}

export function chart(xMin,xMax,yMin,yMax,xName,yName){
  const x=value=>58+304*(value-xMin)/(xMax-xMin);
  const y=value=>172-134*(value-yMin)/(yMax-yMin);
  const project=([a,b])=>[x(a),y(b)];
  const xAxis=y(Math.max(yMin,Math.min(yMax,0)));
  const yAxis=x(Math.max(xMin,Math.min(xMax,0)));
  const axes=arrow([51,xAxis],[374,xAxis],'axis')+arrow([yAxis,181],[yAxis,27],'axis')+
    label([390,xAxis+5],xName)+label([yAxis,20],yName);
  return {project,axes};
}

export const sample=(from,to,calculate,count=64)=>Array.from({length:count+1},(_,i)=>{
  const x=from+(to-from)*i/count;
  return [x,calculate(x)];
});
