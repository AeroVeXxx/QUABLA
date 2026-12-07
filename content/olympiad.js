import geometry from './math/olympiad-geometry.js';
import algebra from './math/olympiad-algebra.js';
import mathematicsTechniques from './math/olympiad-techniques.js';
import mechanics from './physics/olympiad-mechanics.js';
import thermalElectric from './physics/olympiad-thermal-electric.js';
import wavesExperiments from './physics/olympiad-waves-experiments.js';
import physicsTechniques from './physics/olympiad-techniques.js';
import {estimateReadingTime} from '../js/article-content.js';

const resources={
  math:{references:[['Конспекти з олімпіадної математики','https://web.evanchen.cc/olympiad.html']],
    practice:[['Архів задач IMO','https://www.imo-official.org/problems/?language=en']]},
  physics:{references:[['Програма IPhO','https://www.ipho-new.org/statutes-syllabus/'],
    ['Конспекти Кевіна Чжоу з олімпіадної фізики','https://knzhou.github.io/teaching/']],
    practice:[['Архів задач і розв’язань IPhO','https://www.ipho-new.org/documentations/']]}
};

function buildNote(discipline,category,note){
  const {id:slug,title,summary,formula:[tex,symbols,conditions=summary],method,problem,solution,links}=note;
  const id='olymp-'+slug;
  const formulas=[{id:'formula',name:title,tex,symbols,conditions,meaning:conditions}];
  const body={
    sections:[
      {id:'theory',title:'Модель і позначення',kind:'definition',paragraphs:[]},
      {id:'derive',title:'Підхід і виведення',kind:'derivation',paragraphs:method},
      {id:'challenge',title:'Олімпіадна задача',kind:'exercise',paragraphs:[problem],solution}
    ],
    ...resources[discipline]
  };
  return {id,slug:id,title,summary,discipline,category,subcategory:title,level:note.level??3,olympiad:true,
    keywords:[title,category,'Олімпіадна підготовка'],background:[category],prerequisites:[],relatedArticles:links,
    formulas,body,estimatedReadingTime:estimateReadingTime({title,summary,formulas,...body})};
}

export default [
  ['math',[geometry,algebra,...mathematicsTechniques]],
  ['physics',[...mechanics,...thermalElectric,...wavesExperiments,...physicsTechniques]]
].flatMap(([discipline,groups])=>groups.flatMap(([category,notes])=>notes.map(note=>buildNote(discipline,category,note))));
