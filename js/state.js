import {byId, formulas} from './data.js';
import {defaultLanguage,interfaceLanguage} from './interface-language.js';
const key='fractal.library.v1';
const themes=['dark','light','system'];
const filterPanelStates=['auto','open','closed'];
export const readingLabels=Object.freeze({planned:'Буду читати',reading:'Читаю',read:'Прочитано'});
const defaultState=()=>({bookmarks:[],formulas:[],notes:{},highlights:{},history:{},reading:{},collections:[],recent:[],camera:null,
  prefs:{theme:'light',language:defaultLanguage,font:20,leading:1.72,width:71,focus:false,compact:false,menuSide:'left',mapFilters:'auto'}});
const validFormulas=new Set(formulas.map(f=>f.key));
const record=value=>value!==null && typeof value==='object' && !Array.isArray(value);
const bounded=(value,min,max,fallback)=>typeof value==='number' && Number.isFinite(value)?Math.max(min,Math.min(max,value)):fallback;
const cleanText=(value,max)=>typeof value==='string'?value.slice(0,max):'';
const unique=(value,test,max=300)=>Array.isArray(value)?[...new Set(value.filter(test))].slice(0,max):[];
const validId=id=>typeof id==='string' && Object.hasOwn(byId,id);
const cleanRecord=(value,normalize)=>Object.fromEntries(Object.entries(record(value)?value:{}).filter(([id])=>validId(id)).map(([id,val])=>[id,normalize(val)]).filter(([,val])=>val!==null));
const cleanReading=value=>cleanRecord(value,item=>
  record(item)&&Object.hasOwn(readingLabels,item.status)?{status:item.status,time:bounded(item.time,0,8.64e15,0)}:null);
function readingFromStorage(raw){
  try{
    const data=JSON.parse(raw);
    return record(data)?cleanReading(data.reading):null;
  }catch{return null;}
}
function normalize(value){
  const defaults=defaultState(), p=record(value.prefs)?value.prefs:{};
  const collectionIds=new Set();
  return {
    bookmarks:unique(value.bookmarks,validId),
    formulas:unique(value.formulas,id=>validFormulas.has(id)),
    notes:cleanRecord(value.notes,n=>cleanText(n,16000).trim()||null),
    highlights:cleanRecord(value.highlights,items=>{
      const valid=Array.isArray(items)?items.filter(item=>record(item) && /^[a-z][a-z-]*-(?:\d+|solution)$/.test(item.block) && Number.isInteger(item.start) && Number.isInteger(item.end) && item.start>=0 && item.end>item.start && item.end<30000 && typeof item.quote==='string' && item.quote.length<=1500).slice(0,120).map(item=>({...item,language:interfaceLanguage(item.language)})):[];
      return valid.length?valid:null;
    }),
    history:cleanRecord(value.history,h=>record(h)?{time:bounded(h.time,0,8.64e15,0),offset:bounded(h.offset,0,1e7,0),progress:bounded(h.progress,0,100,0)}:null),
    reading:cleanReading(value.reading),
    collections:(Array.isArray(value.collections)?value.collections:[]).slice(0,100).flatMap(c=>{
      if (!record(c)||typeof c.id!=='string'||!/^[a-z0-9-]{1,80}$/.test(c.id)||collectionIds.has(c.id)||!cleanText(c.name,100).trim()) return [];
      collectionIds.add(c.id); return [{id:c.id,name:cleanText(c.name,100).trim(),articles:unique(c.articles,validId)}];
    }),
    recent:unique(value.recent,q=>typeof q==='string' && q.length>0 && q.length<=120,9),
    camera:record(value.camera)?{x:bounded(value.camera.x,-1e6,1e6,0),y:bounded(value.camera.y,-1e6,1e6,0),z:bounded(value.camera.z,.10,7,1),layout:Number.isInteger(value.camera.layout)?value.camera.layout:0,mode:value.camera.mode==='topics'?'topics':'detail'}:null,
    prefs:{
      theme:themes.includes(p.theme)?p.theme:defaults.prefs.theme,
      language:interfaceLanguage(p.language,defaults.prefs.language),
      font:bounded(p.font,16,30,20),leading:bounded(p.leading,1.35,2.16,1.72),width:bounded(p.width,49,86,71),
      focus:p.focus===true,compact:p.compact===true,menuSide:p.menuSide==='right'?'right':defaults.prefs.menuSide,
      mapFilters:filterPanelStates.includes(p.mapFilters)?p.mapFilters:defaults.prefs.mapFilters
    }
  };
}
let persistent=true;
let state=defaultState();
try {const raw=localStorage.getItem(key);if(raw){const value=JSON.parse(raw);if(record(value))state=normalize(value);}}
catch {persistent=false;}
export const getState=()=>state;
export const canPersist=()=>persistent;
export function update(mutator){
  if(persistent){
    try{state.reading=readingFromStorage(localStorage.getItem(key))||state.reading;}catch{}
  }
  mutator(state);
  try {localStorage.setItem(key,JSON.stringify(state));persistent=true;}
  catch {persistent=false;}
  return state;
}
export function toggle(key,id) {
  const active=getState()[key].includes(id);
  update(state=>state[key]=active?state[key].filter(item=>item!==id):[id,...state[key]]);
  return !active;
}
export const readingStatus=id=>state.reading[id]?.status||'';
export function syncReading({key:changedKey,oldValue,newValue,storageArea}){
  if(changedKey!==key||storageArea!==localStorage)return [];
  const previous=readingFromStorage(oldValue)||{},next=newValue===null?{}:readingFromStorage(newValue);
  if(!next)return [];
  state.reading=next;
  return [...new Set([...Object.keys(previous),...Object.keys(next)])].filter(id=>
    previous[id]?.status!==next[id]?.status||previous[id]?.time!==next[id]?.time);
}
export function toggleReadingStatus(id,status){
  if(!validId(id)||!Object.hasOwn(readingLabels,status))return null;
  let next;
  update(current=>{
    next=current.reading[id]?.status===status?'':status;
    if(next)current.reading[id]={status:next,time:Date.now()};
    else delete current.reading[id];
  });
  return next;
}
export function importState(raw){
  const payload=JSON.parse(raw);
  if (!record(payload)||payload.format!=='fractal-library'||payload.version!==1||!record(payload.data)) throw new Error('Формат резервної копії не розпізнано');
  const validated=normalize(payload.data);
  update(current=>Object.assign(current,validated));
}
export function exportState(){
  const object={format:'fractal-library',version:1,exportedAt:new Date().toISOString(),data:state};
  const url=URL.createObjectURL(new Blob([JSON.stringify(object,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='quabla-library.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function setColorTheme(){
  const setting=state.prefs.theme;
  const theme=setting==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):setting;
  const root=document.documentElement;
  if(root.dataset.theme!==theme)root.dataset.theme=theme;
  const favicon=document.getElementById('favicon'),href='assets/branding/mark'+(theme==='light'?'-paper':'')+'.svg';
  if(favicon.getAttribute('href')!==href)favicon.setAttribute('href',href);
  return theme;
}
export function setPreferences(){
  const {prefs}=state;
  const html=document.documentElement;
  setColorTheme();
  html.style.setProperty('--reading-size',prefs.font+'px');
  html.style.setProperty('--reading-leading',prefs.leading);
  html.style.setProperty('--reading-width',prefs.width+'ch');
  const shell=document.getElementById('shell');
  shell.classList.toggle('compact',prefs.compact);
  shell.dataset.menuSide=prefs.menuSide;
}
