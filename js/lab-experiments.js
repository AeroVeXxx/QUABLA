import {$} from './ui.js';
import {metric,mix,plotBounds,plotGrid,labelAxis,curve,pointAt,placeLine,visible,setMetric} from './lab-visuals.js';
import {resonanceDuration,resonanceResponse,resonanceTrace,timeSample,waveDuration,waveSpeed,waveComponents,circuitDuration,circuitState} from './lab-models.js';

const sample=(count,read)=>Float64Array.from({length:count},(_,i)=>read(i/(count-1)));
function plotParts(root){
  const chart=$('.lab-chart-svg',root);
  return {chart,current:$('.lab-current',chart),reference:$('.lab-reference',chart),dot:$('.lab-dot',chart),cursor:$('.lab-cursor',chart)};
}
function markPlot({dot,cursor},progress,value,min,max){
  const x=mix(plotBounds.left,plotBounds.right,progress);
  placeLine(cursor,x,plotBounds.top,x,plotBounds.bottom);
  pointAt(dot,progress,value,min,max);
}

const responseLimit=2.5;
function resonatorStage(){
  return '<div class="lab-stage"><svg viewBox="0 0 420 150" role="img" aria-label="Пружинний осцилятор із зовнішньою силою">'+
    '<defs><marker id="lab-force-tip" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path d="m0 0 6 3-6 3z" fill="var(--physics)"/></marker></defs>'+
    '<path class="diagram-rule" stroke-dasharray="3 5" d="M210 20v104M40 113h340"/><path class="lab-mechanism" d="M35 43v62m-7-52 7-8m-7 22 7-8m-7 22 7-8m-7 22 7-8"/>'+
    '<path class="lab-mechanism" data-spring/><rect class="lab-mass" data-mass y="60" width="34" height="34" rx="5"/>'+
    '<line class="lab-drive" data-drive y1="46" y2="46" marker-end="url(#lab-force-tip)"/></svg></div>';
}
function resonanceView(root,get){
  const plot=plotParts(root),spring=$('[data-spring]',root),mass=$('[data-mass]',root),drive=$('[data-drive]',root);
  const legend=$('[data-legend-primary]',root),referenceLegend=$('[data-legend-reference]',root);
  let trace,extent,mode;
  function rebuild(){
    const settings=get();
    const {frequency,graph}=settings;
    mode=graph;
    trace=resonanceTrace(settings);
    extent=Math.ceil(Math.max(.03,...trace.motion.map(Math.abs),trace.amplitude)*100)/100;
    const byFrequency=mode==='response';
    plot.chart.setAttribute('aria-label',byFrequency?'Амплітуда залежно від частоти':'Зміщення осцилятора в часі');
    legend.textContent=byFrequency?'Усталена амплітуда':'Рух зі стану спокою';
    visible(plot.reference,!byFrequency);
    visible(referenceLegend,!byFrequency);
    if(byFrequency){
      const values=sample(201,f=>resonanceResponse(settings,f*responseLimit).amplitude);
      const limit=Math.ceil(resonanceResponse(settings,trace.peakFrequency).amplitude*100)/100;
      labelAxis(plot.chart,'x',[0,responseLimit],'Гц');
      labelAxis(plot.chart,'y',[0,limit],'м',3);
      plot.current.setAttribute('d',curve(values,0,limit));
      markPlot(plot,frequency/responseLimit,trace.amplitude,0,limit);
    }else{
      labelAxis(plot.chart,'x',[0,resonanceDuration],'с');
      labelAxis(plot.chart,'y',[-extent,extent],'м',3);
      plot.current.setAttribute('d',curve(trace.motion,-extent,extent));
      plot.reference.setAttribute('d',curve(trace.steady,-extent,extent));
    }
    setMetric(root,'amplitude',metric(trace.amplitude,'м',3));
    setMetric(root,'phase',metric(trace.phase*180/Math.PI,'°',1));
    setMetric(root,'peak',metric(trace.peakFrequency,'Гц'));
  }
  function paint(time){
    const progress=time/resonanceDuration, x=timeSample(trace.motion,progress);
    const center=210+116*x/extent, tip=center-17;
    const turns=Array.from({length:13},(_,i)=>'L'+mix(47,tip,i/12).toFixed(1)+' '+(i===0||i===12?77:i%2?69:85));
    spring.setAttribute('d','M35 77'+turns.join(''));
    mass.setAttribute('x',tip);
    const force=39*Math.cos(2*Math.PI*get().frequency*time);
    placeLine(drive,center,46,center+force,46);
    visible(drive,Math.abs(force)>4);
    if(mode==='time')markPlot(plot,progress,x,-extent,extent);
  }
  return {rebuild,paint};
}

const waveWidth=144,waveHeight=90,halfWidth=4,halfHeight=2.5,slice=1.25;
function interferenceStage(){
  return '<div class="lab-stage lab-wave-stage"><canvas width="'+waveWidth+'" height="'+waveHeight+'" role="img" aria-label="Поле двох когерентних джерел"></canvas>'+
    '<div class="lab-scale lab-wave-scale"><span data-wave-min></span><i></i><span data-wave-max></span></div></div>';
}
function interferenceView(root,get){
  const plot=plotParts(root), stage=$('.lab-wave-stage',root), ctx=$('canvas',stage).getContext('2d');
  const image=ctx.createImageData(waveWidth,waveHeight), min=$('[data-wave-min]',stage), max=$('[data-wave-max]',stage);
  const count=waveWidth*waveHeight,cosine=new Float32Array(count),sine=new Float32Array(count),intensity=new Float32Array(count);
  const ramp=new Uint8ClampedArray(257*3);
  let mode,lastPaint;
  function refreshTheme(){
    const dark=document.documentElement.dataset.theme==='dark';
    const middle=dark?[20,28,49]:[229,235,249];
    const low=dark?[97,133,242]:[65,87,178];
    const high=mode==='intensity'?(dark?[251,202,111]:[165,98,28]):(dark?[102,230,201]:[6,122,108]);
    const rgb=color=>'rgb('+color.join(',')+')';
    stage.style.setProperty('--wave-ramp','linear-gradient(90deg,'+(mode==='intensity'?rgb(middle):rgb(low)+','+rgb(middle))+','+rgb(high)+')');
    for(let i=0;i<=256;i++){
      const p=i/256;
      const color=mode==='intensity'?mixColor(middle,high,p):p<.5?mixColor(low,middle,p*2):mixColor(middle,high,p*2-1);
      ramp.set(color,i*3);
    }
    lastPaint=undefined;
  }
  function mixColor(a,b,p){return a.map((value,i)=>mix(value,b[i],p));}
  function rebuild(){
    const settings=get();
    mode=settings.mode;
    refreshTheme();
    for(let row=0;row<waveHeight;row++)for(let col=0;col<waveWidth;col++){
      const i=row*waveWidth+col;
      const x=mix(-halfWidth,halfWidth,col/(waveWidth-1)),y=mix(halfHeight,-halfHeight,row/(waveHeight-1));
      const [a,b]=waveComponents(settings,x,y);
      cosine[i]=a;sine[i]=b;intensity[i]=a*a+b*b;
    }
    const section=sample(161,f=>{
      const [a,b]=waveComponents(settings,mix(-halfWidth,halfWidth,f),slice);
      return a*a+b*b;
    });
    plot.current.setAttribute('d',curve(section,0,1));
    labelAxis(plot.chart,'x',[-halfWidth,halfWidth],'м');
    labelAxis(plot.chart,'y',[0,1],'',2);
    visible(plot.cursor,false);visible(plot.dot,false);
    min.textContent=mode==='intensity'?'0':'−1';max.textContent=mode==='intensity'?'1':'+1';
    setMetric(root,'spectrum',metric(waveSpeed/settings.wavelength,'Гц'));
    setMetric(root,'axis',metric(section[80]*100,'%'));
    setMetric(root,'phase',metric(settings.phase,'°'));
  }
  function paint(time){
    const paintKey=mode==='intensity'?0:time;
    if(lastPaint===paintKey)return;
    lastPaint=paintKey;
    const settings=get(),angle=2*Math.PI*waveSpeed*time/settings.wavelength;
    const cos=Math.cos(angle),sin=Math.sin(angle),power=mode==='intensity';
    for(let i=0,j=0;i<count;i++,j+=4){
      const value=power?intensity[i]:(1+cosine[i]*cos+sine[i]*sin)/2;
      const k=3*Math.max(0,Math.min(256,Math.round(value*256)));
      image.data[j]=ramp[k];image.data[j+1]=ramp[k+1];image.data[j+2]=ramp[k+2];image.data[j+3]=255;
    }
    ctx.putImageData(image,0,0);
    const line=(halfHeight-slice)/(2*halfHeight)*waveHeight;
    ctx.beginPath();ctx.moveTo(0,line);ctx.lineTo(waveWidth,line);
    ctx.setLineDash([3,3]);ctx.lineWidth=.6;ctx.strokeStyle='#9aabc8';ctx.stroke();ctx.setLineDash([]);
    for(const side of [-1,1]){
      const x=(halfWidth+side*settings.separation/2)/(2*halfWidth)*waveWidth;
      ctx.beginPath();ctx.arc(x,waveHeight/2,2,0,2*Math.PI);ctx.fillStyle='#f6f8ff';ctx.fill();
      ctx.strokeStyle='#202f50';ctx.lineWidth=1;ctx.stroke();
    }
  }
  return {rebuild,paint,refreshTheme};
}

function circuitStage(){
  return '<div class="lab-stage"><svg viewBox="0 0 420 166" role="img" aria-label="RC-коло зі змінною напругою конденсатора">'+
    '<path class="lab-mechanism" d="M54 74V38h69m72 0h88v30m0 17v42H54V86m69-48 5-7 9 14 9-14 9 14 9-14 9 14 9-14 8 7h5"/>'+
    '<path class="lab-mechanism" d="M40 74h28m-23 12h18" data-power/><path class="lab-mechanism" d="M54 74v12" data-bypass/>'+
    '<path class="lab-circuit-flow" d="M54 70V38h69m72 0h88v30m0 17v42H54V94" data-current-flow/>'+
    '<path class="lab-mechanism lab-capacitor" d="M266 68h34m-34 17h34"/>'+
    '<rect x="340" y="34" width="36" height="94" rx="5" class="lab-charge-track"/><rect x="345" width="26" rx="3" class="lab-charge-level" data-charge-level/>'+
    '<text class="diagram-muted" x="158" y="22" text-anchor="middle">R</text><text class="diagram-muted" x="310" y="82">C</text></svg></div>';
}
function circuitView(root,get){
  const plot=plotParts(root),fill=$('[data-charge-level]',root),stream=$('[data-current-flow]',root);
  const legend=$('[data-legend-primary]',root),power=$('[data-power]',root),bypass=$('[data-bypass]',root);
  const voltageLabel=$('label[for="lab-voltage"]',root);
  let axis,quantity;
  function rebuild(){
    const settings=get();
    const start=circuitState(settings,0);
    const chargeGraph=settings.graph==='voltage';
    const charging=settings.mode==='charging';
    quantity=chargeGraph?'capacitor':'current';
    axis=chargeGraph?[0,settings.voltage]:charging?[0,start.current]:[start.current,0];
    visible(power,charging);visible(bypass,!charging);
    voltageLabel.textContent=charging?'Напруга джерела':'Початкова напруга';
    const label=chargeGraph?'Напруга на конденсаторі':'Сила струму';
    plot.chart.setAttribute('aria-label',label);
    legend.textContent=label;
    labelAxis(plot.chart,'x',[0,circuitDuration*start.timeConstant],'с');
    labelAxis(plot.chart,'y',axis,chargeGraph?'В':'мА',2);
    plot.current.setAttribute('d',curve(sample(145,f=>circuitState(settings,f*circuitDuration)[quantity]),...axis));
    setMetric(root,'tau',metric(start.timeConstant,'с',3));
  }
  function paint(time){
    const settings=get(),state=circuitState(settings,time);
    markPlot(plot,time/circuitDuration,state[quantity],...axis);
    const height=84*state.capacitor/settings.voltage;
    fill.setAttribute('y',123-height);fill.setAttribute('height',height);
    stream.setAttribute('stroke-dashoffset',(1-Math.exp(-time))*36*(settings.mode==='charging'?-1:1));
    stream.style.opacity=String(Math.exp(-time));
    setMetric(root,'voltage',metric(state.capacitor,'В'));
    setMetric(root,'current',metric(state.current,'мА',3));
    setMetric(root,'energy',metric(state.energy,'мкДж',1));
  }
  return {rebuild,paint};
}

export const experiments={
  resonance:{
    duration:resonanceDuration,start:8,timeStep:.05,playback:1.5,timeDigits:1,
    defaults:{natural:1,frequency:1,damping:.08,force:1.5,graph:'time'},
    sliders:[['natural','Власна частота',.5,1.8,.05,'Гц'],['frequency','Частота збурення',.25,responseLimit,.05,'Гц'],
      ['damping','Відносне затухання',.03,.55,.01,''],['force','Амплітуда сили',.5,3,.1,'Н']],
    choices:[['graph','Графік',[['time','Зміщення в часі'],['response','Частотна характеристика']]]],checks:[],
    presets:[['Нижче резонансу',{natural:1,frequency:.55,damping:.08},8],['Поблизу резонансу',{natural:1,frequency:1,damping:.08},8],
      ['Сильне затухання',{natural:1,frequency:1,damping:.4},8]],
    metrics:[['amplitude','Усталена амплітуда'],['phase','Відставання фази'],['peak','Частота піку']],
    note:'Лінійний осцилятор масою 1 кг стартує зі спокою. Частотна характеристика показує усталену амплітуду після згасання перехідного процесу.',
    legend:['Рух зі стану спокою','Усталений рух'],stage:resonatorStage,view:resonanceView,
    chart:()=>plotGrid('Зміщення осцилятора в часі',[0,resonanceDuration],[-1,1],'с','м')
  },
  interference:{
    duration:waveDuration,start:.3,timeStep:.025,playback:1,timeDigits:2,
    defaults:{wavelength:1.2,separation:1.8,phase:0,mode:'displacement'},
    sliders:[['wavelength','Довжина хвилі',.45,2.4,.05,'м'],['separation','Відстань між джерелами',.4,3.6,.1,'м'],['phase','Різниця початкових фаз',0,360,5,'°']],
    choices:[['mode','Відображення',[['displacement','Рух хвиль'],['intensity','Усереднена інтенсивність']]]],checks:[],
    presets:[['Джерела в одній фазі',{wavelength:1.2,separation:1.8,phase:0,mode:'displacement'}],
      ['Протифаза',{wavelength:1.2,separation:1.8,phase:180,mode:'intensity'}],['Вузькі смуги',{wavelength:.55,separation:2.6,phase:0,mode:'intensity'}]],
    metrics:[['spectrum','Частота хвилі'],['axis','Інтенсивність на осі'],['phase','Різниця фаз']],
    note:'Джерела мають однакову амплітуду та частоту. Модель враховує фазу хвиль. Пунктир показує переріз, для якого побудовано графік інтенсивності.',
    legend:['Інтенсивність на перерізі'],stage:interferenceStage,view:interferenceView,
    chart:()=>plotGrid('Інтенсивність у поперечному перерізі',[-halfWidth,halfWidth],[0,1],'м','')
  },
  rc:{
    duration:circuitDuration,start:.7,timeStep:.025,playback:1.2,timeDigits:2,
    defaults:{resistance:10,capacitance:100,voltage:9,mode:'charging',graph:'voltage'},
    sliders:[['resistance','Опір',2,47,1,'кОм'],['capacitance','Ємність',20,470,10,'мкФ'],['voltage','Напруга джерела',2,12,.5,'В']],
    choices:[['mode','Режим кола',[['charging','Заряджання'],['discharging','Розряджання']]],['graph','Графік',[['voltage','Напруга на конденсаторі'],['current','Сила струму']]]],checks:[],
    presets:[['Зарядити',{mode:'charging',graph:'voltage'},0],['Розрядити',{mode:'discharging',graph:'voltage'},0],
      ['Спостерігати струм',{mode:'discharging',graph:'current'},0]],
    metrics:[['tau','Стала часу'],['voltage','Напруга на конденсаторі'],['current','Сила струму'],['energy','Енергія конденсатора']],
    note:'Шкала охоплює шість сталих часу. Під час розряджання джерело замінено перемичкою, а знак струму змінюється.',
    clockTime:(time,settings)=>time*circuitState(settings,0).timeConstant,
    legend:['Напруга на конденсаторі'],stage:circuitStage,view:circuitView,
    chart:()=>plotGrid('Напруга на конденсаторі',[0,circuitDuration],[0,12],'с','В')
  }
};
