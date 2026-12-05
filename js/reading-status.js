import {byId} from './data.js';
import {readingLabels,readingStatus} from './state.js';
import {$,$$,articleLink,escape,icon,playIcon} from './ui.js';

const options=Object.entries(readingLabels);
const e=escape;
const readingGlyphs={'':'reading-unset',planned:'reading-planned',reading:'reading-current',read:'reading-read',all:'reading-all'};
export const readingMark=status=>'<span class="reading-mark" data-reading="'+status+'" aria-hidden="true">'+icon(readingGlyphs[status])+'</span>';
export function updateReadingMark(mark,status,animate=false){
  if(mark.dataset.reading===status)return;
  mark.dataset.reading=status;
  mark.innerHTML=icon(readingGlyphs[status]);
  if(animate)playIcon($('svg',mark));
}
const pickerLabel=(article,status)=>'Статус читання «'+article.title+'» — '+(readingLabels[status]||'Без позначки');
const choices=(article,current)=>options.map(([status,label])=>
  '<button type="button" class="btn small" data-action="reading-status" data-id="'+article.id+'" data-status="'+status+'" aria-pressed="'+(status===current)+'">'+readingMark(status)+'<span>'+e(label)+'</span></button>').join('');

export function readingControls(article,compact=false){
  const status=readingStatus(article.id), track=' data-reading-for="'+article.id+'"';
  const buttons='<div class="reading-options" role="group" aria-label="Статус читання">'+choices(article,status)+'</div>';
  if(!compact)return '<div class="reader-status"'+track+'><span class="reader-status-label">Статус читання</span>'+buttons+'</div>';
  const label=e(pickerLabel(article,status));
  return '<details class="reading-picker"'+track+'><summary class="icon-btn reading-trigger" aria-label="'+label+'" title="'+label+'">'+readingMark(status)+'</summary>'+buttons+'</details>';
}

export function refreshReadingControls(id,activated){
  const article=byId[id], status=readingStatus(id);
  for(const panel of $$('[data-reading-for]')){
    if(panel.dataset.readingFor!==id)continue;
    for(const button of $$('[data-status]',panel))button.setAttribute('aria-pressed',String(button.dataset.status===status));
    const trigger=$('.reading-trigger',panel);
    if(trigger){
      const chosenHere=Boolean(activated&&panel.contains(activated));
      updateReadingMark($('.reading-mark',trigger),status,chosenHere);
      const label=pickerLabel(article,status);
      trigger.setAttribute('aria-label',label);trigger.title=label;
      if(chosenHere){panel.open=false;trigger.focus({preventScroll:true});}
    }else if(activated&&panel.contains(activated)){
      playIcon($('svg[data-icon]',activated),true);
    }
  }
}

export const readingFilters=(label='Фільтр за статусом читання')=>'<div class="reading-filters" role="group" aria-label="'+e(label)+'">'+
  '<button type="button" class="btn small" data-reading-filter="" aria-pressed="true">'+readingMark('all')+'<span>Усі</span></button>'+
  options.map(([status,name])=>'<button type="button" class="btn small" data-reading-filter="'+status+'" aria-pressed="false">'+readingMark(status)+'<span>'+e(name)+'</span></button>').join('')+'</div>';

export function markReadingFilter(root,status){
  for(const button of $$('[data-reading-filter]',root))button.setAttribute('aria-pressed',String(button.dataset.readingFilter===status));
}

export function trackedArticle(article,context){
  return '<li class="tracked-article" data-d="'+article.discipline+'"><a href="'+articleLink(article.id)+'">'+
    '<span class="tracked-context">'+e(context)+'</span><strong>'+e(article.title)+'</strong></a>'+readingControls(article,true)+'</li>';
}
