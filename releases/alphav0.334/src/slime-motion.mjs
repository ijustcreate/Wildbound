import source from './slime-data.mjs';
import { poseAt, projectPoint, facingIndex } from './player-motion.mjs';
import { pixelPolygon, pixelLine } from './pixel-shapes.mjs';
import { paintLayers } from './render-order.mjs';
import { validateSprite } from './pixels.mjs';

export const SLIME_BIOMES = Object.freeze(['forest','desert','ice','temple','beach','graveyard','house']);
const palettes = {
  forest: { body:'#72b936', shade:'#2b7139', light:'#aee64a', highlight:'#e8f995', outline:'#193e2e', eyes:'#fff2a1', mouth:'#235036', accent:'#d1ee68' },
  desert: { body:'#dc8a32', shade:'#985033', light:'#f2c54c', highlight:'#fff0a0', outline:'#593d2b', eyes:'#fff0a4', mouth:'#693d2c', accent:'#ffe08a' },
  ice: { body:'#398dc2', shade:'#274c89', light:'#70d9e7', highlight:'#d9ffff', outline:'#1c355d', eyes:'#f4ffdb', mouth:'#294875', accent:'#c2f7ff' },
  temple: { body:'#3b9b67', shade:'#285849', light:'#91d16a', highlight:'#ffe274', outline:'#244137', eyes:'#fff09a', mouth:'#21463b', accent:'#e0c751' },
  beach: { body:'#27aeb0', shade:'#286e78', light:'#75e0cf', highlight:'#d2fff0', outline:'#204858', eyes:'#fff2aa', mouth:'#24515c', accent:'#f2b978' },
  graveyard: { body:'#7354a0', shade:'#3d376e', light:'#a79bdb', highlight:'#d8f6a0', outline:'#292c51', eyes:'#eaffae', mouth:'#253a50', accent:'#8ee27a' },
  house: { body:'#a8587b', shade:'#623d67', light:'#e28ba6', highlight:'#ffe6a2', outline:'#46334b', eyes:'#fff0b4', mouth:'#4e3457', accent:'#9bd36c' },
};
export const SLIME_PALETTES = palettes;

export const defaultSlimeMotion = () => structuredClone(source);
export const slimeMotion = defaultSlimeMotion();
export let slimeRevision = 0;
export function validateSlimeMotion(m) {
  if (!m || m.type !== 'slime' || !m.joints || !m.clips || !m.clips.idle || !m.clips.run || !m.clips.attack || !m.clips.death) return false;
  for (const [name, base] of Object.entries(source.joints)) {
    if (!Array.isArray(m.joints[name]?.position) || m.joints[name].position.length !== 3 || !m.joints[name].position.every(Number.isFinite)) return false;
    for (const clip of Object.values(m.clips)) for (const key of clip.keys || [])
      if (key.joints?.[name] && (!Array.isArray(key.joints[name]) || key.joints[name].length !== 3 || !key.joints[name].every(Number.isFinite))) return false;
  }
  return Object.values(m.clips).every(c => Number.isFinite(c.fps) && c.fps > 0 && c.keys?.length >= 2);
}
export function replaceSlimeMotion(model) {
  if (!validateSlimeMotion(model)) throw Error('Invalid slime animation rig');
  const next = structuredClone(model);
  for (const key of Object.keys(slimeMotion)) delete slimeMotion[key];
  Object.assign(slimeMotion, next);
  slimeRevision++;
}
export const loadSlimeArt = () => Promise.resolve(true);
export const slimeArtStatus = () => ({ loaded:true, failed:false });

export function slimeAction(actor) {
  if (actor.hp <= 0) return 'death';
  if (actor.animationAction) return actor.animationAction;
  if (actor.flash > 0 || actor.hit > 0) return 'hurt';
  if (actor.state === 'windup' || actor.state === 'attack' || actor.attack > 0) return actor.attackVariant ? 'attack_alt' : 'attack';
  if (actor.moving) return actor.walking ? 'walk' : 'run';
  return 'idle';
}
export function slimeFrame(actor, time, model = slimeMotion) {
  const action = slimeAction(actor), clip = model.clips[action] || model.clips.idle;
  if (Number.isFinite(actor.playerFrame)) return actor.playerFrame;
  if (action === 'death') return Math.min(1, (actor.deathTime || actor.deathTimer || 0) / 1.8) * (clip.length - 1);
  if (Number.isFinite(actor.poseTime)) return Math.max(0, Math.min(1, actor.poseTime)) * (clip.length - 1);
  return actor.moving ? ((actor.step || 0) / 13) * (clip.length - 1) : time * clip.fps;
}

function ring(center, radius, height, d, count=24) {
  return Array.from({length:count},(_,i)=>{
    const a=(i/count)*Math.PI*2, r=Math.cos(a)*radius;
    return projectPoint([center[0]+r,center[1]+Math.sin(a)*radius*.78,center[2]+height],d);
  });
}
function translated(p, dx,dy,dz=0) { return [p[0]+dx,p[1]+dy,p[2]+dz]; }
function drawSparkle(c,x,y,color,size=2) {
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),size,size);
  if(size>2)c.fillRect(Math.round(x+size),Math.round(y+1),1,Math.max(1,size-2));
}
// A small gel body keeps approximately constant volume while compressing
// against real contact, stretching on rise/fall, and rounding at the apex.
// Physics remains entirely in jumping.mjs; the shape only follows its state.
export function slimeJumpShape(actor){
 if(actor.kind!=='slime'||actor.wildSlimeRole==='boss'||actor.hp<=0)return {wide:1,tall:1,phase:'ordinary'};
 const fit=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=fit(x);return x*x*(3-2*x);};let tall=1,phase='rest';
 if((actor.jumpHeight||0)>0){const age=actor.jumpAge||0,velocity=actor.jumpVelocity||0,launch=Math.max(1,actor.jumpLaunchVelocity||125);
  if(age<.065){const t=ease(age/.065);tall=.70+(1.65-.70)*t;phase='takeoff';}
  else if(velocity>0){tall=1.42+.25*ease(velocity/launch);phase='rise';}
  else {const speed=Math.abs(velocity)/launch;tall=1.42+.15*ease(speed);phase=speed<.14?'apex':'fall';}
 }else if(actor.landTime>0){const t=ease(1-fit(actor.landTime/.22));tall=.64+.36*t;phase='land';}
 return {wide:1/Math.sqrt(tall),tall,phase};
}
export function drawSlime(c, actor, time, model=slimeMotion, suppliedPose=null) {
  const action=slimeAction(actor), d=facingIndex(actor.faceX,actor.faceY), pose=structuredClone(suppliedPose||poseAt(model,action,slimeFrame(actor,time,model)));
  if(actor.moving&&['walk','run'].includes(action)){const wobble=Math.sin((actor.step||time*10)*.72)*1.8;for(const key of ['core','crest','rimL','rimR','gelL','gelR'])if(pose[key])pose[key][0]+=wobble;}
  const p=Object.fromEntries(Object.entries(pose).map(([name,v])=>[name,projectPoint(v,d)]));
  const biome=SLIME_BIOMES.includes(actor.slimeBiome)?actor.slimeBiome:'forest';
  const pal={...palettes[biome]};
  if(biome==='forest')for(const name of Object.keys(pal))if(model.palette?.[name])pal[name]=model.palette[name];
  const deformation=slimeJumpShape(actor),size=(model.shape?.width||21)*deformation.wide,height=(model.shape?.height||40)*(actor.hp<=0 ? .15 : 1)*deformation.tall;
  const core=pose.core, top=pose.crest, q=[];
  const add=(id,bones,depth,fn)=>q.push({id,bones,depth,fn});
  const silhouette=()=>pixelPolygon(c,ring(core,size,height*.14,d),pal.outline);
  const shadow=()=>pixelPolygon(c,ring(core,size*.88,height*.18,d),pal.shade);
  const body=()=>pixelPolygon(c,ring(core,size*.75,height*.29,d),pal.body);
  const dome=()=>pixelPolygon(c,ring(core,size*.59,height*.39,d),pal.light);
  const crown=()=>{
    // Keep the upper lobe embedded in the dome; donor crest travel only adds a bounded wobble.
    const wobble=v=>Math.max(-size*.12,Math.min(size*.12,v*.1));
    const center=[core[0]+wobble(top[0]-core[0]),core[1]+wobble(top[1]-core[1]),core[2]];
    pixelPolygon(c,ring(center,size*.39,height*.43,d),pal.body);
    const a=projectPoint(translated(center,-size*.25,0,height*.47),d);
    drawSparkle(c,a.x,a.y,pal.highlight,3);
  };
  add('Slime body',['core','rimL','rimR'],p.core.depth-1,silhouette);
  add('Slime shadow band',['core','rimL','rimR'],p.core.depth,shadow);
  add('Slime gel body',['core','crest'],p.core.depth+1,body);
  add('Slime light band',['crest'],p.crest.depth+2,dome);
  add('Slime crown highlight',['crest'],p.crest.depth+5,crown);
  const eyes=()=>{
    for(const name of ['eyeL','eyeR']){
      if(model.visibility?.[name]?.[d]===false)continue;
      const side=name==='eyeL'?1:-1;
      // Embedded eyes follow the gel surface. The back of each eye is a muted seed visible through the dome.
      const rest=model.joints[name].position,travel=pose[name][2]-core[2]-rest[2];
      const eye=projectPoint(translated(core,side*size*.37,size*.42,height*.32+Math.max(-2,Math.min(2,travel*.15))),d);
      const x=Math.round(eye.x),y=Math.round(eye.y);
      const angle=d*Math.PI/4,front=.8*Math.cos(angle)+side*.6*Math.sin(angle);
      if(front<-.25){
        c.fillStyle=pal.shade;c.fillRect(x-1,y-1,3,3);
        c.fillStyle=pal.body;c.fillRect(x-1,y-2,2,1);
        continue;
      }
      const small=actor.kind==='slime'&&actor.wildSlimeRole!=='boss',width=front>.4?6:4,left=x-Math.floor(width/2);
      c.fillStyle=pal.outline;c.fillRect(left+1,y-4,width-2,1);c.fillRect(left,y-3,width,6);c.fillRect(left+1,y+3,width-2,1);
      c.fillStyle=pal.eyes;c.fillRect(left+1,y-3,width-2,5);
      c.fillStyle=pal.mouth;c.fillRect(x+(d>4?0:-1),y-1,2,small?2:3);
      c.fillStyle=pal.highlight;c.fillRect(x-1,y-3,2,1);
    }
  };
  add('Slime eyes',['eyeL','eyeR'],p.core.depth+20,eyes);
  const detail=()=>{
    const mark=(x,y,color,w=2,h=2)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
    const front=projectPoint(translated(core,0,size*.3,height*.45),d), side=projectPoint(translated(core,-size*.35,-size*.18,height*.28),d),variation=(actor.slimeVariant||0)*2;
    switch(actor.slimeBiome){
      case 'forest': mark(side.x+variation,side.y,pal.accent,3,2);mark(front.x+5,front.y+3,pal.shade,2,2);break;
      case 'desert': mark(front.x+variation,front.y,pal.highlight,3,2);mark(side.x+3,side.y+3,pal.accent,2,2);break;
      case 'ice': drawSparkle(c,front.x+variation,front.y,pal.highlight,3);mark(side.x+4,side.y+2,'#d8ffff',2,2);break;
      case 'temple': mark(front.x+variation,front.y,pal.accent,2,5);mark(front.x-1,front.y+2,pal.accent,4,1);break;
      case 'beach': mark(side.x+variation,side.y,pal.accent,4,2);mark(front.x+4,front.y+2,'#f0b880',2,2);break;
      case 'graveyard': mark(front.x+variation,front.y,pal.accent,2,3);drawSparkle(c,side.x+3,side.y,pal.highlight,2);break;
      case 'house': mark(front.x+variation,front.y,pal.accent,3,2);mark(side.x+4,side.y+2,pal.highlight,2,2);break;
    }
    if(['run','walk','attack','attack_alt'].includes(action)){
      const drip=projectPoint(translated(core,(top[0]-core[0])*.55,(top[1]-core[1])*.55,-height*.02),d);
      mark(drip.x,drip.y,pal.light,2,2);
    }
  };
  add('Location marks and slime droplets',['core','crest','gelL','gelR'],p.core.depth+12,detail);
  paintLayers(q,model,d,c,p);
  return p;
}

const TRAIL_SECONDS=6;
// Slime's largest body ring is width × .78 in native rig units. The
// ground follows the same projection as projectPoint and the animator
// scales one native rig pixel to size/48 world units.
export function slimeTrailFootprint(actor,size=43,model=slimeMotion){
 const radius=(model.shape?.width||21)*size/48;
 const angle=facingIndex(actor.faceX,actor.faceY)*Math.PI/4;
 const cosine=Math.cos(angle),sine=Math.sin(angle);
 return {rx:radius*Math.hypot(cosine,.78*sine),ry:radius*.5*Math.hypot(sine,.78*cosine)};
}

export function drawSlimeTrail(c,actor,time,visible,size=43){
 const trail=actor.oozeTrail;
 if(!trail?.length)return;
 const snail=actor.kind==='snail';
 const palette=snail?{shade:'#6b637e',body:'#a9a6b9',light:'#d1d1e0',highlight:'#e7e1ed'}:palettes[actor.slimeBiome]||palettes.forest;
 const {rx,ry}=snail?{rx:Math.max(2,size/48*6),ry:Math.max(1,size/48*2.6)}:slimeTrailFootprint(actor,size);
 c.save();
 const opacity=c.globalAlpha,latest=trail.length-1;
 for(let i=0;i<=latest;i++){
  const mark=trail[i],fade=1-Math.max(0,time-mark.time)/(snail?8:TRAIL_SECONDS);
  if(!(fade>0)||!visible(mark,Math.ceil(rx+4)))continue;
  // Oldest ends at a narrow bead; newest touches the complete body width.
  // Age also shrinks abandoned trails, so they fade in place after stopping.
  const progress=latest?i/latest:1,taper=(.10+.90*progress)*Math.sqrt(fade);
  const a=trail[Math.max(0,i-1)],b=trail[Math.min(latest,i+1)];
  const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1;
  // Stamps are 7 world pixels apart. Retain tangent overlap at the thin
  // tail without widening it across the direction of travel.
  const w=Math.max(1,Math.round(rx*taper),Math.ceil(Math.abs(dx/length)*(snail?1.6:4)));
  const h=Math.max(1,Math.round(ry*taper),Math.ceil(Math.abs(dy/length)*(snail?1.6:4)));
  const x=Math.round(mark.x),y=Math.round(mark.y)+2;
  c.globalAlpha=opacity*fade*(snail?.31:.48)*Math.min(1,12/rx);
  const inset=Math.max(0,Math.min(w-1,Math.round(w*.22))),edge=Math.max(1,Math.round(h*.32));
  // Three stepped bands keep the same native pixel edge at every zoom.
  c.fillStyle=palette.shade;c.fillRect(x-w+inset,y-h,Math.max(1,2*(w-inset)),2*h);
  c.fillRect(x-w,y-h+edge,2*w,Math.max(1,2*(h-edge)));
  c.fillStyle=palette.body;c.fillRect(x-w+inset,y-h+edge,Math.max(1,w+Math.round(w*.25)),Math.max(1,h));
  if(w>=4&&h>=2){c.fillStyle=palette.highlight;c.fillRect(x-w+inset+1,y-h+edge,Math.max(1,Math.min(5,Math.round(w*.25))),1);}
 }
 c.restore();
}
