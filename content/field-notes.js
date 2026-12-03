import mathematics from './math/notes.js';
import physics from './physics/notes.js';
import computing from './cs/notes.js';
import programming from './program/notes.js';
import mathAtlas from './math/atlas.js';
import physicsAtlas from './physics/atlas.js';
import csAtlas from './cs/atlas.js';
import programAtlas from './program/atlas.js';

const mit='https://ocw.mit.edu/courses/';
const stax=(volume,chapter)=>'https://openstax.org/books/university-physics-volume-'+volume+'/pages/'+chapter;
const discrete=mit+'6-042j-mathematics-for-computer-science-fall-2005/';
const algorithms=mit+'6-006-introduction-to-algorithms-fall-2011/';
const calculus=mit+'18-01sc-single-variable-calculus-fall-2010/';
const multivariable=mit+'18-02sc-multivariable-calculus-fall-2010/';
const information=mit+'6-441-information-theory-spring-2016/';
const networks=mit+'6-829-computer-networks-fall-2002/';
const graphics='https://www.pbr-book.org/4ed/contents';
const systems='https://csapp.cs.cmu.edu/3e/labs.html';
const interpreters='https://github.com/munificent/craftinginterpreters/tree/master/book';
const course=(name,slug,exercises='pages/assignments/')=>[
  [`MIT · ${name}`,mit+slug+'/'],[`MIT · Задачі з курсу «${name}»`,mit+slug+'/'+exercises]
];

const resources={
  numberTheory:course('Теорія чисел','18-781-theory-of-numbers-spring-2012'),
  algebra:course('Алгебра','18-701-algebra-i-fall-2010'),
  probability:course('Імовірнісні системи','6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013','pages/final-exam/'),
  differential:course('Диференціальні рівняння','18-03-differential-equations-spring-2010'),
  fluids:course('Механіка рідин','2-06-fluid-dynamics-spring-2013'),
  relativity:course('Відносність','8-033-relativity-fall-2006'),
  complexity:course('Обчислюваність і складність','18-404j-theory-of-computation-fall-2020'),
  numerical:course('Чисельні методи','18-335j-introduction-to-numerical-methods-spring-2019','resources/exams/'),
  engineering:course('Інженерія продуктивності','6-172-performance-engineering-of-software-systems-fall-2018'),
  database:[['SQLite · Планування запитів','https://www.sqlite.org/queryplanner.html'],['CMU · Проєкти з баз даних','https://15445.courses.cs.cmu.edu/fall2024/']],
  discrete:[['MIT · Дискретна математика','https://openlearninglibrary.mit.edu/courses/course-v1%3AOCW%2B6.042J%2B2T2019/course/'],
    ['MIT · Конспекти та вправи',discrete+'pages/lecture-notes/']],
  calculus:[['MIT · Математичний аналіз',calculus],['MIT · Модулі з вправами й іспитами',calculus]],
  multivariable:[['MIT · Аналіз багатьох змінних',multivariable],['MIT · Задачі та іспити з аналізу',multivariable]],
  linear:[['MIT · Лінійна алгебра','https://web.mit.edu/18.06/'],['MIT · Архів задач 18.06','https://web.mit.edu/18.06/']],
  mechanics:[['OpenStax · Механіка та хвилі',stax(1,'1-introduction')],['OpenStax · Задачі з механіки',stax(1,'9-challenge-problems')]],
  waves:[['OpenStax · Хвилі',stax(1,'16-introduction')],['OpenStax · Задачі з поширення хвиль',stax(1,'16-challenge-problems')]],
  heat:[['OpenStax · Термодинаміка',stax(2,'1-introduction')],['OpenStax · Задачі з першого закону',stax(2,'3-challenge-problems')]],
  electric:[['OpenStax · Електричне поле',stax(2,'5-introduction')],['MIT · Задачі з електромагнетизму',mit+'8-07-electromagnetism-ii-fall-2012/pages/assignments/']],
  optics:[['OpenStax · Оптика',stax(3,'1-introduction')],['OpenStax · Задачі з хвильової оптики',stax(3,'3-challenge-problems')]],
  quantum:[['OpenStax · Квантова механіка',stax(3,'7-introduction')],['OpenStax · Задачі з квантової механіки',stax(3,'7-challenge-problems')]],
  algorithms:[['MIT · Алгоритми',algorithms],['MIT · Задачі й тести',algorithms+'pages/assignments/']],
  information:[['MIT · Теорія інформації',information],['MIT · Задачі з теорії інформації',information+'pages/assignments/']],
  systems:[['CMU · Лабораторні з комп’ютерних систем',systems],['CMU · Практичні проєкти CS:APP',systems]],
  interpreters:[['Боб Ністром · Crafting Interpreters',interpreters],['Вправи до розділів Crafting Interpreters',interpreters]],
  ssa:[['LLVM · Інструкція phi','https://llvm.org/docs/LangRef.html#phi-instruction'],['LLVM · Побудова графа керування','https://llvm.org/docs/tutorial/MyFirstLanguageFrontend/LangImpl05.html']],
  graphics:[['PBRT · Геометрія та візуалізація',graphics],['PBRT · Вправи наприкінці розділів',graphics]],
  network:[['IETF · Специфікація TCP','https://www.rfc-editor.org/rfc/rfc9293'],['MIT · Задачі з комп’ютерних мереж',networks+'pages/assignments/']],
  clocks:[['IETF · Network Time Protocol','https://www.rfc-editor.org/rfc/rfc5905'],['MIT · Задачі з комп’ютерних мереж',networks+'pages/assignments/']],
  finiteVolume:[['Рендалл Левек · Метод скінченних об’ємів','https://www.clawpack.org/fvmhp_materials/'],['Clawpack · Моделі та приклади','https://www.clawpack.org/fvmhp_materials/']]
};

function buildNote(discipline,category,source,note,compact=false){
  const {id,topic,title,prior=[],links,idea,why,example,task,formula,level=compact?4:2}=note;
  const [name,tex,symbols,conditions]=formula;
  const [reading,problems]=resources[note.source||source];
  return {
    id,slug:id,title,discipline,category,subcategory:topic,level,
    summary:idea,keywords:[topic,category,...(note.keywords||[])],background:[category],
    prerequisites:prior,relatedArticles:links,estimatedReadingTime:2,
    formulas:[{id:'formula',name,tex,symbols,conditions,meaning:conditions}],
    body:{
      sections:[
        {id:'theory',title:compact?name:'Модель і позначення',kind:'definition',paragraphs:compact?[]:[idea,conditions]},
        {id:'derive',title:'Чому це працює',kind:'derivation',paragraphs:[why]},
        {id:'example',title:'Приклад',kind:'insight',paragraphs:[example]},
        {id:'challenge',title:'Задача для самоперевірки',kind:'exercise',paragraphs:[task]}
      ],
      references:[reading],practice:[problems]
    }
  };
}

const atlas={math:mathAtlas,physics:physicsAtlas,cs:csAtlas,program:programAtlas};
export default Object.fromEntries(Object.entries({math:mathematics,physics,cs:computing,program:programming}).map(
  ([discipline,groups])=>{
    const build=(sections,compact)=>sections.flatMap(([category,source,notes])=>
      notes.map(note=>buildNote(discipline,category,source,note,compact)));
    return [discipline,[...build(groups),...build(atlas[discipline],true)]];
  }
));
