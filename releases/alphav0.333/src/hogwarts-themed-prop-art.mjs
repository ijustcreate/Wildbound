import {createHogwartsFineSlices,drawHogwartsNativeStack,finishHogwartsSlices} from './hogwarts-native-stack.mjs';
import {paintAstronomyTelescope} from './hogwarts-astronomy-tower-art.mjs';

const materials={
  oak:['#302323','#59402e','#835c40','#b48659'],brass:['#3d2e25','#705334','#a9824d','#e2bd78'],
  iron:['#26262b','#45454b','#65696a','#a5a7a0'],stone:['#353539','#595656','#807b70','#b9ad94'],
  parchment:['#5a4939','#8c7554','#b8a27a','#e6c991'],ruby:['#40252a','#71393b','#a2514c','#e59a75'],
  blue:['#242d3e','#34485f','#4d7188','#90b9bc'],teal:['#243a39','#3d645b','#55937a','#aac7a2'],
  green:['#2f392b','#4a6342','#75955a','#b2bc77'],amber:['#493023','#795234','#bb854c','#f7cd78'],
};
const {oak,brass,iron,stone,parchment,amber,green}=materials;
const shadow=['#21191a74','#21191a60','#21191a74','#21191a44'];
const glint=['#456166','#779d98','#a8c6b7','#d7e7c6'];
const cache=new WeakMap();

function themedModel(asset,frame,animation) {
  const {model,material,size,index}=asset,ramp=materials[material];
  const {ink,disc,ring,layers,unit}=createHogwartsFineSlices();
  const r=Math.max(3,Math.round(size*.4)),d=Math.max(2,Math.round(r*.64));
  const wave=Math.sin(frame*Math.PI/4),phase=frame*Math.PI/4;
  const disk=(z,x,y,rx,ry,colors=ramp)=>disc(z,x,y,rx,ry,colors);
  const collar=(z,x,y,rx,ry,colors=ramp)=>ring(z,x,y,rx,ry,colors);
  const bar=(z,n,x,y,w,h,colors=ramp)=>{
    for(let rise=0;rise<n;rise++){
      const top=rise===n-1;
      ink(z+rise,x,y,w,h,colors[0]);
      // Rasterize the inset and chamfer at world-pixel thickness.
      ink(z+rise,x+unit,y,w-unit*2,h-unit,top?colors[2]:colors[1]);
      if(top){
        ink(z+rise,x+unit*2,y,w-unit*3,unit,colors[3]);
        ink(z+rise,x+w-unit,y+unit,unit,h-unit*2,colors[1]);
      }
    }
  };
  const stand=(z=4,colors=oak)=>{
    disk(0,0,0,r,d,shadow);
    disk(1,0,0,r-1,d,colors);
    disk(2,0,0,r-2,Math.max(1,d-1),colors);
    bar(2,z,-1,-1,3,2,colors);
  };
  const bottle=(x,y,z=0,colors=ramp)=>{
    for(let i=0;i<5;i++)disk(z+i,x,y,i<3?2.5:1.8,i<3?2:1.3,colors);
    bar(z+5,2,x-1,y-1,3,2,glint);
    disk(z+7,x,y,1.6,1.2,oak);
    ink(z+2,x-1.8,y+.85,unit,1,colors[3]);
    ink(z+3,x-1.45,y+.64,unit,1,colors[3],unit);
    ink(z+6,x-.55,y-.5,unit,unit,glint[3]);
  };
  const leaves=(x,y,z,height,offset)=>{
    const bend=animation==='sway'?wave:0;
    for(let stem=0;stem<5;stem++){
      const angle=stem*2.4+offset,length=height-(stem%3)*2;
      for(let j=0;j<length;j++){
        const spread=j/(length-1),tx=x+(Math.cos(angle)*3+spread*bend)*spread,ty=y+Math.sin(angle)*2*spread;
        ink(z+j,tx,ty,unit,unit,green[1]);
        if(j>1)ink(z+j,tx+(stem%2?-1:0),ty,1.6,.7,stem%2?ramp[2]:green[2]);
        if(j===length-1)ink(z+j,tx,ty-unit,unit,unit,ramp[3]);
      }
    }
  };
  const book=(z,x,y,w,dep,colors=ramp,open=false)=>{
    bar(z,2,x,y,w,dep,colors);
    bar(z+2,1,x+1,y+1,w-2,dep-1,parchment);
    if(open){
      ink(z+3,x+w*.48,y+unit,unit,dep-unit,parchment[0]);
      ink(z+3,x+w*.48+unit,y+unit,unit,dep-unit*2,parchment[3]);
      for(let line=1.5;line<dep-1;line+=1.5){
        ink(z+3,x+1.5,y+line,w*.3,unit,parchment[1]);
        ink(z+3,x+w*.6,y+line,w*(line%3===0?.21:.27),unit,parchment[1]);
      }
    }else{
      bar(z+3,1,x,y,w,dep,colors);
      ink(z+4,x+unit,y+1,unit,dep-2,colors[1]);
      ink(z+4,x+w*.5,y+dep*.45,1.5,unit,brass[3]);
    }
  };
  const upright=(z,w,h,colors=ramp)=>{
    for(let row=0;row<h;row++){
      ink(z+row,-w,-1,w*2+1,2,colors[0]);
      ink(z+row,-w+1,0,w*2-1,1,row===0||row===h-1?colors[3]:colors[2]);
    }
  };
  const bowl=(z,colors=ramp)=>{
    for(let a=0;a<5;a++)disk(z+a,0,0,r-2+a*.45,d*.57+a*.16,colors);
    disk(z+4,0,0,r-1,Math.max(1,d-1),colors);
    disk(z+4,0,0,r-2,Math.max(1,d-2),[colors[1],colors[1],colors[0],colors[1]]);
  };
  disk(0,1,1,r,d,shadow);
  switch(model){
    case 'bell': case 'chimes': {
      stand(13,oak);bar(14,2,-r,-2,2*r+1,3,oak);
      const offsets=model==='bell'?[0]:[-r+2,0,r-2];
      for(const [i,x] of offsets.entries()){
        const swing=animation?Math.round(Math.sin(phase+i*.8)*2):0,base=model==='bell'?7:6+i*2;
        for(let z=base;z<14;z++) {
          const wide=model==='bell'?1+(14-z)*.42:1.15+(14-z)*.15;
          disk(z,x+(14-z)*swing*.11,1,wide,Math.max(1,wide*.62),ramp);
        }
        ink(base-1,x+swing,1,2,1,brass[3]);
      }
      break;
    }
    case 'banner': case 'ribbon': {
      const ribbon=model==='ribbon',height=ribbon?12:19;
      stand(height,brass);bar(height+1,1,-r,-1,r*2+1,2,brass);
      for(let z=ribbon?6:7;z<=height;z++){
        const wobble=animation?Math.round(Math.sin(phase+z*.45)*(ribbon?2:1)):0;
        ink(z,-r+1+wobble,1,r*2-1,2,z%4===0?ramp[1]:ramp[2]);
        ink(z,-r+1+wobble,2,1,1,ramp[3]);ink(z,r-1+wobble,2,1,1,ramp[0]);
        if(z===9||z===12||z===15)ink(z,wobble-1,3,3,1,brass[3]);
      }
      break;
    }
    case 'lantern': {
      const base=animation==='float'?8+Math.round(wave*2):6;
      if(animation!=='float')stand(6,brass);
      const light=animation&&frame%3===0?ramp[2]:ramp[3];
      disk(base,0,0,r,d,brass);
      for(let z=base+1;z<=base+6;z++){
        disk(z,0,0,r-1,d, [ramp[0],ramp[1],ramp[2],light]);
        for(const x of [-r+1,r-1])ink(z,x,0,1,2,brass[1]);
        ink(z,-1,1,2,1,z%3===0?light:amber[3]);
      }
      disk(base+7,0,0,r,d,brass);disk(base+8,0,0,r-2,1,brass);
      if(animation==='flicker'){
        const flare=frame%4;
        ink(base+3+(flare===2?1:0),flare<2?-1:0,d,2,1,flare===0?ramp[2]:ramp[3]);
        ink(base+4+(flare===2?1:0),flare<2?0:1,d,1,1,flare===0?ramp[3]:amber[3]);
      }
      break;
    }
    case 'book': {
      const open=animation==='pages'||index%3===0;
      if(animation==='pages') {stand(5,oak);book(6,-r,-d,r*2+1,d*2+1,ramp,true);}
      else {book(1,-r,-d,r*2+1,d*2+1,ramp,open);}
      if(animation==='pages') for(let i=0;i<d*2;i++){
        const tilt=Math.round(Math.sin(phase)*(d-i*.25));
        ink(10+Math.abs(tilt),tilt*.65,-d+1+i,Math.max(1,r-Math.abs(tilt)),1,i%2?parchment[2]:parchment[3]);
      }
      break;
    }
    case 'dial': case 'target': case 'wheel': case 'crest': {
      const uprightDisk=model==='wheel'||animation==='phase'||model==='target'&&index===3;
      const z0=animation==='float'?7+Math.round(wave*2):uprightDisk?5:2;
      if(uprightDisk)stand(8,brass);
      if(uprightDisk) for(let dz=-r;dz<=r;dz+=unit){
        const rz=Math.sqrt(Math.max(0,r*r-dz*dz)),z=z0+dz+r;
        ink(z,-rz,-1,rz*2+unit,2,ramp[0],unit);
        ink(z,-rz+unit,0,rz*2-unit,1,ramp[2],unit);
        if(rz>1){
          ink(z,-rz+unit,1,unit,unit,dz>0?brass[3]:brass[2],unit);
          ink(z,rz-unit,1,unit,unit,brass[1],unit);
        }
        if(animation==='phase'&&Math.abs(dz)<r-1.3){
          const circle=r-1.3,rx=Math.sqrt(circle*circle-dz*dz),terminator=rx*Math.cos(phase);
          const fullSide=wave>0?rx:terminator,farSide=wave>0?terminator:-rx;
          ink(z,-rx,1,rx*2,unit,materials.blue[0],unit);
          ink(z,farSide,1,Math.max(unit,fullSide-farSide),unit,dz>.5?glint[3]:glint[2],unit);
          if(dz>.8&&dz<2&&fullSide-farSide>2)ink(z,farSide+.5,1,unit,unit,glint[1],unit);
        }
        if(model==='wheel'&&Math.abs(dz)<r-1)ink(z,dz*(animation?wave:1)*.75,1,unit,unit,brass[3],unit);
      }
      else {
        disk(z0,0,0,r,d,ramp);
        collar(z0+1,0,0,r-1,d-.5,brass);
        if(model!=='dial'||!animation)disk(z0+1,0,0,r-2,Math.max(1,d-1),model==='crest'?brass:ramp);
        if(model!=='dial'||!animation)ink(z0+2,-1,-1,3,2,parchment[3]);
        else for(const a of [phase,phase+Math.PI])ink(z0+1,Math.cos(a)*(r-1),Math.sin(a)*(d-1),2,2,glint[3]);
      }
      break;
    }
    case 'quill': case 'feather': {
      bottle(-r*.54,0,0,model==='feather'?brass:ramp);
      const z0=animation==='float'?7+Math.round(wave*3):6;
      for(let z=0;z<9;z++){
        const x=-r*.38+z*.58+(animation==='write'?wave:0);
        ink(z0+z,x,0,1,1,brass[3]);
        if(z>=3&&z<=7)ink(z0+z,x-1,-1,z<=5?3:2,1,z%2?ramp[3]:parchment[2]);
      }
      if(animation==='write')ink(1,r*.4,1,2,1,ramp[2]);
      break;
    }
    case 'rack': case 'box': case 'basket': {
      const basket=model==='basket',high=model==='box'?4:basket?3:5;
      bar(1,high,-r,-d,r*2+1,d*2+1,basket?oak:ramp);
      if(model!=='box'){
        bar(2+high,1,-r,-d,r*2+1,1,oak);
        for(let slot=-r+2;slot<r;slot+=3){
          const h=2+Math.abs((slot+index)%3);
          for(let z=0;z<h;z++)ink(high+1+z,slot,0,2,2,z===h-1?ramp[3]:ramp[2]);
          if(basket)ink(high+1,slot,-d+1,2,2,ramp[3]);
        }
        if(basket) for(let z=2;z<high+5;z++){
          const extent=z<high+2?r-1:r-2;
          ink(z,-extent,0,1,1,oak[3]);ink(z,extent,0,1,1,oak[2]);
        }
      }else{
        for(const x of [-r+2,r-2])ink(high+1,x,-d,1,d*2,brass[2]);
        ink(high,r%2?-1:0,d,2,1,brass[3]);
      }
      break;
    }
    case 'urn': case 'kettle': case 'vial': {
      if(model==='vial') {bottle(0,0,0);break;}
      const kettle=model==='kettle',z0=kettle?3:1;
      if(kettle) for(const x of [-r+2,r-2])bar(1,3,x,0,2,2,iron);
      for(let z=0;z<8;z++){
        const swell=z<2?r-2:z<6?r-1:r-2;
        disk(z+z0,0,0,swell,d-(z===7?.6:0),ramp);
        if(!kettle&&z>2&&z<7)ink(z+z0,r-1,0,2,1,ramp[3]);
      }
      disk(z0+7,0,0,r-2,Math.max(1,d-1),kettle&&animation==='bubble'?materials[frame<4?material:'ruby']:ramp);
      if(animation==='morph') {
        for(let row=0;row<4;row++)ink(z0+4+row,r+row*.7,1-wave,2,1,parchment[3]);
        ink(z0+8,-r-1,0,3,1,parchment[2]);
      }else if(animation==='bubble'){
        for(let i=0;i<3;i++){
          const rise=(frame+i*3)%8;
          disk(z0+8+rise,i*2-2,i%2,1.3,1.3,rise<4?ramp:materials.teal);
        }
      }else {
        disk(z0+8,0,0,2,1,brass);
        if(animation==='steam')for(let i=0;i<4;i++){
          const rise=(frame+2*i)%8;
          ink(z0+9+rise,Math.sin(i+rise*.6)*2,i%2,2,1,rise<5?'#c3c4adab':'#a3ab9a66');
        }
      }
      break;
    }
    case 'panel': case 'easel': case 'pendulum': {
      const elevated=model!=='panel'||animation==='float';
      const base=model==='easel'?5:animation==='float'?6+Math.round(wave*2):model==='pendulum'?3:1;
      if(model==='easel'){
        for(const x of [-r+2,r-1])bar(1,7,x,0,2,3,oak);
      }
      if(elevated) {
        upright(base,r-1,8,oak);
        for(let z=base+1;z<base+7;z++)ink(z,-r+2,1,r*2-3,1,ramp[z%3===0?1:2]);
        if(model==='pendulum')for(let z=0;z<6;z++)ink(base+z,Math.round(wave*(5-z)*.68),2,z===0?2:1,1,brass[3]);
        else for(let z=0;z<5;z++)ink(base+z+2,-r+2+z%3,2,Math.max(1,r-2+(animation==='paint'?Math.round(wave):0)),1,
          animation==='paint'?materials[['ruby','amber','blue','teal'][frame%4]][3]:parchment[3]);
      }else{
        bar(base,2,-r,-d,r*2+1,d*2+1,oak);
        for(let line=-d+1;line<d;line++)ink(base+2,-r+1,line,r*2-1,1,line%2?ramp[2]:ramp[1]);
        ink(base+3,-r+2,-1,r,1,ramp[3]);
      }
      break;
    }
    case 'instrument': case 'scroll': case 'coil': {
      if(model==='coil'){
        for(let turn=0;turn<3;turn++)collar(turn+1,0,0,r-turn*.7,d-turn*.4,ramp);
        ink(3,0,-1,r*.7,1,ramp[3]);
      }else{
        const thick=model==='scroll'?3:2;
        bar(1,thick,-r,-1,r*2+1,3,ramp);ink(thick+1,-r+2,0,r*2-3,1,model==='scroll'?parchment[3]:ramp[3]);
        for(const x of [-r,r-1])disk(thick,x,0,1.5,2,model==='scroll'?oak:brass);
        if(model==='instrument')ink(2,r-1,1,2,2,ramp[2]);
      }
      break;
    }
    case 'post': case 'weight': case 'pedestal': case 'pillow': {
      if(model==='pillow'){
        for(let z=1;z<=3;z++)disk(z,0,0,r-1,d+(z===2?1:0),ramp);
        for(const x of [-r,r-1])ink(2,x,d-1,2,1,brass[3]);
        ink(4,-1,0,2,1,ramp[1]);
      }else{
        stand(model==='weight'?2:model==='pedestal'?5:7,model==='weight'?iron:oak);
        disk(model==='weight'?4:model==='pedestal'?7:9,0,0,r-1,d-1,ramp);
        if(model==='weight')bar(4,3,-2,-1,5,2,ramp);
        if(model==='pedestal'){
          ink(8,-2,0,5,1,frame<4?brass[3]:glint[3]);
          if(frame<4)ink(8,2,0,1,2,ramp[3]);
          else ink(9,-2,0,1,1,glint[1]);
        }
      }
      break;
    }
    case 'glass': case 'cloche': case 'still': {
      const glass=model==='glass',still=model==='still',height=glass?11:still?10:8;
      disk(1,0,0,r,d,glass?oak:brass);
      for(let z=2;z<=height;z++){
        const span=glass?Math.abs(z-6)*.45+1:Math.max(1,r-(z>5?(z-5)*.6:0));
        if(glass){
          const grains=animation==='sands'?(frame<4?5-frame:frame-2):3;
          if(z<grains||z>height-grains+2)ink(z,-span+1,0,span*2-1,1,ramp[3]);
          if(z===6&&frame%2===1)ink(z,0,0,1,2,amber[3]);
        }else if(still&&z<6)disk(z,0,0,span,d,brass);
        else if(z<5)ink(z,-1,0,3,2,ramp[2]);
        ink(z,-span,-1,1,2,glint[1]);ink(z,span,0,1,1,glint[2]);
        if((animation==='dew'||animation==='drip')&&z===height-(frame%6))ink(z,1,1,1,2,glint[3]);
      }
      disk(height+1,0,0,glass?r-1:2,1,glass?brass:glint);
      if(still){
        for(let z=4;z<=height;z++)ink(z,r-1,z%2,2,1,brass[2]);
        ink(height,-1,1,r+1,1,brass[3]);
      }
      break;
    }
    case 'dummy': case 'figure': case 'bird': {
      const dummy=model==='dummy',bird=model==='bird';
      const rise=bird&&animation?Math.round((1+wave)*2):0;
      if(dummy)stand(11,oak);
      for(let z=1;z<=(dummy?14:8);z++){
        const wide=dummy?r*.52+(z%5)*.13:bird?Math.max(1,r*.62-(z-1)*.28):Math.max(1,r*.67-(z-1)*.21);
        disk(z+rise,0,0,wide,1+(z%3)*.32,ramp);
        if(dummy&&z>=7&&z<=9){ink(z,-r-1,0,r,2,oak[2]);ink(z,2,-1,r,2,brass[2]);}
        if(bird&&z>=3&&z<=5){ink(z+rise,-r,animation?Math.round(wave):0,r*2,1,ramp[3]);}
      }
      disk((dummy?15:9)+rise,bird?1:0,0,dummy?2.5:1.6,1.5,ramp);
      ink((dummy?14:8)+rise,1,1,1,1,brass[3]);
      break;
    }
    case 'plant': case 'hive': {
      const plant=model==='plant';
      for(let z=1;z<=(plant?5:9);z++)disk(z,0,0,plant?r-2+z*.23:r-1-(z>4?(z-4)*.57:0),d-(z%2)*.4,plant?materials.ruby:ramp);
      if(plant){disk(5,0,0,r-2,Math.max(1,d-1),oak);leaves(0,0,5,9,index*.33);}
      else ink(3,-1,d-1,3,1,oak[0]);
      break;
    }
    case 'shell': case 'prism': {
      stand(4,stone);
      const floating=animation==='float'?Math.round(wave*3):0;
      const base=6+floating,prism=model==='prism',shine=animation==='pulse'&&frame%4<2?glint[3]:ramp[3];
      for(let row=0;row<8;row++){
        const width=prism?Math.max(1,3-Math.abs(row-4)*.57):Math.max(1,r*.81-row*.36);
        disk(base+row,0,0,width,prism?width*.7:1.7,[ramp[0],ramp[1],ramp[2],shine]);
        if(row%2===index%2)ink(base+row,1,1,1,1,shine);
      }
      if(!prism)ink(base+5,r-1,0,2,1,ramp[2]);
      break;
    }
    case 'bowl': {
      bowl(1);
      if(animation){
        const stir=animation==='stir';
        const x=Math.round(Math.cos(phase)*(r-2)),y=Math.round(Math.sin(phase)*(d-1));
        if(stir)for(let z=5;z<12;z++)ink(z,x+(z-5)*.28,y,1,1,brass[3]);
        else collar(5,0,0,Math.min(r-1,1+frame%4),Math.max(1,frame%3),glint);
      }
      break;
    }
    case 'harp': case 'balance': {
      const harp=model==='harp';
      stand(8,harp?oak:brass);
      if(harp) {
        for(let z=3;z<16;z++){
          const curve=Math.min(r-1,Math.floor(z*.38));
          ink(z,-curve,0,2,2,oak[2]);ink(z,curve,0,2,2,oak[3]);
          for(let x=-curve+2;x<curve;x+=2)ink(z,x,frame%3===0&&x===frame-4?1:0,1,1,brass[3]);
        }
        bar(16,1,-r,0,r*2+1,2,oak);
      }else {
        for(const side of [-1,1]){
          const tilt=animation?Math.round(side*wave*2):0;
          for(let x=0;x<r;x++)ink(10+Math.round(tilt*x/r),side*x,0,2,1,brass[3]);
          for(let z=5+tilt;z<=10+tilt;z++)ink(z,side*(r-1),0,1,1,brass[2]);
          disk(5+tilt,side*(r-1),0,2.6,1.5,ramp);
        }
      }
      break;
    }
    case 'clasp': case 'pointer': case 'ladle': case 'tube': {
      if(model==='tube'){
        for(let bend=0;bend<3;bend++)collar(2+bend*2,bend*.7,0,r-.5,d-.6,brass);
        ink(7,1,-1,r-1,2,brass[2]);
      }else{
        bar(1,1,-r,-1,r*2+1,2,ramp);
        if(model==='clasp'){
          for(let x=-r;x<0;x++)disk(2,x,0,1.5,1.25,iron);
          bar(2,3,0,-2,r,4,iron);ink(5,1,0,2,1,brass[3]);
        }else if(model==='ladle'){
          disk(2,-r,0,2.5,2,brass);disk(3,-r,0,1.5,1.25,amber);
        }else ink(2,r-1,-1,2,3,brass[3]);
      }
      break;
    }
    case 'watering': case 'brushjug': case 'teaset': case 'cruet': case 'butter': {
      const potX=model==='teaset'?-2:0,high=model==='cruet'?6:model==='butter'?4:6;
      for(let z=1;z<=high;z++)disk(z,potX,0,r-1+Math.sin(z*Math.PI/high)*.8,d,ramp);
      if(model==='brushjug'){
        disk(high,0,0,r-2,1.5,oak);
        for(let n=-1;n<=1;n++)for(let z=high;z<high+6+Math.abs(n);z++)
          ink(z,n*(1+(z-high)*.3),n%2,1,1,z>high+4?oak[1+n+1]:parchment[2]);
      }else if(model==='cruet'){
        for(let z=high;z<=high+4;z++)disk(z,0,0,1.7,1.3,glint);
        ink(high+5,-1,-1,2,2,oak[3]);ink(4,-1,d-1,2,1,ramp[3]);
      }else if(model==='butter'){
        disk(high+1,0,0,r,d,ramp);disk(high+2,0,0,1.5,1,brass);
      }else{
        for(let z=2;z<7;z++)ink(z,potX-r-1,0,2,1,z%2?ramp[3]:ramp[2]);
        for(let i=0;i<4;i++)ink(4+i,potX+r-1+i*.7,-1,2,2,i===3?ramp[3]:ramp[2]);
        disk(high+1,potX,0,1.5,1,brass);
        if(model==='teaset'){
          disk(1,3,2,2.5,2,ramp);disk(2,3,2,1.7,1.3,ramp);ink(3,4,2,1,1,amber[3]);
        }
      }
      break;
    }
    case 'bookstack': case 'labbook': case 'cradle': {
      if(model==='bookstack'){
        book(1,-r,-d,2*r+1,2*d,ramp);book(4,-r+1,-d+1,2*r,2*d,parchment);
      }else if(model==='cradle'){
        for(const side of [-1,1])bar(1,4,side*r-1,-d,2,2*d,oak);
        book(4,-r+1,-d+1,2*r-1,2*d,materials.blue,true);
      }else{
        book(1,-r,-d,2*r+1,2*d+1,ramp,true);
        for(let y=-d+1;y<d;y+=2)ink(4,r-2,y,2,1,iron[2]);
        ink(4,-r+1,0,2,1,materials.ruby[3]);
      }
      break;
    }
    case 'tin': case 'violin': case 'board': case 'press': {
      if(model==='tin'){
        for(let z=1;z<5;z++)disk(z,0,0,r,d,ramp);
        disk(5,0,0,r-1,d-1,oak);ink(6,-2,0,3,1,parchment[2]);
      }else if(model==='violin'){
        for(let z=1;z<4;z++){
          disk(z,-2,0,r-2,d,ramp);disk(z,1,0,2,1.7,ramp);bar(z,1,1,-1,r,3,ramp);
        }
        ink(4,-r+2,0,r+1,1,ramp[1]);ink(4,1,1,2,1,brass[3]);
      }else if(model==='board'){
        bar(1,2,-r,-d,r*1.65,d*2,oak);bar(1,2,r*.46,-1,3,2,oak);
        for(let y=1-d;y<d;y+=2)ink(3,-r+2,y,r*1.2,1,oak[3]);
        ink(3,-1,1,2,2,green[2]);ink(3,0,2,1,1,green[3]);
      }else{
        bar(1,3,-r,-d,r*2+1,d*2+1,oak);
        for(const x of [-r+1,r-1])bar(3,6,x,-1,2,3,oak);
        bar(8,2,-r,-1,r*2+1,3,oak);bar(6,6,-1,0,2,2,iron);
        bar(12,1,-2,0,4,2,brass);
      }
      break;
    }
    case 'mirror': case 'anchor': case 'stool': case 'specimen': {
      if(model==='mirror'){
        stand(4,brass);
        for(let z=3;z<=11;z++){
          const half=3-Math.round(Math.abs(z-7)*.55);
          ink(z,-half,-1,half*2+1,2,iron[2]);ink(z,-half+1,0,Math.max(1,half*2-1),1,z%3?glint[1]:glint[3]);
        }
      }else if(model==='anchor'){
        disk(1,0,0,r,d,stone);disk(2,0,0,r-1,d,stone);
        for(let z=3;z<6;z++)ink(z,-2,0,z===5?4:1,1,iron[2]);
        ink(4,1,0,1,1,iron[3]);
      }else if(model==='stool'){
        for(const [x,y] of [[-2,1],[2,1],[0,-2]])bar(1,6,x,y,2,2,oak);
        for(let z=7;z<10;z++)disk(z,0,0,r,d,z===7?oak:ramp);
        ink(10,0,-1,1,1,brass[2]);
      }else{
        bar(1,2,-r,-d,r*2+1,d*2+1,oak);
        for(let z=3;z<9;z++)disk(z,-.32*(z-4),0,Math.max(1,r-1-.42*(z-3)),1.7,z%3?stone:iron);
        ink(3,1,d-1,3,1,parchment[3]);
      }
      break;
    }
    case 'walkingRack': {
      bar(1,3,-r,-d,2*r+1,2*d+1,oak);
      for(const side of [-1,1])bar(3,7,side*r-1,-1,2,3,oak);
      bar(9,2,-r,-1,2*r+1,3,oak);
      for(let n=-1;n<=1;n++){
        bar(3,7+n,n*3,0,1,1,n===0?brass:oak);
        ink(9+n,n*3-1,1,2,1,parchment[2]);
      }
      break;
    }
    case 'trunk': case 'satchel': case 'cubby': {
      const high=model==='trunk'?6:model==='satchel'?5:9;
      bar(1,3,-r,-d,2*r+1,2*d+1,ramp);
      if(model==='cubby'){
        for(let x=-r;x<=r;x+=3)bar(3,high-2,x,-d,1,2*d+1,oak);
        bar(9,2,-r,-d,2*r+1,2*d+1,oak);
        for(const x of [-r+1,r-2])ink(4,x,0,2,1,parchment[2]);
      }else{
        bar(3,high-1,-r+1,-d,2*r-1,2*d+1,ramp);
        for(let z=3;z<=high+1;z++)for(const x of [-r+2,r-2])ink(z,x,d,1,1,model==='trunk'?brass[2]:parchment[1]);
        ink(high+1,-1,0,3,2,brass[2]);
        if(model==='satchel')collar(high+2,0,0,2,1,oak);
      }
      break;
    }
    case 'chartTube': case 'openScroll': case 'reference': {
      if(model==='chartTube'){
        bar(1,3,-r,-1,r*2+1,3,ramp);
        for(const x of [-r,-r+1,r-1,r])disk(3,x,0,1.2,2,brass);
        for(let x=-r+1;x<r-1;x++)ink(1,x,2+Math.abs(x)%2,1,1,parchment[1]);
      }else if(model==='openScroll'){
        bar(1,1,-r,-d,2*r+1,2*d,parchment);
        for(let z=1;z<=3;z++)for(const x of [-r,r-1])ink(z,x,-d-1,2,2*d+2,ramp[z]);
        for(let y=-d+1;y<d;y+=2)ink(2,1-r,y,r+1,1,ramp[1]);
      }else{
        book(1,-r,-d,2*r+1,2*d+1,ramp,false);
        ink(5,-r+2,-d+1,2*r-3,1,parchment[1]);ink(5,-1,-1,3,2,amber[3]);
      }
      break;
    }
    case 'bookend': case 'screen': {
      bar(1,2,-r,-d,2*r+1,2*d+1,model==='screen'?oak:ramp);
      if(model==='screen'){
        bar(2,5,-1,-1,3,2,oak);upright(6,r-1,8,ramp);
        for(let y=0;y<6;y++)ink(7+y,-1-Math.floor(y/3),1,Math.min(4,y+1),1,y>2?glint[1]:ramp[1]);
      }else{
        for(let z=3;z<8;z++)ink(z,-r,1,Math.max(1,r-z+5),2,z===7?ramp[3]:ramp[2]);
      }
      break;
    }
    case 'landingCushion': case 'compass': {
      for(let z=1;z<=3;z++)disk(z,0,0,r-1,d+(z===2?1:0),ramp);
      if(model==='compass'){
        disk(4,0,0,r-2,Math.max(1,d-1),materials.blue);
        ink(5,-1,-1,2,3,glint[3]);ink(5,-2,0,4,1,brass[2]);
      }else{
        for(const x of [-r,r-1])for(const y of [-d,d])ink(2,x,y,2,1,parchment[2]);
        for(let x=-r+2;x<r-1;x+=2)ink(4,x,0,1,1,ramp[3]);
      }
      break;
    }
  }
  return finishHogwartsSlices(layers);
}

export function paintHogwartsThemedProp(c,prop,time,active=false) {
  const {center:{x,y},asset,animation,angle,altitude}=prop;
  if(asset.model==='telescope'){paintAstronomyTelescope(c,prop,time,active);return;}
  const speed=active?12:animation==='flicker'?7:animation==='tick'?7:4;
  const frame=animation?Math.floor(time*speed+asset.index*2)%8:0;
  let states=cache.get(asset);
  if(!states)cache.set(asset,states=[]);
  const layers=states[frame]??=themedModel(asset,frame,animation);
  const rotation=animation==='turn'?frame*Math.PI/4:animation==='morph'?Math.sin(frame*Math.PI/4)*.42:0;
  drawHogwartsNativeStack(c,x,y-altitude,layers,{angle:angle+rotation,squash:.81,lift:.88});
  if(active){
    const colors=materials[asset.material];
    for(let i=0;i<4;i++){
      const a=(frame+i*2)*Math.PI/4,radius=asset.size*.66;
      const xx=Math.round(x+Math.cos(a)*radius),yy=Math.round(y-altitude-8-i+Math.sin(a)*radius*.55);
      c.fillStyle=i%2?colors[3]:glint[3];
      c.fillRect(xx,yy,i%2?.5:1,.5);
      if(i===0)c.fillRect(xx+.5,yy-.5,.5,1.5);
    }
  }
}
