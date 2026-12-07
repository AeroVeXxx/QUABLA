import {byId,byDiscipline,levels,glossary,linksFrom,relations,studyPaths} from './data.js';
import {getState,update,canPersist,setPreferences} from './state.js';
import {$,$$,escape,icon,iconButton,equation,math,prose,articleLink,copy,toast} from './ui.js';
import {navlink,footer} from './home.js';
import {figure,bindFigures} from './figures.js';
import {labForArticle,labLink} from './lab-links.js';
import {practiceFor} from './learning-resources.js';
import {readingControls} from './reading-status.js';
import {getInterfaceLanguage,translateText} from './interface-language.js';
import {exerciseFigure,interactiveLesson,bindInteractiveLessons} from './lesson-interactions.js';
const e=escape;
const resourcesTitle='Джерела й задачі';
const kinds={definition:'Означення',theorem:'Основний результат',lemma:'Лема',corollary:'Наслідок',proof:'Доведення',derivation:'Виведення',interpretation:'Фізичний зміст',insight:'Метод і приклад',misconception:'Межі методу',remark:'Наукові зв’язки',exercise:'Практика'};
const blockLink=(id,anchor)=>new URL(articleLink(id,anchor),location.href).href;
const categoryLink=a=>'#/discipline/'+a.discipline+'?section='+encodeURIComponent(a.category);
export const articleOptions=(items,current)=>items.map(a=>'<option value="'+a.id+'"'+(a.id===current?' selected':'')+'>'+e(a.title)+'</option>').join('');
export function formulaBody(f,a,reader=false){
  const id=a.id+':'+f.id, saved=getState().formulas.includes(id);
  const sections=a.sections??a.body?.sections;
  const derivation=!sections||sections.some(section=>section.id==='derive');
  return '<div class="formula-body">'+equation(f.tex,true)+'</div><p class="formula-meaning">'+e(translateText(f.meaning))+'</p>'+
  '<div class="actions"><button class="btn small" type="button" data-action="latex" data-id="'+id+'">'+icon('copy')+'LaTeX</button>'+
  iconButton('link','Скопіювати посилання на формулу','anchor','data-id="'+a.id+'" data-anchor="'+f.id+'"')+
  iconButton('bookmark',saved?'Вилучити формулу':'Зберегти формулу','formula-save','data-id="'+id+'" aria-pressed="'+saved+'"')+
  (derivation?navlink(articleLink(a.id,'derive'),reader?'Виведення':'Відкрити виведення',reader?undefined:'arrow'):'')+'</div>'+
  '<details class="formula-symbols"><summary>Позначення</summary><dl class="symbols">'+f.symbols.map(([tex,description])=>'<div><dt>'+equation(tex)+'</dt><dd>'+prose(translateText(description))+'</dd></div>').join('')+'</dl></details>';
}
function resourceList(items,group){
  return '<ul class="resource-list">'+items.map(([title,url,note])=>{
    let parsed;
    try{parsed=new URL(url);}catch{}
    const safe=parsed&&['https:','http:'].includes(parsed.protocol);
    const label=e(translateText(title,group));
    return '<li>'+(safe?'<a href="'+e(parsed.href)+'" target="_blank" rel="noopener noreferrer">'+label+' '+icon('up')+'</a>':label)+
      (note?'<p>'+e(translateText(note,group))+'</p>':'')+'</li>';
  }).join('')+'</ul>';
}
function sourceMarkup(a,compare=false){
  return '<section class="article-resources" id="'+(compare?'compare-':'')+'references" data-section>'+
    '<div class="section-label meta">'+String(a.sections.length+1).padStart(2,'0')+'</div><h2>'+resourcesTitle+'</h2>'+
    '<h3>Поглибити тему</h3>'+resourceList(a.references,a.discipline)+
    '<h3>Складні задачі</h3>'+resourceList(a.practice??practiceFor(a.id),a.discipline)+'</section>';
}
function codeMarkup([language,code]=[]){
  if(!code)return '';
  const example=code.replace(/(\bnew (?:TypeError|Error)\()"(Невідомий вузол|Нульовий ведучий елемент)"(\))/g,
    (_,open,message,close)=>open+JSON.stringify(translateText(message))+close);
  return '<div class="code-wrap"><div class="code-head"><span class="meta">'+e(language)+'</span>'+iconButton('copy','Копіювати код','code-copy')+'</div><pre tabindex="0"><code>'+example.split('\n').map((line,i)=>'<span class="code-row"><span class="line-no" aria-hidden="true">'+(i+1)+'</span><span>'+e(line).replace(/\b(const|function|throw|return|if|new|while|for|each|continue)\b/g,'<b>$1</b>')+'</span></span>').join('')+'</code></pre><template class="copy-src">'+e(example)+'</template></div>';
}
const definitionTitle=a=>glossary.find(([, ,id])=>id===a.id);
function contextual(p,a){
  p=translateText(p,a.discipline);
  const term=definitionTitle(a);
  if(!term)return prose(p);
  const language=getInterfaceLanguage(),title=translateText(term[0]),definition=translateText(term[1]);
  let linked=false;
  return prose(p,part=>{
    const index=part.toLocaleLowerCase(language).indexOf(title.toLocaleLowerCase(language));
    if(linked||index<0)return e(part);
    linked=true;
    return e(part.slice(0,index))+'<a class="term" href="#/glossary?q='+encodeURIComponent(term[0])+'" data-definition="'+e(definition)+'" aria-label="'+e(title+'. '+definition)+'">'+e(part.slice(index,index+title.length))+'</a>'+e(part.slice(index+title.length));
  });
}
function sectionsMarkup(a,compare=false){
  const language=getInterfaceLanguage();
  return a.sections.map((section,i)=>{
    const id=(compare?'compare-':'')+section.id;
    const paragraphs=section.paragraphs.map((p,index)=>'<p lang="'+language+'" data-block="'+section.id+'-'+index+'">'+contextual(p,a)+'</p>');
    const answer=section.solution;
    const solution=answer?'<details class="proof"><summary>Перевірити розв’язання</summary>'+(Array.isArray(answer)?
      '<ol class="steps">'+answer.map((step,index)=>'<li><p lang="'+language+'" data-block="'+section.id+'-solution-'+index+'">'+contextual(step,a)+'</p></li>').join('')+'</ol>':
      '<p lang="'+language+'" data-block="'+section.id+'-solution">'+contextual(answer,a)+'</p>')+'</details>':'';
    const content=section.code?[paragraphs[0],codeMarkup(section.code),...paragraphs.slice(1)].join(''):paragraphs.join('');
    const dependencies=a.prerequisites.map(id=>navlink(articleLink(id,'theory'),byId[id].title)).join('');
    const body=section.kind==='proof'||section.kind==='derivation'?'<details class="proof"'+(compare?' open':'')+'><summary>Розкрити '+(section.kind==='proof'?'доведення':'виведення')+'</summary><ol class="steps">'+paragraphs.map((paragraph,index)=>'<li><details'+(index===0?' open':'')+'><summary>Крок '+(index+1)+'</summary>'+paragraph+'</details></li>').join('')+'</ol><div class="actions"><a class="text-link" href="'+articleLink(a.id,'theory')+'">До формулювання</a>'+dependencies+'</div></details>':content;
    return '<section id="'+id+'" data-section><div class="section-label meta">'+String(i+1).padStart(2,'0')+' · '+e(kinds[section.kind]||section.kind)+'</div><div class="section-title"><h2 lang="'+language+'" data-original-language>'+e(translateText(section.title,a.discipline))+'</h2>'+(compare?'':iconButton('link','Скопіювати посилання на розділ','anchor','data-id="'+a.id+'" data-anchor="'+id+'"'))+'</div>'+
      body+exerciseFigure(a.id,section.id)+solution+(section.id==='theory'?a.formulas.map((f,k)=>'<div class="article-formula" id="'+(compare?'compare-':'')+f.id+'"><span class="meta number">('+String(k+1)+')</span>'+formulaBody(f,a,true)+'</div>').join(''):'')+
      (section.id==='example'?figure(a.diagram,1,a.discipline)+codeMarkup(a.code)+interactiveLesson(a.id,compare):'')+'</section>';
  }).join('');
}
function titleMarkup(a){
 const found=labForArticle(a.id);
 const lab=found?'<div class="lab-opener"><a href="'+labLink(found[0])+'">Відкрити модель · '+e(found[1].title)+'</a><span class="muted">'+e(found[1].description)+'</span></div>':'';
 const language=getInterfaceLanguage();
 return '<p class="tag"><i class="dot"></i>'+e(byDiscipline[a.discipline].title)+(a.olympiad?'<span class="olympiad-label">'+icon('trophy')+'<span>Олімпіадна підготовка</span></span>':'')+'</p><h1 lang="'+language+'">'+e(translateText(a.title))+'</h1><p class="article-lead" lang="'+language+'">'+e(translateText(a.summary))+'</p><p class="inline-meta">'+e(levels[a.level])+' <span>·</span> '+a.estimatedReadingTime+' хв читання'+
   (a.sections.some(section=>section.id==='deep-dive')?navlink(articleLink(a.id,'deep-dive'),'Розбір і задачі','arrow'):'')+'</p>'+lab;
}
const relationLinks=(a)=>linksFrom(a.id).map(item=>'<li><a href="'+articleLink(item.id)+'">'+e(byId[item.id].title)+'</a><span>'+relations[item.type].label+'</span></li>').join('');
function studyContinuations(article){
  const matches=studyPaths.filter(path=>path.ids.includes(article.id));
  if(!matches.length)return '';
  return '<h3>Маршрути читання</h3><ul>'+matches.map(path=>{
    const next=byId[path.ids[path.ids.indexOf(article.id)+1]];
    return '<li><a href="#/routes?path='+path.id+'">'+e(path.title)+'</a>'+(next?'<span>Далі · <a href="'+articleLink(next.id)+'">'+e(next.title)+'</a></span>':'')+'</li>';
  }).join('')+'</ul>';
}
function notesTools(a){
  const state=getState(), collections=state.collections, picks=state.highlights[a.id]||[];
  return '<details class="notes-panel" id="reader-notes"><summary>Мої нотатки'+(state.notes[a.id]?' · збережено':'')+'</summary><label class="sr-only" for="note-content">Нотатка до статті</label><textarea id="note-content" rows="5" maxlength="16000" placeholder="Запишіть спостереження…">'+e(state.notes[a.id]||'')+'</textarea><button type="button" class="btn small" data-action="note-save">Зберегти нотатку</button><div class="highlight-list">'+highlightList(picks)+'</div></details>'+
    (collections.length?'<label class="collection-select">Додати до колекції <select id="reader-collection"><option value="">Виберіть колекцію</option>'+collections.map(c=>'<option data-original-language value="'+e(c.id)+'">'+e(c.name)+(c.articles.includes(a.id)?' · '+e(translateText('додано')):'')+'</option>').join('')+'</select></label>':'');
}
const highlightList=items=>items.length?'<p class="meta quiet">Виділення</p><ol>'+items.map((item,i)=>'<li><button type="button" class="text-link quote-link" data-quote="'+i+'">'+e(item.quote)+'</button> '+iconButton('close','Вилучити виділення','highlight-remove','data-index="'+i+'"')+'</li>').join('')+'</ol>':'';
export function renderReader(root,a,other,parameters){
  const saved=getState().bookmarks.includes(a.id), oldHistory=getState().history[a.id];
  const language=getInterfaceLanguage();
  const focus=getState().prefs.focus, selected=parameters.get('at');
  const term=definitionTitle(a);
  const related=linksFrom(a.id);
  const seq=related.map(item=>item.id);
  root.innerHTML='<div class="reading-progress" role="progressbar" aria-label="Прогрес читання" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div><div class="reader-shell discipline'+(focus?' focus-mode':'')+(other?' comparing':'')+'" data-d="'+a.discipline+'">'+
    '<nav class="breadcrumb reader-crumb" aria-label="Шлях до статті"><a href="#/atlas">Атлас</a>'+icon('chevron')+'<a href="#/discipline/'+a.discipline+'">'+byDiscipline[a.discipline].title+'</a>'+icon('chevron')+'<a href="'+categoryLink(a)+'">'+e(a.category)+'</a>'+icon('chevron')+'<span>'+e(a.subcategory)+'</span></nav>'+
    '<div class="reader-toolbar"><button class="reader-disclosure" type="button" data-action="reader-disclosure" aria-expanded="false" aria-controls="reader-toolbar-body">Дії зі статтею'+icon('chevron')+'</button>'+
    '<div class="reader-toolbar-body" id="reader-toolbar-body"><div class="actions">'+iconButton('bookmark',saved?'Вилучити закладку':'Зберегти статтю','bookmark','data-id="'+a.id+'" aria-pressed="'+saved+'"')+iconButton('link','Скопіювати посилання на статтю','anchor','data-id="'+a.id+'"')+
    '<button class="btn small" type="button" data-action="reader-focus" aria-pressed="'+focus+'">Концентрація</button><button class="btn small" type="button" data-action="article-print">Друк</button><button class="btn small" type="button" data-action="reader-notes">'+icon('notes')+'Нотатки</button><button class="btn small" type="button" data-action="highlight" disabled>Виділити</button></div>'+
    '<div class="actions"><a class="btn small" href="#/map?focus='+a.id+'">'+icon('map')+'На карті</a>'+(other?'<a class="btn small" href="'+articleLink(a.id)+'">Закрити порівняння</a>':
    '<label class="compare-label"><span class="sr-only">Порівняти з іншою статтею</span><select id="compare-select"><option value="">Порівняти зі статтею</option>'+articleOptions(seq.map(id=>byId[id]))+'</select></label>')+'</div></div></div>'+
    (other?'<div class="tabs compare-tabs" role="tablist" aria-label="Вибір статті"><button id="tab-primary" type="button" role="tab" aria-selected="true" aria-controls="primary-article" data-tab="primary">'+e(a.title)+'</button><button id="tab-secondary" type="button" role="tab" aria-selected="false" aria-controls="secondary-article" tabindex="-1" data-tab="secondary">'+e(other.title)+'</button></div>':'')+
    '<div class="reader-grid"><aside class="toc"><h2>Зміст</h2><button class="reader-disclosure" type="button" data-action="reader-disclosure" aria-expanded="false" aria-controls="reader-toc-links">Зміст'+icon('chevron')+'</button>'+
    '<nav id="reader-toc-links" aria-label="Зміст статті">'+a.sections.map((s,i)=>'<a href="'+articleLink(a.id,s.id)+(other?'&compare='+other.id:'')+'" data-jump="'+s.id+'"><span>'+String(i+1).padStart(2,'0')+'</span>'+e(translateText(s.title,a.discipline))+'</a>').join('')+'<a href="'+articleLink(a.id,'references')+(other?'&compare='+other.id:'')+'" data-jump="references"><span>'+String(a.sections.length+1).padStart(2,'0')+'</span>'+resourcesTitle+'</a></nav></aside>'+
    '<article class="reader-text" id="primary-article"'+(other?' role="tabpanel" aria-labelledby="tab-primary"':'')+'><header class="article-header">'+titleMarkup(a)+'</header>'+readingControls(a)+
    sectionsMarkup(a)+sourceMarkup(a)+'<nav class="article-next" aria-label="Пов’язані статті">'+(seq[0]?navlink(articleLink(seq[0]),'Попереднє поняття · '+byId[seq[0]].title):'')+(seq[1]?navlink(articleLink(seq[1]),'Наступне поняття · '+byId[seq[1]].title,'arrow'):'')+'</nav></article>'+
    (other?'<article class="reader-text compare-text" id="secondary-article" role="tabpanel" aria-labelledby="tab-secondary" data-d="'+other.discipline+'"><header class="article-header">'+titleMarkup(other)+'</header>'+readingControls(other)+sectionsMarkup(other,true)+sourceMarkup(other,true)+'</article>':'')+
    '<aside class="reader-related"><div class="notes-close">'+iconButton('close','Закрити панель нотаток','reader-notes-close')+'</div><h2>Поруч зі статтею</h2>'+notesTools(a)+
    (term?'<details class="term-card"><summary>'+e(term[0])+'</summary><p>'+e(term[1])+'</p><a class="text-link" href="#/glossary?q='+encodeURIComponent(term[0])+'">У глосарії</a></details>':'')+
    '<h3>Попередні знання</h3><ul>'+a.background.map(term=>'<li>'+e(term)+'</li>').join('')+a.prerequisites.map(id=>'<li><a href="'+articleLink(id)+'">'+e(byId[id].title)+'</a></li>').join('')+'</ul>'+
    studyContinuations(a)+'<h3>Пов’язані поняття</h3><ul>'+relationLinks(a)+'</ul></aside></div>'+footer()+'</div>';
  bindFigures(root);
  const container=$('.reader-shell',root), primary=$('#primary-article',root), progress=$('.reading-progress',root), bar=$('i',progress), note=$('#note-content',root);
  const toc=$$('.toc [data-jump]',root), sections=$$('[data-section]',primary);
  const controller=new AbortController(), {signal}=controller;
  bindInteractiveLessons(root,signal);
  let scrollTimer,frame,scrollReady=false, active='',selection, tab='primary';
  function save(){
    if(!scrollReady)return;
    const offset=Math.round(window.scrollY);
    const maxScroll=document.documentElement.scrollHeight-window.innerHeight;
    const pct=maxScroll>0?Math.round(offset/maxScroll*100):100;
    update(state=>state.history[a.id]={time:Date.now(),offset,progress:pct});
  }
  function paintScroll(){
    frame=0;
    const maxScroll=document.documentElement.scrollHeight-window.innerHeight;
    const percent=maxScroll>0?Math.min(100,Math.round(window.scrollY/maxScroll*100)):100;
    bar.style.width=percent+'%';progress.setAttribute('aria-valuenow',String(percent));
    const current=sections.findLast(section=>section.getBoundingClientRect().top<145)?.id;
    if(current!==active){toc.forEach(link=>{if(link.dataset.jump===current)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});active=current;}
  }
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(paintScroll);clearTimeout(scrollTimer);scrollTimer=setTimeout(save,400);};
  function jumpTo(anchor,behavior){
    const target=document.getElementById(anchor);if(!target||!primary.contains(target))return false;
    if(anchor==='derive')$('details.proof',target)?.setAttribute('open','');
    target.scrollIntoView({behavior,block:'start'});return true;
  }
  function restorePosition(){
    if(signal.aborted)return;
    if(!selected||!jumpTo(selected,'instant'))window.scrollTo({top:oldHistory?.offset||0,behavior:'instant'});
    paintScroll();scrollReady=true;save();
  }
  if(selected||oldHistory?.offset)math(primary,true);
  const ready=document.fonts?.ready||Promise.resolve();
  ready.then(()=>requestAnimationFrame(restorePosition));
  window.addEventListener('scroll',schedule,{signal,passive:true});
  window.addEventListener('pagehide',save,{signal});
  function textNodes(p){
    const walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT,{acceptNode(node){
      return node.parentElement.closest('[data-tex]')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT;
    }});
    const found=[];while(walker.nextNode())found.push(walker.currentNode);return found;
  }
  function captureSelection(){
    const current=window.getSelection(), button=$('[data-action=highlight]',root);
    selection=null;
    if(current && !current.isCollapsed && current.rangeCount){
      const range=current.getRangeAt(0);
      const block=range.startContainer.parentElement?.closest('[data-block]');
      if(block && primary.contains(block) && block===range.endContainer.parentElement?.closest('[data-block]')){
        const nodes=textNodes(block);
        let start=-1,end=-1,offset=0;
        for(const node of nodes){
          if(node===range.startContainer)start=offset+range.startOffset;
          if(node===range.endContainer)end=offset+range.endOffset;
          offset+=node.length;
        }
        if(start>=0&&end>start&&end-start<=1500){
          const quote=nodes.map(n=>n.data).join('').slice(start,end);
          if(quote.trim())selection={block:block.dataset.block,start,end,quote,language};
        }
      }
    }
    button.disabled=!selection;
  }
  function highlightRanges(){
    if(!CSS.highlights||!window.Highlight)return;
    const ranges=[];
    for(const item of getState().highlights[a.id]||[]){
      if((item.language??'uk')!==language)continue;
      const block=primary.querySelector('[data-block="'+item.block+'"]');if(!block)continue;
      const nodes=textNodes(block);
      if(nodes.map(n=>n.data).join('').slice(item.start,item.end)!==item.quote)continue;
      let start,end,offset=0;
      for(const node of nodes){
        if(!start&&item.start<offset+node.length)start=[node,item.start-offset];
        if(!end&&item.end<=offset+node.length)end=[node,item.end-offset];
        offset+=node.length;
      }
      if(start&&end){const range=new Range();range.setStart(...start);range.setEnd(...end);ranges.push(range);}
    }
    CSS.highlights.set('fractal-annotation',new Highlight(...ranges));
  }
  highlightRanges();
  document.addEventListener('selectionchange',captureSelection,{signal});
  $('[data-action=highlight]',root).addEventListener('pointerdown',event=>event.preventDefault(),{signal});
  function persistNote(showToast){
    const text=note.value.trim();
    if(text!==(getState().notes[a.id]||''))update(state=>{if(text)state.notes[a.id]=text;else delete state.notes[a.id];});
    if(showToast)toast(canPersist()?'Нотатку збережено':'Нотатка доступна лише в цій сесії');
  }
  note.addEventListener('change',()=>persistNote(false),{signal});
  function setTab(next){
    tab=next;
    const showSecond=next==='secondary';
    container.classList.toggle('secondary-visible',showSecond);
    $$('.compare-tabs [role=tab]',root).forEach(item=>{
      const active=item.dataset.tab===next;item.setAttribute('aria-selected',String(active));item.tabIndex=active?0:-1;
    });
  }
  $('.compare-tabs',root)?.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();setTab(event.key==='Home'?'primary':event.key==='End'?'secondary':tab==='primary'?'secondary':'primary');
    $('#tab-'+tab,root).focus();
  },{signal});
  root.addEventListener('click',event=>{
    const jump=event.target.closest('[data-jump]');
    if(jump){
      event.preventDefault();jumpTo(jump.dataset.jump,matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth');
      history.replaceState(null,'',jump.href);return;
    }
    const target=event.target.closest('button');if(!target)return;
    const {action,quote}=target.dataset;
    if(action==='reader-disclosure'){
      target.setAttribute('aria-expanded',String(target.getAttribute('aria-expanded')!=='true'));
      return;
    }
    if(target.dataset.tab)setTab(target.dataset.tab);
    if(action==='reader-focus'){
      update(state=>state.prefs.focus=!state.prefs.focus);container.classList.toggle('focus-mode',getState().prefs.focus);target.setAttribute('aria-pressed',String(getState().prefs.focus));
    }
    if(action==='reader-notes'){
      const details=$('#reader-notes',root);details.open=true;
      container.classList.add('show-reader-notes');note.focus({preventScroll:true});details.scrollIntoView({block:'nearest'});
    }
    if(action==='reader-notes-close'){
      container.classList.remove('show-reader-notes');$('#reader-notes',root).open=false;
      $('[data-action=reader-notes]',root)?.focus();
    }
    if(action==='note-save')persistNote(true);
    if(action==='code-copy')copy($('.copy-src',target.closest('.code-wrap')).content.textContent);
    if(action==='article-print'){
      const proofs=$$('details:not([open])',primary);
      proofs.forEach(x=>x.open=true);math(primary,true);window.print();proofs.forEach(x=>x.open=false);
    }
    if(action==='highlight'&&selection){
      const item={...selection};
      update(state=>{const list=state.highlights[a.id]||[];if(!list.some(h=>h.block===item.block&&h.start===item.start&&h.end===item.end&&(h.language??'uk')===language))state.highlights[a.id]=[...list,item].slice(-120);});
      window.getSelection()?.removeAllRanges();highlightRanges();$('.highlight-list',root).innerHTML=highlightList(getState().highlights[a.id]||[]);toast('Фрагмент збережено');
    }
    if(action==='highlight-remove'){
      update(state=>state.highlights[a.id]=(state.highlights[a.id]||[]).filter((_,i)=>i!==+target.dataset.index));
      highlightRanges();$('.highlight-list',root).innerHTML=highlightList(getState().highlights[a.id]||[]);
    }
    if(quote!==undefined){
      const item=(getState().highlights[a.id]||[])[Number(quote)], paragraph=item&&primary.querySelector('[data-block="'+item.block+'"]');
      if(paragraph){paragraph.closest('details')?.setAttribute('open','');paragraph.closest('.proof')?.setAttribute('open','');paragraph.scrollIntoView({block:'center'});}
    }
  },{signal});
  $('#compare-select',root)?.addEventListener('change',event=>{
    if(event.target.value)location.hash=articleLink(a.id,active||'')+(active?'&':'?')+'compare='+event.target.value;
  },{signal});
  $('#reader-collection',root)?.addEventListener('change',event=>{
    const collection=getState().collections.find(c=>c.id===event.target.value);
    if(!collection)return;
    if(!collection.articles.includes(a.id))update(()=>collection.articles.push(a.id));
    event.target.selectedOptions[0].textContent=collection.name+' · '+translateText('додано');event.target.value='';
    toast('Статтю додано до колекції');
  },{signal});
  return ()=>{controller.abort();persistNote(false);save();clearTimeout(scrollTimer);cancelAnimationFrame(frame);CSS.highlights?.delete('fractal-annotation');};
}
