import geometry from './math/geometry-lessons.js';
import mechanics from './physics/mechanics-lessons.js';
import {estimateReadingTime} from '../js/article-content.js';

const text=(book,page)=>'https://openstax.org/books/'+book+'/pages/'+page;
const physics=(chapter,volume=1)=>[
  text('university-physics-volume-'+volume,chapter+'-introduction'),
  text('university-physics-volume-'+volume,chapter+'-challenge-problems')
];
const trigonometry=text('precalculus-2e','8-review-exercises');
const vectors='https://ocw.mit.edu/courses/18-02sc-multivariable-calculus-fall-2010/';
const mechanicsCourse='https://ocw.mit.edu/courses/8-09-classical-mechanics-iii-fall-2014/';
const resources={
  triangles:[text('precalculus-2e','8-2-non-right-triangles-law-of-cosines'),trigonometry],
  coordinates:[text('college-algebra-2e','2-1-the-rectangular-coordinate-systems-and-graphs'),text('college-algebra-2e','2-review-exercises')],
  vectors:[vectors,vectors+'pages/1.-vectors-and-matrices/'],
  ellipse:[text('precalculus-2e','10-1-the-ellipse'),text('precalculus-2e','10-review-exercises')],
  sphere:['https://mathworld.wolfram.com/SphericalTriangle.html',vectors+'pages/4.-triple-integrals-and-surface-integrals-in-3-space/'],
  rates:[text('calculus-volume-1','4-1-related-rates'),text('calculus-volume-1','4-review-exercises')],
  motion:physics(3),force:physics(5),friction:physics(6),work:physics(7),
  momentum:physics(9),rotation:physics(11),statics:physics(12),fluids:physics(14),circuits:physics(10,2),
  advanced:[mechanicsCourse,mechanicsCourse+'pages/assignments/'],
  measurement:[text('university-physics-volume-1','1-6-significant-figures'),text('university-physics-volume-1','1-challenge-problems')]
};

function lesson(discipline,category,note){
  const {id,title,summary,level,source,prerequisites=[],relatedArticles,
    formula:[tex,symbols],theory,example,task,solution,challenge}=note;
  const [reference,exercises]=resources[source];
  const formulas=[{id:'formula',name:title,tex,symbols,conditions:summary,meaning:summary}];
  const body={
    sections:[
      {id:'theory',title:'Модель і позначення',kind:'definition',paragraphs:theory},
      {id:'example',title:'Розібраний приклад',kind:'insight',paragraphs:example},
      {id:'challenge',title:'Задача для самоперевірки',kind:'exercise',paragraphs:task,solution}
    ],
    references:[['Матеріали курсу',reference]],
    practice:[['Додаткові задачі',exercises]]
  };
  if(challenge){
    const [problem,steps]=challenge;
    body.sections.push({id:'extension',title:'Задача для поглиблення',kind:'exercise',paragraphs:[problem],solution:steps});
  }
  return {id,slug:id,title,summary,discipline,category,subcategory:title,level,
    keywords:[title,category],background:[category],prerequisites,relatedArticles,
    formulas,body,estimatedReadingTime:estimateReadingTime({title,summary,formulas,...body})};
}

export default [['math',geometry],['physics',mechanics]].flatMap(([discipline,groups])=>
  groups.flatMap(([category,notes])=>notes.map(note=>lesson(discipline,category,note))));
