/** Original native elemental spirit motion on the existing editable creature
 * skeleton. Old leg joints remain legal editor/save channels, but the live
 * silhouette uses three independently animated lower-plume joints. */
export const ELEMENTAL_SPIRIT_REVISION=1;
export const isElementalSpirit=kind=>['fire_elemental','water_elemental','blaise'].includes(kind);
const TAU=Math.PI*2,clone=structuredClone;
const poses={
 pelvis:[0,-2,16],chest:[0,1,27],head:[0,3,38],
 shoulderL:[-10,1,28],elbowL:[-13,2,19],handL:[-13,5,13],
 shoulderR:[10,1,28],elbowR:[13,2,19],handR:[13,5,13],
 earL:[-6,3,38],earR:[6,3,38],eyeL:[-2.5,8,38],eyeR:[2.5,8,38],muzzle:[0,9,35],
 flameCrown:[0,2,48],flameL:[-10,0,32],flameR:[10,0,32],crest:[0,2,47],core:[0,6,26],
};
const trail={trailBase:['pelvis',0,-2,16],trailMid:['trailBase',0,-6,8],trailTip:['trailMid',1,-12,2]};
export const ELEMENTAL_SPIRIT_PALETTES=Object.freeze({
 fire_elemental:Object.freeze({outline:'#572633',shade:'#952f37',body:'#d8512f',light:'#ff9b42',face:'#ffd481',detail:'#fff2bb',eye:'#fff7da',energy:'#ff742d'}),
 water_elemental:Object.freeze({outline:'#23435c',shade:'#285d80',body:'#3a8ca8',light:'#64becb',face:'#a0e3dd',detail:'#d7f7f0',eye:'#f0ffff',energy:'#75d3e3'}),
 ice:Object.freeze({outline:'#344967',shade:'#485f90',body:'#719fc3',light:'#a4d2e1',face:'#d4edf4',detail:'#f4fcff',eye:'#f0fdff',energy:'#a6e8ff'}),
 blaise:Object.freeze({outline:'#49252f',shade:'#842d35',body:'#c34631',light:'#ff9241',face:'#ffd05c',detail:'#fff2a0',eye:'#fff7d1',energy:'#ffcf58'})
});
export function elementalVariant(actor,kind){
 return kind==='water_elemental'&&(actor?.wildSpawnBiome==='ice'||/^(ice|frost) elemental$/i.test(actor?.name||''))?'ice':kind;
}
function clip(model,action,loop,fps=12){
 const len=12,keys=Array.from({length:len},(_,frame)=>{
  const t=loop?frame/len:frame/(len-1),a=t*TAU,sway=Math.sin(a),bob=Math.sin(a)*.9;
  const j=Object.fromEntries(Object.keys(model.joints).map(n=>[n,[0,0,0]]));
  const move=['walk','run','float'].includes(action),moving=action==='run'?1:move?.67:0;
  const set=(n,x,y,z)=>{if(j[n])j[n]=[x,y,z]};
  const cast=action==='cast'||action==='attack'||action==='special',wind=action==='windup',recover=action==='recover',hurt=action==='hurt',death=action==='death',snared=action==='snared';
  const breathe=snared?0:move?Math.cos(a)*1.1:bob;
  const drawBack=wind?t:cast?Math.max(0,1-t*4):recover?(1-t)*.3:0;
  // Cast is already at contact on frame zero in the live fireball timer.
  // Follow through before returning to the normal buoyant arm swing.
  const strike=cast?(1-t)**1.7:0,charge=wind?Math.sin(t*Math.PI*.5):0,recoil=hurt?Math.sin(t*Math.PI):0,collapse=death?t:0;
  const torsoSway=sway*(move?1.5:.65);
  set('pelvis',torsoSway,-moving*1.8-drawBack*2,breathe-collapse*7);
  set('chest',torsoSway*.8,moving*2-drawBack*2+strike*3,breathe+charge*.8-collapse*8);
  set('head',torsoSway*.6,moving*2-drawBack*2+strike*3-recoil*3,breathe+charge-collapse*9);
  for(const [side,sgn]of [['L',-1],['R',1]]){
   const swing=Math.sin(a+sgn*Math.PI*.5)*(move?3.5:1.7);
   const armLift=cast?(side==='R'?strike*9:strike*4):wind?charge*5:0;
   const armReach=cast?(side==='R'?strike*13:strike*5):wind?-charge*4:0;
   set('shoulder'+side,sgn*(Math.sin(a)*.45+strike*.5),moving-drawBack,breathe-collapse*6);
   set('elbow'+side,sgn*(.5+moving*sway*.7+charge),swing*.65+armReach*.48,breathe+armLift*.55-collapse*5);
   set('hand'+side,sgn*(.8+moving*sway+charge),swing+armReach,breathe+armLift-collapse*5);
  }
  const drift=move?(action==='run'?7:4):0;
  set('trailBase',torsoSway,-moving*1.8,breathe-collapse*7);
  set('trailMid',Math.sin(a-.65)*(move?3.8:2),-drift*.6-drawBack*1.5,breathe*.5-collapse*3);
  set('trailTip',Math.sin(a-1.3)*(move?6:3),-drift-drawBack*3,Math.sin(a-1)*1.7-collapse*1.5);
  for(const n of ['core','flameCrown','crest','flameL','flameR','eyeL','eyeR','muzzle','earL','earR'])if(j[n]){
   const head=['flameCrown','crest','eyeL','eyeR','muzzle','earL','earR'].includes(n);
   const copy=j[head?'head':'chest'];set(n,copy[0]+(n==='flameCrown'||n==='crest'?Math.sin(a+.55)*1.3:0),copy[1],copy[2]+(n==='flameCrown'||n==='crest'?Math.sin(a*2)*1.5:0));
  }
  return {frame,joints:j}
 });
 return {fps,length:len,loop,keys};
}
export function elementalSpiritDefaults(base,kind=base.type){
 const m=clone(base);m.elementalSpiritRevision=ELEMENTAL_SPIRIT_REVISION;
 m.palette={...m.palette,...ELEMENTAL_SPIRIT_PALETTES[kind]};
 m.shape={...m.shape,bodyWidth:9.6,headRadius:5.4,limbWidth:3.8,tailWidth:5.5};
 for(const [name,position]of Object.entries(poses))if(m.joints[name])m.joints[name].position=[...position];
 for(const [name,[parent,...position]]of Object.entries(trail))m.joints[name]={parent,position};
 m.visibility??={};
 for(const n of ['hipL','kneeL','footL','hipR','kneeR','footR'])if(m.joints[n])m.visibility[n]=Array(8).fill(false);
 for(const n of Object.keys(trail))m.visibility[n]=Array(8).fill(true);
 for(const name of ['idle','walk','run','float','snared'])m.clips[name]=clip(m,name,true,name==='idle'?8:12);
 for(const name of ['cast','windup','attack','special','recover','hurt','death'])m.clips[name]=clip(m,name,false,name==='cast'?24:12);
 return m;
}
/** Upgrade only recognized legacy defaults, never discard custom imported
 * poses, colors or editor layers. Old files receive the additional channels
 * and missing clips, and stay valid alongside the old hidden leg channels. */
export function upgradeElementalSpiritRig(input,legacy,defaults){
 const m=clone(input);if(!m?.joints||!m.clips||m.elementalSpiritRevision===ELEMENTAL_SPIRIT_REVISION)return m;
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 m.visibility??={};m.palette??={};m.shape??={};
 for(const [n,v]of Object.entries(defaults.joints))if(!m.joints[n]||legacy&&same(m.joints[n],legacy.joints?.[n]))m.joints[n]=clone(v);
 for(const [n,v]of Object.entries(defaults.palette))if(m.palette[n]===undefined||legacy&&same(m.palette[n],legacy.palette?.[n]))m.palette[n]=v;
 for(const [n,v]of Object.entries(defaults.shape))if(m.shape[n]===undefined||legacy&&same(m.shape[n],legacy.shape?.[n]))m.shape[n]=v;
 for(const [n,v]of Object.entries(defaults.visibility))if(m.visibility[n]===undefined||legacy&&same(m.visibility[n],legacy.visibility?.[n]))m.visibility[n]=clone(v);
 for(const [n,v]of Object.entries(defaults.clips))if(!m.clips[n]||legacy&&same(m.clips[n],legacy.clips?.[n]))m.clips[n]=clone(v);
 for(const [name,action]of Object.entries(m.clips))for(const key of action.keys||[]){
  key.joints??={};
  const target=defaults.clips[name]?.keys[Math.min(defaults.clips[name].length-1,Math.round((key.frame||0)/Math.max(1,action.length-1)*(defaults.clips[name].length-1)))];
  for(const n of Object.keys(trail))if(!key.joints[n])key.joints[n]=clone(target?.joints[n]||[0,0,0]);
 }
 m.elementalSpiritRevision=ELEMENTAL_SPIRIT_REVISION;
 return m;
}
