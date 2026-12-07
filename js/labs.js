import {$,escape,articleLink} from './ui.js';
import {heading,footer,navlink} from './home.js';
import {labs,labCards} from './lab-links.js';
import {heatDuration,heatPoints,heatTrace,heatSample,spatialMean,pendulumDuration,pendulumTrace,timeSample} from './lab-models.js';
import {getInterfaceLanguage} from './interface-language.js';
import {metric,mix,plotBounds,plotGrid,curve,pointAt,placeLine,visible,setMetric,labelAxis} from './lab-visuals.js';
import {experiments} from './lab-experiments.js';

const e=escape;
const pendulumSettings={
  duration:pendulumDuration,start:1.35,timeStep:.05,playback:1,timeDigits:2,
  defaults:{length:1.2,angle:80,damping:0,gravity:9.81,compare:true},
  sliders:[
    ['length','Довжина',.4,2.5,.05,'м'],['angle','Початковий кут',5,145,1,'°'],['damping','Затухання',0,1.4,.05,'с⁻¹']
  ],
  choices:[['gravity','Гравітація',[[9.81,'Земля · 9,81 м/с²'],[3.71,'Марс · 3,71 м/с²'],[1.62,'Місяць · 1,62 м/с²']]]],
  checks:[['compare','Показати малокутове наближення']],
  presets:[['Малий кут',{angle:12,damping:0},1.35],['Великий кут',{angle:125,damping:0},1.35],['Затухання',{angle:80,damping:.8},3]],
  metrics:[['angle','Поточний кут'],['linear','Малокутовий період'],['nonlinear','Період без тертя']],
  note:'Маятник відпускають зі спокою. Періоди розраховані без затухання, а графік і рух враховують задане затухання.',
  presetLabel:'Приклади руху',legend:['Нелінійна модель','Малокутова модель'],stage:pendulumStage,view:pendulumView,
  chart:()=>plotGrid('Графік кута в часі',[0,pendulumDuration],[-160,160],'с','°')
};
const heatSettings={
  duration:heatDuration,start:25,timeStep:.5,playback:10,timeDigits:1,
  defaults:{length:20,diffusivity:84,peak:85,boundary:'insulated',left:20,right:65,compare:true},
  sliders:[
    ['length','Довжина стрижня',10,50,1,'см'],['diffusivity','Температуропровідність',5,125,1,'мм²/с'],
    ['peak','Початкова температура в центрі',40,100,1,'°C'],['left','Температура лівого кінця',0,100,1,'°C'],['right','Температура правого кінця',0,100,1,'°C']
  ],
  choices:[['boundary','Умови на кінцях',[['insulated','Теплоізоляція · нульовий потік'],['fixed','Задані температури']]]],
  checks:[['compare','Показати початковий профіль']],
  presets:[['Сталь ≈ 12',{diffusivity:12}],['Алюміній ≈ 84',{diffusivity:84}],['Мідь ≈ 111',{diffusivity:111}],['Гарячий край',{boundary:'fixed',left:20,right:95},45]],
  metrics:[['center','Температура в центрі'],['mean','Середня температура'],['spread','Різниця максимуму й мінімуму']],
  note:'Тепло поширюється лише вздовж стрижня. Значення для металів орієнтовні. Під час відтворення одна реальна секунда відповідає десятьом модельним.',
  presetLabel:'Матеріали й умови',legend:['Поточний профіль','Початковий профіль'],stage:heatStage,view:heatView,
  chart:()=>plotGrid('Температура вздовж стрижня',[0,heatSettings.defaults.length],[0,100],'см','°C'),extraNote:true
};
const configurations={pendulum:pendulumSettings,heat:heatSettings,...experiments};

function pendulumStage(){
  return '<div class="lab-stage"><svg viewBox="0 0 420 258" role="img" aria-label="Положення маятника і його малокутова модель"><path class="diagram-rule" fill="none" stroke-dasharray="3 5" d="M210 118v136M26 118h368"/><path class="diagram-rule" fill="none" d="M84 118a126 126 0 1 0 252 0" opacity=".55"/><line class="lab-ghost" data-part="ghost-arm"/><circle class="lab-ghost" data-part="ghost-bob" r="10"/><line class="lab-arm"/><circle class="lab-bob" r="11"/><circle cx="210" cy="118" r="4" fill="var(--ink)"/><text class="diagram-muted" x="219" y="109">Підвіс</text></svg></div>';
}
function pendulumView(root,get){
  const stage=$('.lab-stage svg',root), chart=$('.lab-chart',root);
  const arm=$('.lab-arm',stage),bob=$('.lab-bob',stage);
  const ghostArm=$('[data-part=ghost-arm]',stage),ghostBob=$('[data-part=ghost-bob]',stage);
  const nonlinear=$('.lab-current',chart),linear=$('.lab-reference',chart),dot=$('.lab-dot',chart),cursor=$('.lab-cursor',chart);
  let trace;
  function rebuild(){
    trace=pendulumTrace(get());
    labelAxis(chart,'x',[0,pendulumDuration],'с');
    nonlinear.setAttribute('d',curve(trace.nonlinear,-160,160));
    linear.setAttribute('d',curve(trace.linear,-160,160));
    setMetric(root,'linear',metric(trace.periods.small,'с'));
    setMetric(root,'nonlinear',metric(trace.periods.large,'с'));
  }
  function paint(time){
    const {length,compare}=get(),progress=time/pendulumDuration;
    const current=timeSample(trace.nonlinear,progress),approximation=timeSample(trace.linear,progress);
    const radius=length*48;
    function updateArm(line,weight,theta){
      const rad=theta*Math.PI/180;
      const x=210+radius*Math.sin(rad),y=118+radius*Math.cos(rad);
      placeLine(line,210,118,x,y);weight.setAttribute('cx',x);weight.setAttribute('cy',y);
    }
    const x=mix(plotBounds.left,plotBounds.right,progress);
    cursor.setAttribute('x1',x);cursor.setAttribute('x2',x);
    pointAt(dot,progress,current,-160,160);
    updateArm(arm,bob,current);
    if(compare)updateArm(ghostArm,ghostBob,approximation);
    [linear,ghostArm,ghostBob,$('[data-legend-reference]',root)].forEach(node=>visible(node,compare));
    setMetric(root,'angle',metric(current,'°',1));
    stage.setAttribute('aria-label','Поточний кут: '+metric(current,'°',1));
  }
  return {rebuild,paint};
}

const rodColors=[[45,97,173],[100,191,203],[226,186,93],[219,91,67]];
function rodColor(value){
  const fraction=Math.max(0,Math.min(1,value/100))*(rodColors.length-1);
  const i=Math.min(rodColors.length-2,Math.floor(fraction)), t=fraction-i;
  return 'rgb('+rodColors[i].map((v,k)=>Math.round(mix(v,rodColors[i+1][k],t))).join(',')+')';
}
function heatStage(){
  const stops=Array.from({length:heatPoints},(_,i)=>'<stop offset="'+(i/(heatPoints-1))+'"/>').join('');
  return '<div class="lab-stage"><svg viewBox="0 0 420 127" role="img" aria-label="Розподіл температури вздовж стрижня"><defs><linearGradient id="lab-heat-colors">'+stops+'</linearGradient></defs><rect x="25" y="37" width="370" height="42" rx="5" fill="url(#lab-heat-colors)"/><path class="diagram-rule" fill="none" d="M25 27v64m370-64v64M210 80v9"/><text class="diagram-muted" x="25" y="109">0 см</text><text class="diagram-muted" x="395" y="109" text-anchor="end" data-part="rod-length"></text></svg><div class="lab-scale" aria-label="Температурна шкала від 0 до 100 градусів Цельсія"><span>0 °C</span><i></i><span>100 °C</span></div></div>';
}
function heatView(root,get){
  const stage=$('.lab-stage svg',root),chart=$('.lab-chart',root);
  const current=$('.lab-current',chart),reference=$('.lab-reference',chart),dot=$('.lab-dot',chart),cursor=$('.lab-cursor',chart);
  const stops=[...stage.querySelectorAll('stop')],profile=new Float64Array(heatPoints);
  let trace, previousLength,previousLanguage;
  function rebuild(){
    const settings=get();
    trace=heatTrace(settings);
    const language=getInterfaceLanguage();
    if(previousLength!==settings.length||previousLanguage!==language){
      labelAxis(chart,'x',[0,settings.length],'см');
      previousLength=settings.length;
      previousLanguage=language;
    }
    $('[data-part=rod-length]',stage).textContent=metric(settings.length,'см');
    reference.setAttribute('d',curve(trace.history[0],0,100));
    const insulated=settings.boundary==='insulated';
    for(const key of ['left','right']){
      const slider=$('[data-param='+key+']',root);
      slider.disabled=insulated;slider.closest('.lab-field').hidden=insulated;
    }
    $('[data-heat-rule]',root).textContent=insulated
      ? 'За теплоізоляції середня температура зберігається.'
      : 'За заданих температур стрижень обмінюється теплом із середовищем. Усталений профіль наближається до прямої.';
  }
  function paint(time){
    const {compare}=get();
    heatSample(trace.history,time/heatDuration,profile);
    profile.forEach((temp,i)=>stops[i].setAttribute('stop-color',rodColor(temp)));
    current.setAttribute('d',curve(profile,0,100));
    const center=profile[(heatPoints-1)/2],mean=spatialMean(profile);
    const x=mix(plotBounds.left,plotBounds.right,.5);
    cursor.setAttribute('x1',x);cursor.setAttribute('x2',x);
    pointAt(dot,.5,center,0,100);
    [reference,$('[data-legend-reference]',root)].forEach(node=>visible(node,compare));
    setMetric(root,'center',metric(center,'°C',1));
    setMetric(root,'mean',metric(mean,'°C',1));
    setMetric(root,'spread',metric(Math.max(...profile)-Math.min(...profile),'°C',1));
    stage.setAttribute('aria-label','Температура: лівий кінець '+metric(profile[0],'°C',1)+', центр '+metric(center,'°C',1)+', правий кінець '+metric(profile[profile.length-1],'°C',1));
  }
  return {rebuild,paint};
}

function sliderField([key,label,min,max,step,unit],settings){
  const id='lab-'+key;
  return '<div class="lab-field"><div class="lab-field-top"><label for="'+id+'">'+e(label)+'</label><output class="lab-value" data-value="'+key+'" for="'+id+'"></output></div><input type="range" id="'+id+'" data-param="'+key+'" data-unit="'+e(unit)+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+settings[key]+'"></div>';
}
function choiceField([key,label,options],settings){
  return '<div class="lab-field"><label for="lab-'+key+'">'+e(label)+'</label><select id="lab-'+key+'" data-param="'+key+'">'+options.map(([value,title])=>'<option value="'+value+'"'+(settings[key]===value?' selected':'')+'>'+e(title)+'</option>').join('')+'</select></div>';
}
function controlMarkup(config){
  return '<aside class="lab-controls" aria-labelledby="lab-parameters"><h2 id="lab-parameters">Параметри</h2>'+
    '<div class="lab-presets" aria-label="'+e(config.presetLabel||'Сценарії експерименту')+'">'+config.presets.map(([label],i)=>'<button type="button" class="btn small" data-preset="'+i+'">'+e(label)+'</button>').join('')+'</div>'+
    '<div class="lab-control-set">'+config.choices.map(item=>choiceField(item,config.defaults)).join('')+config.sliders.map(item=>sliderField(item,config.defaults)).join('')+'</div>'+
    config.checks.map(([key,label])=>'<label class="lab-check"><input type="checkbox" data-param="'+key+'"'+(config.defaults[key]?' checked':'')+'> '+e(label)+'</label>').join('')+
    '<p class="lab-note">'+e(config.note)+'</p>'+(config.extraNote?'<p data-heat-rule></p>':'')+'</aside>';
}
function labMarkup(id,lab,config){
  const [primary,reference]=config.legend;
  return '<div class="page lab-page" data-lab="'+id+'">'+heading(lab.title,lab.description,[['#/lab','Лабораторія'],['',lab.title]])+
    '<div class="lab-panel"><div class="lab-workbench"><dl class="lab-metrics" aria-label="Результати моделі">'+config.metrics.map(([key,label])=>'<div><dt>'+e(label)+'</dt><dd class="lab-number" data-reading="'+key+'"></dd></div>').join('')+'</dl>'+
    config.stage()+'<div class="lab-chart">'+config.chart()+'</div>'+
    '<div class="lab-legend"><span><i></i><span data-legend-primary>'+e(primary)+'</span></span>'+(reference?'<span data-legend-reference><i class="lab-dash"></i>'+e(reference)+'</span>':'')+'</div>'+
    '<div class="lab-timeline"><button class="btn small primary" type="button" data-lab-play aria-label="Відтворити"><svg class="lab-play-icon" data-icon="play" viewBox="0 0 16 16" aria-hidden="true"><g class="icon-glyph"><path d="m5 3 7 5-7 5Z"/><path d="M4 3h3v10H4zM9 3h3v10H9z"/></g></svg><span class="lab-play-label" aria-hidden="true"><span>Відтворити</span><span>Пауза</span></span></button><div class="lab-time-label"><label for="lab-time">Час моделі</label><input type="range" id="lab-time" aria-label="Час моделі" min="0" max="'+config.duration+'" step="'+config.timeStep+'" value="'+config.start+'"></div><span class="lab-number" data-time></span></div>'+
    '<button class="btn small" type="button" data-lab-rewind>На початок</button><span class="sr-only" data-lab-status role="status"></span></div>'+controlMarkup(config)+'</div>'+
    '<div class="lab-readmore lab-description">'+navlink(articleLink(lab.article),'Теорія та виведення')+(lab.path?navlink('#/routes?path='+lab.path,'Маршрут читання'):'')+'</div>'+footer()+'</div>';
}

export function renderLab(root,id){
  if(!id){
    root.innerHTML='<div class="page">'+heading('Лабораторія','Змінюйте параметри моделей і перевіряйте, як вони впливають на результат.',[['','Лабораторія']])+'<div class="lab-index-grid">'+labCards()+'</div>'+footer()+'</div>';
    return;
  }
  const lab=labs[id],config=configurations[id];
  root.innerHTML=labMarkup(id,lab,config);
  const controller=new AbortController(), {signal}=controller;
  let settings={...config.defaults},time=config.start,frame=0,dirty=true,playing=false,last=null;
  const model=config.view(root,()=>settings);
  const range=$('#lab-time',root), clock=$('[data-time]',root), play=$('[data-lab-play]',root),status=$('[data-lab-status]',root);
  const paramInputs=[...root.querySelectorAll('[data-param]')];
  function syncInputs(){
    for(const input of paramInputs){
      const key=input.dataset.param,value=settings[key];
      if(input.type==='checkbox')input.checked=value;
      else input.value=value;
      if(input.type==='range'){
        const label=metric(value,input.dataset.unit);
        $('[data-value='+key+']',root).value=label;
        input.setAttribute('aria-valuetext',label);
      }
    }
  }
  function setPlaying(next){
    playing=next;last=null;
    play.toggleAttribute('data-playing',playing);
    play.setAttribute('aria-label',playing?'Пауза':'Відтворити');
    status.textContent=playing?'Модель відтворюється.':'Модель призупинено.';
  }
  function paint(timestamp){
    frame=0;
    if(dirty){model.rebuild();dirty=false;}
    if(playing){
      if(last!==null)time=Math.min(config.duration,time+Math.min(.07,(timestamp-last)/1000)*config.playback);
      last=timestamp;
      if(time>=config.duration)setPlaying(false);
    }
    range.value=time;
    const timeLabel=metric(config.clockTime?.(time,settings)??time,'с',config.timeDigits);
    if(clock.textContent!==timeLabel){
      clock.textContent=timeLabel;
      range.setAttribute('aria-valuetext',timeLabel);
    }
    model.paint(time);
    if(playing)request();
  }
  function request(){if(!frame)frame=requestAnimationFrame(paint);}
  document.addEventListener('interfacechange',()=>{syncInputs();dirty=true;request();},{signal});
  if(model.refreshTheme){
    const themeObserver=new MutationObserver(()=>{model.refreshTheme();request();});
    themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    signal.addEventListener('abort',()=>themeObserver.disconnect(),{once:true});
  }
  root.addEventListener('input',event=>{
    const input=event.target;
    if(input===range){time=+range.value;request();return;}
    const key=input.dataset.param;
    if(!key)return;
    const old=settings[key];
    settings[key]=input.type==='checkbox'?input.checked:typeof old==='number'?+input.value:input.value;
    syncInputs();
    if(key!=='compare'&&old!==settings[key])dirty=true;
    request();
  },{signal});
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if(button===play){
      if(!playing&&time>=config.duration)time=0;
      setPlaying(!playing);request();
    }else if(button.hasAttribute('data-lab-rewind')){
      time=0;setPlaying(false);request();
    }else if(button.hasAttribute('data-preset')){
      const [,preset,scenarioTime]=config.presets[Number(button.dataset.preset)];
      settings={...settings,...preset};
      if(scenarioTime!==undefined)time=scenarioTime;
      syncInputs();dirty=true;request();
    }
  },{signal});
  syncInputs();setPlaying(false);paint(0);
  return ()=>{controller.abort();cancelAnimationFrame(frame);};
}
