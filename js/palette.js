import {byId,byDiscipline,disciplines} from './data.js';
import {$,$$,escape,icon,iconButton} from './ui.js';
import {find,fullSearch} from './search.js';
import {getInterfaceLanguage,translateText} from './interface-language.js';
const palette=$('#palette');
let selected=-1,entries=[],from,refreshId=0,timer;
const mark=(title,q)=>{
  const language=getInterfaceLanguage(),at=title.toLocaleLowerCase(language).indexOf(q.toLocaleLowerCase(language));
  return q&&at>=0?escape(title.slice(0,at))+'<mark>'+escape(title.slice(at,at+q.length))+'</mark>'+escape(title.slice(at+q.length)):escape(title);
};
export function openNodeSearch(onSelect) {
  if (palette.open) return;
  from=document.activeElement;
  palette.innerHTML='<div class="palette-header">'+icon('search')+'<h2 id="palette-title" class="sr-only">Знайти статтю на карті</h2><input type="search" id="palette-input" aria-label="Назва статті" aria-controls="palette-results" placeholder="Знайти статтю на карті">'+iconButton('close','Закрити пошук','palette-close')+'</div><div class="palette-filter"><span id="palette-count" role="status"></span><select id="palette-discipline" aria-label="Фільтр дисциплін"><option value="">Усі дисципліни</option>'+disciplines.map(d=>'<option value="'+d.id+'">'+d.title+'</option>').join('')+'</select></div><div class="palette-results" id="palette-results"></div>';
  const input=$('#palette-input'), filter=$('#palette-discipline'), out=$('#palette-results');
  const choose=index=>{
    const item=entries[index];
    if(!item)return;
    palette.close();
    onSelect(item.id);
  };
  const activate=index=>{
    const choices=$$('.palette-item',out);
    if(!choices.length)return;
    selected=(index+choices.length)%choices.length;
    choices.forEach((item,i)=>item.classList.toggle('active',i===selected));
    choices[selected]?.scrollIntoView({block:'nearest'});
  };
  function paint(results,q){
    entries=results.slice(0,22).map(r=>({id:r.id,title:translateText(byId[r.id].title),detail:translateText(byDiscipline[byId[r.id].discipline].title)+' · '+r.snippet}));
    $('#palette-count').textContent=q?(results.length?'Результатів: '+results.length:'Нічого не знайдено'):'Виберіть статтю';
    out.innerHTML=entries.map((item,i)=>'<button class="palette-item" type="button" data-result="'+i+'"><span>'+mark(item.title,q)+'</span><small>'+mark(item.detail,q)+'</small></button>').join('') || '<div class="empty">Спробуйте інший термін або змініть фільтр.</div>';
    selected=-1;if(entries.length)activate(0);
  }
  function refresh(){
    const id=++refreshId,q=input.value.trim(),d=filter.value;
    paint(find(q,d),q);
    clearTimeout(timer);
    if(q)timer=setTimeout(async()=>{
      const results=await fullSearch(q,d);
      if(palette.open&&refreshId===id)paint(results,q);
    },120);
  }
  input.oninput=refresh;filter.onchange=refresh;
  document.addEventListener('interfacechange',refresh);
  out.onclick=event=>{const item=event.target.closest('[data-result]');if(item)choose(+item.dataset.result);};
  palette.querySelector('[data-action=palette-close]').onclick=()=>palette.close();
  palette.onkeydown=event=>{
    if(event.target===filter || (event.target!==input && event.key==='Enter'))return;
    if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();activate(selected+(event.key==='ArrowDown'?1:-1));}
    if(event.key==='Enter'&&event.target===input){event.preventDefault();choose(selected);}
  };
  palette.onclick=event=>{if(event.target===palette)palette.close();};
  palette.onclose=()=>{clearTimeout(timer);refreshId++;document.removeEventListener('interfacechange',refresh);if(from?.isConnected)from.focus();};
  palette.showModal();refresh();input.focus();
}
