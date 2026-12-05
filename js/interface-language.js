import messages from './interface-messages.js';

export const languages={uk:'Українська',en:'English',ru:'Русский'};
export const interfaceLanguage=value=>typeof value==='string'&&Object.hasOwn(languages,value)?value:'uk';

const attributes=['aria-label','aria-description','title','placeholder'];
// Scientific titles, article text and user notes retain their original language.
const originalContent='[data-original-language],script,style,template,pre,code,.katex,.stored-note,.quote-link,'+
  '.article-header h1,.article-lead,.reader-text [data-block],.article-tile h3,.article-tile p,'+
  '.toc [data-jump]:not([data-jump=references]),.map-peek-title,.map-topic-label-text,.topic-remaining-header h2,'+
  '.tracked-article strong,.palette-item > span,#reader-collection option';
const originals=new WeakMap();
const russianPlural=new Intl.PluralRules('ru');
let currentLanguage='uk',changes;

function counted(number,english,russian){
  const count=Number(number);
  if(currentLanguage==='en')return number+' '+english[Number(count!==1)];
  return number+' '+russian[russianPlural.select(count)];
}

function variableMessage(source){
  const english=currentLanguage==='en';
  const topics=n=>counted(n,['topic','topics'],{one:'тема',few:'темы',many:'тем',other:'темы'});
  const articles=n=>counted(n,['article','articles'],{one:'статья',few:'статьи',many:'статей',other:'статьи'});
  const connections=n=>counted(n,['connection','connections'],{one:'связь',few:'связи',many:'связей',other:'связи'});
  let match;
  if((match=source.match(/^(\d+) (?:тема|теми|тем)(?: · (\d+) зв’яз(?:ок|ки|ків)| · (\d+) стат(?:тя|ті|ей))?$/))){
    return topics(match[1])+(match[2]?' · '+connections(match[2]):match[3]?' · '+articles(match[3]):'');
  }
  if((match=source.match(/^(\d+) з (\d+) прочитано$/)))return match[1]+(english?' of ':' из ')+match[2]+(english?' read':' прочитано');
  if((match=source.match(/^(\d+) хв читання$/)))return match[1]+(english?' min read':' мин чтения');
  if((match=source.match(/^(.*?)(\d+) хв$/)))return match[1]+match[2]+(english?' min':' мин');
  if((match=source.match(/^Результатів: (\d+)( · застосовано фільтри)?$/))){
    return (english?'Results: ':'Результатов: ')+match[1]+(match[2]?(english?' · filters applied':' · с фильтрами'):'');
  }
  if((match=source.match(/^Теми \((\d+)\)(?: · Статті \((\d+)\))?$/))){
    return topics(match[1])+(match[2]?' · '+articles(match[2]):'');
  }
  if((match=source.match(/^Розділи · вибрано (\d+)$/)))return english?'Sections · '+match[1]+' selected':'Разделы · выбрано '+match[1];
  if((match=source.match(/^Ще (\d+)$/)))return english?match[1]+' more':'Ещё '+match[1];
  if((match=source.match(/^Назви (\d+)$/)))return english?'Labels '+match[1]:'Названия '+match[1];
  if((match=source.match(/^Показати додаткові зв’язки \((\d+)\)$/)))return english?'Show additional connections ('+match[1]+')':'Показать дополнительные связи ('+match[1]+')';
  if((match=source.match(/^Показати всі зв’язки · ще (\d+)$/)))return english?'Show all connections · '+match[1]+' more':'Показать все связи · ещё '+match[1];
  if((match=source.match(/^Крок (\d+)$/)))return (english?'Step ':'Шаг ')+match[1];
  if((match=source.match(/^(\d+ · )(.+)$/))&&Object.hasOwn(messages,match[2]))return match[1]+translateText(match[2]);
  if((match=source.match(/^Відкрити модель · (.+)$/)))return (english?'Open simulation · ':'Открыть симуляцию · ')+translateText(match[1]);
  if((match=source.match(/^Статус читання «(.+)» — (.+)$/))){
    return (english?'Reading status for “'+match[1]+'”':'Статус чтения «'+match[1]+'»')+' — '+translateText(match[2]);
  }
}

export function translateText(value){
  if(currentLanguage==='uk'||!value)return value;
  const source=value.trim();
  const message=Object.hasOwn(messages,source)?messages[source][currentLanguage==='en'?0:1]:variableMessage(source);
  return message?value.replace(source,()=>message):value;
}

function translateValue(node,attribute){
  const read=attribute?node.getAttribute(attribute):node.nodeValue;
  if(!read)return;
  let values=originals.get(node);
  const saved=values?.get(attribute);
  const source=saved?.translated===read?saved.source:read;
  const translated=translateText(source);
  if(translated===source&&!saved)return;
  if(!values){values=new Map();originals.set(node,values);}
  values.set(attribute,{source,translated});
  if(translated===read)return;
  if(attribute)node.setAttribute(attribute,translated);
  else node.nodeValue=translated;
}

function translateBranch(node){
  if(node.nodeType===Node.TEXT_NODE){translateValue(node,null);return;}
  if(node.nodeType!==Node.ELEMENT_NODE||node.matches(originalContent))return;
  for(const attribute of attributes)if(node.hasAttribute(attribute))translateValue(node,attribute);
  if(node.tagName==='TEXTAREA')return;
  for(const child of node.childNodes)translateBranch(child);
}

function observe(){
  if(currentLanguage==='uk')return;
  changes??=new MutationObserver(translateChanges);
  changes.observe(document.body,{
    subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes
  });
}

function translateChanges(records){
  changes.disconnect();
  for(const {type,target,attributeName,addedNodes} of records){
    const element=target.nodeType===Node.ELEMENT_NODE?target:target.parentElement;
    if(!element?.isConnected||element.closest(originalContent))continue;
    if(type==='attributes')translateValue(target,attributeName);
    else if(element.tagName!=='TEXTAREA'){
      if(type==='characterData')translateBranch(target);
      else for(const node of addedNodes)if(node.isConnected)translateBranch(node);
    }
  }
  observe();
}

export function setInterfaceLanguage(value){
  const language=interfaceLanguage(value);
  document.documentElement.lang=language;
  if(currentLanguage===language)return;
  currentLanguage=language;
  changes?.disconnect();
  translateBranch(document.body);
  observe();
}
