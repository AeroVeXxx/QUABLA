export function assembleArticle(meta,content,supplement,workedCase,crossCheck){
  const article={...meta,...content};
  const sections=[...article.sections];
  if(supplement){
    const [title,theory,example,task,solution,code]=supplement;
    sections.push(
      {id:'extended-example',title,kind:'insight',paragraphs:[theory,example],...(code&&{code:['JavaScript',code]})},
      {id:'extended-practice',title:'Задача для поглиблення',kind:'exercise',paragraphs:[task],solution}
    );
  }
  if(workedCase){
    const [title,model,example,task,solution]=workedCase;
    const practice={id:'advanced-problem',title:'Самостійна задача з розв’язанням',kind:'exercise',paragraphs:[task],solution};
    const exampleIndex=sections.findIndex(section=>section.id==='example');
    const depth=[{id:'deep-dive',title,kind:'insight',paragraphs:[model,...example]}];
    if(crossCheck){
      const [checkTitle,...paragraphs]=crossCheck;
      depth.push({id:'cross-check',title:checkTitle,kind:'insight',paragraphs});
    }
    sections.splice(exampleIndex<0?sections.length:exampleIndex+1,0,...depth,practice);
  }
  return {...article,sections};
}

const word=/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu;
const formulaWeight=tex=>4+Math.ceil(tex.length/9);
function proseWeight(text){
  return text.split(/\$([^$]+)\$/g).reduce((total,part,index)=>total+
    (index%2?formulaWeight(part):(part.match(word)?.length??0)),0);
}

export function estimateReadingTime(article){
  let effort=proseWeight(article.title+' '+article.summary);
  for(const section of article.sections){
    const solution=typeof section.solution==='string'?[section.solution]:section.solution??[];
    for(const text of [section.title,...section.paragraphs,...solution])effort+=proseWeight(text);
    if(section.code)effort+=section.code[1].split('\n').filter(line=>line.trim()).length*5;
  }
  for(const formula of article.formulas)effort+=formulaWeight(formula.tex)+proseWeight(formula.meaning);
  if(article.code)effort+=article.code[1].split('\n').filter(line=>line.trim()).length*5;
  return Math.ceil(effort/120);
}
