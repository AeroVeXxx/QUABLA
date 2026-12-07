import {degrees,range,point,middle,path,line,poly,dot,ellipse,label,arc,rect,arrow,chart,sample} from './lesson-drawing.js';

const g=10;
const ground=(y=150)=>line([54,y],[366,y],'axis');
const shift=([x,y],dx,dy)=>[x+dx,y+dy];

function plotChart(points,xName,yName){
  const allY=points.map(([,y])=>y);
  const min=Math.min(0,...allY),max=Math.max(0,...allY),margin=Math.max((max-min)*.12,1e-4);
  return {...chart(points[0][0],points.at(-1)[0],min-margin,max+margin,xName,yName),max,margin};
}

function plot(points,xName,yName,{markers=[],baseline=false,cursor}={}){
  const lastX=points.at(-1)[0];
  const {axes,project:p,max,margin}=plotChart(points,xName,yName);
  const values=points.map(p);
  return axes+(baseline?poly([p([0,0]),...values,p([lastX,0])],'highlight',true):poly(values,'accent'))+
    markers.map(([x,y,text])=>dot(p([x,y]))+label(shift(p([x,y]),x>lastX*.75?-22:8,y>max-margin?15:-11),text)).join('')+
    (cursor?dot(p(cursor),5,'cursor'):'');
}

function positionCurve({v,a,t}){
  const x=time=>v*time+a*time*time/2;
  return {x,points:sample(0,t,x)};
}

const motion={
  title:'Координата і нахил графіка',controls:[range('v','Початкова швидкість',4,-8,8,.5,'m/s'),range('a','Прискорення',-1.5,-4,4,.25,'m/s²'),
    range('t','Час спостереження',5,2,8,.5,'s')],
  draw(state,f){
    const {x,points}=positionCurve(state),t=state.t;
    return plot(points,'t','x',{markers:[[t,x(t),`t = ${f(t)}`]],cursor:[0,0]});
  },
  animation(state){
    const {x,points}=positionCurve(state),{project}=plotChart(points,'t','x');
    return progress=>project([state.t*progress,x(state.t*progress)]);
  },
  solve({v,a,t},f){
    const delta=v*t+a*t*t/2,turn=a===0?Infinity:-v/a;
    const distance=turn>0&&turn<t?Math.abs(v*turn+a*turn*turn/2)+Math.abs(delta-(v*turn+a*turn*turn/2)):Math.abs(delta);
    return [['Швидкість наприкінці',`v = v₀ + at = ${f(v+a*t)} m/s`],['Переміщення',`Δx = v₀t + at²/2 = ${f(delta)} m`],
      ['Пройдений шлях',`s = ${f(distance)} m`]];
  }
};

const braking={
  title:'Гальмування до зупинки',controls:[range('v','Початкова швидкість',10,3,24,1,'m/s'),range('a','Модуль сповільнення',2.5,1,8,.5,'m/s²')],
  draw({v,a},f,exercise){
    const time=v/a;
    return plot([[0,v],[time,0]],'t','v',{markers:[[0,v,`${f(v)} m/s`],[time,0,exercise?'v = 0':`${f(time)} s`]],
      baseline:true,cursor:exercise?null:[0,v]});
  },
  animation({v,a}){
    const t=v/a,{project}=plotChart([[0,v],[t,0]],'t','v');
    return progress=>project([t*progress,v*(1-progress)]);
  },
  solve({v,a},f){
    const time=v/a;
    return [['Час до зупинки',`t = v₀ / |a| = ${f(v)} / ${f(a)} ≈ ${f(time)} s`],
      ['Площа під графіком',`s = v₀ · t / 2 = v₀² / (2|a|) ≈ ${f(v*time/2)} m`]];
  }
};

function blockForces({m,force,angle=0,friction},f){
  const theta=-angle*degrees,normal=m*g-force*Math.sin(-theta);
  const scale=65/Math.max(force,friction,m*g,normal);
  const length=value=>scale*value;
  const pull=[228,109],end=point(pull,length(force),theta);
  const left=[194,117],up=[201,94],down=[214,141];
  return ground(142)+rect([194,93],34,49)+label([211,126],`${f(m)} kg`)+
    arrow(pull,end)+label(shift(end,28,-13),`F = ${f(force)} N`)+(angle>0?line(pull,shift(pull,44,0),'guide')+
      arc(pull,27,theta,0)+label(point(pull,42,theta/2),`${f(angle)}°`):'')+
    arrow(left,shift(left,-length(friction),0),'secondary')+label(shift(left,-length(friction)-12,-8),'f')+
    arrow(up,shift(up,0,-length(normal)),'force')+label(shift(up,-11,-length(normal)+2),'N')+
    arrow(down,shift(down,0,length(m*g)),'force')+label(shift(down,16,length(m*g)-2),'mg');
}

const forces={
  title:'Брусок під дією сил',controls:[range('m','Маса бруска',5,3.5,9,.5,'kg'),range('force','Прикладена сила',20,2,40,1,'N'),
    range('angle','Кут тяги',25,0,55,1,'°'),range('friction','Сила тертя',6,1,15,1,'N')],
  note:'Брусок ковзає вправо по горизонтальній опорі. У моделі g = 10 м/с².',
  draw:blockForces,
  solve({m,force,angle,friction},f){
    const theta=angle*degrees;
    const along=force*Math.cos(theta)-friction;
    return [['Реакція опори',`N = ${f(m)} · 10 − ${f(force)} sin(${f(angle)}°) ≈ ${f(m*g-force*Math.sin(theta))} N`],
      ['Рівняння вздовж руху',`ma = ${f(force)} cos(${f(angle)}°) − ${f(friction)} ≈ ${f(along)} N`],
      ['Прискорення',`a = (F cos α − f) / m ≈ ${f(along/m)} m/s²`]];
  }
};

const frictionForce=({m,force,mu,kinetic=.3})=>force<=mu*m*g?force:kinetic*m*g;
const friction={
  title:'Від спокою до ковзання',controls:[range('m','Маса бруска',5,2,8,.5,'kg'),range('force','Прикладена сила',15,1,65,1,'N'),
    range('mu','Коефіцієнт тертя спокою',.4,.3,.8,.05)],
  note:'Початково брусок нерухомий. Коефіцієнт тертя ковзання дорівнює 0,3.',
  draw(state,f){return blockForces({...state,friction:frictionForce(state)},f);},
  solve(state,f){
    const {m,force,mu}=state,max=mu*m*g,actual=frictionForce(state);
    return [['Межа тертя спокою',`fₛ,max = μₛmg = ${f(max)} N`],
      [force<=max?'Брусок може залишатися в спокої':'Брусок починає ковзати',`F = ${f(force)} N ${force<=max?'≤':'>'} ${f(max)} N`],
      ['Сила тертя й прискорення',`f = ${f(actual)} N; a = (F − f) / m ≈ ${f((force-actual)/m)} m/s²`]];
  }
};

const work={
  title:'Робота тертя і шлях до зупинки',controls:[range('m','Маса бруска',2,.5,4,.25,'kg'),range('v','Початкова швидкість',4,1,10,.5,'m/s'),
    range('force','Сила тертя',2,1,12,1,'N')],
  draw({m,v,force},f,exercise){
    const o=[95,135],distance=m*v*v/(2*force),end=exercise?318:o[0]+65+29*Math.log2(1+distance);
    return ground(146)+rect([80,113],37,33)+rect([end-15,113],33,33,'guide')+
      arrow([117,103],[174,103])+label([152,93],`v₀ = ${f(v)} m/s`)+arrow([92,125],[52,125],'secondary')+
      label([55,104],`f = ${f(force)} N`)+dot([end,146])+line([97,171],[end,171],'guide')+
      label([(97+end)/2,195],exercise?'s':`s ≈ ${f(distance)} m`);
  },
  solve({m,v,force},f){
    const k=m*v*v/2;
    return [['Початкова кінетична енергія',`K₀ = mv₀²/2 = ${f(k)} J`],['Шлях до зупинки',`K₀ − fs = 0; s = ${f(k)} / ${f(force)} ≈ ${f(k/force)} m`]];
  }
};

const impulse={
  title:'Імпульс як площа під графіком',controls:[range('peak','Максимальна сила',36,5,70,1,'N'),range('duration','Тривалість поштовху',.4,.05,1.2,.05,'s'),
    range('m','Маса тіла',3,1,8,.5,'kg')],
  draw({peak,duration},f){return plot([[0,0],[duration/2,peak],[duration,0]],'t','F',{
    markers:[[duration/2,peak,`${f(peak)} N`],[duration,0,`${f(duration)} s`]],baseline:true
  });},
  solve({peak,duration,m},f){
    const j=peak*duration/2;
    return [['Імпульс сили',`J = ½ · ${f(peak)} · ${f(duration)} = ${f(j)} N·s`],['Зміна швидкості',`Δv = J/m ≈ ${f(j/m)} m/s`]];
  }
};

const centerOfMass={
  title:'Два візки та центр мас',controls:[range('a','Маса першого візка',2,1,7,.5,'kg'),range('b','Маса другого візка',4,1,7,.5,'kg'),
    range('v','Швидкість другого візка',2,.5,4,.25,'m/s')],
  draw({a,b,v},f,exercise){
    const [left,right]=[111,306],centerX=(a*left+b*right)/(a+b),spring=Array.from({length:10},(_,i)=>[133+17*i,123+(i===0||i===9?0:i%2?6:-6)]);
    return ground(154)+poly(spring,'secondary')+rect([89,106],44,35)+rect([284,106],44,35)+
      [98,124,293,319].map(x=>dot([x,146],7,'fill')).join('')+
      label([111,129],`${f(a)} kg`)+label([306,129],`${f(b)} kg`)+
      arrow([105,83],[105-Math.min(78,19+v*b/a*10),83])+arrow([312,83],[312+Math.min(68,19+v*10),83])+
      label([77,65],'v₁')+label([337,65],`v₂ = ${f(v)}`)+
      (exercise?'':line([centerX,110],[centerX,174],'guide')+dot([centerX,173])+label([centerX,197],'CM'));
  },
  solve({a,b,v},f){
    return [['Збереження імпульсу','m₁v₁ + m₂v₂ = 0'],['Швидкість першого візка',`v₁ = −m₂v₂/m₁ = −${f(b)} · ${f(v)} / ${f(a)} ≈ ${f(-b*v/a)} m/s`],
      ['Швидкість центра мас','v𝚌ₘ = 0 m/s']];
  }
};

const beam={
  title:'Реакції опор балки',controls:[range('length','Довжина балки',5,2,8,.25,'m'),range('load','Вага вантажу',70,15,120,1,'N'),
    range('weight','Вага балки',80,20,120,1,'N'),range('percent','Положення вантажу вздовж балки',35,5,95,1,'%')],
  draw({length,load,weight,percent},f){
    const span=246*(.52+.48*length/8),left=210-span/2,right=210+span/2,x=left+span*percent/100;
    const support=loc=>poly([[loc,112],[loc-11,131],[loc+11,131]],'shape',true)+line([loc-19,134],[loc+19,134],'axis');
    const leftForce=weight/2+load*(1-percent/100),rightForce=weight/2+load*percent/100;
    const scale=value=>18+value*.34;
    return rect([left-5,100],span+10,11)+support(left)+support(right)+
      arrow([left,98],[left,98-scale(leftForce)])+arrow([right,98],[right,98-scale(rightForce)])+
      label([left-14,92-scale(leftForce)],'R₁')+label([right+14,92-scale(rightForce)],'R₂')+
      arrow([210,112],[210,167],'force')+label([251,169],`Wᵦ = ${f(weight)} N`)+
      arrow([x,47],[x,97],'secondary')+label([x,36],`W = ${f(load)} N`)+
      line([left,181],[right,181],'guide')+label([210,202],`L = ${f(length)} m · x = ${f(length*percent/100)} m`);
  },
  solve({length,load,weight,percent},f){
    const x=length*percent/100,right=(weight*length/2+load*x)/length;
    return [['Момент відносно лівої опори',`R₂ · ${f(length)} = ${f(weight)} · ${f(length/2)} + ${f(load)} · ${f(x)}`],
      ['Реакції опор',`R₂ = ${f(right)} N; R₁ = Wᵦ + W − R₂ = ${f(weight+load-right)} N`]];
  }
};

const spin={
  title:'Обертання зі сталим моментом імпульсу',controls:[range('i','Кінцевий момент інерції',2,1,8,.25,'kg·m²'),
    range('w','Початкова кутова швидкість',2,1,5,.25,'rad/s')],
  draw({i,w},f,exercise){
    const plate=(x,value,caption)=>{
      const o=[x,104],r=23*Math.sqrt(value);
      return dot(o,72,'fill')+line(shift(o,-r,0),shift(o,r,0))+dot(shift(o,-r,0),7)+dot(shift(o,r,0),7)+dot(o,4)+
        arc(o,59,-Math.PI*.66,-Math.PI*.15)+arrow(point(o,59,-Math.PI*.21),point(o,59,-Math.PI*.15))+label([x,198],caption);
    };
    return plate(116,4,'I₁ = 4')+plate(300,i,`I₂ = ${f(i)}`)+(exercise?'':label([210,24],`ω₁ = ${f(w)} rad/s`));
  },
  solve({i,w},f){
    return [['Момент імпульсу',`L = I₁ω₁ = 4 · ${f(w)} = ${f(4*w)} kg·m²/s`],
      ['Кутова швидкість',`ω₂ = L / I₂ ≈ ${f(4*w/i)} rad/s`],['Відношення енергій',`K₂/K₁ = I₁/I₂ ≈ ${f(4/i)}`]];
  }
};

const stability={
  title:'Малі коливання біля мінімуму',controls:[range('k','Коефіцієнт k',1.5,.5,4,.25),range('m','Маса тіла',2,.5,4,.25)],
  draw({k},f,exercise){
    const minimum=Math.sqrt(k/2),u=x=>x**4-k*x*x;
    return plot(sample(-1.65,1.65,u),'x','U',{markers:exercise?[]:[[-minimum,u(-minimum),'−x₀'],[minimum,u(minimum),'+x₀']]});
  },
  solve({k,m},f){
    return [['Положення мінімумів',`U′(x) = 4x³ − 2kx = 0 → x₀ = ±√(k/2) ≈ ±${f(Math.sqrt(k/2))}`],
      ['Кривина в мінімумах',`U″(x₀) = 4k = ${f(4*k)}`],['Кутова частота малих коливань',`ω = √(4k/m) ≈ ${f(Math.sqrt(4*k/m))}`]];
  }
};

const central={
  title:'Радіус і кутова швидкість',controls:[range('radius','Початковий радіус',4,2,8,.25,'m'),range('percent','Частка початкового радіуса',70,25,95,1,'%'),
    range('w','Початкова кутова швидкість',1,.5,4,.25,'rad/s')],
  draw({radius,percent},f,exercise){
    const o=[207,107],r=45+5*radius,inner=r*percent/100,p=point(o,r,-.59),q=point(o,inner,2.45);
    return dot(o,r,'guide')+dot(o,inner,'shape')+arrow(q,point(q,39,2.45-Math.PI/2))+arrow(p,point(p,28,-.59-Math.PI/2),'secondary')+
      line(o,p,'secondary')+line(o,q,'accent')+dot(o,4)+dot(p)+dot(q)+
      label([322,156],`r₁ = ${f(radius)}`)+label([322,182],exercise?'r₂ = r₁/2':`r₂ = ${f(radius*percent/100)}`);
  },
  solve({percent,w},f){
    const factor=(100/percent)**2;
    return [['Збереження моменту імпульсу','L = mr₁²ω₁ = mr₂²ω₂'],
      ['Кутова швидкість',`ω₂ = ω₁(r₁/r₂)² ≈ ${f(w*factor)} rad/s`],['Відношення енергій',`Kθ₂/Kθ₁ = (r₁/r₂)² ≈ ${f(factor)}`]];
  }
};

const motionTask=()=>plot([[0,0],[2,6],[5,6],[7,2]],'t','x',{markers:[[0,0,'(0, 0)'],[2,6,'(2, 6)'],[5,6,'(5, 6)'],[7,2,'(7, 2)']]});
const returnTask=()=>plot(sample(0,5,t=>(t-2)**2),'t','x',{markers:[[0,4,'x(0)'],[5,9,'x(5)']]});
const doubleWell=()=>plot(sample(-1.56,1.56,x=>(x*x-1)**2*(1+x/2)),'x','U',{markers:[[-1,0,'−1'],[1,0,'1']]});

function pulley(){
  return line([54,124],[270,124],'axis')+line([267,122],[267,177],'axis')+dot([282,98],18,'shape')+
    path('M160 80 H282 A18 18 0 0 1 300 98 V149','accent')+rect([118,78],47,46)+rect([279,149],42,34)+
    label([141,106],'m₁')+label([300,172],'m₂')+arrow([109,103],[66,103],'secondary')+label([84,91],'f')+
    label([229,70],'T')+label([325,134],'T');
}

function cableBeam(){
  const left=[109,117],right=[324,117],end=point(right,163,Math.PI+30*degrees);
  return line(shift(left,0,-58),shift(left,0,59),'axis')+rect([109,112],215,10)+dot(left,5)+
    line(right,end,'guide')+arrow(right,point(right,90,Math.PI+30*degrees))+arc(right,29,Math.PI,Math.PI+30*degrees)+
    label([270,105],'30°')+label([249,55],'T')+arrow([217,126],[217,164],'force')+arrow([324,126],[324,166],'force')+
    label([204,186],'120 N')+label([328,186],'60 N')+arrow(left,[109,68])+arrow(left,[160,117],'secondary')+
    label([96,66],'Rᵧ')+label([152,101],'Rₓ')+label([153,184],'L = 3 m');
}

export const mechanicsLessons={
  'position-time-graphs':motion,'constant-acceleration-motion':braking,'free-body-diagram-lesson':forces,
  'friction-static-kinetic':friction,'work-kinetic-energy':work,'linear-impulse-lesson':impulse,
  'center-of-mass-motion':centerOfMass,'moment-equilibrium':beam,'angular-momentum-axis':spin,
  'potential-energy-stability':stability,'cyclic-coordinate-central-force':central
};

export const mechanicsExercises={
  'position-time-graphs':{challenge:motionTask,extension:returnTask},'constant-acceleration-motion':{challenge:{v:12,a:3}},
  'free-body-diagram-lesson':{challenge:{m:4,force:18,angle:0},extension:pulley},'friction-static-kinetic':{challenge:{force:25}},
  'work-kinetic-energy':{challenge:{m:1,v:6,force:3}},'linear-impulse-lesson':{challenge:{peak:30,duration:.2,m:2}},
  'center-of-mass-motion':{challenge:{b:3,v:1}},'moment-equilibrium':{challenge:{length:4,load:60,percent:25},extension:cableBeam},
  'angular-momentum-axis':{challenge:{i:1}},'potential-energy-stability':{challenge:{k:2,m:1},extension:doubleWell},
  'cyclic-coordinate-central-force':{challenge:{percent:50}}
};
