import {areas} from './data.js';

const sectionDisciplines=new Map(areas.map(({id,discipline})=>[id,discipline]));
export const emptyMapScope={disciplines:new Set(),sections:new Set(),olympiads:new Set()};

function selectDisciplines(scope,disciplines,olympiads){
  const sections=disciplines.size?
    new Set([...scope.sections].filter(section=>disciplines.has(sectionDisciplines.get(section)))):scope.sections;
  return {disciplines,sections,olympiads};
}

export function changeDiscipline(scope,id){
  if(!id)return emptyMapScope;
  const disciplines=new Set(scope.disciplines),olympiads=new Set(scope.olympiads);
  const wasOlympiad=olympiads.delete(id);
  if(disciplines.has(id)&&!wasOlympiad)disciplines.delete(id);
  else disciplines.add(id);
  return selectDisciplines(scope,disciplines,olympiads);
}

export function changeOlympiad(scope,id){
  const disciplines=new Set(scope.disciplines),olympiads=new Set(scope.olympiads);
  if(olympiads.delete(id))disciplines.delete(id);
  else {olympiads.add(id);disciplines.add(id);}
  return selectDisciplines(scope,disciplines,olympiads);
}

export function changeSection(scope,id){
  if(!id)return scope.sections.size?{...scope,sections:emptyMapScope.sections}:scope;
  const discipline=sectionDisciplines.get(id);
  if(!discipline||(scope.disciplines.size&&!scope.disciplines.has(discipline)))return scope;
  const sections=new Set(scope.sections);
  if(sections.has(id))sections.delete(id);
  else sections.add(id);
  return {...scope,sections};
}

function sectionOf(node){
  while(node.depth>2)node=node.parent;
  return node.depth===2?node:null;
}

function matchesDiscipline(discipline,scope){
  return !scope.disciplines.size||scope.disciplines.has(discipline);
}

function restrictSections(discipline,scope){
  if(!scope.sections.size)return false;
  if(!scope.disciplines.size)return true;
  for(const section of scope.sections)if(sectionDisciplines.get(section)===discipline)return true;
  return false;
}

export function matchesMapNode(node,scope){
  if(scope.olympiads.has(node.d)&&!node.olympiad)return false;
  if(!matchesDiscipline(node.d,scope))return false;
  if(!restrictSections(node.d,scope))return true;
  const section=sectionOf(node);
  return section?scope.sections.has(section.id):node.children.some(child=>scope.sections.has(child.id));
}

export function matchesMapArticle(article,scope){
  return (!scope.olympiads.has(article.discipline)||article.olympiad)&&matchesDiscipline(article.discipline,scope)&&
    (!restrictSections(article.discipline,scope)||scope.sections.has(article.discipline+':'+article.category));
}

export function includeMapNode(scope,node){
  if(matchesMapNode(node,scope))return scope;
  const disciplines=scope.disciplines.size?new Set([...scope.disciplines,node.d]):scope.disciplines;
  const section=sectionOf(node)||node.children.find(child=>child.count);
  const sections=scope.sections.size&&section?new Set([...scope.sections,section.id]):scope.sections;
  const olympiads=new Set(scope.olympiads);
  if(!node.olympiad)olympiads.delete(node.d);
  return {disciplines,sections,olympiads};
}
