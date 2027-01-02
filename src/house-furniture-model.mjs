const wood = ['#372c26','#714e34','#a77b4f','#d4ac76'];
const frame = ['#302923','#523d32','#816043','#b69368'];
const brass = ['#544236','#88653e','#ba8e50','#e2c47f'];
const linen = ['#81715f','#b2a485','#d9caaa','#f2e5bf'];
const blue = ['#293f48','#45636b','#719291','#a5bdb0'];
const green = ['#2c433a','#456750','#719073','#a1bc93'];
const rose = ['#4f3037','#78474b','#9f6556','#c99372'];
const steel = ['#263839','#4b6467','#8aa49e','#cddcbd'];
const clay = ['#55392c','#895a44','#bd805b','#dfa97d'];
const foliage = ['#293e31','#486340','#6b8853','#9eab6a'];
const books = [rose,blue,green,brass,linen];
export const houseFurnitureKinds = new Set(['dog_basket','rocker','toilet','shower','porch_post','chair','table','bench','desk','sofa','bed','bookcase','piano','dresser',
  'counter','sink','stove','chest','rug','plant','lamp','ceiling_light','mailbox','garage_button','wrapped_gift']);

export function houseSinkGeometry(w,d){
  const inset=Math.min(5,Math.floor(Math.min(w,d)/4));
  const spoutY=Math.min(9,d-inset-3);
  return {
    basin:{x:inset,y:inset,w:w-inset*2,d:d-inset*2,z:18},
    faucet:{x:Math.min(w-4,w*.49),y:Math.min(2,spoutY-1),w:4,spoutY,spoutDepth:3,spoutZ:24},
  };
}

export function houseStoveBurners(w,d){
  const radius=Math.min(w,d)*.14;
  return [.26,.69].flatMap(v=>[.27,.72].map(u=>({x:w*u,y:d*v,z:20,radius})));
}

export const sofaSeatCount=w=>w===90?3:Math.max(2,Math.round(w/39));
export const HOUSE_SOFA_CUSHION_HEIGHT = 12;
export function houseSofaBackAndArms(w,d){
  return [
    {x:0,y:1,w,d:d*.32,z:23},
    ...[0,w-9].map(x=>({x,y:d*.18,w:9,d:d*.72,z:16})),
  ];
}

export const housePlantPotRadius=(w,d)=>Math.min(w,d)*.34;

export const rugPatterns=['Amber diamonds','Pine stars','Tide medallion','Woven checks','Rose lattice'];
export function houseFurnitureModel(kind,w,d,opened,rugPattern=0,picnicTable=false){
  const layers = [];
  function pixel(z,x,y,width,depth,color){
    if(width>0&&depth>0)(layers[z]??=[]).push([x-w/2,y-d/2,width,depth,color]);
  }
  function box(x,y,width,depth,z,height,ramp){
    for(let i=0;i<height;i++){
      const top=i===height-1, level=z+i;
      pixel(level,x,y,width,depth,ramp[0]);
      pixel(level,x+1,y+1,width-2,depth-2,top?ramp[2]:ramp[1]);
      pixel(level,x+1,y+1,width-2,1,top?ramp[3]:ramp[1]);
      if(top)pixel(level,x+1,y+2,1,depth-3,ramp[3]);
      else if(height>=5){
        pixel(level,x+width-1,y+2,1,depth-3,ramp[1]);
        pixel(level,x+2,y+depth-1,width-4,1,ramp[1]);
      }
    }
  }
  function oval(x,y,rx,ry,z,height,ramp){
    for(let row=Math.ceil(-ry);row<ry;row++){
      const v=(row+.5)/ry;
      if(Math.abs(v)>=1)continue;
      const r=Math.max(1,Math.round(rx*Math.sqrt(1-v*v)));
      for(let i=0;i<height;i++)pixel(z+i,x-r,y+row,r*2,1,ramp[i===height-1?(row<0?3:2):row<0?1:0]);
    }
  }
  function legs(rise,peg=4){
    for(const x of [2,w-peg-2])for(const y of [2,d-peg-2])box(x,y,peg,peg,0,rise,frame);
  }
  function apron(x,z,width,height,color){
    for(let i=0;i<height;i++)pixel(z+i,x,d-2,width,2,color);
  }
  function grain(z,x=3,y=3,width=w-6,depth=d-6){
    for(let row=0;row<depth;row+=7){
      pixel(z,x,y+row,width,1,wood[1]);
      const offset=(row*13)%Math.max(1,width-12);
      pixel(z,x+offset,y+row+2,Math.min(11,width-offset),1,'#e9c48566');
    }
  }
  function cabinet(rise,top){
    legs(4);
    box(1,1,w-2,d-2,3,rise-3,frame);
    const count=Math.max(1,Math.floor(w/24)), span=(w-8)/count;
    for(let i=0;i<count;i++){
      const x=4+i*span;
      apron(x,6,span-2,rise-8,wood[0]);
      apron(x+1,7,span-4,rise-10,wood[2]);
      apron(x+span*.57,rise-6,3,2,brass[3]);
    }
    box(0,0,w,d,rise,3,top);
  }

  switch(kind){
    case 'porch_post':
      box(0,0,w,d,0,6,frame);
      box(3,3,w-6,d-6,6,32,wood);
      box(0,0,w,d,38,5,wood);
      break;
    case 'toilet': {
      const china=['#52636b','#94abae','#d9e4d9','#fffcec'];
      // Rear cistern, chrome lever and a stepped porcelain foot and seat.
      box(2,1,w-4,9,0,25,china);
      box(1,0,w-2,11,25,3,china);
      box(w-7,8,5,4,21,2,brass);
      oval(w/2,d*.58,w*.33,d*.29,0,3,china);
      oval(w/2,d*.54,w*.25,d*.21,3,6,china);
      oval(w/2,d*.6,w*.39,d*.32,9,4,china);
      oval(w/2,d*.6,w*.46,d*.36,13,3,china);
      oval(w/2,d*.6,w*.32,d*.24,16,1,steel);
      oval(w/2,d*.6,w*.24,d*.18,17,1,blue);
      break;
    }
    case 'shower':
      box(0,0,w,d,0,4,steel);
      box(4,4,w-8,d-8,4,1,linen);
      for(let i=8;i<w-8;i+=12)pixel(5,i,4,1,d-8,linen[1]);
      for(let i=8;i<d-8;i+=12)pixel(5,4,i,w-8,1,linen[1]);
      oval(w/2,d/2,5,5,6,1,steel);
      for(const y of [0,d-4])box(0,y,w,4,4,10,steel);
      box(w-5,0,5,d,4,10,steel);
      box(w-10,d/2-2,4,4,5,32,steel);
      box(w-25,d/2-2,18,4,36,3,steel);
      oval(w-26,d/2,7,6,33,5,steel);
      break;
    case 'table':
    case 'bench':
    case 'desk': {
      const rise=kind==='bench'?8:13;
      legs(rise,kind==='bench'?5:4);
      box(2,2,w-4,d-4,rise-3,3,frame);
      box(0,0,w,d,rise,4,wood);
      grain(rise+3);
      if(kind==='bench'&&!picnicTable){
        for(const x of [2,w-6])box(x,2,4,4,rise,15,wood);
        box(1,1,w-2,4,rise+8,4,wood);
        box(0,1,w,5,rise+13,3,wood);
      }else if(kind==='desk'){
        box(w*.68,2,w*.28,d-4,4,9,frame);
        apron(w*.72,7,w*.18,4,wood[2]);
        apron(w*.77,10,4,2,brass[3]);
        box(w*.17,d*.32,w*.39,d*.38,17,1,green);
      }
      break;
    }
    case 'dog_basket': {
      // Willow ribs around a recessed, piped cushion.
      const x=w/2,y=d/2;
      oval(x,y,x,y,0,4,frame);
      oval(x,y,x-1,y-1,4,2,wood);
      oval(x,y,x-3,y-3,6,2,linen);
      oval(x,y,x-4,y-4,8,2,rose);
      for(let i=0;i<36;i++){
        const a=i*Math.PI/18,dx=Math.round((x-2)*Math.cos(a)),dy=Math.round((y-2)*Math.sin(a));
        const rise=dy>0?2:6;
        box(x+dx-1,y+dy-1,3,3,4,rise,i%2?wood:frame);
        pixel(4+rise,x+dx-1,y+dy-1,3,2,wood[3]);
      }
      box(x-3,d-2,6,2,3,4,brass);
      pixel(6,x-1,d-2,2,1,brass[3]);
      break;
    }
    case 'rocker':
      for(const x of [2,w-5]){
        for(let j=-6;j<d+6;j++){
          const z=Math.floor(((j-d/2)/8)**2);
          pixel(z,x,j,3,1,frame[0]);pixel(z+1,x,j,3,1,wood[2]);
          if(j<3||j>d-4)pixel(z+2,x,j,3,1,wood[3]);
        }
        box(x,1,3,4,21,7,frame);
        box(x,2,3,d-3,13,2,wood);
        box(x,d-5,3,3,8,6,frame);
      }
      box(0,1,w,4,25,3,wood);
      // The rocker shares its joinery with the standard house chair.
    case 'chair':
      legs(8,3);
      box(1,2,w-2,d-3,7,3,wood);
      box(3,4,w-6,d-7,10,2,kind==='rocker'?rose:linen);
      for(const x of [1,w-4])box(x,1,3,4,7,15,frame);
      box(2,1,w-4,3,14,4,wood);
      for(const x of [w*.31,w*.65])box(x,2,2,2,17,5,wood);
      box(0,0,w,4,21,3,wood);
      break;
    case 'sofa': {
      legs(4,5);
      box(1,2,w-2,d-3,3,6,frame);
      for(const part of houseSofaBackAndArms(w,d))box(part.x,part.y,part.w,part.d,8,part.z-7,green);
      const count=sofaSeatCount(w), span=(w-18)/count;
      for(let i=0;i<count;i++){
        const x=9+i*span;
        box(x,d*.31,span-1,d*.58,9,HOUSE_SOFA_CUSHION_HEIGHT-8,green);
        pixel(HOUSE_SOFA_CUSHION_HEIGHT,x+3,d*.77,span-7,1,green[3]);
        box(x+span*.17,d*.27,span*.39,7,13,6,i%2?linen:blue);
      }
      break;
    }
    case 'bed': {
      legs(5,6);
      box(0,1,w,d-2,4,5,frame);
      box(3,5,w-6,d-9,8,4,linen);
      box(0,0,w,6,5,20,wood);
      box(2,1,w-4,4,12,8,frame);
      box(0,d-5,w,5,4,11,wood);
      const count=w>=64?2:1, span=(w-12)/count;
      for(let i=0;i<count;i++)box(7+span*i,8,span-2,Math.min(22,d*.24),12,4,linen);
      const fold=Math.floor(d*.37);
      box(4,fold,w-8,d-fold-6,12,4,blue);
      box(4,fold+1,w-8,4,15,2,linen);
      for(let x=10;x<w-8;x+=8)for(let y=fold+9;y<d-11;y+=8)pixel(16,x,y,3,1,blue[3]);
      break;
    }
    // Upright walnut case, brass lid hinge and front-facing ivory keyboard.
    case 'piano': {
      const walnut=['#282026','#493138','#67474a','#97705c'];
      const depth=Math.round(d*.65);
      for(const x of [2,w-6]){
        box(x,2,4,4,0,5,walnut);
        box(x,d-5,4,4,0,17,walnut);
        box(x-1,d-6,6,5,0,3,frame);
        box(x-1,depth-1,6,d-depth,13,4,walnut);
      }
      box(1,1,w-2,depth,4,26,walnut);
      box(0,0,w,depth+2,30,3,walnut);
      pixel(33,3,3,w-6,1,brass[2]);
      box(0,depth,w,d-depth,16,4,walnut);
      const count=Math.max(7,Math.floor((w-8)/3)),stride=(w-8)/count;
      for(let i=0;i<count;i++){
        const key=4+i*stride;
        pixel(20,key,depth+1,stride-.6,d-depth-3,linen[3]);
        if(![2,6].includes(i%7))pixel(21,key+stride-1,depth,2,(d-depth)*.55,frame[0]);
      }
      for(const x of [w/2-5,w/2,w/2+5])box(x,d-7,3,6,1,2,brass);
      break;
    }
    case 'bookcase':
      box(0,1,w,d-2,0,4,wood);
      box(1,1,w-2,Math.max(3,d*.32),4,28,frame);
      for(const x of [1,w-4])box(x,1,3,d-2,4,28,wood);
      for(const z of [4,13,22]){
        box(2,3,w-4,d-4,z,2,wood);
        for(let x=5;x<w-7;x+=5){
          const ramp=books[(x/5+z)%books.length], tall=4+(x+z)%3,by=d-8-(x%2);
          box(x,by,4,5,z+2,tall,ramp);
          for(const band of [z+3,z+tall])pixel(band,x+1,by+4,2,1,'#c7a46c');
          pixel(z+tall+1,x+1,by+1,2,3,'#dfc99f');
          pixel(z+tall+1,x+1,by+4,2,1,ramp[3]);
        }
      }
      box(0,0,w,d,31,3,wood);
      grain(33);
      break;
    case 'dresser':
    case 'counter':
      cabinet(kind==='dresser'?22:17,kind==='dresser'?wood:linen);
      break;
    case 'sink': {
      const {basin,faucet}=houseSinkGeometry(w,d);
      cabinet(14,steel);
      box(1,1,w-2,d-2,17,2,steel);
      box(basin.x,basin.y,basin.w,basin.d,basin.z,1,blue);
      pixel(basin.z,w/2-1,d*.56,3,2,steel[0]);
      box(faucet.x,faucet.y,faucet.w,4,basin.z,faucet.spoutZ-basin.z+3,steel);
      box(faucet.x,faucet.y+1,faucet.w,faucet.spoutY+2-(faucet.y+1),faucet.spoutZ+2,2,steel);
      box(faucet.x,faucet.spoutY,faucet.w,faucet.spoutDepth,faucet.spoutZ,3,steel);
      break;
    }
    case 'stove':
      cabinet(16,steel);
      apron(w*.16,7,w*.68,7,steel[0]);
      apron(w*.22,8,w*.56,4,blue[1]);
      apron(w*.23,13,w*.54,1,steel[3]);
      for(const x of [w*.22,w*.42,w*.62,w*.8])apron(x,16,2,2,brass[3]);
      for(const {x,y,z,radius} of houseStoveBurners(w,d)){
        oval(x,y,radius,radius*.83,z-1,1,blue);
        oval(x,y,radius*.56,radius*.47,z,1,steel);
        pixel(z,x-1,y-1,3,2,steel[0]);
      }
      break;
    case 'chest':
      legs(3);
      box(1,1,w-2,d-2,2,10,frame);
      box(0,0,w,d,12,3,wood);
      if(opened){
        box(3,4,w-6,d-7,14,1,frame);
        box(1,1,w-2,5,13,14,wood);
        box(2,2,w-4,4,26,2,brass);
      }else{
        box(3,2,w-6,d-4,15,3,wood);
        box(5,4,w-10,d-8,18,2,wood);
        grain(19,5,4,w-10,d-8);
      }
      for(const x of [w*.17,w*.8])apron(x,4,3,10,brass[2]);
      apron(w*.5-3,9,6,6,brass[3]);
      apron(w*.5-1,10,2,2,frame[0]);
      break;
    case 'rug': {
      const yarn=[rose,green,blue,frame,rose][rugPattern]||rose;
      const ink=(x,y,width,height,color)=>pixel(1,x,y,width,height,color);
      ink(1,1,w-2,d-2,yarn[0]);ink(2,2,w-4,d-4,yarn[2]);
      for(const y of [4,d-5])ink(4,y,w-8,1,brass[3]);
      for(const x of [4,w-5])ink(x,4,1,d-8,brass[3]);
      for(let x=7;x<w/2;x+=3)for(const y of [0,d-2]){
        ink(x,y,1,2,linen[2]);ink(w-1-x,y,1,2,linen[2]);
      }
      // Mirror the woven quarter, including the center pixels of odd-sized rugs.
      const period=rugPattern===1?20:16;
      const nx=Math.max(1,Math.floor((w-10)/period)),ny=Math.max(1,Math.floor((d-10)/period));
      for(let y=6;y<d/2;y++){
        let start=6,last;
        for(let x=6;x<=Math.ceil(w/2);x++){
          const u=Math.abs(((x+.5-5)*nx/(w-10))%1-.5);
          const v=Math.abs(((y+.5-5)*ny/(d-10))%1-.5);
          let color;
          if(rugPattern===1){
            if(u+v<.28||Math.max(u,v)<.19)color=linen[2];
            if(u+v<.12)color=brass[1];
          }else if(rugPattern===2){
            const r=(w/2-x-.5)/(w/2-5)+(d/2-y-.5)/(d/2-5);
            if(r<.85)color=r>.78||r<.22?brass[3]:r>.68||r<.39?yarn[1]:linen[2];
            else if(r>1.35&&u+v<.21)color=linen[2];
          }else if(rugPattern===3){
            if((u<.22)!==(v<.22))color=brass[2];
            if(u<.1&&v<.1)color=linen[2];
          }else if(rugPattern===4){
            if(Math.abs(u+v-.5)<.055)color=brass[3];
            if(u+v<.17)color=yarn[1];
          }else if(u+v<.25)color=v<.06&&u<.12?blue[1]:brass[2];
          if(x>=w/2)color=undefined;
          if(color===last)continue;
          if(last)for(const a of [start,w-x])for(const b of [y,d-1-y])ink(a,b,x-start,1,last);
          start=x;last=color;
        }
      }
      break;
    }
    case 'plant': {
      const x=w/2,y=d/2,r=housePlantPotRadius(w,d);
      for(let z=0;z<11;z++)oval(x,y,r*(.72+z*.027),r*(.62+z*.024),z,1,clay);
      // Glazed band and raised lip around a recessed bed of soil.
      oval(x,y,r*.94,r*.82,7,2,blue);
      oval(x,y,r,r*.87,10,3,clay);
      oval(x,y,r*.80,r*.60,13,1,frame);
      // Curved stems fan out from the centre. Each blade folds across a
      // lighter midrib and tapers again beyond the crest of its arch.
      const leaf=['#193e35','#296044','#4f9051','#90bd5d','#c8d97c'];
      const spread=Math.min(1.45,r/7.5);
      for(const [dx,dy,rise,dip] of [[-11,-4,10,5],[10,4,9,5],[3,-10,13,3],
        [-6,8,10,6],[12,-3,15,5],[-10,2,17,5],[5,8,15,6],[-4,-6,21,2],[5,1,20,3]]){
        for(let i=0;i<=16;i++){
          const t=i/16,u=Math.round(x+dx*t*spread),v=Math.round(y+dy*t*spread);
          const z=14+Math.round(rise*(2*t-t*t)-dip*t*t*t);
          const size=1+Math.round(2.5*spread*Math.max(0,Math.sin((t-.24)*4.1)));
          const light=dx<0?1:0;
          pixel(z,u-size,v-size,2*size,2*size,leaf[0]);
          pixel(z+1,u-size,v-size,2*size-1,size,leaf[2+light]);
          pixel(z+1,u-size+1,v,2*size-1,size,leaf[1+light]);
          if(i>5)pixel(z+2,u-1,v-1,2,1,leaf[3+light]);
        }
      }
      break;
    }
    case 'lamp':
    case 'ceiling_light': {
      const x=w/2,y=d/2,r=Math.min(w,d)*.32;
      oval(x,y,r*.8,r*.58,0,3,brass);
      box(x-1.5,y-1.5,3,3,3,15,brass);
      for(let z=17;z<=25;z++)oval(x,y,r*(1-(z-17)*.046),r*(.78-(z-17)*.033),z,1,linen);
      oval(x,y,r*.46,r*.32,26,1,brass);
      break;
    }
    case 'mailbox': {
      box(w*.39,d*.46,w*.22,d*.19,0,17,wood);
      box(2,3,w-4,d-6,16,9,blue);
      box(3,3,w-6,d-6,25,3,blue);
      box(5,4,w-10,d-8,28,2,blue);
      apron(w*.19,20,w*.62,1,blue[0]);
      apron(w*.40,21,w*.21,1,steel[3]);
      box(w-3,d*.51,2,3,20,12,rose);
      box(w-3,d*.30,2,d*.24,29,3,rose);
      if(w<=16)layers.splice(3,8);
    }
      break;
    case 'garage_button':
      box(1,1,w-2,d-2,0,5,steel);
      box(w*.25,d*.25,w*.5,d*.5,5,2,rose);
      pixel(6,w*.30,d*.28,w*.27,1,brass[3]);
      break;
    case 'wrapped_gift':
      if(opened){
        box(1,d*.55,w-2,d*.38,0,2,rose);
        for(const x of [w*.2,w*.71])box(x,d*.57,2,d*.29,2,1,brass);
      }else{
        box(1,1,w-2,d-2,0,10,rose);
        box(0,0,w,d,10,3,rose);
        for(let z=1;z<=12;z++){
          pixel(z,w/2-1,d-1,3,1,brass[2]);
          pixel(z,w-1,d/2-1,1,3,brass[2]);
        }
        pixel(12,w/2-1,0,3,d,brass[3]);
        pixel(12,0,d/2-1,w,3,brass[3]);
        for(const x of [w*.29,w*.53])oval(x,d/2,Math.max(2,w*.12),2,13,3,brass);
        box(w/2-2,d/2-2,4,4,15,2,brass);
      }
      break;
  }
  return Array.from(layers,layer=>layer||[]);
}
