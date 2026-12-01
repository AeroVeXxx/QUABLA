import {areas,byId,disciplines,stats,studyPaths,todayFormula,byDiscipline,levels} from './data.js';
import {getState} from './state.js';
import {labs,labLink} from './lab-links.js';
import {escape,icon,articleLink,equation} from './ui.js';

const e=escape;
export const navlink=(href,label,glyph)=>'<a class="text-link" href="'+href+'">'+e(label)+(glyph?icon(glyph):'')+'</a>';
export const footer=()=>'<footer><span>FRACTAL · Архітектура знань</span><a href="#/about">Про проєкт</a></footer>';
export function heading(title,lead='',crumbs=[]){
 return '<div class="page-heading">'+(crumbs.length?'<nav class="breadcrumb" aria-label="Шлях до сторінки"><a href="#/">Огляд</a>'+crumbs.map(([href,label])=>icon('chevron')+(href?'<a href="'+href+'">'+e(label)+'</a>':'<span>'+e(label)+'</span>')).join('')+'</nav>':'')+'<h1>'+e(title)+'</h1>'+(lead?'<p>'+e(lead)+'</p>':'')+'</div>';
}
export const tile=a=>'<a class="article-tile discipline" data-d="'+a.discipline+'" href="'+articleLink(a.id)+'"><span class="tag"><i class="dot"></i>'+e(byDiscipline[a.discipline].title)+'</span><h3>'+e(a.title)+'</h3><p>'+e(a.summary)+'</p><span class="inline-meta">'+e(levels[a.level])+' <span>·</span> '+a.estimatedReadingTime+' хв</span></a>';

const sectionHead=(title,link='')=>'<div class="section-head"><h2>'+e(title)+'</h2>'+link+'</div>';
export const studyFields=path=>[...new Set(path.ids.map(id=>byId[id].discipline))];
export const studyCard=path=>'<a class="study-card" href="#/routes?path='+path.id+'"><h3>'+e(path.title)+'</h3><p>'+e(path.description)+'</p><span class="study-meta">'+studyFields(path).map(id=>byDiscipline[id].title).join(' · ')+'</span></a>';

export function home(){
  const daily=todayFormula();
  const last=Object.entries(getState().history).sort((a,b)=>b[1].time-a[1].time)[0]?.[0];
  const sections=areas.filter(area=>area.articles.length);
  const index=disciplines.map(d=>{
    const subjects=sections.filter(s=>s.discipline===d.id);
    return '<section class="subject-index" data-d="'+d.id+'"><h3><i class="topic-dot" aria-hidden="true"></i><a href="#/discipline/'+d.id+'">'+d.title+'</a></h3><ul>'+
      subjects.map(area=>'<li><a href="#/discipline/'+d.id+'?section='+encodeURIComponent(area.title)+'"><span>'+e(area.title)+'</span><span class="topic-count" aria-label="Статей: '+area.articles.length+'">'+area.articles.length+'</span></a></li>').join('')+'</ul></section>';
  }).join('');
  const list=(items)=>'<ul class="index-links">'+items.map(([href,title,detail])=>'<li><a href="'+href+'">'+e(title)+'</a><span>'+e(detail)+'</span></li>').join('')+'</ul>';
  const experiments=Object.entries(labs).map(([id,lab])=>[labLink(id),lab.title,id==='pendulum'?'Кут, довжина, затухання':'Температура, матеріал, теплоізоляція']);
  const paths=studyPaths.slice(0,4).map(path=>['#/routes?path='+path.id,path.title,studyFields(path).map(id=>byDiscipline[id].title).join(' · ')]);
  return '<div class="page home-index"><header class="index-header"><div><h1>Атлас знань</h1><p>'+stats.articles+' статей з математики, фізики, інформатики й програмування</p></div><a class="btn primary" href="#/map">Дерево знань</a></header>'+
    (last&&byId[last]?'<div class="index-resume"><span>Продовжити читання</span>'+navlink(articleLink(last),byId[last].title)+'</div>':'')+
    '<section class="index-section">'+sectionHead('Розділи')+'<div class="section-index">'+index+'</div></section>'+
    '<div class="index-lower"><section class="index-section">'+sectionHead('Лабораторія')+list(experiments)+'</section>'+
    '<section class="index-section">'+sectionHead('Маршрути читання',navlink('#/routes','Усі маршрути'))+list(paths)+'</section></div>'+
    '<section class="index-section index-formula">'+sectionHead('Формула дня','<button class="btn small" type="button" data-action="random">Випадкова стаття</button>')+
    '<div class="index-equation discipline" data-d="'+daily.article.discipline+'"><h3>'+e(daily.name)+'</h3>'+equation(daily.tex,true)+navlink(articleLink(daily.article.id,daily.id),'Відкрити виведення')+'</div></section>'+footer()+'</div>';
}
