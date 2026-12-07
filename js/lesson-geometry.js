import {degrees,range,point,middle,path,line,poly,dot,ellipse,label,arc,fit,segmentLabel,chart,sample} from './lesson-drawing.js';

const angleBetween=(b,c,a)=>Math.acos(Math.max(-1,Math.min(1,(b*b+c*c-a*a)/(2*b*c))));
const vertex=(p,offset,name)=>label([p[0]+offset[0],p[1]+offset[1]],name);
const outline=(a,b,c)=>poly([a,b,c],'fill',true)+dot(a)+dot(b)+dot(c);
const angleMark=(center,theta,name)=>arc(center,28,-theta,0)+label(point(center,46,-theta/2),name);
const rightAngle=(center,a,b)=>{
  const from=Math.atan2(a[1]-center[1],a[0]-center[0]),to=Math.atan2(b[1]-center[1],b[0]-center[0]);
  const radius=Math.min(12,.45*Math.hypot(a[0]-center[0],a[1]-center[1]),.45*Math.hypot(b[0]-center[0],b[1]-center[1]));
  const p=point(center,radius,from),q=point(center,radius,to);
  return poly([p,[p[0]+q[0]-center[0],p[1]+q[1]-center[1]],q],'secondary');
};

const rightTriangle={
  title:'Катети й гіпотенуза',controls:[range('a','Катет a',6,2,24),range('b','Катет b',8,2,24)],
  draw({a,b},f,exercise){
    const [o,x,y]=fit([[0,0],[a,0],[0,b]],270,130);
    return outline(o,x,y)+rightAngle(o,x,y)+segmentLabel(o,x,`a = ${f(a)}`,24)+
      segmentLabel(o,y,`b = ${f(b)}`,-37)+segmentLabel(x,y,exercise?'c = 25':'c',17);
  },
  solve({a,b},f){
    return [['Гіпотенуза',`c = √(${f(a)}² + ${f(b)}²) ≈ ${f(Math.hypot(a,b))}`]];
  }
};

const similar={
  title:'Паралельний переріз трикутника',controls:[range('ab','Відрізок AB',12,6,20),range('ac','Відрізок AC',18,6,20),
    range('angle','Кут між сторонами',56,30,110,1,'°'),range('k','Коефіцієнт подібності',.67,.2,.85,.01)],
  draw({ab,ac,angle,k},f,exercise){
    const [a,b,c]=fit([[0,0],[ab,0],point([0,0],ac,angle*degrees)],250,129);
    const d=middle(a,b,k),e=middle(a,c,k);
    return outline(a,b,c)+poly([a,d,e],'highlight',true)+line(d,e,'accent')+dot(d)+dot(e)+
      vertex(a,[-12,4],'A')+vertex(b,[13,4],'B')+vertex(c,[2,-12],'C')+
      vertex(d,[0,21],exercise?'D · AD = 8':'D')+vertex(e,[-14,-6],'E')+segmentLabel(a,b,`AB = ${f(ab)}`,42)+
      segmentLabel(a,c,`AC = ${f(ac)}`,-28)+segmentLabel(b,c,exercise?'BC = 15':'BC',15);
  },
  solve({ab,ac,angle,k},f){
    const bc=Math.sqrt(ab*ab+ac*ac-2*ab*ac*Math.cos(angle*degrees));
    return [['Відповідні відрізки',`AD = k · AB = ${f(k*ab)}; AE = k · AC = ${f(k*ac)}`],
      ['Паралельна сторона',`DE = k · BC = ${f(k*bc)}`],['Відношення площ',`S₁/S₂ = k² = ${f(k*k)}`]];
  }
};

const cosine={
  title:'Дві сторони і кут між ними',controls:[range('a','Сторона a',5,2,18),range('b','Сторона b',8,2,18),range('angle','Кут між сторонами',60,22,152,1,'°')],
  draw({a,b,angle},f,exercise){
    const theta=angle*degrees,[o,x,y]=fit([[0,0],[a,0],point([0,0],b,theta)],255,129);
    return outline(o,x,y)+angleMark(o,theta,exercise?'γ':`${f(angle)}°`)+
      segmentLabel(o,x,`a = ${f(a)}`,22)+segmentLabel(o,y,`b = ${f(b)}`,-20)+segmentLabel(x,y,exercise?'c = 9':'c',17);
  },
  solve({a,b,angle},f){
    const square=a*a+b*b-2*a*b*Math.cos(angle*degrees);
    return [['Теорема косинусів',`c² = ${f(a)}² + ${f(b)}² − 2 · ${f(a)} · ${f(b)} · cos(${f(angle)}°) = ${f(square)}`],
      ['Третя сторона',`c = √${f(square)} ≈ ${f(Math.sqrt(square))}`]];
  }
};

const heron={
  title:'Площа за трьома сторонами',controls:[range('a','Сторона a',13,3,20),range('b','Сторона b',14,3,20),range('c','Сторона c',15,3,20)],
  draw({a,b,c},f){
    if(a+b+c<=2*Math.max(a,b,c)){
      const o=[82,119];
      return [a,b,c].map((value,index)=>{
        const p=[o[0],o[1]+(index-1)*40],q=[p[0]+value*11,p[1]];
        return line(p,q,index===0?'accent':'shape')+dot(p)+dot(q)+vertex(q,[25,4],f(value));
      }).join('');
    }
    const [o,x,y]=fit([[0,0],[c,0],point([0,0],b,angleBetween(b,c,a))],245,124);
    const foot=[y[0],o[1]];
    return outline(o,x,y)+line(y,foot,'guide')+rightAngle(foot,y,x)+vertex(middle(y,foot),[-13,0],'h')+
      segmentLabel(x,y,`a = ${f(a)}`)+segmentLabel(o,y,`b = ${f(b)}`,-18)+segmentLabel(o,x,`c = ${f(c)}`,23);
  },
  solve({a,b,c},f){
    const s=(a+b+c)/2;
    if(s<Math.max(a,b,c))return [['Нерівність трикутника не виконується',`${f(2*s-Math.max(a,b,c))} < ${f(Math.max(a,b,c))}`]];
    if(s===Math.max(a,b,c))return [['Трикутник вироджується у відрізок','S = 0']];
    const area=Math.sqrt(s*(s-a)*(s-b)*(s-c));
    return [['Півпериметр',`s = (${f(a)} + ${f(b)} + ${f(c)}) / 2 = ${f(s)}`],
      ['Площа',`S = √[s(s − a)(s − b)(s − c)] ≈ ${f(area)}`],['Висота до сторони c',`h = 2S / c ≈ ${f(2*area/c)}`]];
  }
};

const coordinates={
  title:'Перетин прямих',controls:[range('m','Нахил прямої',2,-3,3,.25),range('b','Зсув по вертикалі',-3,-5,5,.5),range('x','Координата x',2,-4,6,.5)],
  draw({m,b,x},f){
    const y=m*x+b,limits=[-5*m+b,7*m+b];
    const {axes,project:p}=chart(-5,7,Math.min(-4,...limits)-1,Math.max(5,...limits)+1,'x','y');
    return axes+line(p([-5,limits[0]]),p([7,limits[1]]),'accent')+line(p([x,Math.min(-4,...limits)]),p([x,Math.max(5,...limits)]),'guide')+
      dot(p([x,y]))+vertex(p([x,y]),[x<3?48:-48,-10],`x = ${f(x)}`);
  },
  solve({m,b,x},f){
    return [['Підстановка в рівняння',`y = ${f(m)} · (${f(x)}) + (${f(b)}) = ${f(m*x+b)}`],['Точка перетину',`P = (${f(x)}; ${f(m*x+b)})`]];
  }
};

const circleLine={
  title:'Пряма, дотична і хорда',controls:[range('r','Радіус',2,1,4,.1),range('d','Відстань до прямої',1.5,0,5,.1),range('angle','Кут нормалі',53,0,180,1,'°')],
  draw({r,d,angle},f){
    const center=[202,108],scale=76/Math.max(r,d+.4),theta=-angle*degrees;
    const foot=point(center,d*scale,theta),from=point(foot,91,theta-Math.PI/2),to=point(foot,91,theta+Math.PI/2);
    const half=Math.sqrt(Math.max(r*r-d*d,0))*scale;
    const roots=d>r?[]:half>0?[point(foot,half,theta-Math.PI/2),point(foot,half,theta+Math.PI/2)]:[foot];
    return dot(center,r*scale,'fill')+line(from,to,'secondary')+line(center,foot,'guide')+
      (roots.length===2?line(...roots,'accent'):'')+roots.map(p=>dot(p,4)).join('')+dot(center)+vertex(center,[-11,15],'O')+
      label([319,188],`r = ${f(r)} · d = ${f(d)}`);
  },
  solve({r,d},f){
    if(d>r)return [['Пряма не перетинає коло',`${f(d)} > ${f(r)}`]];
    if(d===r)return [['Одна точка дотику',`d = r = ${f(r)}`]];
    return [['Дві точки перетину',`d = ${f(d)} < r = ${f(r)}`],['Довжина хорди',`2√(r² − d²) = 2√(${f(r)}² − ${f(d)}²) ≈ ${f(2*Math.sqrt(r*r-d*d))}`]];
  }
};

const crossArea={
  title:'Площа та її проєкція',controls:[range('a','Компонента uₓ',2,1,5,.5),range('b','Компонента vᵧ',3,1,5,.5),range('c','Компонента v𝓏',2,0,5,.5)],
  draw({a,b,c},f,exercise){
    const start=[118,154],u=[118+34*a,154],v=[118+13*b,154-10*b-16*c],flat=[118+13*b,154-10*b];
    const end=[u[0]+v[0]-start[0],v[1]],base=[u[0]+flat[0]-start[0],flat[1]];
    return poly([start,u,base,flat],'guide',true)+line(v,flat,'guide')+line(end,base,'guide')+
      poly([start,u,end,v],'highlight',true)+line(u,v,'secondary')+dot(start)+dot(u)+dot(v)+
      vertex(start,[-13,17],'O')+vertex(u,[9,21],`u = (${f(a)}, 0, 0)`)+vertex(v,[9,-12],`v = (0, ${f(b)}, ${f(c)})`)+
      (exercise?'':vertex(base,[11,19],'xy'));
  },
  solve({a,b,c},f){
    const cross=a*Math.hypot(b,c);
    return [['Векторний добуток',`u × v = (0; ${f(-a*c)}; ${f(a*b)})`],
      ['Площа трикутника',`S△ = |u × v| / 2 ≈ ${f(cross/2)}`],
      ['Проєкція паралелограма',`Sₓᵧ = |(u × v)𝓏| = ${f(a*b)}`]];
  }
};

const focalEllipse={
  title:'Фокуси еліпса',controls:[range('a','Велика піввісь',5,2,8,.1),range('e','Ексцентриситет',.5,0,.85,.05),range('angle','Положення точки P',60,0,360,1,'°')],
  draw({a,e,angle},f,exercise){
    const origin=[210,101],scale=Math.min(17,76/(a*Math.sqrt(1-e*e))),b=a*Math.sqrt(1-e*e);
    const p=[origin[0]+scale*a*Math.cos(angle*degrees),origin[1]-b*scale*Math.sin(angle*degrees)];
    const left=point(origin,a*e*scale,Math.PI),right=point(origin,a*e*scale,0);
    return line([57,101],[363,101],'guide')+line([210,20],[210,180],'guide')+ellipse(origin,a*scale,b*scale,'fill')+
      line(left,p,'accent')+line(right,p,'secondary')+dot(left)+dot(right)+dot(p,4)+
      vertex(left,[-15,20],'F₁')+vertex(right,[15,20],'F₂')+vertex(p,[13,-10],'P')+
      label([210,201],exercise?'F₁ = (−3, 0) · F₂ = (3, 0) · 2a = 10':`a = ${f(a)} · c = ${f(a*e)}`);
  },
  solve({a,e,angle},f){
    const ca=e*Math.cos(angle*degrees),d1=a*(1+ca),d2=a*(1-ca);
    return [['Мала піввісь',`b = a√(1 − e²) ≈ ${f(a*Math.sqrt(1-e*e))}`],
      ['Сума відстаней до фокусів',`PF₁ + PF₂ ≈ ${f(d1)} + ${f(d2)} = 2a = ${f(2*a)}`]];
  }
};

function globeProject([x,y,z],radius){
  const tilt=25*degrees;
  return [210+radius*y,105+radius*(x*Math.sin(tilt)-z*Math.cos(tilt))];
}
const spherePoint=(latitude,longitude)=>[Math.cos(latitude)*Math.cos(longitude),Math.cos(latitude)*Math.sin(longitude),Math.sin(latitude)];
const onSphere=(r,from,to,coordinate)=>sample(from,to,()=>0,40).map(([t])=>globeProject(spherePoint(...coordinate(t)),r));

const spherical={
  title:'Сферичний трикутник',controls:[range('r','Радіус сфери',2,1,6,.25),range('angle','Різниця довгот',90,15,155,1,'°')],
  draw({r,angle},f){
    const size=49+r*5,half=angle*degrees/2;
    const east=onSphere(size,Math.PI/2,0,lat=>[lat,half]);
    const west=onSphere(size,0,Math.PI/2,lat=>[lat,-half]);
    const equator=onSphere(size,half,-half,lon=>[0,lon]);
    const left=west[0],right=equator[0],top=east[0];
    return dot([210,105],size,'fill')+onSphere(size,-Math.PI,Math.PI,lon=>[0,lon]).reduce((result,p,i,points)=>
      i&&i%2===0?result+line(points[i-1],p,'guide'):result,'')+
      poly([...east,...equator,...west],'highlight',true)+dot(left)+dot(right)+dot(top)+
      vertex(left,[-12,13],'A')+vertex(right,[13,13],'B')+vertex(top,[12,-10],'N')+
      label([210,204],`R = ${f(r)} · Δλ = ${f(angle)}°`);
  },
  solve({r,angle},f){
    const excess=angle*degrees;
    return [['Кутовий надлишок',`E = (90° + 90° + ${f(angle)}°) − 180° = ${f(angle)}°`],
      ['Площа на сфері',`S = R² · (π/180) · ${f(angle)} ≈ ${f(r*r*excess)}`]];
  }
};

function altitudeProblem(){
  const [b,a,c]=fit([[0,0],[9,0],[0,12]],235,128),d=middle(a,c,81/225);
  return outline(b,a,c)+line(b,d,'accent')+rightAngle(b,a,c)+rightAngle(d,b,a)+dot(d)+
    vertex(a,[15,15],'A')+vertex(b,[-15,15],'B')+vertex(c,[0,-12],'C')+vertex(d,[14,-12],'D')+
    segmentLabel(b,a,'9',18)+segmentLabel(b,c,'12',-19);
}

function ambiguousTriangle(){
  const o=[106,159],b=point(o,116,-Math.PI/3),base1=point(o,116*3/8,0),base2=point(o,116*5/8,0);
  return dot(b,116*7/8,'guide')+poly([base1,b,o,base2],'accent')+line(b,base2,'secondary')+line(o,[285,159],'axis')+
    angleMark(o,Math.PI/3,'60°')+dot(o)+dot(b)+dot(base1)+dot(base2)+
    vertex(base1,[-7,22],'B₁')+vertex(base2,[8,22],'B₂')+vertex(b,[-3,-12],'C')+segmentLabel(o,b,'8',-17)+vertex(b,[87,26],'a = 7');
}

function twentyFaces(){
  const phi=(1+Math.sqrt(5))/2,points=[];
  for(const a of [-1,1])for(const b of [-phi,phi])points.push([0,a,b],[a,b,0],[b,0,a]);
  const normalized=points.map(p=>p.map(x=>x/Math.hypot(1,phi)));
  return dot([210,105],82,'fill')+points.map((a,i)=>points.slice(i+1).map((b,j)=>{
    if(Math.abs(Math.hypot(...a.map((v,k)=>v-b[k]))-2)>1e-7)return '';
    const p=normalized[i],q=normalized[i+1+j],front=(p[0]+q[0])*.91+(p[2]+q[2])*.42>0;
    return line(globeProject(p,82),globeProject(q,82),front?'accent':'guide');
  }).join('')).join('')+label([331,185],'N = 20');
}

export const geometryLessons={
  'right-triangles':rightTriangle,'triangle-similarity':similar,'law-of-cosines':cosine,'heron-area':heron,
  'coordinate-lines':coordinates,'circle-line-distance':circleLine,'cross-product-area':crossArea,
  'ellipse-focal-distance':focalEllipse,'spherical-triangle-area':spherical
};

export const geometryExercises={
  'right-triangles':{challenge:{a:24,b:7}},
  'triangle-similarity':{challenge:{k:2/3,angle:angleBetween(12,18,15)/degrees},extension:altitudeProblem},
  'law-of-cosines':{challenge:{a:5,b:7,angle:angleBetween(5,7,9)/degrees},extension:ambiguousTriangle},
  'heron-area':{challenge:{a:10,b:10,c:12}},
  'coordinate-lines':{challenge:{x:4}},
  'circle-line-distance':{challenge:{d:1,angle:Math.atan2(4,3)/degrees}},
  'cross-product-area':{challenge:{c:4},extension:{c:4}},
  'ellipse-focal-distance':{challenge:{e:.6}},
  'spherical-triangle-area':{challenge:{r:3,angle:60},extension:twentyFaces}
};
