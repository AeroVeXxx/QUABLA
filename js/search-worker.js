import {articles,loadArticle} from './data.js';
import {find} from './search.js';
let index;
self.onmessage=async event=>{
  const {id,query,discipline}=event.data;
  index ||= Promise.allSettled(articles.map(article=>loadArticle(article.id))).then(items=>new Map(
    items.flatMap(item=>item.status==='fulfilled'?[[item.value.id,item.value.sections.flatMap(section=>[section.title,...section.paragraphs])]]:[])
  ));
  const bodies=await index;
  self.postMessage({id,results:find(query,discipline,bodies)});
};