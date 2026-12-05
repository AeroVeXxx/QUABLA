const width=384,height=288;
let texture;
const smooth=t=>t*t*(3-2*t);
const lobes=[
  [.21,.65,.30,.16], [.40,.59,.24,.22],
  [.59,.54,.23,.22], [.78,.63,.26,.16]
];

function noiseSampler(){
  // A fixed field keeps the sky stable between route changes and resizes.
  const lattice=new Float32Array(128*128);
  let seed=68421;
  for(let i=0;i<lattice.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    lattice[i]=seed/4294967296;
  }
  return (x,y)=>{
    const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
    const u=smooth(fx),v=smooth(fy);
    const row=(iy&127)*128,next=((iy+1)&127)*128,left=ix&127,right=(ix+1)&127;
    const a=lattice[row+left]+u*(lattice[row+right]-lattice[row+left]);
    const b=lattice[next+left]+u*(lattice[next+right]-lattice[next+left]);
    return a+v*(b-a);
  };
}

export function setMapAtmosphere(sky){
  if(!texture){
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    const cloud=ctx.createImageData(width,height),noise=noiseSampler();
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const px=x/width,py=y/height;
      const u=px+(noise(12+px*5,8+py*5)-.5)*.18;
      const v=py+(noise(7+px*5,33+py*4)-.5)*.23;
      let bank=0;
      for(const [cx,cy,rx,ry] of lobes){
        const distance=((u-cx)/rx)**2+((v-cy)/ry)**2;
        bank=Math.max(bank,Math.exp(-distance));
      }
      const folds=.51*noise(22+u*5,18+v*7)+.27*noise(37+u*11,7+v*13)+
        .14*noise(6+u*23,29+v*26)+.08*noise(32+u*46,35+v*50);
      const amount=Math.max(0,Math.min(1,(.69*bank+.54*folds-.38)/.52));
      const edge=Math.min(1,px/.16,(1-px)/.16,py/.17,(1-py)/.17);
      cloud.data[(y*width+x)*4+3]=Math.round(255*smooth(amount)*smooth(edge));
    }
    ctx.putImageData(cloud,0,0);
    texture=canvas.toDataURL('image/png');
  }
  sky.style.setProperty('--cloud-mask','url("'+texture+'")');
  sky.setAttribute('data-ready','');
}
