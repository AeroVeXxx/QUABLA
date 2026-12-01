export const labs={
  pendulum:{
    title:'Нелінійний маятник',
    description:'Змініть довжину, кут і затухання. Порівняйте справжнє коливання з малокутовим наближенням.',
    article:'nonlinear-pendulum',
    path:'pendulum-lab',
    related:['harmonic','phase-space','elliptic-period','nonlinear-pendulum','pendulum-energy','fixed-timestep','verlet','rk4']
  },
  heat:{
    title:'Теплопровідність стрижня',
    description:'Змініть матеріал і температуру на кінцях. Спостерігайте, як тепло поширюється по стрижню.',
    article:'heat-boundaries',
    path:'heat-lab',
    related:['diffusion','diffusion-timescale','heat-boundaries','heat-stability','crank-nicolson','tridiagonal-js','diffusion-grid']
  }
};
export const labLink=id=>'#/lab/'+id;
export const labForArticle=id=>Object.entries(labs).find(([,lab])=>lab.related.includes(id));
export const labForPath=id=>Object.entries(labs).find(([,lab])=>lab.path===id);
import {escape,icon} from './ui.js';

export function labCards(){
  return Object.entries(labs).map(([id,lab])=>'<a class="lab-entry" href="'+labLink(id)+'">'+icon(id==='pendulum'?'route':'formula')+'<h3>'+escape(lab.title)+'</h3><p>'+escape(lab.description)+'</p></a>').join('');
}
