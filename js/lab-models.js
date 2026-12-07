const radians=Math.PI/180;

export const pendulumDuration=16;
export const heatDuration=120;
export const heatPoints=49;
export const resonanceDuration=24;
export const waveDuration=12;
export const waveSpeed=1.6;
export const circuitDuration=6;
const turn=2*Math.PI;

export function pendulumPeriods(length,angle,gravity){
  const small=2*Math.PI*Math.sqrt(length/gravity);
  let a=1,b=Math.cos(angle*radians/2);
  while(Math.abs(a-b)>1e-13){
    const mean=(a+b)/2;
    b=Math.sqrt(a*b);
    a=mean;
  }
  return {small, large:small/a};
}

function integratePendulum(theta,omega,gravityOverLength,damping,dt,sine){
  const acceleration=(x,v)=>-gravityOverLength*sine(x)-damping*v;
  const a1=acceleration(theta,omega);
  const v2=omega+a1*dt/2;
  const a2=acceleration(theta+omega*dt/2,v2);
  const v3=omega+a2*dt/2;
  const a3=acceleration(theta+v2*dt/2,v3);
  const v4=omega+a3*dt;
  const a4=acceleration(theta+v3*dt,v4);
  return [
    theta+dt*(omega+2*v2+2*v3+v4)/6,
    omega+dt*(a1+2*a2+2*a3+a4)/6
  ];
}

export function pendulumTrace({length,angle,gravity,damping}){
  const frames=pendulumDuration*40;
  const substeps=6, dt=1/(40*substeps);
  const nonlinear=new Float64Array(frames+1),linear=new Float64Array(frames+1);
  nonlinear[0]=linear[0]=angle;
  let theta=angle*radians,omega=0,thetaLinear=theta,omegaLinear=0;
  const ratio=gravity/length, identity=x=>x;
  for(let i=1;i<=frames;i++){
    for(let j=0;j<substeps;j++){
      [theta,omega]=integratePendulum(theta,omega,ratio,damping,dt,Math.sin);
      [thetaLinear,omegaLinear]=integratePendulum(thetaLinear,omegaLinear,ratio,damping,dt,identity);
    }
    nonlinear[i]=theta/radians;
    linear[i]=thetaLinear/radians;
  }
  return {nonlinear,linear,periods:pendulumPeriods(length,angle,gravity)};
}

export function heatTrace({length,diffusivity,peak,boundary,left,right}){
  const frames=heatDuration*2, count=heatPoints;
  const dx=length/100/(count-1), alpha=diffusivity*1e-6;
  const substeps=Math.max(1,Math.ceil(.5*alpha/(.45*dx*dx)));
  const r=alpha*.5/substeps/(dx*dx);
  let current=new Float64Array(count),next=new Float64Array(count);
  const insulated=boundary==='insulated';
  for(let i=0;i<count;i++){
    const position=i/(count-1);
    const base=insulated?20:left+(right-left)*position;
    const weight=Math.exp(-.5*((position-.5)/.105)**2);
    current[i]=base+(peak-base)*weight;
  }
  if(!insulated){current[0]=left;current[count-1]=right;}
  const history=[current.slice()];
  for(let frame=1;frame<=frames;frame++){
    for(let step=0;step<substeps;step++){
      next[0]=insulated?current[0]+2*r*(current[1]-current[0]):left;
      for(let i=1;i<count-1;i++)next[i]=(1-2*r)*current[i]+r*(current[i-1]+current[i+1]);
      next[count-1]=insulated?current[count-1]+2*r*(current[count-2]-current[count-1]):right;
      [current,next]=[next,current];
    }
    history.push(current.slice());
  }
  return {history,r,dt:.5/substeps};
}

function frameAt(length,progress){
  const at=Math.min(1,Math.max(0,progress))*(length-1);
  const lower=Math.floor(at);
  return [lower,Math.min(lower+1,length-1),at-lower];
}
export function timeSample(series,progress){
  const [a,b,f]=frameAt(series.length,progress);
  return series[a]+f*(series[b]-series[a]);
}
export function heatSample(history,progress,profile){
  const [a,b,f]=frameAt(history.length,progress);
  for(let i=0;i<profile.length;i++)profile[i]=history[a][i]+f*(history[b][i]-history[a][i]);
}
export function spatialMean(profile){
  let total=(profile[0]+profile[profile.length-1])/2;
  for(let i=1;i<profile.length-1;i++)total+=profile[i];
  return total/(profile.length-1);
}

export function resonanceResponse({natural,damping,force},frequency){
  const own=turn*natural,drive=turn*frequency;
  const elastic=own*own-drive*drive,loss=2*damping*own*drive;
  return {amplitude:force/Math.hypot(elastic,loss),phase:Math.atan2(loss,elastic)};
}

export function resonanceTrace(settings){
  const {natural,damping,frequency}=settings;
  const {amplitude,phase}=resonanceResponse(settings,frequency);
  const gamma=damping*turn*natural, damped=turn*natural*Math.sqrt(1-damping*damping), drive=turn*frequency;
  const cosine=-amplitude*Math.cos(phase), sine=(gamma*cosine-amplitude*drive*Math.sin(phase))/damped;
  const motion=new Float64Array(resonanceDuration*36+1), steady=new Float64Array(motion.length);
  for(let i=0;i<motion.length;i++){
    const t=i/36;
    steady[i]=amplitude*Math.cos(drive*t-phase);
    motion[i]=steady[i]+Math.exp(-gamma*t)*(cosine*Math.cos(damped*t)+sine*Math.sin(damped*t));
  }
  return {motion,steady,amplitude,phase,peakFrequency:natural*Math.sqrt(1-2*damping*damping)};
}

// The in-phase and quadrature components share the same time factor everywhere in the field.
export function waveComponents({wavelength,phase,separation},x,y){
  const a=turn*Math.hypot(x+separation/2,y)/wavelength;
  const b=turn*Math.hypot(x-separation/2,y)/wavelength+phase*radians;
  return [(Math.cos(a)+Math.cos(b))/2,(Math.sin(a)+Math.sin(b))/2];
}

export function circuitState({resistance,capacitance,voltage,mode},timeConstants){
  const tail=Math.exp(-timeConstants),charging=mode==='charging';
  const capacitor=voltage*(charging?1-tail:tail);
  return {
    timeConstant:resistance*capacitance/1000,
    capacitor,
    current:(charging?1:-1)*voltage*tail/resistance,
    energy:.5*capacitance*capacitor**2
  };
}
