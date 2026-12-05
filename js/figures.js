import {$,$$,escape,iconButton} from './ui.js';
import {translateText} from './interface-language.js';
const line=(points,attrs='')=>'<path d="'+points+'" '+attrs+'/>';
const circle=(x,y,r=6,attrs='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" '+attrs+'/>';
const text=(x,y,value)=>'<text x="'+x+'" y="'+y+'">'+escape(value)+'</text>';
const box=(x,y,w,h)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="4"/>';
const dot=(x,y)=>circle(x,y,4,'fill="currentColor"');
const axes=line('M48 99h330m-193-74v145','stroke-dasharray="3 5"');
const mesh=(x,y,cols,rows,w,h)=>Array.from({length:cols+1},(_,i)=>line('M'+(x+i*w/cols)+' '+y+'v'+h)).join('')+Array.from({length:rows+1},(_,i)=>line('M'+x+' '+(y+i*h/rows)+'h'+w)).join('');
const points=(items)=>items.map(([x,y])=>dot(x,y)).join('');
const chain=(labels)=>{
  const step=320/labels.length;
  return [labels.map((_,i)=>box(47+i*step,68,step-12,42)).join('')+line('M47 131h305','stroke-dasharray="3 5"'),labels.slice(1).map((_,i)=>line('M'+(47+(i+1)*step-12)+' 89h12')).join(''),labels.map((word,i)=>text(55+i*step,93,word)).join('')];
};
const plot=(fn,steps=90)=>line('M'+Array.from({length:steps+1},(_,i)=>{
  const t=i/steps;return (55+t*300).toFixed(1)+' '+fn(t).toFixed(1);
}).join('L'));
const waveform=(cycles,amplitude,center=96)=>plot(t=>center-amplitude*Math.sin(2*Math.PI*cycles*t));
const sparseCells=Array.from({length:7},(_,row)=>Array.from({length:7},(_,column)=>Math.abs(row-column)<=1
  ? '<rect x="'+(143+18*column)+'" y="'+(27+18*row)+'" width="18" height="18" fill="currentColor" opacity="'+(row===column?.52:.27)+'"/>':'').join('')).join('');
const cloud=Array.from({length:54},(_,i)=>{
  const x=((i*43+7)%113)/113,y=((i*71+34)%107)/107;
  return circle(136+122*x,151-122*y,2.1,x*x+y*y<=1?'fill="currentColor"':'opacity=".35"');
}).join('');
const drawings={
 'pendulum-phase':[axes+line('M54 99Q185 6 316 99Q185 192 54 99Z','stroke-dasharray="4 3"'),'<ellipse cx="185" cy="99" rx="71" ry="33"/><ellipse cx="185" cy="99" rx="34" ry="17"/>'+points([[54,99],[185,99],[316,99]]),text(44,119,'−π')+text(309,119,'π')+text(340,92,'θ')+text(195,27,'ω')],
 'lab-period':[line('M55 140h308M55 140V31'),line('M55 127c158 0 221-22 295-95','stroke-width="2"'),text(68,119,'T₀')+text(318,28,'T(θ₀)')+text(340,159,'θ₀')],
 'heat-ends':[line('M55 147h300M55 147V27M355 147V37','stroke-dasharray="3 4"'),line('M55 111 355 44','stroke-width="2"')+points([[55,111],[355,44]]),text(70,113,'A')+text(359,48,'B')+text(55,166,'0')+text(350,166,'L')],
 'lab-clock':[line('M61 73h292M61 130h292')+Array.from({length:8},(_,i)=>line('M'+(64+i*39)+' 69v9')).join(''),points([[64,130],[120,130],[202,130],[275,130],[353,130]]),text(66,57,'Числові кроки h')+text(66,116,'Кадри браузера')],
 eigen:[axes,line('M111 155 245 37M116 42l129 114','stroke-width="2"')+dot(185,96),text(244,33,'(1, −1) · λ = 3')+text(248,163,'(1, 1) · λ = 1')],
 phase:[axes,circle(185,99,54)+line('M231 72l7 8-10 2'),text(348,92,'x')+text(192,29,'v')+text(216,152,'E = const')],
 spectrum:[axes+waveform(1,31)+waveform(3,10),plot(t=>96-31*Math.sin(2*Math.PI*t)-10*Math.sin(6*Math.PI*t)),text(290,47,'Сума гармонік')+text(356,121,'t')],
 probability:[line('M86 140h258m-226 0V34m0 27h203m-203 53h203','stroke-dasharray="3 4"'),'<path d="M170 140V61h39v79zm78 0v-26h39v26z" fill="currentColor" opacity=".35"/>',text(177,54,'3/4')+text(254,107,'1/4')+text(184,158,'0')+text(261,158,'1')],
 stencil:[line('M68 107h287')+points([[111,107],[211,107],[311,107]]),line('M112 91 198 62m112 29-86-29','stroke-width="2"')+circle(211,60,9),text(93,133,'i − 1')+text(207,133,'i')+text(299,133,'i + 1')+text(227,58,'нове значення')],
 sparse:[mesh(143,27,7,7,126,126),sparseCells,text(280,57,'Діагональ')+text(280,83,'Сусідні вузли')],
 standing:[axes+plot(t=>98-47*Math.sin(Math.PI*t)),plot(t=>98-32*Math.sin(3*Math.PI*t))+points([[55,98],[155,98],[255,98],[355,98]]),text(196,47,'n = 1')+text(317,59,'n = 3')],
 decay:[line('M55 144h300')+plot(t=>144-100*Math.sin(Math.PI*t)),[.65,.3].map(scale=>plot(t=>144-100*scale*Math.sin(Math.PI*t))).join(''),text(218,48,'t = 0')+text(230,89,'t₁')+text(230,125,'t₂')],
 resonance:[line('M54 151h304M55 152V22')+plot(t=>148-100/(1+120*(t-.55)**2)),line('M220 45v106','stroke-dasharray="3 4"')+dot(220,48),text(229,45,'Максимум струму')+text(225,168,'ω₀')],
 refraction:[line('M52 92h310M207 24v143','stroke-dasharray="4 4"'),line('M117 33 207 92l32 77','stroke-width="2"')+dot(207,92),text(273,66,'n₁')+text(275,123,'n₂')+text(168,77,'θ₁')+text(209,135,'θ₂')],
 alias:[axes+waveform(1,32),waveform(7,32)+points(Array.from({length:7},(_,i)=>[55+i*50,96-32*Math.sin(2*Math.PI*i/6)])),text(271,33,'Спільні відліки')+text(354,121,'t')],
 rk:[line('M55 151h300M55 151V32')+line('M76 136Q206 117 327 39'),points([[76,136],[201,103],[201,94],[327,39]])+line('M76 136l32-5m93-28 33-14m-33 5 34-15m92-40 30-22'),text(69,163,'k₁')+text(181,120,'k₂, k₃')+text(330,47,'k₄')],
 'sampling-cloud':[box(136,29,122,122)+line('M136 29a122 122 0 0 1 122 122'),cloud,text(275,72,'X = 1')+text(278,115,'всередині')+text(130,167,'0')+text(254,167,'1')],
 bvh:[box(79,37,241,112)+box(93,54,89,70)+box(202,52,105,78)+circle(139,91,20)+circle(263,93,19),line('M48 129 174 86','stroke-width="2"')+dot(123,103),text(211,47,'Піддерево')+text(57,147,'Промінь')],
 convergence:[line('M57 150h299M57 151V34'),line('M68 51l155 73q31 15 126 15','stroke-width="2"'),text(97,58,'E ∼ hᵖ')+text(259,130,'Округлення')+text(299,165,'Дрібніша сітка')],
 prng:chain(['Стан sₙ','Крок','Стан sₙ₊₁','Вихід']),
 'sphere-ray':[circle(213,94,63)+line('M52 94h310','stroke-dasharray="4 5"'),line('M76 94h245','stroke-width="2"')+points([[76,94],[150,94],[276,94]]),text(69,120,'o')+text(145,121,'t₁')+text(270,121,'t₂')+text(205,81,'s')],
 crt:[line('M105 95h85M191 95l85-53m-85 53h85m-85 0 85 53')+circle(105,95,22)+circle(280,42,16)+circle(280,95,16)+circle(280,148,16),circle(190,95,8),text(97,100,'23')+text(271,46,'2')+text(271,99,'3')+text(271,152,'2')+text(309,46,'mod 3')+text(309,99,'mod 5')+text(309,152,'mod 7')],
 residues:[circle(215,99,65)+points(Array.from({length:11},(_,i)=>[215+65*Math.sin(i/11*Math.PI*2),99-65*Math.cos(i/11*Math.PI*2)])),[1,3,4,5,9].map(i=>circle(215+65*Math.sin(i/11*Math.PI*2),99-65*Math.cos(i/11*Math.PI*2),8)).join(''),Array.from({length:11},(_,i)=>text(210+85*Math.sin(i/11*Math.PI*2),103-85*Math.cos(i/11*Math.PI*2),i)).join('')],
 board:[mesh(137,22,8,8,144,144)+Array.from({length:64},(_,i)=>(Math.floor(i/8)+i%8)%2===0?'<rect x="'+(137+(i%8)*18)+'" y="'+(22+Math.floor(i/8)*18)+'" width="18" height="18" fill="currentColor" opacity=".3"/>':'').join(''),line('M138 23l16 16m0-16-16 16M264 149l16 16m0-16-16 16','stroke-width="3"'),text(298,48,'8 × 8')+text(298,69,'Δ = 2')],
 convolution:[mesh(134,28,6,6,132,132),line('M145 148 255 38','stroke-width="2"')+points(Array.from({length:6},(_,i)=>[145+22*i,149-22*i])),text(280,47,'k + j = 5')+text(232,178,'k')+text(112,49,'j')],
 inversion:[axes+circle(185,99,58),line('M185 99 314 62')+points([[185,99],[218,89.5],[282,71.2]]),text(174,117,'O')+text(216,111,'P')+text(281,60,'P′')+text(126,54,'R')],
 convex:[line('M61 150h307M77 157V32')+line('M89 53Q208 228 335 42'),line('M114 83l192-7M216 80v61','stroke-dasharray="4 4"')+points([[216,79],[216,138]]),text(228,74,'Хорда')+text(227,147,'f(x̄)')],
 complex:[axes+circle(185,99,68),line('M185 99h68m-68 0 48-48m20 48a68 68 0 0 0-20-48','stroke-width="2"')+points([[253,99],[233,51]]),text(260,114,'z')+text(237,45,'eⁱᶿz')+text(211,92,'θ')],
 variation:[line('M73 115Q211 67 348 115'),line('M73 115Q210 2 348 115M73 115Q213 136 348 115','stroke-dasharray="4 4"')+points([[73,115],[348,115]]),text(60,137,'A')+text(351,137,'B')+text(202,83,'q')+text(193,50,'q + εη')],
 axes:[axes+line('M116 145 259 43'),circle(114,99,13)+circle(256,99,13),text(105,104,'m')+text(248,104,'m')+text(352,93,'x')+text(190,30,'y')+text(256,40,'z')],
 rotate:[axes+circle(185,99,59,'stroke-dasharray="4 5"'),line('M185 99 232 64m0 0 29 31m-34-26 5-5 7 4')+dot(232,64),text(238,57,'r')+text(261,105,'ξ')+text(229,133,'Ω')],
 pendulum:[line('M90 37h196M185 37v132','stroke-dasharray="4 4"'),line('M185 37 252 132m-67-48q19 0 28-8')+circle(252,132,12)+dot(185,37),text(202,101,'θ')+text(237,85,'ℓ')],
 mirror:[line('M56 96h312','stroke-width="2"')+line('M213 28v139','stroke-dasharray="4 4"'),circle(213,54,8)+circle(213,138,8,'stroke-dasharray="3 3"')+line('M213 54 284 96l-71 42','stroke-dasharray="3 4"'),text(225,56,'q')+text(225,143,'−q')+text(309,87,'φ = 0')],
 wave:[line('M51 96h319','stroke-dasharray="3 4"')+line('M51 96q23-69 46 0t46 0 46 0 46 0 46 0 46 0 46 0'),line('M51 96q23-24 46 0t46 0 46 0 46 0 46 0 46 0 46 0','stroke-dasharray="5 4"'),text(72,56,'E')+text(104,126,'B')+text(368,116,'k')],
 springs:[line('M56 56v65m306-65v65M56 90h17l4-8 8 16 8-16 8 16 8-16 8 16 8-8h24m35 0h15l4-8 8 16 8-16 8 16 8-16 8 16 8-8h20m35 0h11l4-8 8 16 8-16 8 16 8-8h5')+box(149,73,35,34)+box(271,73,35,34),line('M145 133h38m85 0h38m-7-5 7 5-7 5m-123-10 7 5-7 5'),text(161,94,'m')+text(282,94,'m')+text(214,75,'κ')],
 growth:[line('M64 150h296M75 156V31'),line('M75 147h25v-16h25v-17h52V92h80V60h87','stroke-width="2"'),text(89,44,'Місткість')+text(273,170,'Записи')+text(260,54,'8')],
 dag:[line('M81 96 184 49l120 47-120 47L81 96m103-47v94')+points([[81,96],[184,49],[184,143],[304,96]]),line('M81 96 184 49l120 47','stroke-width="3"'),text(64,115,'s')+text(188,45,'u')+text(311,95,'v')],
 tree:[line('M210 33 133 78m77-45 77 45M133 78l-43 60m43-60 42 60m112-60-42 60m42-60 43 60')+points([[210,33],[133,78],[287,78],[90,138],[175,138],[245,138],[330,138]]),line('M207 146h125','stroke-width="3" stroke-dasharray="4 3"'),text(225,35,'[0,4)')+text(96,75,'[0,2)')+text(298,79,'[2,4)')],
 dijkstra:[line('M74 115 210 50l129 65H74')+points([[74,115],[210,50],[339,115]]),line('M74 115 210 50l129 65','stroke-width="3"'),text(62,137,'s')+text(206,37,'b')+text(346,137,'a')+text(125,70,'2')+text(280,70,'1')+text(210,138,'5')],
 scc:[circle(112,96,50)+circle(313,96,50)+line('M163 96h100m-10-6 10 6-10 6'),line('M82 112 112 65l30 47zM283 112l30-47 30 47z'),text(103,139,'C₁')+text(305,139,'C₂')],
 flow:[line('M65 100 173 48l80 52 101 0M65 100l108 46 80-46m-80-52v98')+points([[65,100],[173,48],[173,146],[253,100],[354,100]]),line('M211 27c-44 75 51 72 4 143','stroke-width="2" stroke-dasharray="4 4"'),text(48,97,'s')+text(365,98,'t')+text(228,43,'Розріз')],
 butterfly:[line('M104 56h210M104 140h210M104 56l210 84M104 140l210-84')+points([[104,56],[104,140],[314,56],[314,140]]),circle(210,98,11,'stroke-dasharray="3 3"'),text(75,56,'Eₖ')+text(75,140,'Oₖ')+text(325,56,'Xₖ')+text(325,140,'Xₖ₊ₙ⁄₂')],
 automaton:[Array.from({length:5},(_,i)=>box(93+47*i,56,47,34)).join(''),line('M141 111h94m-140 22h140m-47 22h94','stroke-width="2"'),['а','б','а','б','а'].map((t,i)=>text(112+47*i,77,t)).join('')+text(107,111,'ба')+text(61,138,'аба')+text(292,154,'ба')],
 bits:[Array.from({length:8},(_,i)=>box(54+i*39,76,39,38)).join(''),box(54,76,39,38)+line('M73 56v19'),[1,1,1,1,1,0,1,1].map((n,i)=>text(68+i*39,101,n)).join('')+text(53,49,'−128')+text(341,49,'1')],
 float:[line('M49 107h328')+Array.from({length:14},(_,i)=>line('M'+(60+i*10)+' 99v16')).join('')+Array.from({length:8},(_,i)=>line('M'+(200+i*22)+' 96v22')).join(''),line('M70 73h50m81 0h110','stroke-dasharray="4 4"'),text(61,137,'Крок Δ')+text(219,137,'Крок 2Δ')+text(188,91,'2ᵏ')],
 memory:[box(70,33,101,114)+box(263,38,96,40)+box(269,110,93,32)+line('M70 70h101m-101 39h101'),line('M143 89h56l67-33m-123 70h126'),text(90,24,'Стек')+text(276,27,'Купа')+text(83,58,'Кадр 3')+text(83,97,'Кадр 2')+text(83,136,'Кадр 1')],
 ast:[line('M210 38 133 87m77-49 77 49m0 0-43 53m43-53 43 53')+points([[210,38],[133,87],[287,87],[244,140],[330,140]]),circle(287,87,11),text(216,29,'+')+text(112,88,'2')+text(303,84,'×')+text(228,158,'3')+text(340,158,'4')],
 pipeline:chain(['Токени','AST','Байткод','VM']),
 compose:chain(['Вхід x','g(x)','f(g(x))']),
 triangle:[mesh(100,42,12,8,216,108)+line('M113 133 230 45l68 95z','stroke-width="2"'),circle(209,95,6)+line('M209 95l-96 38m96-38 21-50m-21 50 89 45','stroke-dasharray="4 4"'),text(96,144,'A')+text(224,35,'B')+text(305,152,'C')+text(217,98,'P')]
};
export function figure(entry,index=1,group='catalog') {
  if(!entry||!drawings[entry[0]])return '';
  const [id,title]=entry,[base,layer,labels]=drawings[id],caption=translateText(title,group);
  return '<figure class="science-figure"><div class="fig-stage" tabindex="0" aria-label="'+escape(caption)+'"><svg viewBox="0 0 420 185" role="img" aria-label="'+escape(caption)+'"><g class="fig-world" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><g opacity=".61">'+base+'</g><g class="fig-layer">'+layer+'</g><g class="fig-labels" stroke="none" fill="currentColor">'+labels+'</g></g></svg></div><div class="fig-controls">'+
  iconButton('minus','Віддалити ілюстрацію','figure-minus')+iconButton('plus','Наблизити ілюстрацію','figure-plus')+iconButton('reset','Повернути початковий вид','figure-reset')+
  '<label><input type="checkbox" data-figure-layer="layer" checked> Побудова</label><label><input type="checkbox" data-figure-layer="labels" checked> Підписи</label></div><figcaption><b>Рис. '+index+'.</b> '+escape(caption)+'</figcaption></figure>';
}
export function bindFigures(root){
  $$('.science-figure',root).forEach(fig=>{
    const stage=$('.fig-stage',fig), svg=$('svg',stage),world=$('.fig-world',stage);
    let x=0,y=0,z=1,grab;
    const paint=()=>world.setAttribute('transform','translate('+(210+x)+' '+(92+y)+') scale('+z+') translate(-210 -92)');
    fig.addEventListener('click',event=>{
      const id=event.target.closest('button')?.dataset.action;
      if(id==='figure-plus')z=Math.min(z*1.25,4);
      if(id==='figure-minus')z=Math.max(z*.8,.65);
      if(id==='figure-reset'){x=0;y=0;z=1;}
      if(id)paint();
    });
    fig.addEventListener('change',event=>{
      const id=event.target.dataset.figureLayer;
      if(id) $('.fig-'+id,fig).style.visibility=event.target.checked?'visible':'hidden';
    });
    const local=event=>{
      const point = svg.createSVGPoint();point.x=event.clientX;point.y=event.clientY;
      return point.matrixTransform(svg.getScreenCTM().inverse());
    };
    stage.onpointerdown=event=>{if(event.button!==0 || (event.pointerType==='touch'&&z===1))return;grab=local(event);stage.setPointerCapture(event.pointerId);};
    stage.onpointermove=event=>{if(!grab)return;const p=local(event);x+=p.x-grab.x;y+=p.y-grab.y;grab=p;paint();};
    stage.onlostpointercapture=()=>grab=null;
    stage.onkeydown=event=>{
      const delta={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]}[event.key];
      if(!delta)return;event.preventDefault();x+=delta[0];y+=delta[1];paint();
    };
  });
}
