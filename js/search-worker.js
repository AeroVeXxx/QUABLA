import {articles,disciplines,loadArticle} from './data.js';
import {find} from './search.js';
import {interfaceLanguage,translationFor} from './interface-language.js';
import {loadContentLocale} from './localized-content.js';
let source;
const indexes=new Map();
self.onmessage=async event=>{
  const {id,query,discipline}=event.data,locale=interfaceLanguage(event.data.locale);
  source ||= Promise.allSettled(articles.map(article=>loadArticle(article.id)));
  if(!indexes.has(locale)){
    const groups=['catalog',...disciplines.map(discipline=>discipline.id)];
    indexes.set(locale,Promise.all([source,loadContentLocale(locale,groups)]).then(([items])=>new Map(
      items.flatMap(item=>{
        if(item.status!=='fulfilled')return [];
        const {id,discipline,sections}=item.value;
        const passages=sections.flatMap(section=>[section.title,...section.paragraphs].map(text=>translationFor(text,locale,discipline)));
        return [[id,passages]];
      })
    )).catch(error=>{indexes.delete(locale);throw error;}));
  }
  try{
    const bodies=await indexes.get(locale);
    self.postMessage({id,results:find(query,discipline,bodies,undefined,locale)});
  }catch{
    self.postMessage({id,results:null});
  }
};
