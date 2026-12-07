import {$,escape} from './ui.js';
import {getInterfaceLanguage} from './interface-language.js';

const numberFormats=new Map();
const siUnits={м:'m',см:'cm',с:'s','с⁻¹':'s⁻¹','мм²/с':'mm²/s','Гц':'Hz','Н':'N',В:'V','кОм':'kΩ','мкФ':'µF','мА':'mA','мкДж':'µJ'};
export function metric(value,unit='',precision=2){
  const locale=getInterfaceLanguage();
  if(!numberFormats.has(locale))numberFormats.set(locale,new Intl.NumberFormat(locale,{maximumFractionDigits:3}));
  const symbol=locale==='uk'||locale==='ru'?unit:siUnits[unit]??unit;
  return numberFormats.get(locale).format(Number(value.toFixed(precision)))+(symbol?' '+symbol:'');
}

export const plotBounds={left:59,right:462,top:16,bottom:137};
export const mix=(a,b,t)=>a+(b-a)*t;
const ticks=(a,b)=>Array.from({length:5},(_,i)=>mix(a,b,i/4));

export function plotGrid(title,domain,range,unitX,unitY){
  const {left,right,top,bottom}=plotBounds;
  const xTicks=ticks(left,right).map((x,i)=>'<path class="diagram-rule" d="M'+x+' '+top+'V'+bottom+'"/><text class="diagram-muted" data-axis-x="'+i+'" text-anchor="middle" x="'+x+'" y="157">'+escape(metric(mix(domain[0],domain[1],i/4),i===4?unitX:'',1))+'</text>').join('');
  const yTicks=ticks(bottom,top).map((y,i)=>'<path class="diagram-rule" d="M'+left+' '+y+'H'+right+'"/><text class="diagram-muted" data-axis-y="'+i+'" text-anchor="end" x="'+(left-7)+'" y="'+(y+4)+'">'+escape(metric(mix(range[0],range[1],i/4),i===4?unitY:'',0))+'</text>').join('');
  return '<svg class="lab-chart-svg" viewBox="0 0 490 169" role="img" aria-label="'+escape(title)+'"><g fill="none">'+xTicks+yTicks+'</g><path class="lab-reference"/><path class="lab-current"/><line class="lab-cursor" y1="'+top+'" y2="'+bottom+'"/><circle class="lab-dot" r="4"/></svg>';
}

export function labelAxis(chart,axis,range,unit,precision=1){
  const ticks=chart.querySelectorAll('[data-axis-'+axis+']');
  ticks.forEach((tick,i)=>{tick.textContent=metric(mix(range[0],range[1],i/4),i===4?unit:'',precision);});
}

export function curve(values,min,max){
  const {left,right,top,bottom}=plotBounds;
  return Array.from(values,(v,i)=>(i?'L':'M')+mix(left,right,i/(values.length-1)).toFixed(1)+' '+mix(bottom,top,(v-min)/(max-min)).toFixed(1)).join('');
}
export function pointAt(circle,progress,value,min,max){
  const {left,right,top,bottom}=plotBounds;
  circle.setAttribute('cx',mix(left,right,progress));
  circle.setAttribute('cy',mix(bottom,top,(value-min)/(max-min)));
}
export function placeLine(line,x1,y1,x2,y2){
  line.setAttribute('x1',x1);line.setAttribute('y1',y1);
  line.setAttribute('x2',x2);line.setAttribute('y2',y2);
}
export function visible(node,display){node.style.display=display?'':'none';}
export function setMetric(root,key,value){
  const node=$('[data-reading='+key+']',root);
  if(node.textContent!==value)node.textContent=value;
}
