import messages from './interface-messages.js';

export const languages={uk:'Українська',en:'English',ru:'Русский','zh-Hans':'简体中文',ja:'日本語',es:'Español'};
export const interfaceLanguage=value=>typeof value==='string'&&Object.hasOwn(languages,value)?value:'uk';

const attributes=['aria-label','aria-description','title','placeholder'];
// Scientific titles, article text and user notes retain their original language.
const originalContent='[data-original-language],script,style,template,pre,code,.katex,.stored-note,.quote-link,'+
  '.article-header h1,.article-lead,.reader-text [data-block],.article-tile h3,.article-tile p,'+
  '.toc [data-jump]:not([data-jump=references]),.map-peek-title,.map-topic-label-text,.topic-remaining-header h2,'+
  '.tracked-article strong,.palette-item > span,#reader-collection option';
const originals=new WeakMap();
const messageLocales=['en','ru','zh-Hans','ja','es'];
const pluralRules=Object.fromEntries(messageLocales.map(locale=>[locale,new Intl.PluralRules(locale)]));
const counts={
  topics:{
    one:['{0} topic','{0} тема',null,null,'{0} tema'],few:[null,'{0} темы'],many:[null,'{0} тем'],
    other:['{0} topics','{0} темы','{0} 个主题','{0}件のトピック','{0} temas']
  },
  articles:{
    one:['{0} article','{0} статья',null,null,'{0} artículo'],few:[null,'{0} статьи'],many:[null,'{0} статей'],
    other:['{0} articles','{0} статьи','{0} 篇文章','{0}件の記事','{0} artículos']
  },
  connections:{
    one:['{0} connection','{0} связь',null,null,'{0} conexión'],few:[null,'{0} связи'],many:[null,'{0} связей'],
    other:['{0} connections','{0} связи','{0} 条关联','{0}件の関連','{0} conexiones']
  },
  materials:{
    one:['{0} item','{0} материал',null,null,'{0} elemento'],few:[null,'{0} материала'],many:[null,'{0} материалов'],
    other:['{0} items','{0} материала','{0} 项资料','{0}件の資料','{0} elementos']
  }
};
const phrases={
  progress:['{0} of {1} read','{0} из {1} прочитано','已读 {0}/{1} 篇','{1}件中{0}件読了','{0} de {1} leídos'],
  percentage:['{0}% read','{0}% прочитано','已读 {0}%','{0}% 読了','{0}% leído'],
  readTime:['{0} min read','{0} мин чтения','阅读约 {0} 分钟','読了まで約{0}分','{0} min de lectura'],
  minutes:['{0} min','{0} мин','{0} 分钟','{0}分','{0} min'],
  results:['Results: {0}','Результатов: {0}','{0} 条结果','検索結果：{0}件','Resultados: {0}'],
  filteredResults:['Results: {0} · filters applied','Результатов: {0} · с фильтрами','{0} 条结果 · 已筛选','検索結果：{0}件（フィルター適用中）','Resultados: {0} · filtros aplicados'],
  sections:['Sections · {0} selected','Разделы · выбрано {0}','栏目 · 已选 {0} 个','分野（{0}件選択中）','Secciones · {0} seleccionadas'],
  more:['{0} more','Ещё {0}','另有 {0} 项','ほか{0}件','{0} más'],
  labels:['Labels {0}','Названия {0}','标签 {0}','ラベル {0}','Etiquetas {0}'],
  additional:['Show additional connections ({0})','Показать дополнительные связи ({0})','显示更多关联（{0} 条）','ほかの関連を表示（{0}件）','Mostrar más conexiones ({0})'],
  showAll:['Show all connections · {0} more','Показать все связи · ещё {0}','显示所有关联 · 另有 {0} 条','すべての関連を表示（残り{0}件）','Mostrar todas las conexiones · {0} más'],
  step:['Step {0}','Шаг {0}','第 {0} 步','手順 {0}','Paso {0}'],
  simulation:['Open simulation · {0}','Открыть симуляцию · {0}','打开模拟 · {0}','シミュレーションを開く · {0}','Abrir simulación · {0}'],
  currentAngle:['Current angle: {0}','Текущий угол: {0}','当前角度：{0}','現在の角度：{0}','Ángulo actual: {0}'],
  temperatures:['Temperature: left end {0}, center {1}, right end {2}','Температура: левый конец {0}, центр {1}, правый конец {2}','温度：左端 {0}，中心 {1}，右端 {2}','温度：左端 {0}、中央 {1}、右端 {2}','Temperatura: extremo izquierdo {0}, centro {1}, extremo derecho {2}'],
  readingStatus:['Reading status for “{0}” — {1}','Статус чтения «{0}» — {1}','《{0}》的阅读状态：{1}','「{0}」の読書状況：{1}','Estado de lectura de «{0}»: {1}']
};
let currentLanguage='uk',changes;

function variableMessage(source,localeIndex){
  const format=(key,...values)=>phrases[key][localeIndex].replace(/\{(\d)\}/g,(_,index)=>values[index]);
  const count=(key,number)=>{
    const variants=counts[key],plural=pluralRules[currentLanguage].select(Number(number));
    const template=variants[plural]?.[localeIndex]??variants.other[localeIndex];
    return template.replace('{0}',number);
  };
  let match;
  if((match=source.match(/^(\d+) (?:тема|теми|тем)(?: · (\d+) зв’яз(?:ок|ки|ків)| · (\d+) стат(?:тя|ті|ей))?$/))){
    return count('topics',match[1])+(match[2]?' · '+count('connections',match[2]):match[3]?' · '+count('articles',match[3]):'');
  }
  if((match=source.match(/^(\d+) з (\d+) прочитано$/)))return format('progress',match[1],match[2]);
  if((match=source.match(/^(.*?)(\d+)% прочитано$/)))return match[1]+format('percentage',match[2]);
  if((match=source.match(/^(\d+) матеріал(?:ів|и)?$/)))return count('materials',match[1]);
  if((match=source.match(/^(\d+) хв читання$/)))return format('readTime',match[1]);
  if((match=source.match(/^(.*?)(\d+) хв$/)))return match[1]+format('minutes',match[2]);
  if((match=source.match(/^Результатів: (\d+)( · застосовано фільтри)?$/))){
    return format(match[2]?'filteredResults':'results',match[1]);
  }
  if((match=source.match(/^Теми \((\d+)\)(?: · Статті \((\d+)\))?$/))){
    return count('topics',match[1])+(match[2]?' · '+count('articles',match[2]):'');
  }
  if((match=source.match(/^Розділи · вибрано (\d+)$/)))return format('sections',match[1]);
  if((match=source.match(/^Ще (\d+)$/)))return format('more',match[1]);
  if((match=source.match(/^Назви (\d+)$/)))return format('labels',match[1]);
  if((match=source.match(/^Показати додаткові зв’язки \((\d+)\)$/)))return format('additional',match[1]);
  if((match=source.match(/^Показати всі зв’язки · ще (\d+)$/)))return format('showAll',match[1]);
  if((match=source.match(/^Крок (\d+)$/)))return format('step',match[1]);
  if((match=source.match(/^(\d+ · )(.+)$/))&&Object.hasOwn(messages,match[2]))return match[1]+translateText(match[2]);
  if((match=source.match(/^(.+)( · \d+)$/))&&Object.hasOwn(messages,match[1]))return translateText(match[1])+match[2];
  if((match=source.match(/^Відкрити модель · (.+)$/)))return format('simulation',translateText(match[1]));
  if((match=source.match(/^Поточний кут: (.+)$/)))return format('currentAngle',match[1]);
  if((match=source.match(/^Температура: лівий кінець (.+?), центр (.+?), правий кінець (.+)$/)))return format('temperatures',...match.slice(1));
  if((match=source.match(/^Статус читання «(.+)» — (.+)$/))){
    return format('readingStatus',match[1],translateText(match[2]));
  }
}

export function translateText(value){
  if(currentLanguage==='uk'||!value)return value;
  const source=value.trim();
  const localeIndex=messageLocales.indexOf(currentLanguage);
  const message=Object.hasOwn(messages,source)?messages[source][localeIndex]:variableMessage(source,localeIndex);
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
