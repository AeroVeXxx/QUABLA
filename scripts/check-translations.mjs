import {readFile} from 'node:fs/promises';
import {articles,areas,disciplines,glossary,loadArticle,routes,studyPaths} from '../js/data.js';
import {languages} from '../js/interface-language.js';
import messages from '../js/interface-messages.js';
import {practiceFor} from '../js/learning-resources.js';

const localeNames=Object.keys(languages).filter(locale=>locale!=='uk');
const groups=['catalog',...disciplines.map(({id})=>id)];
const root=new URL('../content/locales/',import.meta.url);
const notation=/\$[^$\r\n]+\$|`[^`\r\n]+`|https?:\/\/[^\s<>"»]+/g;

globalThis.fetch=async url=>new Response(await readFile(url));
const contents=await Promise.all(articles.map(({id})=>loadArticle(id)));
const expected=new Map(groups.map(group=>[group,new Set()]));
function requireText(group,...values){
  for(const value of values){
    if(typeof value==='string'&&/\p{Script=Cyrillic}/u.test(value.replace(notation,''))){
      expected.get(group).add(value.trim());
    }
  }
}
for(const discipline of disciplines)requireText('catalog',discipline.title,discipline.description);
for(const area of areas)requireText('catalog',area.title,...area.planned);
for(const [term,description] of glossary)requireText('catalog',term,description);
for(const path of [...routes,...studyPaths])requireText('catalog',path.title,path.description,...(path.notes??[]));
for(const article of contents){
  const {discipline,diagram,sections,formulas,references}=article;
  requireText('catalog',article.title,article.summary,article.subcategory,...article.keywords,...article.background);
  for(const formula of formulas){
    requireText('catalog',formula.name,formula.meaning,formula.conditions,formula.plain,...formula.symbols.map(([,label])=>label));
  }
  requireText(discipline,diagram?.[1]);
  for(const [title,,note] of [...references,...(article.practice??practiceFor(article.id))])requireText(discipline,title,note);
  for(const section of sections){
    const solution=Array.isArray(section.solution)?section.solution:[section.solution];
    requireText(discipline,section.title,...section.paragraphs,...solution);
  }
}
const errors=[];
for(const [index,locale] of localeNames.entries()){
  const packs=Object.fromEntries(await Promise.all(groups.map(async group=>[
    group,JSON.parse(await readFile(new URL(locale+'/'+group+'.json',root),'utf8'))
  ])));
  for(const group of groups){
    for(const text of expected.get(group)){
      const value=messages[text]?.[index]??packs[group][text]??packs.catalog[text];
      if(typeof value!=='string'||!value.trim())errors.push(locale+'/'+group+' missing '+text.slice(0,110));
    }
    for(const [text,value] of Object.entries(packs[group])){
      const before=(text.match(notation)??[]).sort();
      const after=(value.match(notation)??[]).sort();
      if(before.length!==after.length||before.some((token,i)=>token!==after[i])){
        errors.push(locale+'/'+group+' changed notation in '+text.slice(0,110));
      }
    }
  }
}
if(errors.length){
  console.error(errors.slice(0,60).join('\n'));
  process.exitCode=1;
}else console.log('Verified '+articles.length+' articles and catalog entries in '+localeNames.length+' translations.');
