import {escape,icon} from './ui.js';
import {getInterfaceLanguage,translateText} from './interface-language.js';
import {geometryLessons,geometryExercises} from './lesson-geometry.js';
import {mechanicsLessons,mechanicsExercises} from './lesson-mechanics.js';

const lessons={...geometryLessons,...mechanicsLessons};
const exercises={...geometryExercises,...mechanicsExercises};
const defaults=model=>Object.fromEntries(model.controls.map(({key,value})=>[key,value]));
const numberFormat=()=>new Intl.NumberFormat(getInterfaceLanguage(),{maximumFractionDigits:2}).format;
const t=value=>escape(translateText(value));
const svg=(drawing,title)=>`<svg class="lesson-diagram" viewBox="0 0 420 218" role="img" aria-label="${t(title)}">${drawing}</svg>`;

export function exerciseFigure(id,section){
  const model=lessons[id],exercise=exercises[id]?.[section];
  if(!exercise)return '';
  const number=numberFormat();
  const drawing=typeof exercise==='function'?exercise(number):model.draw({...defaults(model),...exercise},number,true);
  return `<figure class="lesson-exercise-figure" data-original-language>${svg(drawing,model.title)}<figcaption>${t('Схема до задачі')}</figcaption></figure>`;
}

export function interactiveLesson(id,compare=false){
  const model=lessons[id];
  if(!model)return '';
  const prefix=(compare?'compare-':'')+'lesson-'+id;
  const controls=model.controls.map(({key,label,value,min,max,step,unit})=>{
    const slider=prefix+'-'+key;
    return `<div class="lesson-control"><label for="${slider}">${t(label)}</label><span data-lesson-value="${key}" aria-hidden="true"></span>`+
      `<input id="${slider}" type="range" data-lesson-control="${key}" min="${min}" max="${max}" step="${step}" value="${value}" data-unit="${escape(unit)}"></div>`;
  }).join('');
  return `<div class="lesson-demo" data-lesson="${id}" role="group" aria-labelledby="${prefix}-title" data-original-language>`+
    `<header class="lesson-demo-header"><div><span>${t('Інтерактивний приклад')}</span><h3 id="${prefix}-title">${t(model.title)}</h3></div>`+
    `<div class="lesson-demo-actions">${model.animation?`<button type="button" class="btn small" data-lesson-play>${icon('play')}${t('Відтворити')}</button>`:''}`+
    `<button type="button" class="btn small" data-lesson-reset>${icon('reset')}${t('Скинути')}</button></div></header>`+
    '<div class="lesson-demo-body"><div class="lesson-visual" data-lesson-visual></div>'+
    `<div class="lesson-controls">${controls}</div></div>`+
    (model.note?`<div class="lesson-demo-note">${t(model.note)}</div>`:'')+
    '<dl class="lesson-calculation" data-lesson-calculation></dl><span class="sr-only" aria-live="polite" data-lesson-announcement></span></div>';
}

export function bindInteractiveLessons(root,signal){
  const number=numberFormat();
  for(const demo of root.querySelectorAll('[data-lesson]')){
    const model=lessons[demo.dataset.lesson],fields=[...demo.querySelectorAll('[data-lesson-control]')];
    const values=Object.fromEntries([...demo.querySelectorAll('[data-lesson-value]')].map(node=>[node.dataset.lessonValue,node]));
    const visual=demo.querySelector('[data-lesson-visual]'),answer=demo.querySelector('[data-lesson-calculation]');
    const announcement=demo.querySelector('[data-lesson-announcement]'),play=demo.querySelector('[data-lesson-play]');
    let rows,cursor,movement,frame=0,progress=0,startAt;

    function announce(){
      announcement.textContent=rows.map(([label,value])=>`${translateText(label)}. ${value}`).join(' ');
    }
    function drawCursor(){
      if(!cursor)return;
      const [x,y]=movement(progress);
      cursor.setAttribute('cx',x);
      cursor.setAttribute('cy',y);
    }
    function stop(){
      if(frame)cancelAnimationFrame(frame);
      frame=0;
      startAt=undefined;
      if(play)play.innerHTML=icon('play')+t('Відтворити');
    }
    function update(notify=false){
      stop();
      progress=0;
      const state=Object.fromEntries(fields.map(field=>{
        const key=field.dataset.lessonControl;
        const value=field.valueAsNumber,unit=field.dataset.unit;
        const text=number(value)+(unit?` ${unit}`:'');
        values[key].textContent=text;
        field.setAttribute('aria-valuetext',text);
        return [key,value];
      }));
      visual.innerHTML=svg(model.draw(state,number,false),model.title);
      cursor=visual.querySelector('.ld-cursor');
      movement=model.animation?.(state);
      rows=model.solve(state,number);
      answer.innerHTML=rows.map(([label,value])=>`<div><dt>${t(label)}</dt><dd>${escape(value)}</dd></div>`).join('');
      if(notify)announce();
    }
    function tick(time){
      startAt??=time-progress*3200;
      progress=Math.min(1,(time-startAt)/3200);
      drawCursor();
      if(progress<1)frame=requestAnimationFrame(tick);
      else stop();
    }
    demo.addEventListener('input',event=>{if(event.target.matches('[data-lesson-control]'))update();},{signal});
    demo.addEventListener('change',event=>{if(event.target.matches('[data-lesson-control]'))announce();},{signal});
    demo.querySelector('[data-lesson-reset]').addEventListener('click',()=>{
      for(const field of fields)field.value=field.defaultValue;
      update(true);
    },{signal});
    play?.addEventListener('click',()=>{
      if(frame){stop();return;}
      if(matchMedia('(prefers-reduced-motion: reduce)').matches){progress=1;drawCursor();return;}
      if(progress>=1)progress=0;
      play.innerHTML=icon('pause')+t('Пауза');
      frame=requestAnimationFrame(tick);
    },{signal});
    signal.addEventListener('abort',stop,{once:true});
    update();
  }
}
