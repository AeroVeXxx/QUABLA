import messages from './interface-messages.js';
import {contentTranslation} from './localized-content.js';

export const languages={uk:'Українська',en:'English',ru:'Русский','zh-Hans':'简体中文',ja:'日本語',es:'Español'};
export const languagesByNativeSpeakers=['zh-Hans','es','en','ru','ja','uk'];
export const defaultLanguage='en';
export const interfaceLanguage=(value,fallback='uk')=>typeof value==='string'&&Object.hasOwn(languages,value)?value:fallback;

const attributes=['aria-label','aria-description','title','placeholder'];
const siteDescription='QUABLA — інтерактивна карта знань з математики, фізики, інформатики й програмування.';
// The reader renders translated rich text before KaTeX and annotation offsets are applied.
const originalContent='[data-original-language],script,style,template,pre,code,.katex,.stored-note,.quote-link,'+
  '.article-header h1,.article-lead,.reader-text [data-block],'+
  '.toc [data-jump]:not([data-jump=references]),.map-peek-title,.map-topic-label-text,.palette-item > span';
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
  figure:['Fig. {0}.','Рис. {0}.','图 {0}。','図{0}。','Fig. {0}.'],
  formulaCount:['Formulas: {0}','Формул: {0}','公式：{0} 个','数式：{0}件','Fórmulas: {0}'],
  articleCount:['Articles: {0}','Статей: {0}','文章：{0} 篇','記事：{0}件','Artículos: {0}'],
  topicCount:['Topics: {0}','Тем: {0}','主题：{0} 个','トピック：{0}件','Temas: {0}'],
  collectionStats:['{0} articles, {1} subject areas, and {2} connections between materials.','{0} статей, {1} научных направлений и {2} связей между материалами.','共 {0} 篇文章、{1} 个研究方向和 {2} 条内容关联。','{0}件の記事、{1}の専門領域、資料間の{2}件の関連があります。','{0} artículos, {1} áreas temáticas y {2} conexiones entre materiales.'],
  via:['Via “{0}”','Через «{0}»','经由「{0}」','「{0}」経由','A través de «{0}»'],
  simulation:['Open simulation · {0}','Открыть симуляцию · {0}','打开模拟 · {0}','シミュレーションを開く · {0}','Abrir simulación · {0}'],
  currentAngle:['Current angle: {0}','Текущий угол: {0}','当前角度：{0}','現在の角度：{0}','Ángulo actual: {0}'],
  temperatures:['Temperature: left end {0}, center {1}, right end {2}','Температура: левый конец {0}, центр {1}, правый конец {2}','温度：左端 {0}，中心 {1}，右端 {2}','温度：左端 {0}、中央 {1}、右端 {2}','Temperatura: extremo izquierdo {0}, centro {1}, extremo derecho {2}'],
  readingStatus:['Reading status for “{0}” — {1}','Статус чтения «{0}» — {1}','《{0}》的阅读状态：{1}','「{0}」の読書状況：{1}','Estado de lectura de «{0}»: {1}']
};
let currentLanguage,changes;

function variableMessage(source,locale,localeIndex){
  const format=(key,...values)=>phrases[key][localeIndex].replace(/\{(\d)\}/g,(_,index)=>values[index]);
  const count=(key,number)=>{
    const variants=counts[key],plural=pluralRules[locale].select(Number(number));
    const template=variants[plural]?.[localeIndex]??variants.other[localeIndex];
    return template.replace('{0}',number);
  };
  let match;
  if((match=source.match(/^(\d+) (?:тема|теми|тем)(?: · (\d+) зв’яз(?:ок|ки|ків)| · (\d+) стат(?:тя|ті|ей))?$/))){
    return count('topics',match[1])+(match[2]?' · '+count('connections',match[2]):match[3]?' · '+count('articles',match[3]):'');
  }
  if((match=source.match(/^(\d+) зв’яз(?:ок|ки|ків)$/)))return count('connections',match[1]);
  if((match=source.match(/^(\d+) з (\d+) прочитано$/)))return format('progress',match[1],match[2]);
  if((match=source.match(/^(.*?)(\d+)% прочитано$/)))return match[1]+format('percentage',match[2]);
  if((match=source.match(/^(\d+) матеріал(?:ів|и)?$/)))return count('materials',match[1]);
  if((match=source.match(/^(\d+) хв читання$/)))return format('readTime',match[1]);
  if((match=source.match(/^(.*?)(\d+) хв$/))){
    const prefix=match[1].endsWith(' · ')?translationFor(match[1].slice(0,-3),locale)+' · ':match[1];
    return prefix+format('minutes',match[2]);
  }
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
  if((match=source.match(/^Рис\. (\d+)\.$/)))return format('figure',match[1]);
  if((match=source.match(/^Формул: (\d+)$/)))return format('formulaCount',match[1]);
  if((match=source.match(/^Статей: (\d+)$/)))return format('articleCount',match[1]);
  if((match=source.match(/^Тем: (\d+)$/)))return format('topicCount',match[1]);
  if((match=source.match(/^(\d+) статті, (\d+) наукові напрями й (\d+) зв’язків між матеріалами\. (.+)$/))){
    return format('collectionStats',match[1],match[2],match[3])+' '+translationFor(match[4],locale);
  }
  if((match=source.match(/^Через «(.+)»$/)))return format('via',translationFor(match[1],locale));
  if((match=source.match(/^Відкрити модель · (.+)$/)))return format('simulation',translationFor(match[1],locale));
  if((match=source.match(/^Поточний кут: (.+)$/)))return format('currentAngle',match[1]);
  if((match=source.match(/^Температура: лівий кінець (.+?), центр (.+?), правий кінець (.+)$/)))return format('temperatures',...match.slice(1));
  if((match=source.match(/^Статус читання «(.+)» — (.+)$/))){
    return format('readingStatus',translationFor(match[1],locale),translationFor(match[2],locale));
  }
}

export function translationFor(value,locale,group='catalog'){
  if(locale==='uk'||typeof value!=='string'||!value)return value;
  const source=value.trim();
  const localeIndex=messageLocales.indexOf(locale);
  if(!source||localeIndex<0)return value;
  let message=Object.hasOwn(messages,source)?messages[source][localeIndex]:
    variableMessage(source,locale,localeIndex)??contentTranslation(source,locale,group)??contentTranslation(source,locale,'catalog');
  if(message===undefined&&source.includes(' · ')){
    message=source.split(' · ').map(part=>translationFor(part,locale,group)).join(' · ');
  }
  return message?value.replace(source,()=>message):value;
}
export const translateText=(value,group)=>translationFor(value,currentLanguage,group);
export const getInterfaceLanguage=()=>currentLanguage??'uk';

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
  const description=document.querySelector('meta[name=description]');
  if(description)description.content=translateText(siteDescription);
  changes?.disconnect();
  translateBranch(document.body);
  observe();
  document.dispatchEvent(new Event('interfacechange'));
}
