// These temporary stamps share the existing world trail layer. A few small
// pixels are cheaper and read better at game scale than an extra emitter.
export const GROUND_FOOTFALL_LIFE=3.2;
const DUST_LIFE=.30;
const stamps={
  grass:{ink:'#283728',glint:'#82936a',dust:'#adb48a'},
  dirt:{ink:'#634730',glint:'#ba9765',dust:'#e1bb83'},
  sand:{ink:'#8d6a44',glint:'#e3c69a',dust:'#efd5a4'},
  mud:{ink:'#554338',glint:'#94775a'},
  gravel:{ink:'#504b43',glint:'#b0a185',dust:'#cbb79a'},
};
const tiles={grass:'grass',marsh_grass:'mud',dirt:'dirt',path:'gravel',gravel:'gravel',sand:'sand',mud:'mud'};

export function groundFootfallMaterial(surface,{trail=false,sand=false}={}){
  if(!Object.hasOwn(tiles,surface))return null;
  if(sand&&surface==='grass')return 'sand';
  if(trail&&surface==='grass')return 'dirt';
  return tiles[surface];
}

const soles=Array.from({length:8},(_,turn)=>{
 const a=turn*Math.PI/4,dx=Math.cos(a),dy=Math.sin(a);
 const rotate=(x,y)=>[Math.round(x*dx-y*dy),Math.round(x*dy+y*dx)];
 return {
  heel:[[-3,0],[-2,-1],[-2,0],[-2,1]].map(([x,y])=>rotate(x,y)),
  toe:[[0,0],[1,-1],[1,0],[1,1],[2,-1],[2,0]].map(([x,y])=>rotate(x,y)),
  lip:[rotate(2,1),rotate(3,0)],dx,dy,
 };
});

export function drawGroundFootfall(c,mark,age){
 const style=stamps[mark.foley];
 if(!style||age<0||age>=GROUND_FOOTFALL_LIFE)return;
 const heading=(Math.round(mark.angle/(Math.PI/4))+8)%8;
 const {heel,toe,lip,dx,dy}=soles[heading];
 const x=Math.round(mark.x),y=Math.round(mark.y);
 const fade=(1-age/GROUND_FOOTFALL_LIFE)**2;
 const alpha=c.globalAlpha;
 c.globalAlpha=alpha*fade*.51;c.fillStyle=style.ink;
 for(const [ox,oy] of heel)c.fillRect(x+ox,y+oy,1,1);
 for(const [ox,oy] of toe)c.fillRect(x+ox,y+oy,1,1);
 c.globalAlpha=alpha*fade*.34;c.fillStyle=style.glint;
 for(const [ox,oy] of lip)c.fillRect(x+ox,y+oy,1,1);
 if(mark.dust&&style.dust&&age<DUST_LIFE){
  const t=age/DUST_LIFE,side=mark.side??1;
  const ox=x-dx*(2+t*5),oy=y-dy*(2+t*5),lift=t*4;
  c.globalAlpha=alpha*(1-t)*.55;c.fillStyle=style.dust;
  c.fillRect(Math.round(ox-dy*side),Math.round(oy+dx*side-lift),2,1);
  c.fillRect(Math.round(ox+dy*side*(2+t*3)),Math.round(oy-dx*side*(2+t*3)-lift),1,1);
  if(mark.running)c.fillRect(Math.round(ox-dx*(t*4+2)),Math.round(oy-dy*(t*4+2)-lift*t),1,1);
 }
 c.globalAlpha=alpha;
}

// Use the existing terrain recordings and SFX bus; make listening read like
// two different feet, without adding a second sample to any one contact.
export function groundedPatterCue(cue,material,beat,walking,alley=false){
 if(!cue)return null;
 const light=!!(beat&1);
 return {...cue,key:`${alley?'diagon-':'world-'}step:${material}`,
  group:'footsteps',priority:25,polyphony:4,cooldown:alley?95:70,
  gain:(cue.gain??.13)*(walking?(light?.69:.84):(light?.83:1)),
  rate:(cue.rate??1)*(light?1.07:.98),
  maxDuration:Math.min(cue.maxDuration??.40,material==='water'?.40:.28)};
}
