const timber=['#806141','#8a6b46','#90724d','#785d41','#967650'];
const woodGrain=['#69533a','#9f8055','#a78a60','#765d3f','#b19464'];

function pixel(c,x,y,w,h,color){
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}

export function paintWildFootbridge(c,bridge){
  const {x,y,w,h}=bridge,horizontal=w>h;
  const left=x-w/2,top=y-h/2-10,length=horizontal?w:h,width=horizontal?h:w;
  const paint=(u,v,du,dv,color)=>horizontal?pixel(c,left+u,top+v,du,dv,color):pixel(c,left+v,top+u,dv,du,color);

  pixel(c,left-4,top+5,w+14,h+10,'#182b2a55');
  pixel(c,left-1,top+5,w+8,h+7,'#25302dcc');
  paint(0,-2,length,width+5,'#3f382c');
  paint(1,2,length-2,width-4,'#513e31');

  let plank=0;
  for(let u=3;u<length-3;plank++){
    const span=Math.min(length-3-u,14+((plank*17+bridge.x)%7));
    const dark=(plank*7+Math.floor(bridge.y/10))%timber.length;
    const board=timber[dark],grain=woodGrain[dark];
    const joint=Math.round(width*(plank%3===0?.34:plank%3===1?.60:.76));
    paint(u,4,span-1,width-8,board);
    paint(u,6,1,width-12,'#ad8c61');
    if(span>5){
      paint(u+2,joint,span-4,1,'#553f2e');
      paint(u+2,joint+1,span-4,1,'#987951');
      for(let i=0;i<3;i++){
        const v=9+(plank*19+i*41)%(width-20),long=10+(plank*11+i*7)%21;
        paint(u+3+i*2,v,1,Math.min(long,width-v-6),grain);
        if(i!==1)paint(u+6+i*2,v+3,1,Math.min(long*.4,width-v-7),'#70563b');
      }
      for(const at of [11,width-12]){
        paint(u+3,at,2,2,'#463c33');
        paint(u+2,at,1,1,'#a19a78');
      }
    }
    if(plank%7===3){
      paint(u+4,4,3,5,'#67734e');
      paint(u+5,7,1,7,'#7c8050');
      paint(u+6,width-10,1,5,'#586548');
    }
    u+=span;
  }

  // Edge sills, tenons and short outriggers are keyed to the same deck.
  for(const side of [0,width-5]){
    paint(0,side-1,length,7,'#4d3f31');
    paint(1,side,length-2,4,'#927854');
    paint(2,side,length-4,1,'#b09467');
    for(let u=0;u<length;u+=74){
      const span=Math.min(9,length-u);
      paint(u,side-2,span,9,'#55483a');
      paint(u,side-2,span,3,'#9e865e');
      paint(u,side+5,span,3,'#413b32');
      paint(u+2,side+2,2,2,'#b8a077');
    }
  }
  for(const end of [0,length-7]){
    paint(end,0,7,width,'#594734');
    paint(end+1,1,4,width-2,'#a48860');
    paint(end+1,8,1,width-16,'#bc9a6b');
    paint(end+4,9,2,width-18,'#6d553b');
  }
  if(bridge.id==='bayou'){
    // Set short timbers into the dry approach below the raised deck.
    for(let i=0;i<3;i++){
      const inset=3+i*5,span=width-2*inset,u=length+i*8;
      paint(u+3,inset-2,9,span+5,'#23291e55');
      paint(u,inset,10,span,'#493d30');
      paint(u,inset+1,7,span-2,timber[2-i]);
      paint(u,inset+2,1,span-4,'#b99b6a');
      paint(u+4,inset+12+i*17,1,19,woodGrain[i]);
      for(const v of [inset+5,width-inset-7])paint(u+3,v,2,2,'#47382b');
    }
  }
}
