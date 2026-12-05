import {articles,byDiscipline,glossary} from './data.js';
import {getInterfaceLanguage,translationFor} from './interface-language.js';
export const normalize = s => String(s).toLocaleLowerCase('uk').normalize('NFKC')
  .replace(/[’'`ʼ]/g,'').replace(/[іи]й\b/g,'ий')
  .replace(/[áéíóúü]/g,char=>char.normalize('NFD')[0])
  .replace(/[\u0300-\u036f]/g,'').replace(/[\s]+/g,' ').trim();
const words = s => normalize(s).match(/[\p{L}\p{N}]+/gu)||[];
const catalogIndexes=new Map();
function indexFor(locale){
  if(!catalogIndexes.has(locale)){
    const text=value=>translationFor(value,locale);
    const both=values=>values.flatMap(value=>[value,text(value)]).join(' ');
    catalogIndexes.set(locale,articles.map(a=>{
      const terms=glossary.filter(([, ,id])=>id===a.id).flatMap(([title,definition])=>[title,definition]);
      const heading=normalize(both([a.title,...a.keywords,...terms,a.category,a.subcategory,byDiscipline[a.discipline].title]));
      const formula=normalize(both(a.formulas.flatMap(f=>[f.tex,f.name,f.plain])));
      return {a,title:normalize(text(a.title)),heading,formula,tokens:[...new Set(words(heading))],
        summary:normalize(both([a.summary])),description:text(a.summary)};
    }));
  }
  return catalogIndexes.get(locale);
}
function near(a,b){
  if (Math.abs(a.length-b.length)>1 || a.length<4) return false;
  let i=0,j=0,used=false;
  while(i<a.length && j<b.length){
    if(a[i]===b[j]){i++;j++;continue;}
    if(used)return false;
    used=true;
    if(a.length===b.length && a[i]===b[j+1] && a[i+1]===b[j]){i+=2;j+=2;}
    else if(a.length>b.length)i++;
    else if(a.length<b.length)j++;
    else {i++;j++;}
  }
  return !used || (i===a.length && j===b.length);
}
export function find(query,discipline='',bodies=new Map(),limit=articles.length,locale=getInterfaceLanguage()){
  const q=normalize(query), terms=words(q);
  if (!q) return articles.filter(a=>!discipline||a.discipline===discipline).slice(0,limit).map(a=>({id:a.id,snippet:translationFor(a.summary,locale)}));
  return indexFor(locale).flatMap(item=>{
    const {a,title,heading,formula,summary,tokens,description}=item;
    if (discipline && a.discipline!==discipline) return [];
    const passages=bodies.get(a.id)||[];
    const snippet=passages.find(p=>normalize(p).includes(q)) || passages.find(p=>terms.length>1 && terms.every(t=>normalize(p).includes(t)));
    let score=0;
    if(title===q)score+=140;
    if(title.includes(q))score+=65;
    if(heading.includes(q))score+=35;
    if(formula.includes(q))score+=29;
    if(summary.includes(q))score+=18;
    if(snippet)score+=12;
    if(terms.length) {
      const matches=terms.map(t=>title.includes(t)?13:heading.includes(t)?9:formula.includes(t)?6:summary.includes(t)?5:tokens.some(v=>near(t,v))?3:0);
      if(matches.every(Boolean))score+=matches.reduce((sum,item)=>sum+item,0);
    }
    if(!score) return [];
    const source=snippet||description;
    const at=Math.max(0,normalize(source).indexOf(q)-42);
    return [{id:a.id,score,snippet:(at?'…':'')+source.slice(at,at+185)+(source.length>at+185?'…':'')}];
  }).sort((a,b)=>b.score-a.score).slice(0,limit);
}
let worker, request=0;
const pending=new Map();
export function fullSearch(query,discipline){
  const locale=getInterfaceLanguage();
  if(!query.trim()) return Promise.resolve(find(query,discipline,undefined,undefined,locale));
  const fallback=()=>find(query,discipline,undefined,undefined,locale);
  try{
    if(!worker){
      worker=new Worker(new URL('./search-worker.js',import.meta.url),{type:'module'});
      worker.onmessage=event=>{const {id,results}=event.data;pending.get(id)?.(results);pending.delete(id);};
      worker.onerror=()=>{for(const finish of pending.values())finish(null);pending.clear();worker.terminate();worker=null;};
    }
    return new Promise(resolve=>{const id=++request;pending.set(id,results=>resolve(results||fallback()));worker.postMessage({id,query,discipline,locale});});
  }catch{return Promise.resolve(fallback());}
}
