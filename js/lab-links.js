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
  },
  resonance:{
    title:'Резонанс осцилятора',
    description:'Знайдіть частоту найбільшого відгуку й подивіться, як затухання змінює висоту та ширину піка.',
    article:'forced-damping',
    related:['forced-damping','electrical-resonance','olymp-two-oscillators']
  },
  interference:{
    title:'Інтерференція двох хвиль',
    description:'Рухайте джерела, змінюйте довжину хвилі та фазу. Порівняйте рух хвиль зі сталою картиною інтенсивності.',
    article:'thin-film',
    related:['thin-film','wave-equation','olymp-beat-note','olymp-michelson-fringes']
  },
  rc:{
    title:'Заряд і розряд конденсатора',
    description:'Перемикайте RC-коло між заряджанням і розряджанням. Стежте за напругою, струмом і запасеною енергією.',
    article:'rc-transients',
    related:['rc-transients','capacitor-energy','olymp-rc-threshold','olymp-capacitor-redistribution']
  }
};
export const labLink=id=>'#/lab/'+id;
export const labForArticle=id=>Object.entries(labs).find(([,lab])=>lab.related.includes(id));
export const labForPath=id=>Object.entries(labs).find(([,lab])=>lab.path===id);
import {escape,icon} from './ui.js';

export function labCards(){
  return Object.entries(labs).map(([id,lab])=>'<a class="lab-entry" href="'+labLink(id)+'">'+icon(id)+'<h3>'+escape(lab.title)+'</h3><p>'+escape(lab.description)+'</p></a>').join('');
}
