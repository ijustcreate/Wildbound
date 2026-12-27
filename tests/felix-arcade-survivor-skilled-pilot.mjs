// A second, skilled but strictly observation-only playtester. Uses actual
// public inspect data, joystick movement, dash button and visible perk cards.
// No save edits, clock acceleration, hidden damage, invulnerability or cheats.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function huntUpgrade(s){
 if(s.state.weapons.length===1){const skill=s.state.choices.findIndex(c=>c.category==='SKILL');if(skill>=0)return skill;}
 const w=s.state.weapons,hp=s.state.hp/s.state.maxHp;
 const ranks={flamepath:100,charms:90,cross:86,fire:80,spark:78,moon:74,comet:72,arrows:68,boomerang:65,pulse:61,frost:55,roots:45,wand:52,sword:58};
 function rank(c){
  if(c.id==='heal')return hp<.48?145:hp<.7?104:20;
  if(c.id==='u:focus')return 110;
  if(c.id.startsWith('w:')){
   const id=c.id.slice(2),has=w.find(k=>k.id===id),n=ranks[id]||50;
   if(has)return n+27+(has.level===4?25:0);
   if(w.length<5)return n+12;
   const low=[...w].sort((a,b)=>a.level-b.level)[0];
   return n-(ranks[low.id]||50)-low.level*12+15;
  }
  const key=c.id.slice(2),score={guard:105,heart:100,regen:103,might:97,haste:99,swift:97,range:80,magnet:57,itemmagnet:68,harvest:50,fortune:32,cache:15};
  return (score[key]||30)+(hp<.55&&['heart','guard','regen'].includes(key)?18:0);
 }
 return s.state.choices.reduce((a,c,i)=>rank(c)>rank(s.state.choices[a])?i:a,0);
}
export function huntPilot(s,t){
 const {x,y}=s.player;
 // Stay in large clearings near spawn center; pursue health, keys and gems.
 // Orbital goal never teleports us and leaves ample room to kite.
 let gx=1120+170*Math.cos(t*.14),gy=704+118*Math.sin(t*.14),ax=0,ay=0;
 const hp=s.state.hp/s.state.maxHp;
 const gems=s.gems.filter(g=>Math.hypot(g.x-x,g.y-y)<110).sort((a,b)=>{
  const score=g=>Math.hypot(g.x-x,g.y-y)-(g.kind==='health'&&hp<.8?80:g.kind==='key'?25:0);return score(a)-score(b);
 });
 if(gems.length){
  const g=gems[0],d=Math.hypot(g.x-x,g.y-y)||1,weight=g.kind==='health'&&hp<.8?1.3:g.kind==='key'?.65:.38;
  ax+=(g.x-x)/d*weight;ay+=(g.y-y)/d*weight;
 }
 const d=Math.hypot(gx-x,gy-y)||1;ax+=(gx-x)/d*.48;ay+=(gy-y)/d*.48;
 // Estimate enemy contact danger, bullet travel, and indicated ground circles.
 const near=s.enemies.filter(e=>Math.hypot(e.x-x,e.y-y)<140);
 for(const e of near){const dx=x-e.x,dy=y-e.y,r=Math.hypot(dx,dy)||1;if(r<86){const k=(86-r)/86;ax+=dx/r*k*k;ay+=dy/r*k*k;}}
 const bullets=s.projectiles.filter(b=>b.hostile&&Math.hypot(b.x-x,b.y-y)<80);
 const hazards=s.hazards.filter(h=>Math.hypot(h.x-x,h.y-y)<130);
 const props=s.footprints.filter(o=>Math.hypot(o.x-x,o.y-y)<66),houses=s.buildings.filter(b=>Math.hypot(b.x+b.w/2-x,b.y+b.h/2-y)<100);
 const solid=(u,v)=>u<16||u>2224||v<16||v>1392||props.some(o=>Math.abs(u-o.x)<o.rx+3&&Math.abs(v-o.y)<o.ry+3)||houses.some(b=>u>b.x-4&&u<b.x+b.w+4&&v>b.y-4&&v<b.y+b.h+4);
 // The new sword-only opening must face and approach a target. Hunt isolated
 // skeletons, then break away if their contact distance becomes dangerous.
 if(s.state.weapons.length===1&&s.state.weapons[0].id==='sword'){
  const foes=s.enemies.filter(e=>Math.hypot(e.x-x,e.y-y)<250),nearest=foes.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));
  const clear=(vx,vy,n)=>[.25,.5,.75,1].every(k=>!solid(x+vx*n*k,y+vy*n*k));
  const candidate=nearest.filter(e=>{const d=Math.hypot(e.x-x,e.y-y)||1;return clear((e.x-x)/d,(e.y-y)/d,Math.min(d,26));}).sort((a,b)=>{
   const value=e=>Math.hypot(e.x-x,e.y-y)+foes.filter(f=>f!==e&&Math.hypot(f.x-e.x,f.y-e.y)<31).length*9;return value(a)-value(b);
  })[0];
  if(candidate){const dx=candidate.x-x,dy=candidate.y-y,d=Math.hypot(dx,dy)||1,vx=dx/d,vy=dy/d;
   if(d>15&&clear(vx,vy,Math.min(24,d)))return{x:vx*(d<27?.35:1),y:vy*(d<27?.35:1),secondary:false};
  }
 }
 let best=null;
 const direction=Math.atan2(ay,ax);
 for(let i=0;i<24;i++){
  const a=direction+(i===0?0:(i%2?1:-1)*Math.ceil(i/2)*Math.PI/12),vx=Math.cos(a),vy=Math.sin(a);
  let cost=-(vx*ax+vy*ay)*1.0;
  for(const len of [6,14,24,34]){
   const nx=x+vx*len,ny=y+vy*len;if(solid(nx,ny)){cost+=40-len*.6;break;}
   if(nx<110||nx>2130||ny<95||ny>1313)cost+=.12;
   for(const e of near){
    const er=Math.hypot(nx-e.x,ny-e.y),radius=e.id==='beholder'?27:e.mini?23:17;
    if(er<radius+12)cost+=Math.pow((radius+12-er)/12,2);
   }
   for(const b of bullets){
    const tFuture=len/100,bd=Math.hypot(nx-b.x-b.vx*tFuture,ny-b.y-b.vy*tFuture);
    if(bd<14)cost+=Math.pow((14-bd)/8,2)*1.8;
   }
   for(const h of hazards){const hd=Math.hypot(nx-h.x,ny-h.y);if(hd<h.r+8)cost+=h.active?2.5:1.4;}
  }
  if(!best||cost<best.cost)best={x:vx,y:vy,cost};
 }
 // Short dashes are ordinary player input, only when danger approaches and
 // the chosen first 36px of travel is clear. Release on the following frame.
 const immediate=near.some(e=>Math.hypot(x-e.x,y-e.y)<23)||bullets.some(b=>Math.hypot(x-b.x-b.vx*.15,y-b.y-b.vy*.15)<13)||hazards.some(h=>Math.hypot(x-h.x,y-h.y)<h.r+3);
 const secondary=s.state.dashReady&&immediate&&[8,16,25,36].every(n=>!solid(x+best.x*n,y+best.y*n));
 return {x:best.x,y:best.y,secondary};
}

// A defensive/utility build exercises admission caps and crowd visibility at
// real difficulty. It picks normal offered cards; no altered spawn clocks.
export function huntPressureUpgrade(s){
 if(s.state.weapons.length===1){const skill=s.state.choices.findIndex(c=>c.category==='SKILL');if(skill>=0)return skill;}
 const hp=s.state.hp/s.state.maxHp,w=s.state.weapons;
 function rank(c){
  if(c.id==='heal')return hp<.8?180:35;
  if(c.id.startsWith('p:'))return ({heart:165,guard:170,regen:164,swift:162,magnet:120,harvest:110,fortune:108,range:70,haste:50,might:45}[c.id.slice(2)]||20);
  if(c.id==='i:cache')return 110;
  if(c.id==='u:focus')return 40;
  if(c.id.startsWith('w:')){const key=c.id.slice(2),has=w.find(a=>a.id===key);return ({flamepath:85,roots:75,frost:72,pulse:70,wand:67,sword:66,boomerang:60,moon:56,fire:54,cross:51,charms:50,spark:48,arrows:47,comet:45}[key]||20)+(has?12:0);}
  return 0;
 }
 return s.state.choices.reduce((a,c,i)=>rank(c)>rank(s.state.choices[a])?i:a,0);
}

// Voluntary affinity for the new weapon, when it is offered legitimately.
export function huntFlameUpgrade(s){
 if(s.state.hp/s.state.maxHp<.65){const heal=s.state.choices.findIndex(c=>c.id==='heal');if(heal>=0)return heal;}
 const slot=s.state.choices.findIndex(c=>c.id==='w:flamepath');
 return slot>=0?slot:huntUpgrade(s);
}
