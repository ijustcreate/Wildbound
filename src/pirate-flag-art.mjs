const width=56,height=26,padding=5,frames=12;
const cache=[];
 // Ordered four-level Bayer threshold in fixed cloth coordinates, never a
 // per-frame random speckle. Keep contiguous dark/mid/light value masses.
 const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
 export function flagClothSample(x,phase){
  const u=x/(width-1),gust=.84+.16*Math.sin(phase);
  // Anchor stays stationary, wind travels toward a free hem with delayed
  // secondary ripple and progressively larger amplitude.
  const wave=Math.round((Math.sin(u*5.8-phase)*3.2+Math.sin(u*11-phase*2)*.85)*u*gust+u*1.3);
  const crease=Math.sin(u*11.2-phase*1.0+.36*Math.sin(u*6-phase));
  return {wave,crease};
 }
 const shades=['#222a39','#303846','#40454e','#59534e'];
const emblem=[
  '......########......',
  '.....##########.....',
  '....############....',
  '....###..##..###....',
  '....###..##..###....',
  '.....#####.####.....',
  '.......######.......',
  '.##....#.##.#....##.',
  '..##............##..',
  '...###........###...',
  '.....###....###.....',
  '.......######.......',
  '......###..###......',
  '...####......####...',
  '..##............##..',
  '.##..............##.'
];

function paintFrame(c,phase){
  for(let x=0;x<width;x++){
    const length=x/(width-1),tail=Math.max(0,x-width+10);
    const {wave,crease}=flagClothSample(x,phase);
    const top=(x===0?0:wave)+(x>2?1:0);
    const bottom=top+height-2-Math.floor(tail*.36);
    const end=x>=width-2;
    c.fillStyle='#1b2431';c.fillRect(x,top+padding,1,bottom-top+1);
    if(end)continue;
    const value=(crease+1)*1.5,level=Math.max(0,Math.min(3,Math.floor(value))),mix=value-level;
    c.fillStyle=shades[level];c.fillRect(x,top+padding+1,1,bottom-top-1);
    // Restrained dither only at fold boundaries, not across the emblem.
    if(mix>.38&&mix<.62&&level<3){
     c.fillStyle=shades[level+1];for(let y=top+padding+2;y<bottom+padding-1;y++)if((bayer[(y&3)*4+(x&3)]+.5)/16<mix*.40)c.fillRect(x,y,1,1);
    }
    if(x%9!==8){c.fillStyle='#5a5753';c.fillRect(x,top+padding+1,1,1);}
    if(x%9===5){c.fillStyle='#5d5147';c.fillRect(x,bottom+padding-1,1,1);}
    const glyph=x-16;
    if(glyph<0||glyph>=emblem[0].length)continue;
    c.fillStyle=crease<-.32?'#b8bec0':'#efe1b9';
    for(let y=0;y<emblem.length;y++)if(emblem[y][glyph]==='#')c.fillRect(x,top+padding+4+y,1,1);
  }
}

export function drawJollyRoger(c,hoist,time){
  const frame=Math.floor(Math.max(0,time)*10)%frames;
  const phase=frame/frames*Math.PI*2;
  let canvas=cache[frame];
  if(!canvas){
    if(typeof OffscreenCanvas==='function')canvas=new OffscreenCanvas(width,height+padding*2);
    else if(typeof document!=='undefined'){
      canvas=document.createElement('canvas');canvas.width=width;canvas.height=height+padding*2;
    }else{
      c.save();c.translate(Math.round(hoist.x),Math.round(hoist.y)-padding);paintFrame(c,phase);c.restore();return;
    }
    paintFrame(canvas.getContext('2d'),phase);cache[frame]=canvas;
  }
  c.drawImage(canvas,Math.round(hoist.x),Math.round(hoist.y)-padding);
}
