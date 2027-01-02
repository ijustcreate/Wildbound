// Original Wildbound fighter frame data and geometry. Design references:
// Neon Fist MIT (data-driven startup/active/recovery and motion buffer),
// https://github.com/developerrutu/neon-fist/blob/main/docs/ENGINEERING.md
// Ikemen GO MIT (relative directional commands and separate collision states),
// https://github.com/ikemen-engine/Ikemen-GO/wiki/Character-features
// No source assets, copied movesets, graphics or audio are included.
const F=1/60;
const move=(startup,active,recovery,reach,stun,force,level,box,extra={})=>Object.freeze({startup,activeFrames:active,recovery,start:startup*F,active:active*F,total:(startup+active+recovery)*F,reach,stun:stun*F,force,level,box:Object.freeze(box),...extra});
export const DUEL_MOVES=Object.freeze({
 light:move(4,3,11,0,13,44,'mid',[7,32,-60,-27],{damage:.80,cancel:['medium','special','rising']}),
 medium:move(7,4,15,5,18,65,'mid',[8,38,-59,-24],{damage:1.13,cancel:['heavy','special','rising']}),
 heavy:move(11,5,23,9,25,108,'mid',[9,44,-62,-22],{damage:1.52,cancel:['special']}),
 lightKick:move(6,4,12,7,15,55,'mid',[8,39,-32,-14],{damage:.88,cancel:['mediumKick','special']}),
 mediumKick:move(9,5,19,13,21,82,'mid',[10,45,-38,-14],{damage:1.22,cancel:['special']}),
 heavyKick:move(14,5,26,19,29,116,'mid',[9,51,-52,-13],{damage:1.6,knockdown:.43}),
 crouchJab:move(4,3,10,0,12,35,'mid',[7,29,-38,-13],{damage:.68,cancel:['crouchCross','special']}),
 crouchCross:move(7,4,16,4,17,60,'mid',[8,34,-40,-12],{damage:1.08,cancel:['special','rising']}),
 low:move(5,4,14,2,15,54,'low',[8,35,-13,-2],{damage:.8,cancel:['sweep','special']}),
 sweep:move(10,5,23,12,25,87,'low',[7,44,-14,0],{damage:1.22,knockdown:.48}),
 lowRoundhouse:move(14,5,27,17,28,112,'low',[8,49,-17,0],{damage:1.50,knockdown:.60}),
 uppercut:move(8,6,26,6,26,84,'mid',[3,32,-86,-21],{damage:1.38,launch:100,knockdown:.38}),
 air:move(5,6,11,7,16,70,'high',[7,35,-61,-23],{damage:.92,air:true}),
 airHeavy:move(9,7,19,11,23,91,'high',[7,42,-61,-19],{damage:1.48,air:true}),
 airKick:move(7,7,13,15,18,82,'high',[7,46,-37,-11],{damage:1.12,air:true}),
 airHeavyKick:move(10,8,19,19,24,103,'high',[8,50,-35,-8],{damage:1.54,air:true}),
 special:move(14,5,25,12,26,109,'mid',[8,43,-42,-15],{damage:1.78}),
 rising:move(6,8,27,6,27,92,'mid',[1,35,-95,-18],{damage:1.65,launch:140,knockdown:.55}),
 throw:move(5,2,22,0,22,124,'throw',[4,27,-40,-9],{damage:1.38,knockdown:.64}),
});
const moveCache=new Map();
export function duelMoveFor(cfg,kind){
 const base=DUEL_MOVES[kind];if(!base)return null;
 const id=cfg?.id||'hero',key=id+':'+kind;if(moveCache.has(key))return moveCache.get(key);
 let startup=base.startup,recovery=base.recovery,active=base.activeFrames;
 // Shorter neutral reset, with heavies still punishable. Startup/active
 // and actual strike geometry remain authoritative.
 if(!base.air&&kind!=='throw'){recovery=Math.max(9,recovery-(base.recovery>=22?3:2));if(base.startup>=10&&kind!=='special')startup-=1;}
 const kick=/kick|sweep|roundhouse|low$/i.test(kind);
 if(id==='imp'){startup=Math.max(3,startup-1);recovery=Math.max(8,recovery-2);}
 if(id==='skeleton'&&kick){startup=Math.max(4,startup-1);active+=1;}
 if(id==='golem'){startup+=2;recovery+=3;}
 if(id==='werewolf'&&kind==='throw'){startup=Math.max(3,startup-1);recovery-=2;}
 if(id==='skeleton_wizard'&&kind==='special'){startup+=2;recovery+=1;}
 // Archetype-specific normal timing, while preserving base input/cancel
 // windows and hit-box geometry. Faster kicks, deliberate grappler heavies,
 // and measured zoning normals are distinct without bespoke button schemes.
 if(id==='skeleton'&&!kick&&['light','medium','heavy'].includes(kind))recovery+=1;
 if(id==='werewolf'&&['heavy','heavyKick'].includes(kind)){startup+=1;active+=1;}
 if(id==='skeleton_wizard'&&['light','medium','heavy'].includes(kind)){startup+=1;recovery+=1;}
 // Arcade tempo: keep active/hit geometry and stun unchanged. Shorter
 // recovery favors immediate movement and counters without removing heavy
 // or meter-move commitment. Distinct archetype offsets remain above.
 startup=Math.max(3,startup-(startup>=12?2:startup>=7?1:0));
 recovery=Math.max(8,recovery-(recovery>=18?3:recovery>=11?2:1));

 const body=DUEL_BODIES[id]||DUEL_BODIES.hero;
 const tall=['uppercut','rising','light','medium','heavy','air','airHeavy'].includes(kind),crouch=['crouchJab','crouchCross'].includes(kind);
 const box=tall||crouch?Object.freeze([base.box[0],base.box[1],base.box[2]-(body[crouch?2:1]-DUEL_BODIES.hero[crouch?2:1]),base.box[3]]):base.box;
 // Individual meter specials keep common input but express the role's
 // particular threat: sweeping low, grappler knockdown, slow zoning orb.
 const signature=kind==='special'?(id==='skeleton'?{box:Object.freeze([7,46,-17,-1]),level:'low',force:109}:
 id==='werewolf'?{knockdown:.43,force:126}:id==='skeleton_wizard'?{stun:30*F,force:97}:id==='imp'?{stun:21*F,force:80}:{}):{};
 const d=Object.freeze({...base,box,startup,activeFrames:active,recovery,start:startup*F,active:active*F,total:(startup+active+recovery)*F,...signature});moveCache.set(key,d);return d;
}
export const DUEL_BODIES=Object.freeze({
 hero:[12,77,51],skeleton:[11,78,52],werewolf:[15,85,56],skeleton_wizard:[12,89,58],imp:[10,69,47],golem:[18,102,67]
});
export const duelRect=(x1,y1,x2,y2)=>({left:Math.min(x1,x2),right:Math.max(x1,x2),top:Math.min(y1,y2),bottom:Math.max(y1,y2)});
export function duelOverlap(a,b){return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;}
export function duelHurtboxes(f){
 if(f.knockdown>0&&f.grounded||f.wakeInv>0)return [];
 const [rx,h,crouch]=DUEL_BODIES[f.cfg.id]||DUEL_BODIES.hero;
 const height=f.crouch?crouch:h;
 const body=duelRect(f.x-rx,f.y-height*.78,f.x+rx,f.y-5),head=duelRect(f.x-rx*.72,f.y-height,f.x+rx*.72,f.y-height*.68);
 // Attacking limb is a vulnerable extension, separate from a strike box.
 const a=f.attack,extended=a&&a.t>=a.def.start*.7&&a.t<a.def.start+a.def.active+.055;
 const reach=extended?(a.def.box?.[1]||30)*.68:0;
 const arm=extended?duelRect(f.x+a.face*5,f.y+(a.def.box?.[2]||-40)+3,f.x+a.face*reach,f.y+(a.def.box?.[3]||-20)):null;
 return arm?[body,head,arm]:[body,head];
}
export function duelAttackBox(f,a=f.attack){
 if(!a||a.hit||a.t<a.def.start||a.t>a.def.start+a.def.active)return null;
 const [l,r,t,b]=a.def.box;
 const kick=/kick|sweep|roundhouse|low$/i.test(a.kind)||a.kind==='special'&&f.cfg.id==='skeleton',reachMod=(f.cfg.reach-33)*.45+(kick&&f.cfg.tag==='KICKS'?3:0);
 return duelRect(f.x+a.face*l,f.y+t,f.x+a.face*(r+reachMod),f.y+b);
}
export function duelPushbox(f){
 const rx=(DUEL_BODIES[f.cfg.id]||DUEL_BODIES.hero)[0]-.5;
 return duelRect(f.x-rx,f.y-(f.crouch?29:46),f.x+rx,f.y-1);
}
export function resolveDuelPush(a,b,w=384){
 const aa=duelPushbox(a),bb=duelPushbox(b);if(!duelOverlap(aa,bb))return false;
 const aFirst=a.x<=b.x,separation=(aa.right-aa.left+bb.right-bb.left)/2+.002,mid=(a.x+b.x)/2;
 const left=Math.max(18,Math.min(w-18-separation,mid-separation/2)),right=left+separation;
 a.x=aFirst?left:right;b.x=aFirst?right:left;
 return true;
}
export function duelDirection(v,face){
 const x=Math.abs(v.x)>.38?Math.sign(v.x)*face:0,y=Math.abs(v.y)>.38?Math.sign(v.y):0;
 return y>0?(x>0?'DF':x<0?'DB':'D'):y<0?(x>0?'UF':x<0?'UB':'U'):x>0?'F':x<0?'B':'N';
}
export function recordDuelDirection(history,v,face,clock){
 const dir=duelDirection(v,face),last=history.at(-1);
 if(last?.dir!==dir){history.push({dir,t:clock});}
 while(history.length>10||history[0]?.t<clock-.48)history.shift();
 return dir;
}
// A lenient ordered sequence of recent relative directions; neutral gaps and
// an omitted diagonal are tolerated within the 28-frame command window.
export function duelMotion(history,time){
 const recent=history.filter(v=>time-v.t<=.46&&v.dir!=='N').map(v=>v.dir);
 if(recent.length<2)return null;
 const ends=(seq)=>{const a=recent.slice(-seq.length);return a.length===seq.length&&seq.every((v,i)=>v===a[i]);};
 if(ends(['F','D','DF']))return 'rising';
 if(ends(['D','DF','F'])||ends(['D','F']))return 'special';
 if(ends(['D','DB','B'])||ends(['D','B']))return 'special';
 return null;
}
