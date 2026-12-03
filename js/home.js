import {areas,byId,disciplines,studyPaths,todayFormula,byDiscipline,levels} from './data.js';
import {getState} from './state.js';
import {labs,labLink} from './lab-links.js';
import {escape,icon,articleLink,equation} from './ui.js';

const e=escape;
export const navlink=(href,label,glyph)=>'<a class="text-link" href="'+href+'">'+e(label)+(glyph?icon(glyph):'')+'</a>';
export const footer=()=>'<footer><span>FRACTAL · Архітектура знань</span><a href="#/about">Про проєкт</a></footer>';
export function heading(title,lead='',crumbs=[]){
 return '<div class="page-heading">'+(crumbs.length?'<nav class="breadcrumb" aria-label="Шлях до сторінки"><a href="#/atlas">Атлас</a>'+crumbs.map(([href,label])=>icon('chevron')+(href?'<a href="'+href+'">'+e(label)+'</a>':'<span>'+e(label)+'</span>')).join('')+'</nav>':'')+'<h1>'+e(title)+'</h1>'+(lead?'<p>'+e(lead)+'</p>':'')+'</div>';
}
export const tile=a=>'<a class="article-tile discipline" data-d="'+a.discipline+'" href="'+articleLink(a.id)+'"><span class="tag"><i class="dot"></i>'+e(byDiscipline[a.discipline].title)+'</span><h3>'+e(a.title)+'</h3><p>'+e(a.summary)+'</p><span class="inline-meta">'+e(levels[a.level])+' <span>·</span> '+a.estimatedReadingTime+' хв</span></a>';

const sectionHead=(title,link='')=>'<div class="section-head"><h2>'+e(title)+'</h2>'+link+'</div>';
export const studyFields=path=>[...new Set(path.ids.map(id=>byId[id].discipline))];
export const studyCard=path=>'<a class="study-card" href="#/routes?path='+path.id+'"><h3>'+e(path.title)+'</h3><p>'+e(path.description)+'</p><span class="study-meta">'+studyFields(path).map(id=>byDiscipline[id].title).join(' · ')+'</span></a>';

export function home(){
  const daily=todayFormula();
  const last=Object.entries(getState().history).sort((a,b)=>b[1].time-a[1].time)[0]?.[0];
  const path=studyPaths.find(p=>p.id==='oscillations');
  const waypoints=['eigenvalues','modes','verlet'].map(id=>{
    const {discipline,title}=byId[id];
    return '<li class="discipline" data-d="'+discipline+'"><a href="'+articleLink(id)+'"><i class="dot" aria-hidden="true"></i><small>'+e(byDiscipline[discipline].title)+'</small><span>'+e(title)+'</span></a></li>';
  }).join('');
  const experiments=Object.entries(labs).map(([id,lab])=>'<a class="atlas-lab" href="'+labLink(id)+'"><h3>'+e(lab.title)+'</h3><p>'+e(lab.description)+'</p>'+icon('arrow')+'</a>').join('');
  const sections=areas.filter(area=>area.articles.length);
  const index=disciplines.map(d=>{
    const subjects=sections.filter(s=>s.discipline===d.id);
    return '<section class="subject-index discipline" data-d="'+d.id+'"><h3><a href="#/discipline/'+d.id+'">'+e(d.title)+'</a></h3><ul>'+
      subjects.map(area=>'<li><a href="#/discipline/'+d.id+'?section='+encodeURIComponent(area.title)+'">'+e(area.title)+'</a></li>').join('')+'</ul></section>';
  }).join('');
  return '<div class="page home-index"><header class="atlas-header"><h1>Атлас знань</h1>'+navlink('#/map','Відкрити карту','arrow')+'</header>'+
    (last&&byId[last]?'<div class="atlas-resume"><span>Продовжити читання</span>'+navlink(articleLink(last),byId[last].title,'arrow')+'</div>':'')+
    '<section class="atlas-feature" aria-labelledby="atlas-path"><div class="atlas-feature-copy"><div>'+navlink('#/routes','Маршрути читання')+
    '<h2 id="atlas-path">'+e(path.title)+'</h2></div><div class="atlas-feature-intro"><p>'+e(path.description)+'</p>'+
    '<a class="btn primary" href="#/routes?path='+path.id+'">Пройти маршрут '+icon('arrow')+'</a></div></div><ol class="atlas-waypoints" aria-label="Матеріали з маршруту">'+waypoints+'</ol></section>'+
    '<section class="atlas-section">'+sectionHead('Експерименти',navlink('#/lab','До лабораторії','arrow'))+'<div class="atlas-labs">'+experiments+'</div></section>'+
    '<section class="atlas-section">'+sectionHead('Дисципліни')+'<div class="section-index">'+index+'</div></section>'+
    '<section class="atlas-section atlas-formula">'+sectionHead('Формула дня','<button class="btn small" type="button" data-action="random">Випадкова стаття</button>')+
    '<div class="index-equation discipline" data-d="'+daily.article.discipline+'"><h3>'+e(daily.name)+'</h3>'+equation(daily.tex,true)+navlink(articleLink(daily.article.id,daily.id),'Відкрити виведення')+'</div></section>'+footer()+'</div>';
}
