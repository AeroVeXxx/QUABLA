import {articles,byId,byDiscipline,disciplines,levels,linksFrom,relations,pathBetween,studyPaths} from './data.js';
import {getState,update} from './state.js';
import {$,escape,icon,iconButton,equation,math,articleLink,copy} from './ui.js';
import {all,colors,visibleNodes,inLevel,visibleEdges,edgeStyle,descendants,detailNames,detailAt,zoomFor,graphBounds,overviewBounds,layoutVersion,disciplineNodes} from './graph-layout.js';
import {mapCards} from './map-visuals.js';
import {defaultTopic,preferredTopic,topicConnections} from './topic-network.js';
import {mountMapDiscovery} from './map-discovery.js';
import {changeDiscipline,changeOlympiad,changeSection,emptyMapScope,includeMapNode,matchesMapNode} from './map-scope.js';
import {mountTopicRelations} from './topic-relations-view.js';
import {createTopicMotion,drawTopicPlane,layoutTopicPlane,mapTopics,matchesTopic,projectTopicPlane,topicPulseDuration} from './map-topic-plane.js';
import {mountTopicPeek} from './map-topic-peek.js';
import {mountTopicLabels} from './map-topic-labels.js';
import {readingControls} from './reading-status.js';
import {mountProgressNodes,mountProgressPanel} from './topic-progress.js';
import {getInterfaceLanguage,translateText} from './interface-language.js';
const e=escape;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const relationOptions=Object.entries(relations).map(([id,r])=>'<option value="'+id+'">'+r.label+'</option>').join('');
const articleOptions=articles.map(a=>'<option value="'+a.id+'">'+e(a.title)+'</option>').join('');
const plurals=new Intl.PluralRules('uk'),topicNouns={one:'тема',few:'теми',many:'тем'};
const bridgeNouns={one:'зв’язок',few:'зв’язки',many:'зв’язків'};
const describeCount=(count,words)=>count+' '+(words[plurals.select(count)]||words.many);
const olympiadLabels={math:'Олімпіадна математика',physics:'Олімпіадна фізика'};
const disciplineLegend='<div class="map-legend" role="group" aria-label="Науки та зв’язки на карті">'+
  '<div class="map-legend-disciplines">'+disciplines.map(({id,title})=>
    '<button type="button" class="btn small map-discipline-filter" data-map-scope="'+id+'" data-d="'+id+'" aria-pressed="false">'+
    '<i class="map-discipline-key" aria-hidden="true"></i><span>'+e(title)+'</span></button>').join('')+'</div>'+
  '<button type="button" class="btn small map-legend-all" data-map-scope="" aria-pressed="true" aria-label="Усі науки й розділи" title="Скинути фільтри карти">Усі</button>'+
  '<div class="map-legend-olympiads" role="group" aria-label="Олімпіади"><span class="map-olympiad-caption" aria-hidden="true">Олімпіади</span>'+
  Object.entries(olympiadLabels).map(([id,label])=>
    '<button type="button" class="btn small map-olympiad-toggle" data-map-olympiad="'+id+'" aria-pressed="false" aria-label="'+label+'" title="'+label+'">'+
    icon('trophy')+'<span>'+e(byDiscipline[id].title)+'</span></button>').join('')+'</div>'+
  '<button type="button" class="btn small map-bridge-toggle" data-action="map-bridge-toggle" aria-controls="map-graph" aria-expanded="false" hidden>'+
  icon('link')+'<span class="map-bridge-label"><span>Усі зв’язки</span><span>Згорнути</span></span><span class="map-bridge-count"></span>'+icon('chevron')+'</button></div>';
export function renderMap(root,parameters,openFind){
  root.innerHTML='<section class="map-page" aria-label="Інтерактивна карта знань">'+
  '<header class="map-header"><div class="map-heading"><h1>Карта знань</h1><p id="lod-label" class="sr-only"></p><div class="map-summary"><output class="map-metrics" aria-label="Теми у вибраних розділах або дисциплінах"></output><button type="button" class="map-bridge-sources" title="Звідки взялися зв’язки" aria-haspopup="dialog" hidden></button></div></div>'+
  '<div class="map-search-tools"><button type="button" class="map-search-trigger" aria-expanded="false" aria-controls="map-filter-panel">'+icon('search')+'<span>Знайти тему або статтю</span></button>'+
  '<button type="button" class="btn small map-filter-toggle" aria-expanded="false" aria-controls="map-filter-panel">'+icon('filter')+'<span>Фільтри</span></button></div><div class="map-header-actions">'+
  '<a class="btn small map-tree-link" href="#/map?view=tree" aria-label="Дерево тем" title="Дерево тем">'+icon('tree')+'<span>Дерево тем</span></a>'+
  '<details class="map-options"><summary aria-label="Інструменти карти" title="Інструменти карти">'+icon('settings')+'<span>Інструменти</span></summary><div class="map-filters">'+
  '<select id="relation-filter" aria-label="Тип зв’язку"><option value="">Зв’язки вузла</option><option value="all">Усі зв’язки</option>'+relationOptions+'</select>'+
  '<button type="button" class="btn small" data-map="tree" aria-controls="map-tree" aria-expanded="false">'+icon('panel')+'Гілки</button>'+
  '<button type="button" class="btn small" data-map="path">'+icon('route')+'Маршрут</button>'+iconButton('search','Знайти вузол','map-find')+iconButton('info','Типи зв’язків і керування','map-legend')+'</div></details></div>'+disciplineLegend+'</header>'+
  '<div class="map-workspace"><div class="map-atmosphere" aria-hidden="true"><div class="map-daylight"><div class="map-sky-glow"></div></div></div><aside id="map-filter-panel" class="map-canvas-tools" aria-labelledby="map-filter-title" hidden>'+
  '<header class="map-tools-header"><h2 id="map-filter-title">Пошук і фільтри</h2>'+iconButton('close','Згорнути фільтри','close-map-filters')+'</header>'+
  '<div class="map-discovery-body"></div></aside><div class="map-stage">'+
  '<canvas id="map-graph" class="main-graph" tabindex="0" aria-label="Полотно карти. Стрілки пересувають камеру, плюс і мінус масштабують. Enter відкриває найближчий вузол."></canvas>'+
  '<div class="map-detail-layer" aria-hidden="true"></div><div class="map-progress-layer"></div>'+
  '<div id="map-related-labels" class="map-related-labels" role="group" aria-label="Пов’язані теми карти"></div>'+
  '<div class="map-peek-layer"><template><div class="map-topic-peek"><div class="map-peek-shape"><div class="map-peek-content" inert><strong class="map-peek-title"></strong>'+
  '<button class="map-peek-more" type="button" data-action="more-connections" aria-controls="map-related-labels" aria-expanded="false" hidden><span></span>'+icon('chevron')+'</button></div></div>'+
  '<span class="map-peek-olympiad" aria-hidden="true" hidden>'+icon('trophy')+'</span></div></template></div>'+
  '<aside id="map-tree" class="map-tree" aria-label="Дерево знань" hidden><div class="map-tree-head"><h2>Дерево знань</h2>'+iconButton('close','Закрити дерево','map-tree-close')+'</div><div class="map-tree-body"></div></aside>'+
  '<div class="map-bottom"><div class="map-tools">'+iconButton('minus','Зменшити масштаб','map-out')+'<output id="scale-label" aria-label="Масштаб"></output>'+iconButton('plus','Збільшити масштаб','map-in')+iconButton('reset','Умістити теми на екрані','map-reset')+'</div>'+
  '<p class="map-gesture"><span class="map-gesture-mouse">Наведіть на точку, щоб побачити зв’язки</span><span class="map-gesture-touch">Торкніться точки, щоб побачити зв’язки</span></p>'+
  '<button type="button" class="btn small map-topic-back" data-map="topic-back" hidden>'+icon('map')+'До карти тем</button>'+
  '<div class="map-bottom-meta"><details class="map-label-overflow" hidden><summary><span></span>'+icon('chevron')+'</summary>'+
  '<div class="map-overflow-panel"><h2>Інші пов’язані теми</h2><div class="map-overflow-list"></div></div></details>'+
  '<canvas class="minimap" tabindex="0" role="button" aria-label="Мінікарта. Enter повертає до огляду"></canvas></div></div>'+
  '<p class="map-progress-empty" role="status" hidden>Немає початих незавершених тем.</p>'+
  '<aside class="map-panel" aria-label="Вміст вибраного вузла" hidden></aside><aside id="map-spatial-progress" class="topic-remaining" hidden></aside><div class="map-tooltip" aria-hidden="true" hidden><strong></strong><small></small></div></div></div>'+
  '<dialog class="topic-relations-dialog" aria-labelledby="topic-relations-title"></dialog></section>';
  const scene=$('.map-page',root), canvas=$('#map-graph',scene), ctx=canvas.getContext('2d'), mini=$('.minimap',scene), mctx=mini.getContext('2d'), panel=$('.map-panel',scene);
  const atmosphere=$('.map-atmosphere',scene),skyGlow=$('.map-sky-glow',atmosphere);
  const isLightTheme=()=>document.documentElement.dataset.theme==='light';
  const stage=$('.map-stage',scene), tools=$('.map-canvas-tools',scene), bottomBar=$('.map-bottom',scene), cards=mapCards($('.map-detail-layer',scene));
  const progressLayer=$('.map-progress-layer',scene), progressNodes=mountProgressNodes(progressLayer);
  const topicBack=$('.map-topic-back',scene), empty=$('.map-progress-empty',scene);
  const topicRelations=mountTopicRelations($('.topic-relations-dialog',scene),topicConnections);
  const topicPanel=$('#map-spatial-progress',scene);
  const spatialProgress=mountProgressPanel(topicPanel,scene,clearTopicState);
  const tooltip=$('.map-tooltip',scene), tooltipTitle=$('strong',tooltip), tooltipDetail=$('small',tooltip);
  const peekLayer=$('.map-peek-layer',scene);
  const relatedLayer=$('.map-related-labels',scene);
  const mapMetrics=$('.map-metrics',scene);
  const bridgeSources=$('.map-bridge-sources',scene);
  const scopeButtons=scene.querySelectorAll('.map-legend [data-map-scope]');
  const olympiadButtons=scene.querySelectorAll('[data-map-olympiad]');
  const bridgeToggle=$('.map-bridge-toggle',scene),bridgeCount=$('.map-bridge-count',bridgeToggle);
  const overflow=$('.map-label-overflow',scene);
  const tree=$('#map-tree',scene), treeBody=$('.map-tree-body',tree), treeToggle=$('[data-map=tree]',scene);
  const typeFilter=$('#relation-filter',scene), lodLabel=$('#lod-label',scene), scaleLabel=$('#scale-label',scene);
  const mapOptions=$('.map-options',scene);
  const filterToggle=$('.map-filter-toggle',scene), searchTrigger=$('.map-search-trigger',scene), narrow=matchMedia('(max-width: 760px)');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const animateTopics=createTopicMotion();
  const controller=new AbortController();
  const on=(el,event,fn,options={})=>el.addEventListener(event,fn,{...options,signal:controller.signal});
  const intro=$('.site-intro:not([hidden],[data-leaving])');
  let waitingForIntro=Boolean(intro);
  if(intro)on(intro,'quabla:reveal',()=>{waitingForIntro=false;request();},{once:true});
  const topicPeek=mountTopicPeek(peekLayer,controller.signal);
  const topicLabels=mountTopicLabels(relatedLayer,overflow);
  let w=1,h=1, ratio=1, frame=0, chosen=null, over=null, hits=[], trail=[], transform=null, transition=null;
  let moved=false, velocity={x:0,y:0}, inertia=false, lastMove=0, closeReturn, contextNode,pressedNode;
  const routeFocus=all.get(parameters.get('focus'));
  let topicMode=(!routeFocus||routeFocus.depth===3)&&!['from','to','path'].some(key=>parameters.has(key));
  const previousCamera=getState().camera;
  const savedCamera=!topicMode&&history.state?.fractalMapVisited===layoutVersion&&previousCamera?.layout===layoutVersion&&
    previousCamera.mode==='detail'?previousCamera:null;
  let camera={...(savedCamera||{x:0,y:0,z:.63})},color,colorTheme,lastLabel='',lastScale=-1,saveTimer;
  let lastMetrics='',lastBridgeLabel='',emptyMessage='',shownBridges=[];
  let previousSize=false,didPan=false,branch=null,minimapDirty=true,trailIds=new Set(),activeStudy=null;
  let topicFocus=defaultTopic, scope=emptyMapScope, displayedScope,inProgress=false, topicCamera;
  let connectionFocus=null,expandedConnections=false,hoverTimer=0,pendingHover=null;
  let hoverOrigin=null,connectionOrigin=null,selectionPulse=null;
  let showAllBridges=false;
  let topicOverview=true,topicLayout,layoutWidth,layoutHeight,overviewScale=1,filterReturn=filterToggle;
  const miniBase=document.createElement('canvas');
  const labelCache=new Map();
  const labelFace=getComputedStyle(document.documentElement).getPropertyValue('--sans').trim();
  const makeSegmenter=()=>typeof Intl.Segmenter==='function'?new Intl.Segmenter(getInterfaceLanguage(),{granularity:'word'}):null;
  let segmenter=makeSegmenter();
  let fontVersion=0;
  const activePointers=new Map();
  const cameraState=()=>({...camera,layout:layoutVersion,mode:topicMode?'topics':'detail'});
  function storeCamera(){clearTimeout(saveTimer);const state=cameraState();saveTimer=setTimeout(()=>update(s=>s.camera=state),220);}
  function setTrail(ids){trail=ids;trailIds=new Set(ids);}
  function request(){if(!frame)frame=requestAnimationFrame(draw);}
  function driftAtmosphere(point){
    if(!point||!isLightTheme()||reduced.matches||point.x<0||point.x>=w||point.y<0||point.y>=h){
      if(!atmosphere.hasAttribute('data-glowing'))return;
      atmosphere.style.removeProperty('--sky-drift-x');
      atmosphere.style.removeProperty('--sky-drift-y');
      atmosphere.removeAttribute('data-glowing');
      return;
    }
    const x=Math.round(clamp(2*point.x/w-1,-1,1)*24);
    const y=Math.round(clamp(2*point.y/h-1,-1,1)*17);
    atmosphere.style.setProperty('--sky-drift-x',x+'px');
    atmosphere.style.setProperty('--sky-drift-y',y+'px');
    const entering=!atmosphere.hasAttribute('data-glowing');
    if(entering)skyGlow.style.transitionProperty='opacity';
    skyGlow.style.translate=Math.round(point.x)+'px '+Math.round(point.y)+'px';
    if(entering){
      // Set the starting position before enabling motion and fading in.
      skyGlow.getBoundingClientRect();
      skyGlow.style.removeProperty('transition-property');
      atmosphere.setAttribute('data-glowing','');
    }
  }
  const topicInsets=()=>[22,bottomBar.offsetHeight+27];
  function framingInsets(avoidFilters=true){
    const [top,bottom]=topicInsets();
    if(!avoidFilters||tools.hidden)return {top,bottom,right:0};
    if(narrow.matches)return {top:Math.max(top,Math.min(tools.offsetTop+tools.offsetHeight+10,h-bottom-100)),bottom,right:0};
    return {top,bottom,right:w-tools.offsetLeft+10};
  }
  function fit(useScope=true){
    if(topicMode){
      const {top,bottom,right}=framingInsets(useScope);
      const scoped=useScope&&(scope.disciplines.size||scope.sections.size||inProgress);
      const points=mapTopics.filter(n=>!scoped||matchesTopic(n,scope,inProgress)).map(n=>topicLayout.points.get(n));
      if(!points.length)return {x:right/2,y:(bottom-top)/2,z:1};
      const xs=points.map(point=>point.x),ys=points.map(point=>point.y);
      const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
      const margin=narrow.matches?24:58;
      const z=clamp(Math.min((w-right-margin)/Math.max(80,maxX-minX),(h-top-bottom-margin)/Math.max(80,maxY-minY)),.22,scoped?2.25:1.25);
      return {x:(minX+maxX)/2+right/(2*z),y:(minY+maxY)/2+(bottom-top)/(2*z),z};
    }
    const [x0,y0,x1,y1]=overviewBounds;
    const z=clamp(Math.min((w-72)/(x1-x0),(h-252)/(y1-y0)),.10,.72);
    return {x:(x0+x1)/2,y:(y0+y1)/2-30/z,z};
  }
  function prepareTopicLayout(){
    const [top,bottom]=topicInsets();
    const width=Math.max(66,w-24),height=Math.max(1,h-top-bottom);
    if(width!==layoutWidth||height!==layoutHeight){
      layoutWidth=width;layoutHeight=height;
      topicLayout=layoutTopicPlane(width,height);
      minimapDirty=true;
    }
    if(topicMode)overviewScale=fit(false).z;
    if(topicMode&&topicOverview){
      if(transition)transition.to=fit();else camera=fit();
    }
  }
  function resize(){
    w=stage.clientWidth;h=stage.clientHeight;
    ratio=Math.min(window.devicePixelRatio||1,3);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    mini.width=Math.round(mini.clientWidth*ratio);mini.height=Math.round(mini.clientHeight*ratio);
    if(!previousSize && !savedCamera && !topicMode)camera=fit();
    prepareTopicLayout();
    previousSize=true;minimapDirty=true;request();
  }
  function readColors(){
    colorTheme=document.documentElement.dataset.theme;
    const css=getComputedStyle(document.documentElement);
    color=Object.fromEntries(Object.entries({...colors,ink:'--ink',quiet:'--quiet',line:'--line',brand:'--brand',alt:'--alt',active:'--active',olympiad:'--olympiad'}).map(([k,v])=>[k,css.getPropertyValue(v).trim()]));
    color.fields=Object.fromEntries(Object.keys(colors).map(id=>[id,css.getPropertyValue('--'+id+'-field').trim()]));
    minimapDirty=true;
  }
  const screen=(x,y)=>[(x-camera.x)*camera.z+w/2,(y-camera.y)*camera.z+h/2];
  function world(x,y){return [(x-w/2)/camera.z+camera.x,(y-h/2)/camera.z+camera.y];}
  const filterNode=n=>matchesMapNode(n,scope);
  const discovery=$('.map-discovery-body',tools);
  const finder=mountMapDiscovery(discovery,discovery,id=>locateTopic(all.get(id)),started=>{
    if(inProgress===started)return;
    if(started)switchToTopics();
    inProgress=started;minimapDirty=true;request();
  },id=>applyMapScope(changeSection(scope,id)));
  function showFilters(open,remember=false){
    if(tools.hidden===!open)return;
    if(!open&&tools.contains(document.activeElement))filterReturn.focus({preventScroll:true});
    tools.hidden=!open;
    filterToggle.setAttribute('aria-expanded',String(open));
    searchTrigger.setAttribute('aria-expanded',String(open));
    if(remember){
      // The panel sits above a fixed canvas, so toggling it never reframes the camera.
      transition=null;inertia=false;topicOverview=false;
      clearHover();
      update(state=>state.prefs.mapFilters=open?'open':'closed');
      storeCamera();
    }
    request();
  }
  on(filterToggle,'click',()=>{
    filterReturn=filterToggle;
    showFilters(tools.hidden,true);
  });
  on(searchTrigger,'click',()=>{
    filterReturn=searchTrigger;
    showFilters(true,true);
    $('#map-find-query',tools).focus({preventScroll:true});
  });
  on($('[data-action=close-map-filters]',tools),'click',()=>showFilters(false,true));
  function switchToTopics(){
    if(topicMode)return;
    topicMode=true;
    transition=null;inertia=false;
    if(!topicCamera)topicOverview=true;
    overviewScale=fit(false).z;
    camera=topicCamera||fit();
    setTrail([]);branch=null;activeStudy=null;minimapDirty=true;
    spatialProgress.close();closePanel();
  }
  function switchToDetails(){
    if(!topicMode)return;
    topicCamera={...camera};
    topicMode=false;minimapDirty=true;
    clearTopic();
  }
  function clearTopicState(){
    chosen=null;connectionFocus=null;connectionOrigin=null;expandedConnections=false;selectionPulse=null;request();
  }
  function clearTopic(){
    if(!spatialProgress.close())clearTopicState();
  }
  function selectTopic(topic,{trigger=canvas,allArticles=true,focus=false,anchor}={}){
    if(!topic)return;
    showFilters(false);
    panel.hidden=true;closeReturn=null;
    if(chosen!==topic){
      connectionFocus=null;connectionOrigin=null;expandedConnections=false;selectionPulse=null;
    }
    chosen=topic;topicFocus=topic;
    if(!anchor){
      const point=topicMode?topicLayout.points.get(topic):topic;
      const [x,y]=screen(point.x,point.y);
      anchor={x,y};
    }
    spatialProgress.open(topic,trigger,{allArticles,focus,anchor});
    revealInTree(topic);request();
  }
  function showTopicConnections(topic,origin=null,focus=false){
    transition=null;inertia=false;
    const nextOrigin=origin??(topic===over?hoverOrigin:null);
    clearHover();
    selectTopic(topic,{focus});
    connectionOrigin=nextOrigin;
    connectionFocus=topic;
    if(!reduced.matches)selectionPulse={node:topic,start:performance.now()};
  }
  function locateTopic(topic){
    if(!topic)return;
    switchToTopics();
    if(!filterNode(topic)){scope=includeMapNode(scope,topic);minimapDirty=true;}
    if(inProgress&&!matchesTopic(topic,scope,true))finder.clearProgress();
    connectionFocus=null;expandedConnections=false;
    selectTopic(topic,{anchor:{x:w/2,y:h/2}});
    const {x,y}=topicLayout.points.get(topic),z=Math.max(camera.z,overviewScale*1.15);
    const {top,bottom,right}=framingInsets();
    moveTo({x:x+right/(2*z),y:y-(top-bottom)/(2*z),z});
    canvas.focus({preventScroll:true});
  }
  function reset(){
    scope=emptyMapScope;typeFilter.value='';
    switchToTopics();closePanel();clearTopic();
    transition=null;inertia=false;clearHover();minimapDirty=true;
    topicFocus=defaultTopic;finder.update(topicFocus,scope,true);
    topicOverview=true;camera=fit();storeCamera();request();
    history.replaceState(history.state,'','#/map');
  }
  function centerTopicView(){
    if(!topicMode){reset();return;}
    clearHover();
    moveTo(fit());
    topicOverview=true;
  }
  function applyMapScope(next){
    if(next===scope)return;
    scope=next;minimapDirty=true;
    transition=null;inertia=false;topicOverview=false;
    clearHover();
    if(chosen&&!filterNode(chosen)){clearTopic();panel.hidden=true;}
    if(trail.some(id=>!filterNode(all.get(id)))){setTrail([]);activeStudy=null;}
    if(!filterNode(topicFocus))topicFocus=mapTopics.find(filterNode)||defaultTopic;
    finder.update(topicFocus,scope,false);
    request();
  }
  function moveTo(target,duration=520){
    if(topicMode)topicOverview=false;
    inertia=false;
    if(reduced.matches){camera=target;transition=null;storeCamera();request();return;}
    transition={from:{...camera},to:target,start:performance.now(),duration};request();
  }
  function jump(id,zoom,options={}){
    const n=all.get(id);if(!n)return;
    if(n.depth===3&&!options.showArticles){
      locateTopic(n);
      return;
    }
    spatialProgress.close();switchToDetails();
    if(n.article)topicFocus=n.parent;
    else if(n.depth===3)topicFocus=n;
    else topicFocus=n.depth===2?(n.children[0]||preferredTopic(n.d)):preferredTopic(n.d);
    if(!filterNode(n)){scope=includeMapNode(scope,n);minimapDirty=true;}
    if(options.showPanel===false)panel.hidden=true;
    else showPanel(n);
    chosen=n;
    branch=n.article?n.parent:n;
    const children=descendants(n);
    const targets=n.article||!children.length?[n]:children;
    const target=targets.length>2?targets[0]:targets.reduce((p,item)=>({x:p.x+item.x/targets.length,y:p.y+item.y/targets.length}),{x:0,y:0});
    const z=zoom??zoomFor[n.article?4:children.length?n.depth:n.depth-1];
    const right=!panel.hidden&&w>780?Math.min(175,w*.14):0;
    const left=!tree.hidden&&w>900?125:0;
    const vertical=!panel.hidden&&w<590?(h-panel.offsetTop)/2:0;
    revealInTree(n);
    moveTo({x:target.x+(right-left)/z,y:target.y+vertical/z,z});
  }
  const zoomLimit=z=>topicMode?clamp(z,overviewScale*.42,overviewScale*5):clamp(z,.10,7);
  function zoomStep(factor){
    const target=transition?.to??camera;
    clearHover();
    moveTo({...target,z:zoomLimit(target.z*factor)},260);
  }
  function zoomIn(){zoomStep(topicMode?1.25:1.45);}
  function zoomOut(){zoomStep(topicMode?1/1.25:.72);}
  function openTopicProgress(topic,trigger,allArticles=false){
    if(!topic)return;
    clearHover();
    selectTopic(topic,{allArticles,trigger,focus:true});
  }
  function zoom(factor,x=w/2,y=h/2){
    if(topicMode)topicOverview=false;
    clearHover();
    const [a,b]=world(x,y);
    transition=null;inertia=false;
    camera.z=zoomLimit(camera.z*factor);
    camera.x=a-(x-w/2)/camera.z;camera.y=b-(y-h/2)/camera.z;
    storeCamera();request();
  }
  function draw(time){
    frame=0;
    if(!color||colorTheme!==document.documentElement.dataset.theme)readColors();
    if(transition){
      const t=clamp((time-transition.start)/transition.duration,0,1), ease=1-(1-t)**3;
      for(const k of ['x','y','z'])camera[k]=transition.from[k]+(transition.to[k]-transition.from[k])*ease;
      if(t<1)request();else {transition=null;storeCamera();}
    }
    if(inertia){
      velocity.x*=.93;velocity.y*=.93;
      camera.x-=velocity.x/camera.z;camera.y-=velocity.y/camera.z;
      if(Math.hypot(velocity.x,velocity.y)<.15){inertia=false;storeCamera();}else request();
    }
    const lod=detailAt(camera.z);
    const routeOverview=trail.length>0&&lod<3;
    const label=routeOverview?'Маршрут · '+trail.length+' матеріалів':topicMode?'Між дисциплінами':lod===0?detailNames[1]:detailNames[lod];
    if(label!==lastLabel){lodLabel.textContent=label;lastLabel=label;}
    const scale=Math.round(camera.z/(topicMode?overviewScale:1)*100)+'%';
    if(scale!==lastScale){scaleLabel.value=scale;lastScale=scale;}
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
    topicBack.hidden=topicMode;
    scene.toggleAttribute('data-topics',topicMode);
    finder.update(topicFocus,scope,false);
    if(displayedScope!==scope){
      displayedScope=scope;
      showAllBridges=false;
      for(const button of scopeButtons){
        const id=button.dataset.mapScope;
        const pressed=id?scope.disciplines.has(id)&&!scope.olympiads.has(id):!scope.disciplines.size&&!scope.sections.size;
        button.setAttribute('aria-pressed',String(pressed));
      }
      for(const button of olympiadButtons)button.setAttribute('aria-pressed',String(scope.olympiads.has(button.dataset.mapOlympiad)));
    }
    mapMetrics.hidden=!topicMode;
    if(topicMode){
      const candidate=connectionFocus||over;
      const focus=candidate&&matchesTopic(candidate,scope,inProgress)&&
        !((activePointers.size&&moved)||transition||inertia)?candidate:null;
      const expanded=focus===connectionFocus&&expandedConnections;
      const view=projectTopicPlane({screen,width:w,height:h,zoom:camera.z,scope,
        started:inProgress,type:typeFilter.value,over:focus,expanded,showAllBridges,layout:topicLayout});
      const extraBridges=view.bridgeTotal-view.primaryBridges.size;
      bridgeToggle.hidden=!extraBridges;
      scene.toggleAttribute('data-extra-bridges',!!extraBridges);
      if(extraBridges){
        const count='+'+extraBridges;
        if(bridgeCount.textContent!==count)bridgeCount.textContent=count;
        const expandedState=String(showAllBridges);
        const actionLabel=showAllBridges?'Згорнути додаткові зв’язки':
          'Показати всі зв’язки · ще '+extraBridges;
        if(bridgeToggle.getAttribute('aria-expanded')!==expandedState)bridgeToggle.setAttribute('aria-expanded',expandedState);
        if(lastBridgeLabel!==actionLabel){bridgeToggle.setAttribute('aria-label',actionLabel);lastBridgeLabel=actionLabel;}
      }
      const totals=describeCount(view.visible.size,topicNouns);
      if(lastMetrics!==totals){mapMetrics.value=totals;lastMetrics=totals;}
      if(shownBridges.length!==view.bridges.length){
        bridgeSources.hidden=!view.bridges.length;
        if(view.bridges.length)bridgeSources.textContent=describeCount(view.bridges.length,bridgeNouns);
      }
      shownBridges=view.bridges;
      hits=view.hits;
      const viewport={width:w,height:h,insets:topicInsets(),radius:view.radius,reduced:reduced.matches,fontVersion};
      const origin=focus===connectionFocus?connectionOrigin:hoverOrigin;
      if(!topicPanel.hidden){
        viewport.selection={x:topicPanel.offsetLeft,y:topicPanel.offsetTop,w:topicPanel.offsetWidth,h:topicPanel.offsetHeight};
      }
      const peek=topicPeek.draw(hits,focus,viewport,{remaining:view.remaining,expanded,origin});
      const labelled=topicLabels.draw(view.related,peek,viewport);
      if(selectionPulse&&time-selectionPulse.start>=topicPulseDuration)selectionPulse=null;
      const motion=animateTopics(focus,view,labelled,time,reduced.matches,selectionPulse,waitingForIntro);
      drawTopicPlane(ctx,{width:w,height:h,color,chosen,motion,view,previewed:peek?focus:null});
      scene.toggleAttribute('data-topic-focus',!!focus);
      empty.hidden=!view.empty;
      if(view.empty){
        const message=inProgress?'Немає початих незавершених тем.':
          scope.olympiads.size&&scope.olympiads.size===scope.disciplines.size?
            'Олімпіадних тем за цими фільтрами немає.':'За цими фільтрами тем немає.';
        if(message!==emptyMessage){empty.textContent=message;emptyMessage=message;}
      }
      cards.draw([],selected);
      progressNodes([],selected);
      drawMini();
      if(motion.running)request();
      return;
    }
    bridgeToggle.hidden=true;bridgeSources.hidden=true;shownBridges=[];
    scene.removeAttribute('data-extra-bridges');scene.removeAttribute('data-topic-focus');
    topicPeek.clear();topicLabels.clear();empty.hidden=true;
    const [a,b]=world(-175,-100),[c,d]=world(w+175,h+100);
    const view=[a,b,c,d],nodes=routeOverview?[]:visibleNodes(lod,view).filter(n=>filterNode(n)&&(lod>0||n.count));
    const markers=placeNodes(nodes,lod);
    if(!routeOverview&&branch)drawGroup(markers,lod);
    const batches=new Map(), relation=typeFilter.value;
    const displayed=lod===0?new Set(markers.map(({n})=>n)):null;
    function batch(key,opts,edge){
      if(!batches.has(key))batches.set(key,{opts,edges:[]});
      batches.get(key).edges.push(edge);
    }
    for(const edge of routeOverview?[]:visibleEdges(lod,view)){
      const {a,b,cross,types}=edge;
      const active=chosen===a||chosen===b||over===a||over===b;
      if(!active&&!relation)continue;
      if(!filterNode(a)||!filterNode(b)||(displayed&&(!displayed.has(a)||!displayed.has(b))))continue;
      const type=relation==='all'||!relation?edge.type:relation;
      if(relation&&relation!=='all'&&(type==='cross'?!cross:!types.has(type)))continue;
      const stroke=active?color[a.d]:cross?color.brand:color.quiet;
      batch(type+stroke+active,[stroke,edgeStyle(type),active?.8:cross?.34:.23,active?1.65:1],edge);
    }
    if(branch&&!relation){
      for(const {n} of markers)if(n.parent===branch)batch('branch',[color[branch.d],[],.52,1.3],{a:branch,b:n});
    }
    for(const {opts,edges} of batches.values())drawEdges(edges,...opts);
    if(trail.length>1){
      drawEdges(trail.slice(1).map((id,i)=>({a:all.get(trail[i]),b:all.get(id)})),color.brand,[],.82,2.4);
    }
    hits=[];
    if(routeOverview)drawTrailStops();
    else for(const marker of markers)drawNode(marker,lod);
    cards.draw(lod===4?markers:[],selected);
    progressNodes(lod===2?markers:[],selected);
    drawMini();
  }
  function drawEdges(edges,stroke,dashes,alpha,width){
    ctx.strokeStyle=stroke;ctx.globalAlpha=alpha;ctx.lineWidth=width;ctx.setLineDash(dashes);
    ctx.beginPath();
    for(const {a,b} of edges){
      const [x,y]=screen(a.x,a.y),[u,v]=screen(b.x,b.y);
      if(Math.max(x,u)<0||Math.min(x,u)>w||Math.max(y,v)<0||Math.min(y,v)>h)continue;
      ctx.moveTo(x,y);ctx.lineTo(u,v);
    }
    ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
  }
  function drawTrailStops(){
    ctx.textAlign='center';ctx.font='600 12px '+labelFace;
    trail.forEach((id,i)=>{
      const n=all.get(id),[x,y]=screen(n.x,n.y);
      if(x<-14||x>w+14||y<-14||y>h+14)return;
      const r=n===over?13:11;
      ctx.fillStyle=color.alt;ctx.strokeStyle=color[n.d];ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle=color.ink;ctx.fillText(String(i+1),x,y+4);
      hits.push({n,x:x-r,y:y-r,w:r*2,h:r*2});
    });
  }
  function truncate(text,max){
    if(ctx.measureText(text).width<=max)return text;
    let lo=0,hi=text.length;
    while(lo<hi){
      const mid=Math.ceil((lo+hi)/2);
      if(ctx.measureText(text.slice(0,mid)+'…').width<=max)lo=mid;else hi=mid-1;
    }
    return text.slice(0,lo).trimEnd()+'…';
  }
  function wrap(text,max,count){
    const lines=[];let current='';
    const tokens=segmenter?[...segmenter.segment(text)].map(({segment})=>segment):text.match(/\S+|\s+/g)??[];
    for(const segment of tokens){
      const next=current?current+segment:segment.trimStart();
      if(current.trim()&&ctx.measureText(next.trimEnd()).width>max){
        lines.push(current.trimEnd());current=segment.trimStart();
      }else current=next;
    }
    if(current.trim())lines.push(current.trimEnd());
    return lines.length>count?[...lines.slice(0,count-1),truncate(lines.slice(count-1).join(' '),max)]:lines.map(line=>truncate(line,max));
  }
  function nodeMetrics(n,lod){
    if(lod===4)return {width:Math.min(320,w-24),height:146};
    const compact=lod===0, font=(compact?'600 12':'650 14')+'px '+labelFace;
    const cacheKey=n.id+(compact?'|overview':'|label');
    let metrics=labelCache.get(cacheKey);
    if(!metrics){
      ctx.font=font;
      const lines=wrap(translateText(n.title),compact?154:205,2);
      metrics={lines,font,width:Math.max(...lines.map(line=>ctx.measureText(line).width))+(n.depth===3?74:28),
        height:Math.max(n.depth===3?47:0,lines.length*(compact?14:16)+14)};
      labelCache.set(cacheKey,metrics);
    }
    return metrics;
  }
  const selected=n=>n===chosen||n===over||trailIds.has(n.id);
  function placeNodes(nodes,lod){
    const compact=lod===0;
    if(compact)nodes.sort((a,b)=>Number(b===chosen)-Number(a===chosen)||b.count-a.count);
    const markers=[];
    for(const n of nodes){
      const metrics=nodeMetrics(n,lod),[x,y]=screen(n.x,n.y),{width,height}=metrics;
      const left=x-width/2,top=y-height/2;
      if(compact&&(left<8||left+width>w-8||top<4||top+height>h-4||
        markers.some(m=>left<m.left+m.metrics.width+6&&left+width+6>m.left&&top<m.top+m.metrics.height+5&&top+height+5>m.top)))continue;
      markers.push({n,left,top,metrics});
    }
    return markers;
  }
  function drawNode({n,left,top,metrics},lod){
    const {width:sizeW,height:sizeH,font,lines}=metrics;
    hits.push({n,x:left,y:top,w:sizeW,h:sizeH});
    if(lod===4)return;
    const active=selected(n);
    ctx.textAlign='left';
    ctx.strokeStyle=active?color[n.d]:color.line;ctx.fillStyle=active?color.active:color.alt;ctx.lineWidth=active?2:1;
    ctx.beginPath();ctx.roundRect(left,top,sizeW,sizeH,6);ctx.fill();ctx.stroke();
    ctx.fillStyle=color[n.d];ctx.beginPath();ctx.roundRect(left+6,top+7,3,sizeH-14,1);ctx.fill();
    ctx.fillStyle=n.count===0?color.quiet:color.ink;ctx.font=font;
    const step=lod===0?14:16;
    const textTop=top+(sizeH-lines.length*step)/2;
    lines.forEach((line,i)=>ctx.fillText(line,left+15,textTop+step-2+i*step));
  }
  function drawGroup(markers,lod){
    if(!markers.some(({n})=>n.parent===branch))return;
    const group=branch;
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    for(const n of group.children){
      if(n.count===0)continue;
      const {width,height}=nodeMetrics(n,lod),[x,y]=screen(n.x,n.y);
      left=Math.min(left,x-width/2);right=Math.max(right,x+width/2);
      top=Math.min(top,y-height/2);bottom=Math.max(bottom,y+height/2);
    }
    if(!Number.isFinite(left))return;
    ctx.font='650 14px '+labelFace;ctx.textAlign='left';
    const title=truncate(translateText(group.title),Math.min(246,w-45));
    const width=Math.max(right-left+28,ctx.measureText(title).width+30);
    const height=bottom-top+52;
    ctx.fillStyle=color.fields[group.d];ctx.strokeStyle=color[group.d];ctx.lineWidth=1;
    ctx.beginPath();ctx.roundRect(left-14,top-38,width,height,11);
    ctx.globalAlpha=.38;ctx.fill();ctx.globalAlpha=.62;ctx.stroke();ctx.globalAlpha=1;
    ctx.fillStyle=color[group.d];ctx.fillText(title,left,top-16);
  }
  function drawMini(){
    const mw=mini.width/ratio,mh=mini.height/ratio,[minX,minY,maxX,maxY]=topicMode?topicLayout.bounds:graphBounds;
    if(minimapDirty){
      const k=Math.min((mw-14)/(maxX-minX),(mh-14)/(maxY-minY)), dx=(mw-(minX+maxX)*k)/2,dy=(mh-(minY+maxY)*k)/2;
      transform={k,dx,dy};
      miniBase.width=mini.width;miniBase.height=mini.height;
      const base=miniBase.getContext('2d');
      base.setTransform(ratio,0,0,ratio,0,0);
      for(const n of topicMode?mapTopics:inLevel(3)){
        const {x,y}=topicMode?topicLayout.points.get(n):n;
        const show=topicMode?matchesTopic(n,scope,inProgress):filterNode(n);
        base.fillStyle=color[n.d];base.globalAlpha=show?.8:.12;
        base.fillRect(x*k+dx-1,y*k+dy-1,2,2);
      }
      minimapDirty=false;
    }
    const {k,dx,dy}=transform;
    mctx.setTransform(1,0,0,1,0,0);mctx.clearRect(0,0,mini.width,mini.height);mctx.drawImage(miniBase,0,0);
    mctx.setTransform(ratio,0,0,ratio,0,0);
    const [x,y]=world(0,0);
    const [right,bottom]=world(w,h);
    if(x<=minX&&y<=minY&&right>=maxX&&bottom>=maxY)return;
    const leftPx=clamp(x*k+dx,3,mw-3),topPx=clamp(y*k+dy,3,mh-3);
    const rightPx=clamp(right*k+dx,3,mw-3),bottomPx=clamp(bottom*k+dy,3,mh-3);
    if(rightPx<=leftPx||bottomPx<=topPx)return;
    mctx.strokeStyle=color.brand;mctx.strokeRect(leftPx,topPx,rightPx-leftPx,bottomPx-topPx);
  }
  function hitMarker(x,y){
    if(!topicMode)return hits.findLast(o=>x>=o.x&&x<=o.x+o.w&&y>=o.y&&y<=o.y+o.h);
    let nearest, distance=Infinity;
    for(const marker of hits){
      const half=marker.w/2;
      const squared=(x-marker.x-half)**2+(y-marker.y-marker.h/2)**2;
      if(squared<=half**2&&squared<distance){nearest=marker;distance=squared;}
    }
    return nearest;
  }
  const hit=(x,y)=>hitMarker(x,y)?.n;
  function cancelHoverTimer(){
    clearTimeout(hoverTimer);hoverTimer=0;pendingHover=null;
  }
  function clearHover(){
    cancelHoverTimer();over=null;hoverOrigin=null;tooltip.hidden=true;canvas.style.cursor='';
  }
  function topicHover(next,origin){
    if(next===over){cancelHoverTimer();return;}
    if(!over){over=next;hoverOrigin=origin;request();return;}
    if(hoverTimer&&pendingHover===next)return;
    cancelHoverTimer();
    pendingHover=next;
    hoverTimer=setTimeout(()=>{
      over=next;hoverOrigin=next?origin:null;cancelHoverTimer();request();
    },next?70:170);
  }
  function hoverAt({x,y}){
    if(topicMode&&overflow.open)return;
    const marker=hitMarker(x,y), next=marker?.n||null;
    if(topicMode){
      canvas.style.cursor=next?'pointer':'';
      if(!connectionFocus)topicHover(next,{x,y});
      return;
    }
    if(next!==over)request();
    if(!next){clearHover();return;}
    if(next!==over||tooltip.hidden){
      tooltip.dataset.d=next.d;
      tooltipTitle.textContent=next.title;
      tooltipDetail.textContent=next.depth===3?next.parent.title:next.article?byDiscipline[next.d].title:
        next.count?next.count+' матеріалів':'Заплановано';
    }
    over=next;tooltip.hidden=false;canvas.style.cursor='pointer';
    const width=tooltip.offsetWidth,height=tooltip.offsetHeight;
    tooltip.style.left=clamp(x+14,8,Math.max(8,w-width-8))+'px';
    tooltip.style.top=clamp(y+13,8,Math.max(8,h-height-8))+'px';
  }
  const local=(ev,el=canvas)=>{const bounds=el.getBoundingClientRect();return{x:ev.clientX-bounds.left,y:ev.clientY-bounds.top};};
  const treeNodes=new Map();
  function buildTree(){
    function nodeMarkup(node){
      const button='<button type="button" class="tree-node" data-map-id="'+e(node.id)+'">'+e(node.title)+'</button>';
      if(!node.children.length)return '<li data-node="'+e(node.id)+'">'+button+(node.count===0?'<small>Заплановано</small>':'')+'</li>';
      return '<li data-node="'+e(node.id)+'" data-d="'+node.d+'"><details><summary><span>'+e(node.title)+'</span> <small>'+node.count+'</small></summary><ul><li class="tree-locate"><button data-map-id="'+e(node.id)+'" type="button">Показати гілку на карті</button></li>'+node.children.map(nodeMarkup).join('')+'</ul></details></li>';
    }
    treeBody.innerHTML='<ul class="tree-roots">'+disciplineNodes.map(nodeMarkup).join('')+'</ul>';
    for(const item of treeBody.querySelectorAll('[data-node]'))treeNodes.set(item.dataset.node,item);
  }
  let currentTreeItem;
  function revealInTree(node){
    if(!treeNodes.size)return;
    currentTreeItem?.removeAttribute('aria-current');
    currentTreeItem=treeNodes.get(node.id)?.querySelector('button');
    currentTreeItem?.setAttribute('aria-current','true');
    for(let n=node;n;n=n.parent){
      const details=treeNodes.get(n.id)?.querySelector(':scope > details');
      if(details)details.open=true;
    }
  }
  function showTree(open,restoreFocus=false){
    if(open&&!treeNodes.size)buildTree();
    tree.hidden=!open;
    treeToggle.setAttribute('aria-expanded',String(open));
    if(open){
      if(chosen)revealInTree(chosen);
      $('[data-action=map-tree-close]',tree).focus({preventScroll:true});
    }else if(restoreFocus)treeToggle.focus({preventScroll:true});
    if(trail.length&&detailAt(camera.z)<3)fitTrail();
  }
  function closePanel(){panel.hidden=true;chosen=null;contextNode=null;request();if(closeReturn?.isConnected)closeReturn.focus();closeReturn=null;}
  function activate(n,focus=false){
    tooltip.hidden=true;
    if(topicMode&&n.depth===3){showTopicConnections(n,null,focus);return;}
    if(n.article){
      transition=null;inertia=false;clearHover();spatialProgress.close();
      chosen=n;topicFocus=n.parent;branch=n.parent;closeReturn=canvas;
      showPanel(n);
      const [x,y]=screen(n.x,n.y);
      panel.toggleAttribute('data-on-left',x>w*.57);
      panel.toggleAttribute('data-on-top',y>h*.58);
      revealInTree(n);request();
      if(focus)$('h2',panel)?.focus({preventScroll:true});
      return;
    }
    jump(n.id);
  }
  function showPanel(n){
    panel.hidden=false;
    panel.toggleAttribute('data-article',Boolean(n.article));
    panel.removeAttribute('data-on-left');
    panel.removeAttribute('data-on-top');
    const close='<div class="close-panel">'+iconButton('close','Закрити панель','map-close')+'</div>';
    if(!n.article){
      const section=n.depth===2?n:n.depth===3?n.parent:null;
      const href='#/discipline/'+n.d+(section?'?section='+encodeURIComponent(section.title)+(n.depth===3?'&topic='+encodeURIComponent(n.title):''):'');
      panel.innerHTML=close+'<span class="tag" data-d="'+n.d+'">'+byDiscipline[n.d].title+'</span><h2>'+e(n.title)+'</h2>'+(n.count===0?'<p>Напрям заплановано. Статті ще готуються.</p>':
        '<ul>'+descendants(n).map(child=>'<li><button type="button" class="text-link" data-map-id="'+e(child.id)+'">'+e(child.title)+'</button>'+(!child.count&&!child.article?' · заплановано':'')+'</li>').join('')+'</ul>')+
        '<div class="actions"><a class="btn small" href="'+href+'">'+(n.depth===1?'Сторінка дисципліни':n.depth===2?'Відкрити розділ':'Відкрити напрям')+'</a></div>';return;
    }
    const a=n.article, saved=getState().bookmarks.includes(a.id);
    const prereq=a.background.map(term=>'<li>'+e(term)+'</li>').join('')+a.prerequisites.map(id=>'<li><a href="'+articleLink(id)+'">'+e(byId[id].title)+'</a></li>').join('');
    panel.innerHTML='<header class="map-article-heading">'+close+'<span class="tag" data-d="'+n.d+'">'+byDiscipline[n.d].title+' · '+e(a.category)+'</span><h2 tabindex="-1">'+e(a.title)+'</h2><p class="meta">'+e(levels[a.level])+' · '+a.estimatedReadingTime+' хв</p></header>'+
      '<div class="actions map-article-actions"><a class="btn primary" href="'+articleLink(a.id)+'">Читати статтю'+icon('arrow')+'</a>'+iconButton('bookmark',saved?'Вилучити закладку':'Зберегти статтю','bookmark','data-id="'+a.id+'" aria-pressed="'+saved+'"')+(activeStudy?'<button class="btn small" type="button" data-map="guide-back">До маршруту</button>':'')+'</div><p>'+e(a.summary)+'</p>'+
      '<div class="map-panel-reading"><span>Статус читання</span>'+readingControls(a,true)+'</div>'+
      '<details><summary>Формула</summary>'+equation(a.formulas[0].tex,true)+'</details>'+(prereq?'<details><summary>Попередні знання</summary><ul>'+prereq+'</ul></details>':'')+
      '<details><summary>Пов’язані поняття</summary><ul>'+linksFrom(a.id).map(item=>'<li><button type="button" class="text-link" data-map-id="'+item.id+'">'+e(byId[item.id].title)+'</button><br>'+relations[item.type].label+'</li>').join('')+'</ul></details>';
    math(panel);
  }
  function openRoute(from='',to=''){
    activeStudy=null;
    spatialProgress.close();panel.removeAttribute('data-article');
    panel.hidden=false;
    panel.innerHTML='<div class="close-panel">'+iconButton('close','Закрити панель','map-close')+'</div><h2>Маршрут між поняттями</h2><form id="path-form"><label>Початок<select name="from" required><option value="">Виберіть статтю</option>'+articleOptions+'</select></label><label>Кінець<select name="to" required><option value="">Виберіть статтю</option>'+articleOptions+'</select></label><button class="btn small primary" type="submit">Знайти маршрут</button></form><div id="path-result" role="status"></div>';
    const form=$('#path-form',panel);form.elements.from.value=from;form.elements.to.value=to;
    form.onsubmit=event=>{
      event.preventDefault();
      setTrail(pathBetween(form.elements.from.value,form.elements.to.value));request();
      const target=$('#path-result',panel);
      if(!trail.length){target.textContent='Між цими поняттями шлях не знайдено.';return;}
      switchToDetails();scope=emptyMapScope;typeFilter.value='';minimapDirty=true;branch=null;
      target.innerHTML='<ol>'+trail.map(id=>'<li><button type="button" class="text-link" data-map-id="'+id+'">'+e(byId[id].title)+'</button></li>').join('')+'</ol>';
      fitTrail();
    };
    if(from&&to)form.requestSubmit();
  }
  function fitTrail(){
    const nodes=trail.map(id=>all.get(id)), xs=nodes.map(n=>n.x),ys=nodes.map(n=>n.y);
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    const left=tree.hidden||w<900?26:318, right=w>780?351:26;
    const top=w<600?125:86, bottom=w<600?Math.min(h*.55,h-225):72;
    const z=clamp(Math.min((w-left-right)/Math.max(220,x1-x0),(h-top-bottom)/Math.max(160,y1-y0)),.12,2.7);
    moveTo({x:(x0+x1)/2+(right-left)/(2*z),y:(y0+y1)/2+(bottom-top)/(2*z),z});
  }
  function openStudyPath(path){
    switchToDetails();scope=emptyMapScope;typeFilter.value='';minimapDirty=true;branch=null;
    activeStudy=path;setTrail(path.ids);fitTrail();
    panel.hidden=false;panel.removeAttribute('data-article');
    panel.innerHTML='<div class="close-panel">'+iconButton('close','Закрити панель','map-close')+'</div><h2>'+e(path.title)+'</h2><p>'+e(path.description)+'</p><ol class="path-map-list">'+path.ids.map((id,i)=>'<li data-d="'+byId[id].discipline+'"><button type="button" class="text-link" data-map-id="'+id+'">'+e(byId[id].title)+'</button><p>'+e(path.notes[i])+'</p></li>').join('')+'</ol><a class="btn small" href="#/routes?path='+path.id+'">Усі кроки маршруту</a>';
  }
  const legend=()=>{
    spatialProgress.close();panel.hidden=false;panel.removeAttribute('data-article');
    panel.innerHTML='<div class="close-panel">'+iconButton('close','Закрити панель','map-close')+'</div><h2>Зв’язки та керування</h2><ul>'+Object.entries(relations).map(([id,r])=>'<li><svg class="map-key" viewBox="0 0 26 6" style="border:0" aria-hidden="true"><path d="M0 3h26" stroke="var(--brand)" stroke-width="2" stroke-dasharray="'+edgeStyle(id).join(' ')+'"/></svg>'+r.label+'</li>').join('')+'</ul><p>Наведіть вказівник на тему, щоб побачити її зв’язки. Коліщатко, щипок або кнопки змінюють масштаб. Перетягуйте полотно чи рухайтеся стрілками. Натисніть Enter, щоб вибрати вузол у центрі.</p><div class="actions"><a class="btn small" href="#/map">До дерева знань</a></div>';
  };
  function context(n,via){spatialProgress.close();contextNode=n;panel.hidden=false;panel.removeAttribute('data-article');closeReturn=via;
    panel.innerHTML='<div class="close-panel">'+iconButton('close','Закрити меню вузла','map-close')+'</div><h2>'+e(n.title)+'</h2><div class="actions"><button class="btn small" data-map="center-node">Центрувати</button><button class="btn small" data-map="copy-node">Копіювати посилання</button>'+(n.article?'<a class="btn small primary" href="'+articleLink(n.id)+'">Читати</a>':'')+'</div>';
    $('[data-map="center-node"]',panel).focus();
  }
  on(scene,'click',event=>{
    const target=event.target.closest('button');if(!target)return;
    if(target.hasAttribute('data-map-scope')){applyMapScope(changeDiscipline(scope,target.dataset.mapScope));return;}
    if(target.hasAttribute('data-map-olympiad')){applyMapScope(changeOlympiad(scope,target.dataset.mapOlympiad));return;}
    if(target===bridgeSources){topicRelations.openBridges(shownBridges);return;}
    if(target===bridgeToggle){
      showAllBridges=!showAllBridges;
      overflow.open=false;connectionFocus=null;expandedConnections=false;clearHover();
      request();
      return;
    }
    if(target.dataset.action==='more-connections'){
      const topic=all.get(target.closest('[data-peek-topic]').dataset.peekTopic);
      if(connectionFocus!==topic)showTopicConnections(topic);
      expandedConnections=!expandedConnections;
      request();
      return;
    }
    if(target.dataset.relatedTopic){
      const topic=all.get(target.dataset.relatedTopic);
      if(topic&&topicMode){
        overflow.open=false;
        showTopicConnections(topic,null,event.detail===0);
      }
      return;
    }
    if(target.dataset.progressTopic){
      finder.closeResults();
      openTopicProgress(all.get(target.dataset.progressTopic),progressLayer.contains(target)?target:canvas);
      return;
    }
    if(target.hasAttribute('data-topic-relations')){
      topicRelations.open(topicFocus,typeFilter.value);
      return;
    }
    if(target.dataset.mapId){
      const n=all.get(target.dataset.mapId);
      if(n){
        if(tree.contains(target)&&w<900)showTree(false);
        jump(n.id);
      }
      return;
    }
    const action=target.dataset.map||target.dataset.action;
    if(mapOptions.contains(target))mapOptions.open=false;
    if(action==='tree')showTree(tree.hidden,!tree.hidden);
    if(action==='map-tree-close')showTree(false,true);
    if(action==='guide-back'&&activeStudy)openStudyPath(activeStudy);
    if(action==='map-out')zoomOut();
    if(action==='map-in')zoomIn();
    if(action==='topic-detail'){
      jump(topicFocus.id,undefined,{showArticles:true,showPanel:false});
      requestAnimationFrame(()=>canvas.focus({preventScroll:true}));
    }
    if(action==='topic-back'){
      if(topicCamera){switchToTopics();selectTopic(topicFocus);}
      else locateTopic(topicFocus);
      history.replaceState(history.state,'','#/map');
    }
    if(action==='map-reset')centerTopicView();
    if(action==='map-close')closePanel();
    if(action==='map-find')openFind(id=>jump(id));
    if(action==='map-legend'){closeReturn=target;legend();$('.close-panel button',panel).focus();}
    if(action==='path'){closeReturn=target;openRoute(chosen?.article?chosen.id:'');$('select',panel).focus();}
    if(action==='center-node'&&contextNode)jump(contextNode.id);
    if(action==='copy-node'&&contextNode){const link=new URL(location.href);link.hash='/map?focus='+encodeURIComponent(contextNode.id);copy(link.href);}
  });
  on(typeFilter,'change',request);
  on(document,'readingchange',()=>{
    if(inProgress)minimapDirty=true;
    request();
  });
  function wheel(event){
    event.preventDefault();
    const p=local(event),delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?h:1);
    zoom(Math.exp(clamp(-delta*.002,-.45,.45)),p.x,p.y);
  }
  for(const surface of [canvas,peekLayer,relatedLayer])on(surface,'wheel',wheel,{passive:false});
  function startPointer(event){
    if(event.button!==0||event.target.closest('button'))return;
    const p=local(event);
    const preview=event.target.closest('[data-peek-topic]');
    if(!activePointers.size)pressedNode=preview?all.get(preview.dataset.peekTopic):hit(p.x,p.y);
    if(!topicMode||activePointers.size)clearHover();
    canvas.setAttribute('data-pointer','');
    canvas.focus({preventScroll:true});canvas.setPointerCapture(event.pointerId);
    activePointers.set(event.pointerId,p);
    if(activePointers.size===1){
      moved=false;didPan=false;velocity={x:0,y:0};lastMove=0;
      if(event.pointerType==='touch')driftAtmosphere(p);
    }
    else {moved=true;driftAtmosphere();}
    transition=null;inertia=false;canvas.classList.add('dragging');request();
  }
  on(canvas,'pointerdown',startPointer);on(peekLayer,'pointerdown',startPointer);
  on(canvas,'blur',()=>canvas.removeAttribute('data-pointer'));
  on(canvas,'pointermove',event=>{
    const p=local(event);
    if(!activePointers.has(event.pointerId)){
      if(!activePointers.size&&event.pointerType!=='touch')hoverAt(p);
      return;
    }
    const before=activePointers.get(event.pointerId);
    if(activePointers.size===2){
      const other=[...activePointers.entries()].find(([id])=>id!==event.pointerId)[1];
      const oldLength=Math.hypot(before.x-other.x,before.y-other.y),newLength=Math.hypot(p.x-other.x,p.y-other.y);
      const oldCenter={x:(before.x+other.x)/2,y:(before.y+other.y)/2};
      const newCenter={x:(p.x+other.x)/2,y:(p.y+other.y)/2};
      camera.x-=(newCenter.x-oldCenter.x)/camera.z;camera.y-=(newCenter.y-oldCenter.y)/camera.z;
      if(oldLength>5)zoom(newLength/oldLength,newCenter.x,newCenter.y);
      didPan=false;
    }else if(activePointers.size===1){
      const dx=p.x-before.x,dy=p.y-before.y;
      if(!moved&&Math.hypot(dx,dy)<4)return;
      if(!moved)clearHover();
      if(topicMode&&(dx||dy))topicOverview=false;
      moved=true;
      camera.x-=dx/camera.z;camera.y-=dy/camera.z;
      velocity.x=velocity.x*.55+dx*.45;velocity.y=velocity.y*.55+dy*.45;didPan=true;lastMove=performance.now();
    }
    activePointers.set(event.pointerId,p);request();
  });
  function release(event){
    if(!activePointers.delete(event.pointerId)||activePointers.size)return;
    if(event.pointerType==='touch'||event.type==='pointercancel')driftAtmosphere();
    canvas.classList.remove('dragging');
    const n=pressedNode;
    pressedNode=null;
    if(event.type==='pointerup'&&!moved){
      if(n&&topicMode)showTopicConnections(n,local(event));
      else if(n)activate(n);
      else if(topicMode&&(chosen||overflow.open)){
        overflow.open=false;clearHover();clearTopic();
      }
    }
    if(event.type==='pointerup'&&moved&&didPan&&!reduced.matches&&performance.now()-lastMove<90&&Math.hypot(velocity.x,velocity.y)>1)inertia=true;
    storeCamera();request();
  }
  on(canvas,'pointerup',release);on(canvas,'pointercancel',release);on(canvas,'lostpointercapture',release);
  on(stage,'pointermove',event=>{
    if(activePointers.size<2&&(event.pointerType!=='touch'||activePointers.has(event.pointerId)))driftAtmosphere(local(event,stage));
  });
  on(stage,'pointerleave',()=>driftAtmosphere());
  on(window,'blur',()=>driftAtmosphere());
  on(reduced,'change',()=>{
    if(reduced.matches){
      driftAtmosphere();selectionPulse=null;inertia=false;
      if(transition){camera=transition.to;transition=null;storeCamera();}
    }
    request();
  });
  const inTopicOverlay=el=>peekLayer.contains(el)||relatedLayer.contains(el)||overflow.contains(el);
  on(canvas,'pointerleave',event=>{
    if(overflow.open||inTopicOverlay(event.relatedTarget))cancelHoverTimer();
    else {clearHover();request();}
  });
  on(peekLayer,'pointerout',event=>{
    const card=event.target.closest('[data-peek-topic]');
    if(!card||card.contains(event.relatedTarget)||activePointers.size)return;
    if(inTopicOverlay(event.relatedTarget))cancelHoverTimer();
    else if(event.relatedTarget===canvas)hoverAt(local(event));
    else {clearHover();request();}
  });
  on(relatedLayer,'pointerover',cancelHoverTimer);
  on(relatedLayer,'focusin',cancelHoverTimer);
  on(relatedLayer,'pointerleave',event=>{
    if(inTopicOverlay(event.relatedTarget))return;
    if(event.relatedTarget===canvas)hoverAt(local(event));
    else {clearHover();request();}
  });
  on(overflow,'pointerenter',cancelHoverTimer);
  on(overflow,'focusin',cancelHoverTimer);
  on(overflow,'pointerleave',event=>{
    if(overflow.open||inTopicOverlay(event.relatedTarget))return;
    if(event.relatedTarget===canvas)hoverAt(local(event));
    else {clearHover();request();}
  });
  on(canvas,'contextmenu',event=>{const p=local(event),n=hit(p.x,p.y);if(n){event.preventDefault();context(n,canvas);}});
  on(canvas,'keydown',event=>{
    canvas.removeAttribute('data-pointer');
    const deltas={ArrowLeft:[-60,0],ArrowRight:[60,0],ArrowUp:[0,-60],ArrowDown:[0,60]};
    if(deltas[event.key]){
      event.preventDefault();transition=null;inertia=false;
      clearHover();
      if(topicMode)topicOverview=false;
      camera.x+=deltas[event.key][0]/camera.z;camera.y+=deltas[event.key][1]/camera.z;storeCamera();request();
    }
    if(event.key==='+'||event.key==='='){event.preventDefault();zoomIn();}
    if(event.key==='-'){event.preventDefault();zoomOut();}
    if(event.key==='Home'){event.preventDefault();centerTopicView();}
    if(event.key==='Enter'||event.key==='ContextMenu'||(event.shiftKey&&event.key==='F10')){
      event.preventDefault();
      const nearest=hits.slice().sort((a,b)=>Math.hypot(a.x+a.w/2-w/2,a.y+a.h/2-h/2)-Math.hypot(b.x+b.w/2-w/2,b.y+b.h/2-h/2))[0]?.n;
      if(nearest&&event.key==='Enter')activate(nearest,true);
      else if(nearest)context(nearest,canvas);
    }
  });
  on(document,'keydown',event=>{
    if(event.defaultPrevented||event.key!=='Escape'||document.querySelector('dialog[open]'))return;
    if(!tools.hidden&&(tools.contains(document.activeElement)||document.activeElement===filterToggle||document.activeElement===searchTrigger)){
      event.preventDefault();showFilters(false,true);return;
    }
    if(overflow.open){overflow.open=false;$('summary',overflow).focus({preventScroll:true});return;}
    if(over){clearHover();request();}
    if(spatialProgress.close(true))return;
    if(!tree.hidden&&tree.contains(document.activeElement))showTree(false,true);
    else if(!panel.hidden)closePanel();
    else if(!tree.hidden)showTree(false,true);
    else if(chosen){clearTopic();canvas.focus({preventScroll:true});}
  });
  on(window,'pagehide',()=>update(s=>s.camera=cameraState()));
  on(mini,'keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();centerTopicView();}});
  on(mini,'click',event=>{if(!transform)return;const p=local(event,mini);moveTo({x:(p.x-transform.dx)/transform.k,y:(p.y-transform.dy)/transform.k,z:camera.z});});
  showFilters(getState().prefs.mapFilters==='open');
  const observer=new ResizeObserver(resize);observer.observe(stage);observer.observe(mini);resize();
  const refreshFonts=()=>{fontVersion++;labelCache.clear();prepareTopicLayout();request();};
  on(document,'interfacechange',()=>{
    segmenter=makeSegmenter();fontVersion++;labelCache.clear();request();
  });
  if(document.fonts){
    on(document.fonts,'loadingdone',refreshFonts);
    document.fonts.ready.then(()=>{if(!controller.signal.aborted)refreshFonts();});
  }
  const themeObserver=new MutationObserver(()=>{
    if(!isLightTheme())driftAtmosphere();
    request();
  });
  themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const from=parameters.get('from'),to=parameters.get('to');
  if(routeFocus){
    if(routeFocus.depth===3)locateTopic(routeFocus);
    else if(savedCamera){chosen=routeFocus;showPanel(routeFocus);if(routeFocus.article)topicFocus=routeFocus.parent;}
    else jump(routeFocus.id);
  }
  if(from&&to&&byId[from]&&byId[to])openRoute(from,to);
  const studyPath=studyPaths.find(path=>path.id===parameters.get('path'));
  if(studyPath)openStudyPath(studyPath);
  history.replaceState({...history.state,fractalMapVisited:layoutVersion},'');
  // The route transition can capture the map as soon as it is mounted.
  if(frame)cancelAnimationFrame(frame);
  draw(performance.now());
  return ()=>{controller.abort();observer.disconnect();themeObserver.disconnect();cards.dispose();finder.dispose();spatialProgress.dispose();cancelAnimationFrame(frame);clearTimeout(saveTimer);cancelHoverTimer();update(s=>s.camera=cameraState());};
}
