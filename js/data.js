import mathematics from '../content/math/catalog.js';
import physics from '../content/physics/catalog.js';
import computing from '../content/cs/catalog.js';
import programming from '../content/program/catalog.js';
import mathematicsSeries from '../content/math/series.js';
import physicsSeries from '../content/physics/series.js';
import computingSeries from '../content/cs/series.js';
import programmingSeries from '../content/program/series.js';
import mathematicsLabSeries from '../content/math/lab-series.js';
import physicsLabSeries from '../content/physics/lab-series.js';
import computingLabSeries from '../content/cs/lab-series.js';
import programmingLabSeries from '../content/program/lab-series.js';
import topics from '../content/topics.js';
import fieldNotes from '../content/field-notes.js';
import olympiad from '../content/olympiad.js';
import foundations from '../content/foundations.js';
import readingTimes from '../content/reading-times.js';
import {assembleArticle} from './article-content.js';

const supplementaryContent={
  math:()=>import('../content/math/expanded.js'),
  physics:()=>import('../content/physics/expanded.js'),
  cs:()=>import('../content/cs/expanded.js'),
  program:()=>import('../content/program/expanded.js')
};
const workedCases={
  math:()=>import('../content/math/worked-cases.js'),
  physics:()=>import('../content/physics/worked-cases.js')
};
const olympiadFoundations=new Set(['inversion','jensen','vieta','barycentric','newton-identities',
  'ballistic-motion','elastic-collisions','rigid-contact','pendulum-energy','flow-continuity','bernoulli-flow',
  'ideal-gas','heat-capacity','entropy-cycle','thermal-resistance','gauss-flux','capacitor-energy',
  'magnetic-induction','rc-transients','harmonic','ray-optics','thin-film','measurement-noise']);

export const disciplines = [
  {id:'math', title:'Математика', description:'Форми, структури та строгі доведення', areas:'Алгебра|Теорія чисел|Комбінаторика|Геометрія|Математичний аналіз|Вища математика'},
  {id:'physics', title:'Фізика', description:'Рух, матерія та фундаментальні закони', areas:'Класична механіка|Аналітична механіка|Гідростатика та течії|Термодинаміка|Електромагнетизм|Коливання та хвилі|Оптика|Сучасна фізика|Експериментальна фізика'},
  {id:'cs', title:'Інформатика', description:'Алгоритми, графи та обчислюваність', areas:'Алгоритми|Структури даних|Теорія графів|Теорія складності|Теорія інформації|Формальні мови'},
  {id:'program', title:'Програмування', description:'Мови, пам’ять і побудова систем', areas:'Архітектура комп’ютерів|Мови та компілятори|Парадигми програмування|Системне програмування|Комп’ютерна графіка|Програмна архітектура|Комп’ютерні мережі'}
];
export const articles = [
  ...mathematics,...mathematicsSeries,...mathematicsLabSeries,...fieldNotes.math,
  ...physics,...physicsSeries,...physicsLabSeries,...fieldNotes.physics,
  ...computing,...computingSeries,...computingLabSeries,...fieldNotes.cs,
  ...programming,...programmingSeries,...programmingLabSeries,...fieldNotes.program,
  ...foundations,...olympiad
].map(a=>({...a,...(olympiadFoundations.has(a.id)&&{olympiad:true}),
  estimatedReadingTime:readingTimes[a.id]??a.estimatedReadingTime+(workedCases[a.discipline]?0:2)}));
export const byId = Object.fromEntries(articles.map(a => [a.id,a]));
export const byDiscipline = Object.fromEntries(disciplines.map(d => [d.id,d]));
export const levels = ['','I · Основи','II · Олімпіадний','III · Поглиблений олімпіадний','IV · Університетський'];
export const areas = disciplines.flatMap(d => d.areas.split('|').map(title => {
  const entries=articles.filter(a=>a.discipline===d.id&&a.category===title);
  const id=d.id+':'+title;
  const published=new Set(entries.map(a=>a.subcategory));
  const topicGroups=[...published].map(topic=>({id:id+':'+topic,title:topic,articles:entries.filter(article=>article.subcategory===topic)}));
  return {id,discipline:d.id,title,articles:entries,topicGroups,
    planned:(topics[d.id]?.[title]||'').split('|').filter(term=>term&&!published.has(term))};
}));
export const formulas = articles.flatMap(article => article.formulas.map(formula => ({...formula,key:article.id+':'+formula.id,article})));

export const relations = {
  prerequisite:{label:'Попередні знання', dash:[]},
  related:{label:'Споріднене поняття',dash:[2,5]},
  application:{label:'Застосування',dash:[8,3]},
  generalization:{label:'Узагальнення',dash:[10,3,2,3]},
  special:{label:'Окремий випадок',dash:[4,5]},
  proof:{label:'Залежність доведення',dash:[1,3]},
  cross:{label:'Міждисциплінарний зв’язок',dash:[12,5]}
};
export const explicitEdges = [
  ['variations','lagrange','proof'],['variations','action','application'],['lagrange','noether','proof'],
  ['complex','fft','application'],['fft','generating','application'],['crt','fft','application'],['inversion','images','application'],
  ['segment','parallel','application'],['maxwell','images','special'],['lagrange','modes','application'],
  ['dynamic','dijkstra','related'],['invariants','noether','cross'],['ast','interpreter','prerequisite'],
  ['action','lagrange','application'],['scc','dynamic','application'],['dijkstra','flows','related'],
  ['representation','ieee','generalization'],['complex','inversion','application']
];
const pair = (a,b) => [a,b].sort().join('/');
const covered = new Set(explicitEdges.map(([a,b]) => pair(a,b)));
const used = new Set();
export const edges = [
  ...explicitEdges,
  ...articles.flatMap(a => a.prerequisites.map(id => [id,a.id,'prerequisite'])),
  ...articles.flatMap(a => a.relatedArticles.map(id => [a.id,id,byId[id]?.discipline===a.discipline?'related':'cross']))
].filter(([a,b,type],index) => {
  const id = pair(a,b);
  if (used.has(id) || (index>=explicitEdges.length && covered.has(id))) return false;
  used.add(id); return true;
});
const neighbors = new Map(articles.map(a => [a.id,[]]));
for(const [a,b,type] of edges){
  neighbors.get(a)?.push({id:b,type});
  neighbors.get(b)?.push({id:a,type});
}
export const linksFrom = id => neighbors.get(id)??[];
export function pathBetween(from,to) {
  if (!neighbors.has(from) || !neighbors.has(to)) return [];
  const queue=[from], previous=new Map([[from,null]]);
  for (let n=0;n<queue.length;n++) {
    const next=queue[n];
    if (next===to) {
      const path=[];
      for(let id=to;id!==null;id=previous.get(id)) path.push(id);
      return path.reverse();
    }
    for (const {id} of linksFrom(next)) if (!previous.has(id)) {previous.set(id,next);queue.push(id);}
  }
  return [];
}
export const studyPaths = [
  {id:'mechanics-foundations',title:'Механіка від руху до коливань',description:'Навчіться читати графіки руху, знаходити сили й передбачати коливання за потенціалом.',
    ids:['position-time-graphs','constant-acceleration-motion','free-body-diagram-lesson','friction-static-kinetic','work-kinetic-energy','potential-energy-stability'],
    notes:['Прочитайте швидкість і шлях за графіком координати.','Зв’яжіть координату, час і швидкість за сталого прискорення.','Виберіть тіло та запишіть рівняння сил за осями.','Перевірте, чи тіло почне ковзати.','Знайдіть швидкість за сумарною роботою сил.','Оцініть стійкість і частоту біля мінімуму енергії.']},
  {id:'geometry-foundations',title:'Геометрія від трикутника до сфери',description:'Почніть із довжин і подібності, а потім обчисліть площі у просторі й на сфері.',
    ids:['right-triangles','triangle-similarity','law-of-cosines','heron-area','cross-product-area','spherical-triangle-area'],
    notes:['Перевірте прямий кут за трьома сторонами.','Знайдіть відповідні сторони й масштаб площі.','Відновіть кут за трьома довжинами.','Обчисліть площу без висоти.','Знайдіть площу через векторний добуток.','Перетворіть сферичний надлишок кутів на площу.']},
  {id:'pendulum-lab', title:'Маятник від рівняння до коду', description:'Порівняйте малі й великі кути, а потім перевірте період і затухання в лабораторії.',
    ids:['phase-space','nonlinear-pendulum','elliptic-period','pendulum-energy','fixed-timestep','verlet'],
    notes:['Задайте стан через кут і швидкість.','Виведіть момент сили з правильною залежністю від кута.','Оцініть точний період без тертя.','Поясніть, як опір змінює енергію та амплітуду.','Відокремте числовий крок від кадру браузера.','Порівняйте з інтегратором для консервативної механіки.']},
  {id:'heat-lab',title:'Як тепло стає числовою схемою',description:'Перейдіть від масштабу дифузії до граничних умов і розв’язувача на JavaScript.',
    ids:['diffusion-timescale','heat-boundaries','heat-stability','crank-nicolson','tridiagonal-js','diffusion-grid'],
    notes:['Знайдіть характерний час вирівнювання профілю.','Розрізніть теплоізоляцію та задані температури.','Обмежте крок явної схеми, щоб не підсилювати короткі хвилі.','Перейдіть до неявної схеми й перевірте моди.','Розв’яжіть тридіагональну систему двома проходами.','Зіставте з явним подвійним буфером у лабораторії.']},
  {id:'oscillations', title:'Від матриці до маятника', description:'Як власні числа стають частотами, а рівняння руху — симуляцією.',
    ids:['eigenvalues','modes','rk4','verlet','simulation-checks'],
    notes:['Знайдіть напрями, уздовж яких матриця діє як множник.','Розкладіть рух системи на незалежні коливання.','Побудуйте еталонну числову траєкторію для коротких інтервалів.','Порівняйте її з інтегратором, який зберігає геометрію гамільтонового руху.','Перевірте збіжність і відстежте енергію в тривалій симуляції.']},
  {id:'spectrum', title:'Як сигнал стає спектром', description:'Від механічної хвилі до коректного спектра дискретного запису.',
    ids:['wave-equation','fourier-series','sampling','fft','signal-pipeline'],
    notes:['Розкладіть струну на просторові моди.','Опишіть внесок гармонік через ортогональність.','Визначте, що можна відновити з дискретних відліків.','Перейдіть від прямої суми до швидкого обчислення спектра.','Виберіть вікно, шкалу частот і нормування амплітуди.']},
  {id:'heat', title:'Від тепла до числової сітки', description:'Як неперервний закон дифузії перетворюється на стійке оновлення масиву.',
    ids:['diffusion','taylor','linear-systems','sparse-matrices','diffusion-grid'],
    notes:['Виведіть рівняння з потоку й балансу енергії.','Наблизьте другу похідну через сусідні точки.','Запишіть неявний часовий крок як систему рівнянь.','Збережіть лише ненульові коефіцієнти оператора.','Перевірте програму на точній моді та обмеженні стійкості.']},
  {id:'randomness', title:'Випадковість у фізиці й коді', description:'Від скінченної ймовірнісної моделі до відтворюваного обчислювального експерименту.',
    ids:['discrete-probability','thermal-fluctuations','monte-carlo','prng'],
    notes:['Відділіть математичне сподівання від розкиду.','Побачте, як енергія визначає ймовірність стану.','Оцініть середнє та статистичну похибку вибірки.','Зробіть експеримент відтворюваним через явно заданий стан.']},
  {id:'resonance', title:'Резонанс і відгук системи', description:'Чому пружина й електричне коло мають схожі рівняння та як обчислювати їхній відгук.',
    ids:['ode','harmonic','electrical-resonance','convolution','signal-pipeline'],
    notes:['Відділіть початкові дані від закону еволюції.','Прочитайте частоту та фазу в розв’язку осцилятора.','Зіставте масу, пружність і втрати з елементами RLC-кола.','Побудуйте відповідь на вхід із суми відкладених імпульсів.','Перевірте резонанс за спектром із коректною шкалою.']},
  {id:'rays', title:'Геометрія світлового променя', description:'Від закону заломлення до пошуку найближчої поверхні в сцені.',
    ids:['ray-optics','ray-intersections','ray-acceleration','raster'],
    notes:['Знайдіть напрям променя на межі середовищ.','Розв’яжіть параметричне рівняння перетину зі сферою.','Відкиньте групи об’єктів через їхні обмежувальні коробки.','Порівняйте видимість, знайдену променем і растеризацією.']}
];
export const routes = [
  {title:'Олімпіадна теорія чисел',description:'Від мови конгруенцій до локальних критеріїв для квадратів.',ids:['crt','residues','representation']},
  {title:'Аналітична механіка',description:'Від варіації траєкторії до законів збереження.',ids:['variations','action','lagrange','noether','modes']},
  {title:'Теорія графів',description:'Від досяжності та найкоротших шляхів до оптимального потоку.',ids:['scc','dynamic','dijkstra','flows']},
  {title:'Математика цифрових сигналів',description:'Від коренів одиниці до згортки, спектра та мод.',ids:['complex','generating','fft','modes','maxwell']},
  {title:'Як виконується програма',description:'Від бітів і адрес до синтаксичного дерева та інтерпретатора.',ids:['representation','ieee','memory','ast','interpreter','functional']}
];
export const glossary = [
 ['Конгруенція','Рівність класів цілих чисел за модулем.','crt'],
 ['Квадратичний лишок','Ненульовий клас, представний квадратом іншого класу.','residues'],
 ['Інваріант','Величина, стала за кожного дозволеного переходу.','invariants'],
 ['Твірна функція','Формальний ряд, коефіцієнти якого кодують послідовність.','generating'],
 ['Інверсія','Перетворення, що зберігає добуток відстаней точки й образу від центра.','inversion'],
 ['Опукла функція','Функція, графік якої між двома точками не виходить над хордою.','jensen'],
 ['Аргумент комплексного числа','Орієнтований кут ненульового комплексного числа від додатної дійсної осі.','complex'],
 ['Функціонал','Відображення, що ставить у відповідність функції скаляр.','variations'],
 ['Головна вісь','Напрям власного вектора тензора інерції.','inertia'],
 ['Сила Коріоліса','Член у рівнянні руху обертової системи, пропорційний відносній швидкості.','frames'],
 ['Дія','Інтеграл лагранжіана уздовж траєкторії за часом.','action'],
 ['Узагальнений імпульс','Частинна похідна лагранжіана за відповідною швидкістю.','lagrange'],
 ['Заряд Нетер','Величина, що зберігається на фізичних траєкторіях через неперервну симетрію дії.','noether'],
 ['Гармонічна функція','Двічі диференційовна функція з нульовим лапласіаном.','images'],
 ['Ротор','Векторний диференціальний оператор, що характеризує локальну циркуляцію поля.','maxwell'],
 ['Нормальна мода','Незалежна форма лінійних коливань з однією власною частотою.','modes'],
 ['Потенціал структури даних','Функція стану для розподілу вартості між операціями.','amortized'],
 ['Мемоізація','Збереження значень підзадач для повторного використання.','dynamic'],
 ['Моноїд','Множина з асоціативною операцією та нейтральним елементом.','segment'],
 ['Релаксація ребра','Спроба покращити оцінку відстані до вершини через сусіда.','dijkstra'],
 ['Конденсація графа','Граф, утворений стисканням сильних компонент.','scc'],
 ['Залишкова мережа','Граф можливих змін допустимого потоку.','flows'],
 ['Згортка','Операція підсумовування добутків із сумісними індексами.','fft'],
 ['Суфіксне посилання','Перехід до стану найдовшого суфікса поза поточним класом підрядків.','automata'],
 ['Доповняльний код','Інтерпретація знакового двійкового слова з від’ємною вагою старшого біта.','representation'],
 ['Субнормальне число','Ненульове число з рухомою комою без неявної початкової одиниці.','ieee'],
 ['Кадр виклику','Структура, що зберігає стан одного активного виклику.','memory'],
 ['AST','Дерево, яке кодує абстрактну синтаксичну структуру програми.','ast'],
 ['Замикання','Функція разом з оточенням її визначення.','interpreter'],
 ['Референційна прозорість','Властивість виразу, який можна замінити значенням зі збереженням поведінки.','functional'],
 ['Критичний шлях','Найдовший зважений шлях у графі залежностей.','parallel'],
 ['Буфер глибини','Пам’ять значень глибини для перевірки видимості фрагментів.','raster'],
 ['Власний вектор','Ненульовий вектор, який оператор множить на скаляр.','eigenvalues'],
 ['Гармоніка','Синусоїдальна компонента із частотою, кратною основній.','fourier-series'],
 ['Задача Коші','Диференціальне рівняння разом із заданим початковим станом.','ode'],
 ['Дисперсія','Середній квадрат відхилення від математичного сподівання.','discrete-probability'],
 ['Центральна різниця','Наближення похідної через значення по обидва боки від точки.','taylor'],
 ['Нев’язка','Різниця між правою частиною та значенням оператора на наближеному розв’язку.','linear-systems'],
 ['Стояча хвиля','Коливання з нерухомими вузлами та амплітудою, що залежить від координати.','wave-equation'],
 ['Температуропровідність','Коефіцієнт при лапласіані температури в рівнянні теплопровідності однорідного матеріалу.','diffusion'],
 ['Канонічний ансамбль','Рівноважна модель системи з фіксованою температурою, яка обмінюється енергією.','thermal-fluctuations'],
 ['Імпеданс','Комплексне відношення фазора напруги до фазора струму.','electrical-resonance'],
 ['Аліасинг','Збіг відліків від різних частот після дискретизації.','sampling'],
 ['Імпульсний відгук','Вихід лінійної стаціонарної системи на одиничний імпульс.','convolution'],
 ['Стандартна похибка','Стандартне відхилення статистичної оцінки між повтореннями експерименту.','monte-carlo'],
 ['CSR','Формат ненульових елементів зі спільними масивами значень, стовпців і меж рядків.','sparse-matrices'],
 ['BVH','Дерево обмежувальних об’ємів для просторового відбору.','ray-acceleration'],
 ['Спектральне витікання','Поширення енергії тону на сусідні відліки спектра у скінченному вікні.','signal-pipeline'],
 ['Спостережуваний порядок','Оцінка показника степеневого спадання похибки після зменшення кроку.','simulation-checks'],
 ['Початковий стан генератора','Дані, які визначають подальшу псевдовипадкову послідовність.','prng'],
 ['Фазовий простір','Простір повних станів системи, де кожній траєкторії відповідає рух точки.','phase-space'],
 ['Еліптичний інтеграл','Інтеграл, який у задачі маятника визначає період за великого кута.','elliptic-period'],
 ['Число Фур’є','Безрозмірна міра часу теплоперенесення, обчислена як αt/L².','diffusion-timescale'],
 ['Умова Неймана','Крайова умова, яка задає похідну або потік на межі області.','heat-boundaries'],
 ['Множник підсилення','Відношення амплітуд однієї просторової моди на сусідніх часових шарах.','heat-stability'],
 ['Фіксований крок','Незмінний проміжок модельного часу між числовими оновленнями стану.','fixed-timestep']
];
const cache = new Map();
export function loadArticle(id) {
  const meta = byId[id];
  if (!meta) return Promise.reject(new Error('Статтю не знайдено'));
  const loadSupplement=supplementaryContent[meta.discipline];
  if (!cache.has(id)) {
    const body=meta.body||fetch(new URL('../content/'+meta.discipline+'/'+id+'.json',import.meta.url)).then(response => {
      if (!response.ok) throw new Error('Не вдалося завантажити статтю');
      return response.json();
    });
    cache.set(id,Promise.all([body,loadSupplement?.(),workedCases[meta.discipline]?.()])
      .then(([content,additions,cases])=>assembleArticle(meta,content,additions?.default[id],cases?.default[id],cases?.crossChecks[id]))
      .catch(error=>{cache.delete(id);throw error;}));
  }
  return cache.get(id);
}
export const stats = {articles:articles.length,sections:areas.length,connections:edges.length};
export const todayFormula = () => {
  const date=new Date();
  const day=Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000;
  return formulas[day % formulas.length];
};
export function validateCatalog() {
  const errors=[];
  const ids = new Set();
  for (const a of articles) {
    if (ids.has(a.id) || !/^[a-z0-9-]+$/.test(a.slug)) errors.push(a.id+' · ідентифікатор');
    ids.add(a.id);
    if (!a.title || !a.summary || !a.subcategory || !a.keywords.length || !a.background?.length || !byDiscipline[a.discipline] || !levels[a.level] || !a.estimatedReadingTime) errors.push(a.id+' · метадані');
    for (const id of [...a.prerequisites,...a.relatedArticles]) if (!byId[id] || id===a.id) errors.push(a.id+' → '+id);
    if (!a.formulas.length || a.formulas.some(f => !f.tex || !f.id || !f.symbols.length || !f.conditions)) errors.push(a.id+' · формули');
    if (!areas.some(area=>area.discipline===a.discipline && area.title===a.category)) errors.push(a.id+' · розділ');
  }
  for (const [a,b,type] of explicitEdges) if (!byId[a]||!byId[b]||!relations[type]||a===b) errors.push(a+' → '+b+' · граф');
  for (const r of routes) for (const id of r.ids) if (!byId[id]) errors.push(r.title+' → '+id);
  for(const r of studyPaths){
    if(r.notes.length!==r.ids.length)errors.push(r.title+' · пояснення кроків');
    for(const [i,id] of r.ids.entries()){
      if(!byId[id]||(i&&!linksFrom(r.ids[i-1]).some(edge=>edge.id===id)))errors.push(r.title+' → '+id);
    }
  }
  for (const [term,,id] of glossary) if (!byId[id]) errors.push(term+' → '+id);
  return errors;
}
