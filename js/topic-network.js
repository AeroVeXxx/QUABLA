import {edges} from './data.js';
import {all,inLevel} from './graph-layout.js';

const topics=inLevel(2);
export const defaultTopic=all.get('fft').parent;
const links=new Map(topics.map(topic=>[topic.id,new Map()]));

for(const [a,b,type] of edges){
  const from=all.get(a),to=all.get(b);
  if(!from||!to||from.parent===to.parent)continue;
  for(const [source,target] of [[from,to],[to,from]]){
    const neighbors=links.get(source.parent.id);
    if(!neighbors.has(target.parent.id))neighbors.set(target.parent.id,{topic:target.parent,evidence:[]});
    neighbors.get(target.parent.id).evidence.push({source,target,type});
  }
}

const topicNotes=new Map();
const notes=[
  ['fft','complex','Комплексні числа дають спільний запис для амплітуди й фази, з яких складаються коефіцієнти перетворення.'],
  ['fft','fourier-series','Ряди Фур’є описують сигнал через гармоніки, а дискретне перетворення обчислює їхні коефіцієнти за відліками.'],
  ['fft','generating','Множення твірних функцій зводиться до згортки коефіцієнтів, яку можна прискорити перетворенням Фур’є.'],
  ['fft','crt','У точній згортці результати обчислень за кількома простими модулями можна зібрати китайською теоремою про остачі.'],
  ['fft','modes','Перетворення Фур’є допомагає побачити частоти окремих мод у виміряному сигналі коливної системи.'],
  ['fft','maxwell','Гармонічні складові дають змогу розглядати поширення електромагнітного сигналу окремо для кожної частоти.'],
  ['sampling','wave-equation','Дискретні відліки хвилі мають бути достатньо частими, щоб відновити її частотні складові.'],
  ['convolution','electrical-resonance','Відгук лінійного RLC-кола на довільний сигнал можна обчислити згорткою з його імпульсною характеристикою.'],
  ['fft','signal-pipeline','У коді FFT переводить відліки сигналу в спектр, де можна аналізувати частоти або застосовувати фільтр.'],
  ['fft','ieee','Округлення в числах із рухомою комою впливає на точність обчисленого спектра.'],
  ['heat-boundaries','diffusion-timescale','Вираз L²/α задає характерний масштаб часу, за який температура встигає вирівнятися вздовж стрижня.'],
  ['heat-boundaries','heat-stability','Параметри теплопровідності й крок сітки обмежують крок часу явної схеми. Неявна схема враховує умови на краях через систему рівнянь.'],
  ['heat-boundaries','tridiagonal-js','Після дискретизації внутрішня клітинка залежить від сусідніх. Це дає тридіагональну систему, яку можна розв’язувати двома проходами.'],
  ['diffusion','fourier-series','Розклад на гармоніки відокремлює моди температурного профілю. У рівнянні тепла коротші хвилі згасають швидше.'],
  ['diffusion','taylor','Розклад Тейлора пояснює, як різниця між сусідніми значеннями наближує другу похідну температури.'],
  ['diffusion','sparse-matrices','Локальні зв’язки між клітинками дають розріджену матрицю. У програмі достатньо зберігати ненульові коефіцієнти.'],
  ['nonlinear-pendulum','elliptic-period','Період маятника за великого кута визначається еліптичним інтегралом.'],
  ['harmonic','ode','Диференціальне рівняння задає прискорення осцилятора, а фазовий простір показує, як разом змінюються положення й швидкість.'],
  ['harmonic','verlet','Чисельний інтегратор перетворює рівняння коливань на послідовність кроків, яку можна виконувати й перевіряти в симуляції.'],
  ['eigenvalues','modes','Власні вектори задають форми нормальних мод, а власні значення визначають їхні частоти в лінійній моделі.'],
  ['fixed-timestep','rk4','Фіксований крок часу визначає, коли інтегратор оновлює стан. RK4 задає, як обчислити це оновлення за рівняннями руху.'],
  ['tridiagonal-js','linear-systems','Спеціальний розв’язувач використовує структуру лінійної системи й усуває невідомі без побудови щільної матриці.'],
  ['olymp-am-gm','olymp-tank-jet','Нерівність AM–GM дає найбільшу дальність струменя, коли висота отвору дорівнює половині рівня води.'],
  ['olymp-am-gm','olymp-load-matching','Нерівність AM–GM показує, чому максимальна потужність досягається за рівності опорів джерела й навантаження.'],
  ['olymp-am-gm','olymp-physical-pendulum','У формулі періоду одна складова зростає з відстанню до осі, а друга спадає. Нерівність AM–GM знаходить їхній оптимальний баланс.'],
  ['olymp-quadratic-roots','olymp-resistor-ladder','Опір нескінченної драбинки задовольняє квадратне рівняння. Додатний корінь дає фізичний опір.'],
  ['olymp-quadratic-roots','olymp-projectile-envelope','Подвійний корінь квадратного рівняння для кута кидка відповідає межі досяжності.'],
  ['jensen','olymp-prism-minimum','Опуклість функції заломлення означає, що сумарне відхилення мінімальне за симетричного ходу променя.'],
  ['complex','thin-film','Комплексні числа дають змогу додавати амплітуди відбитих хвиль разом з їхніми фазами.']
];
for(const [a,b,note] of notes){
  const first=all.get(a).parent,second=all.get(b).parent;
  topicNotes.set(first.id+'|'+second.id,note);
  topicNotes.set(second.id+'|'+first.id,note);
}

const ranked=(a,b)=>b.evidence.length-a.evidence.length||a.topic.title.localeCompare(b.topic.title,'uk');
export const topicEdges=topics.flatMap(source=>[...links.get(source.id).values()]
  .filter(({topic})=>topic.id>source.id)
  .map(link=>({...link,source,note:topicNotes.get(source.id+'|'+link.topic.id)}))).sort(ranked);

export function topicConnections(source,type=''){
  const neighbors=[...links.get(source.id).values()];
  const allTypes=!type||type==='all'||type==='cross';
  const direct=neighbors.filter(link=>link.topic.d!==source.d).map(link=>{
    const evidence=allTypes?link.evidence:link.evidence.filter(item=>item.type===type);
    return {...link,evidence,note:topicNotes.get(source.id+'|'+link.topic.id)};
  }).filter(link=>link.evidence.length);
  if(direct.length||!allTypes)return direct.sort(ranked);

  const viaDiscipline=new Map();
  for(const bridge of neighbors.filter(link=>link.topic.d===source.d).sort(ranked)){
    for(const target of [...links.get(bridge.topic.id).values()].sort(ranked)){
      if(target.topic.d===source.d||viaDiscipline.has(target.topic.d))continue;
      viaDiscipline.set(target.topic.d,{...target,via:bridge});
    }
  }
  return [...viaDiscipline.values()].sort(ranked);
}

export function preferredTopic(discipline){
  return topics.filter(topic=>topic.d===discipline).reduce((best,topic)=>
    !best||topicConnections(topic).length>topicConnections(best).length?topic:best,null);
}
