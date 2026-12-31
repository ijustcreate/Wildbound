import {chessShieldWoodPalette} from './wildbound-chess-shield-view.mjs';
import {carving,crumbleCarving} from './wildbound-chess-carvings.mjs';
import {drawChessCrest,drawChessFaceplate,drawChessPauldron,drawChessShield,drawChessRankArmor} from './wildbound-chess-heraldry.mjs';
import {drawCoven} from './wildbound-chess-coven.mjs';
import {drawChristmasCourt} from './wildbound-chess-christmas.mjs';
import {drawHolidayGuard} from './wildbound-chess-holiday-guard.mjs';
import {drawChessReindeer} from './wildbound-chess-reindeer.mjs';
import {drawCourt} from './wildbound-chess-court.mjs';
import {balloon} from './wildbound-chess-balloon.mjs';
import {drawPintoHorse} from './pinto-horse-art.mjs';
import {pintoHorseMotion,pintoHorsePose} from './pinto-horse-rig.mjs';
import {defaultNativePlayerMotion,poseAt,projectPoint,facingIndex,ellipse,limb} from './player-motion.mjs';

// Rows use the same single-pixel grid as the carved set. The feet stay on the cell pivot.
export const teamColors = {
  Azure: ['#193472','#388cf2','#96e6ff'],
  Crimson: ['#741638','#ec3948','#ffaaa0'],
  Jade: ['#0a514a','#17b58c','#adffbd'],
  Amber: ['#914019','#ef9421','#fff599'],
  Violet: ['#522774','#a359ed','#f8baff'],
  Rose: ['#852058','#ec5fa6','#ffc2eb']
};

const teamMidtones={Azure:'#2856b6',Crimson:'#b1233a',Jade:'#0f8266',Amber:'#c76623',Violet:'#7334ba',Rose:'#be3b7e'};
const monsterSkin={
  p:['#3d743c','#9be94a','#dcfa81'], n:['#2d5040','#75b56b','#c5e0a0'],
  b:['#375b39','#7ba453','#c9dc88'], r:['#314d38','#69935b','#a5bd77'],
  q:['#3c713b','#92ce5e','#d3f794'], k:['#53652a','#a1bd46','#e1ea83']
};
const monsterGear={p:'blade',n:'axe',b:'wand',r:'greatsword',q:'staff',k:'axe'};
// One source cell per pixel. The pole or blade runs down the middle,
// with the hand five pixels from its base, including on the scythe.
const shaft=Array(16).fill('..gu#..');
const steel=Array(7).fill('..hmv..');
const weapons = {
  wand:['...L...','..LhL..','.LhhtL.','..Lt#..','..gg#..','..#u#..',...shaft.slice(0,8),'..gg#..','..#u#..','..#g#..','...#...'],
  spear:['...h...','..hm...','..hmv..','.hhmvv.','.mhmv#.','..vm#..','..#m#..','..hg#..','..#u#..',...shaft,'..#u#..','..gv#..','...#...'],
  blade:['...h...','..hm...','..hhv..',...steel,'g.hmv.g','hgmvmgg','.vgLg#.','..#d#..','..#u#..','..#d#..','..hg#..','...#...'],
  axe:['..##.....','.hmv#....','.hmmgg##.','hmvvmmmv#','hmv#gg##.','hmv#u#...','.hmvg#...','.hvgg#...','..#.u#...',...Array(8).fill('...gu#...'),'...#u#...','...gg#...','....#....'],
  staff:['.....h.....','....hLt....','..g.Lht.g..','.hgLLLttgg.','.ggtLtddg#.','..ggttdg#..','...#ggg#...','....hg#....','....#u#....','....gg#....',...Array(13).fill('....gu#....'),'....#u#....','....gg#....','.....#.....'],
  scythe:['......######...','.....#hmmmmv#..','......ggvvmmv#.','......u#..#vmv#','......g#....#vm','......u#.....#v',...Array(15).fill('......gu#......'),'......#u#......','......gg#......','.......#.......'],
  greatsword:['.....h.....','....hhm....','...hhmmv...','...hhvmv...',...Array(12).fill('...hmvmv...'),'...hmLmv...','.g.hmLmv.g.','hg#hmvmv#gg','vggggggggg#','..v#gtg#v..','....#d#....','....#u#....','....#u#....','....#u#....','....#g#....','....hgv....','.....#.....']
};
// Sample through the inverse rotation about the grip. Rotating individual
// fillRects leaves blended seams even when canvas image smoothing is off.
function paintWeapon(c,tool,angle,extended,colors){
  const rows=weapons[tool],half=rows[0].length>>1;
  const extra=extended?12:0,reach=rows.length+extra-5;
  const cos=Math.cos(angle),sin=Math.sin(angle),r=half+2;
  const left=Math.floor(Math.min(reach*sin,-5*sin))-r;
  const right=Math.ceil(Math.max(reach*sin,-5*sin))+r;
  const top=Math.floor(Math.min(-reach*cos,5*cos))-r;
  const bottom=Math.ceil(Math.max(-reach*cos,5*cos))+r;
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
    const col=half+Math.round(x*cos+y*sin);
    if(col<0||col>2*half)continue;
    let row=reach+Math.round(-x*sin+y*cos);
    if(row<0||row>=rows.length+extra)continue;
    // Lengthen the plain shaft/blade for a mounted strike, leaving both
    // the leading edge and the grip at their native width.
    if(extra&&row>=9)row-=Math.min(extra,row-9);
    const paint=colors[rows[row][col]];
    if(paint){c.fillStyle=paint;c.fillRect(x,y,1,1);}
  }
  return reach;
}
const gear = {
  p:['spear','blade'], n:['blade','axe'], b:['wand','wand'],
  r:['axe','greatsword'], q:['staff','staff'], k:['blade','scythe']
};

// A private stock rig avoids changing the player's authored poses and gear.
let rig;
const clamp = v => Math.max(0, Math.min(1,v));
const equipment = (piece,team) => team.monster?monsterGear[piece.toLowerCase()]:gear[piece.toLowerCase()][Number(!!team.undead)];
const attacks = {wand:'cast',spear:'punch_right',blade:'slash',axe:'swipe_big',greatsword:'swipe_big',staff:'cast',scythe:'scythe_reap'};

const FALL_MS=1080;
const WALK_MS=650;
const squares=(a,b)=>Math.hypot((a&7)-(b&7),(a>>3)-(b>>3));

// All clocks are in milliseconds. Travel follows board distance, never the
// foreshortened screen distance. The death clip has the same timing on every hit.
export function chessTiming(move,wizard,distance=squares(move.from,move.to)) {
  if(!wizard) return {duration:225};
  const role=move.piece.toLowerCase();

  const walk=Math.round(WALK_MS*distance);
  if(!move.capture) {
    const longest=move.tower===undefined?distance:Math.max(distance,squares(move.tower,move.towerTo));
    return {duration:Math.round(WALK_MS*longest)};
  }
  const cast=role==='b', charge=role==='r';
  const approach=Math.max(290,walk-335);
  const hit=cast ? 490+Math.round(distance*38) : charge ? 320+Math.round(distance*150) : approach+265;
  const occupy=hit+FALL_MS;
  const finish=cast ? walk : role==='p' ? 180 : move.takeAt!==undefined ? WALK_MS : 360;
  return {role,cast,charge,approach,hit,occupy,duration:occupy+finish};
}

export function pawnSpeech(move,random=Math.random) {
  if(move.piece.toLowerCase()!=='p')return null;
  const forward=move.piece==='P'?-1:1;
  const row=move.from>>3;
  const advance=((move.to>>3)-row)*forward;
  const across=Math.abs((move.from&7)-(move.to&7));
  let line;
  if(move.capture && advance===1 && across===1) line='tap my nose 1, 2, 3 Capture diagonally!';
  else if(!move.capture && !across && advance===2 && row===(forward<0?6:1)) line='Charge!';
  return line && random()<.1 ? line : null;
}

export function armyDirection(view,side) {
  const [x,y]=view.point(4,4);
  const [fx,fy]=view.point(4,side==='w'?3:5);
  return facingIndex(fx-x,(fy-y)*21/13);
}

export function captureWitnesses(board,move) {
  if(!move.capture)return [];
  const at=move.takeAt??move.to;
  const white=move.capture===move.capture.toUpperCase();
  const nearby=[];
  board.forEach((piece,index)=>{
    if(piece && index!==at && (piece===piece.toUpperCase())===white && squares(index,at)<=Math.SQRT2) nearby.push(index);
  });
  return nearby;
}

function walkFrame([sx,sy],[x,y],u,ms,castle=false) {
  const dx=x-sx,dy=y-sy;
  const distance=Math.hypot(dx,dy*1.6)||1;
  const arc=castle && u<1 ? Math.sin(u*Math.PI)*Math.sign(dx||dy)*9 : 0;
  return {x:sx+dx*u-dy*arc/distance,y:sy+dy*u+dx*arc/distance,
    direction:facingIndex(dx,dy*1.6),clip:'walk',phase:ms/570};
}

function defeated(direction,age) {
  if(age>=FALL_MS)return null;
  if(age<0)return {direction,clip:age< -360?'idle':'block',phase:clamp((age+360)/310)};
  const fall=age/FALL_MS;
  const recoil=clamp(age/175);
  return {direction,fall,flash:age<124,clip:age<175?'hurt':'death',
    phase:age<175 ? recoil*.48 : clamp((age-175)/540)};
}

export function wizardFrame(origin,destination,target,elapsed,motion,castleRook=false) {
  const {duration,hit,occupy,approach,cast,charge}=motion;
  const ms=Math.min(duration,Math.max(0,elapsed));
  if(hit===undefined)return {actor:walkFrame(origin,destination,ms/duration,ms,castleRook)};
  const [sx,sy]=origin,[vx,vy]=target;
  if(motion.role==='p') {
    // A passing pawn is intercepted from the diagonal landing square, not
    // by stepping sideways into the victim's tile.
    const dx=destination[0]-sx,dy=destination[1]-sy;
    const forward=facingIndex(dx,dy*1.6);
    if(motion.takeAt!==undefined) {
      const flankX=vx-destination[0],flankY=vy-destination[1];
      const flank=facingIndex(flankX,flankY*1.6);
      const victim=defeated((flank+4)%8,ms-hit);
      if(ms<approach)return {actor:walkFrame(origin,destination,.58*ms/approach,ms),victim};
      const lunge=clamp((ms-approach)/(hit-approach));
      const travel=.58+.42*lunge*lunge;
      const recovery=clamp((ms-hit)/185);
      const turn=ms<hit?clamp((lunge-.2)/.8):1-recovery;
      const cut=ms<hit?lunge:1-recovery;
      const direction=facingIndex(dx*(1-turn)+flankX*turn,(dy*(1-turn)+flankY*turn)*1.6);
      return {actor:{x:sx+dx*travel,y:sy+dy*travel,direction,
        clip:recovery===1?'idle':'attack',phase:ms<hit?.5*lunge:.5+.5*recovery,
        strike:cut,idle:recovery===1?0:undefined},victim};
    }
    const attackFacing=forward;
    const victim=defeated((attackFacing+4)%8,ms-hit);
    let actor;
    if(ms<approach)actor=walkFrame(origin,destination,.7*(ms/approach),ms);
    else {
      const phase=clamp(.5+(ms-hit)/530);
      const strike=Math.sin(Math.PI*clamp((phase-.25)*2));
      const t=.7+.3*clamp((ms-approach)/(hit-approach));
      actor={x:sx+dx*t,y:sy+dy*t,direction:attackFacing,clip:'attack',strike,phase};
      if(ms>=hit+265)actor={...actor,clip:'idle',idle:0};
    }
    return {actor,victim};
  }

  const dx=vx-sx,dy=vy-sy,dist=Math.hypot(dx,dy*1.6)||1;
  const direction=facingIndex(dx,dy*1.6);
  const facing=Math.sign(dx)||1;
  const side=facing>0?6:2;
  const victim=defeated(((cast||charge?direction:side)+4)%8,ms-hit);
  const gap=motion.role==='n'?20:15;
  const stop=cast ? origin : charge ? [vx-dx*12/dist,vy-dy*12/dist] : [vx-facing*gap,vy];
  let actor;
  if(ms>=occupy) {
    actor=walkFrame(stop,destination,(ms-occupy)/(duration-occupy),ms-occupy);
  } else if(cast) {
    const phase=clamp(ms/690);
    actor={x:sx,y:sy,direction,clip:'attack',phase,strike:Math.sin(Math.PI*phase),
      spell:ms<=hit ? {dx,dy,flight:clamp((ms-300)/(hit-300)),charge:clamp(ms/300)} : null};
  } else if(charge && ms<hit) {
    const u=clamp((ms-100)/(hit-100));
    actor={...walkFrame(origin,stop,u*u,ms),clip:'run',charge:true,phase:u*u*dist/22};
  } else if(!charge && ms<approach) {
    actor=walkFrame(origin,stop,ms/approach,ms);
  } else {
    const phase=clamp(.5+(ms-hit)/530);
    const strike=Math.sin(Math.PI*clamp((phase-.25)*2));
    actor={x:stop[0]+(charge?0:4*facing*strike),y:stop[1],
      direction:charge?direction:side,clip:'attack',strike,phase};
  }
  return {actor,victim};
}

export function soldierPose(unit,team) {
  rig ??= defaultNativePlayerMotion();
  const tool=equipment(unit.piece,team);
  const clip=unit.clip==='attack'?((team.coven||team.christmas)&&unit.piece.toLowerCase()==='b'?'ranged':attacks[tool]):unit.clip??'idle';
  const cycle=rig.clips[clip];
  const frame=(unit.phase??0)*(cycle.length-Number(!cycle.loop));
  const direction=unit.direction??(unit.piece===unit.piece.toUpperCase()?7.5:.5);
  const joints=poseAt(rig,clip,frame);
  if(unit.idle!==undefined) {
    const wave=Math.sin(unit.idle*Math.PI*2);
    const lift=wave*(unit.piece.toLowerCase()==='r'?1.45:1);
    for(const name of ['head','chest','shoulderL','shoulderR','elbowL','elbowR','handL','handR']) joints[name][2]+=lift;
    joints.head[1]+=.8*wave;
    joints.handR[2]+=wave*.9;
  }
  if(unit.mounted && clip!=='death'){
    // Match the stable rider's stirrups while preserving the attack above the hips.
    const [x,y,z]=joints.pelvis;
    for(const [id,sign] of [['L',-1],['R',1]]){
      joints['knee'+id]=[x+sign*6.4,y+3.9,z-3.1];
      joints['foot'+id]=[x+sign*7.2,y+.8,z-10.1];
    }
  }
  if(unit.piece.toLowerCase()==='r'){
    // Spread the armor sockets, keeping the gauntlets and shield on the arms.
    for(const [id,sign] of [['L',-1],['R',1]]){
      for(const joint of ['shoulder','elbow','hand']) joints[joint+id][0]+=sign*3;
      if(unit.charge) {
        joints['hand'+id][1]+=6;
        joints['hand'+id][2]+=3;
      }
    }
    if(unit.charge) {
      joints.head[1]+=4;
      joints.head[2]-=3;
      joints.chest[1]+=2;
    }
  }
  // Hold gear out in front of the ribcage, including in profile.
  if(['idle','walk','broom_ride'].includes(clip)){
    for(const [id,sign] of [['L',-1],['R',1]]){
      const hand=joints['hand'+id], elbow=joints['elbow'+id];
      hand[0]=sign*(unit.mounted?10:unit.piece.toLowerCase()==='r'?13:8.5);
      hand[1]=6+hand[1]*.28;
      hand[2]+=unit.mounted?6:2;
      elbow[1]+=2;
    }
  }
  const points={};
  for(const [name,joint] of Object.entries(joints)) points[name]=projectPoint(joint,direction);
  // Spread the rider's joints about the saddle before rasterizing the plate
  // and visor. Scaling the finished individual pixels would soften the edges.
  if(unit.mounted&&!team.christmas){
    const seat=points.pelvis;
    for(const point of Object.values(points)){
      point.x=seat.x+(point.x-seat.x)*1.07;
      point.y=seat.y+(point.y-seat.y)*1.06;
    }
  }
  return {points,tool,clip,direction};
}

function drawBolt(c,unit,tip,t,L,bone,arrow=false){
  const disc=(a,w,h,color)=>ellipse(c,a.x,a.y,w,h,color);
  const {dx,dy,flight,charge}=unit.spell;
  // Target offsets are in board coordinates, independent of the caster's size.
  const scale=soldierScale(unit);
  const tx=dx*2/scale, ty=dy*2/(scale*roleScale(unit.piece))-21;
  if(arrow){
    const point=u=>({x:tip.x+(tx-tip.x)*u,y:tip.y+(ty-tip.y)*u-Math.sin(Math.PI*u)*11});
    const head=point(flight),tail=point(flight-20/Math.max(20,Math.hypot(tx-tip.x,ty-tip.y)));
    limb(c,head,tail,3,'#23172c');limb(c,head,tail,1,bone);
    disc(tail,3,2,t);disc(head,3,3,L);disc(head,2,2,'#ffffff');
    return;
  }
  for(let i=8;i>=0;i--){
    const u=Math.max(0,flight-i*.026);
    const point={x:tip.x+(tx-tip.x)*u,y:tip.y+(ty-tip.y)*u-Math.sin(Math.PI*u)*11};
    const r=(4-i*.39)*charge;
    disc(point,r,r,i===0?bone:i<4?L:t);
    if(i===0 && charge>.8) {
      disc(point,6,1,L);
      disc(point,1,6,bone);
      disc(point,2,2,'#ffffff');
    }
  }
}

function paintRig(c,unit,team) {
  const {points:p,tool,clip,direction}=soldierPose(unit,team);
  const role=unit.piece.toLowerCase(), monster=team.monster, dead=team.undead, royal='kq'.includes(role);
  const [d,t,L]=teamColors[team.color];
  const ink='#1c182b', gold=dead?'#d89a55':'#ffca55', bone='#fff2cc';
  const protectedMonster=monster&&'nbr'.includes(role);
  const metal=dead?'#b6a9d4':protectedMonster?'#bcd4e1':'#b1d8ef', shade=dead?'#58427e':protectedMonster?'#475778':'#375979';
  const colors={...chessShieldWoodPalette,'#':ink,h:'#fffcf0',m:metal,v:shade,S:dead?'#39264f':'#2d3754',g:gold,G:'#ffe6a0',
    u:'#88432e',o:'#dabb92',d,t,L,T:teamMidtones[team.color],A:'#a53437'};
  const [hide,skin,light]=monsterSkin[role];
  if(monster)Object.assign(colors,{a:'#ed5944',s:skin,z:hide,f:light});
  const side=direction>4?1:direction===0||direction===4?0:-1;
  const back=direction>=3&&direction<=5;
  const stamp=(rows,x,y,size=1,flip=false)=>{
    const left=Math.round(x),top=Math.round(y);
    rows.forEach((row,j)=>{
      for(let i=0;i<row.length;){
        const start=i,key=row[i++];
        while(row[i]===key)i++;
        if(!colors[key])continue;
        c.fillStyle=colors[key];
        c.fillRect(left+(flip?row.length-i:start)*size,top+j*size,(i-start)*size,size);
      }
    });
  };
  const disc=(a,w,h,color)=>ellipse(c,a.x,a.y,w,h,color);
  const offset=(a,x,y)=>({x:a.x+x,y:a.y+y});
  const plate=(a,b,w,color)=>{
    limb(c,a,b,w+2,ink);
    limb(c,a,b,w,color);
  };
  const heavy=role==='r';
  const boneGuard=heavy && dead;
  if(unit.charge){
    const angle=direction*Math.PI/4;
    for(let i=0;i<5;i++){
      const r=10+i*4;
      const puff={x:Math.sin(angle)*r+(i%2?3:-3),y:-Math.cos(angle)*r*.5-((unit.phase*8+i*3)%7)};
      disc(puff,3-i*.4,1.5,'#fff0ba99');
    }
  }
  if(monster&&role==='q'){
    const flap=Math.round(2*Math.sin((unit.idle??unit.phase??0)*Math.PI*2));
    const feathers=[
      '................###','..............##Lt#','...........###LLtT#',
      '.......####LLtttTd#','...####LLtttttTTd#.','.##LLtttttTTTddd#..',
      '#LttttTTTdddd###...','#TttTTTTdtttTdd###.','#dTTddtttTTtttttTd#',
      '#ddtttTTTTTtttTddd#','#dTTTTdddddTTddd##.','#ddddd#####ddd##...',
      '.#dttttTd##.##.....','..#TTttttTd#.......','..#dTTtttTd#.......',
      '...##dddddd#.......','.....######........'
    ];
    for(const sign of [-1,1]){
      c.save();c.translate(Math.round(p.chest.x),Math.round(p.chest.y));
      c.scale(sign,1);
      stamp(feathers,side?-2:3,-14+flap,1);c.restore();
    }
  }
  const legs=['L','R'].sort((a,b)=>p['hip'+a].depth-p['hip'+b].depth);
  for(const id of legs) {
    const hip=p['hip'+id],knee=p['knee'+id],foot=p['foot'+id];
    plate(hip,knee,heavy?6:dead?2:4,dead?bone:d);
    plate(knee,foot,heavy?5:dead?2:4,dead?metal:shade);
    if(!protectedMonster&&!dead){
      plate(knee,offset(foot,side*1,-1),heavy?5:4,metal);
      limb(c,offset(knee,-1,1),offset(foot,side-1,-1),1,bone);
    }
    disc(knee,heavy?3:2,2,metal);
    if(!dead || heavy)disc(offset(knee,-1,-1),1,1,bone);
    plate(foot,offset(foot,side*3,0),3,dead?shade:'#844034');
  }
  const arm=id=>{
    const shoulder=p['shoulder'+id],elbow=p['elbow'+id],hand=p['hand'+id];
    plate(shoulder,elbow,heavy?7:dead?2:4,dead?bone:d);
    plate(elbow,hand,heavy?6:dead?2:3,monster?skin:dead?metal:shade);
    drawChessPauldron(stamp,shoulder,heavy,monster);
    if(!protectedMonster&&!dead){
      // Bracer and cuff follow the near/far forearm layering.
      const cuff=offset(hand,(elbow.x-hand.x)*.45,(elbow.y-hand.y)*.45);
      disc(cuff,heavy?4:3,2,ink);disc(cuff,heavy?3:2,1.5,metal);
      disc(offset(cuff,-1,-1),1,1,bone);
    }
    if(id==='L' && 'prn'.includes(role))drawChessShield(stamp,hand,role,team,direction);
    else disc(hand,2,2,dead?bone:metal);
  };
  const swing=unit.clip==='attack';
  const hand=p.handR;
  const gripSide=swing || clip==='block' || clip==='death' ? (side||1) :
    Math.abs(hand.x)>3 ? Math.sign(hand.x) : side||1;
  const behind=id=>p['shoulder'+id].depth<p.chest.depth-1 || (back && direction===4);
  const nearHand=p.handR.depth>=p.chest.depth;
  const farWeapon=!swing && !unit.fall && (!nearHand || back);
  for(const id of legs)if(behind(id))arm(id);
  if(farWeapon)weapon();

  const cloak=()=>{
    const end=offset(p.pelvis,-side*(unit.clip==='run'?7:2),royal?8:unit.mounted?3:5);
    const width=heavy?9:role==='k'?8:role==='q'?7:6;
    const hem=offset(end,-side*2,0);
    for(const [size,color] of [[width+1,ink],[width,d],[width-2,t]]){
      limb(c,offset(p.chest,0,1),hem,size*2-3,color);
      disc(hem,size,2,color);
    }
    limb(c,offset(p.chest,2,2),offset(hem,3,0),2,d);
    if(back){
      limb(c,offset(p.chest,-3,1),offset(hem,-width+2,-1),2,colors.T);
      limb(c,offset(p.chest,-2,1),offset(hem,-width+3,-1),1,L);
      limb(c,offset(p.chest,1,1),offset(hem,2,0),1,colors.T);
    }
    if(royal){
      // Split the train at the hem and edge it in the court's metal.
      for(const dx of [-1,1]){
        const tip=offset(hem,dx*(width-1),1);
        limb(c,offset(p.chest,dx*4,0),tip,3,ink);
        limb(c,offset(p.chest,dx*4,0),tip,1,dead?metal:gold);
        disc(tip,1.5,1.5,dead?L:bone);
      }
      if(role==='k')for(const dx of [-4,0,4])disc(offset(hem,dx,-2),1,1,dead?metal:bone);
    }
    disc(hem,width-1,1,royal?gold:L);
    const crest={r:['hh.hh','hhhhh','.hhh.','.h.h.'],b:['..h..','.hgh.','..h..','..g..'],
      n:['.hh..','..gh.','.hg..'],k:['h.h.h','hgggh','.ggg.'],q:['..h..','.hgh.','hgLgh','.hgh.','..h..']}[role];
    stamp(crest,hem.x-2,hem.y-9,1);
  };
  if(!back && role!=='p' && !boneGuard) cloak();
  if(boneGuard){
    const ribs=[
      '.....hhhhh.....','...hmmooohmh...','..mo...h...om..',
      '.h..hGGhGGh..h.','m.oh...G...ho.m','..m..hhhhh..m..',
      '..o.h..G..h.o..','..mo...G...om..','..o.hhhGhhh.o..',
      '...ho..G..oh...','....o..h..o....','.....h.G.h.....',
    ];
    plate(p.pelvis,p.chest,4,shade);
    stamp(ribs,p.chest.x-7,p.chest.y-4,1);
  } else plate(p.pelvis,p.chest,heavy?17:10,dead?shade:t);
  if(dead && !boneGuard) {
    disc(offset(p.chest,0,2),5,5,d);
    for(let i=0;i<3;i++) disc(offset(p.chest,0,i*2),4-i*.5,.7,bone);
  }
  else if(!boneGuard) {
    disc(p.chest,5,3,role==='r'?metal:t);
    disc(offset(p.chest,-1,-1),3,1,bone);
  }
  disc(p.pelvis,6,1,ink);
  disc(p.pelvis,2,1,gold);
  disc(p.chest,2,2,royal?gold:d);
  disc(p.chest,1,1,L);
  if(role==='p'&&!dead){
    const bib=back?['vmmmmmmvv','SvvvvvvvS','dTtttttTd','dTtLLttTd','dTtLtTTTd','dTtttTTTd','dTTTTTTTd']:
      ['mmvvggvmm','vmvgggmvv','vvgLtTgvv','.vgttTgv.','..vgggv..','...vgv...'];
    stamp(bib,p.chest.x-4,p.chest.y-1);
  }
  if(back && role!=='p' && !boneGuard) cloak();
  // Mantles frame the neck. The near gauntlet and shield sit above the trim.
  if(royal){
    const collar=role==='k' ?
      (dead?['h...m...m...h','mvm.mvgvm.mvm','.vmvgmhmvgmv.','..vvggLggvv..','....vtgtv....','.....vtv.....']:
        ['..hhhhhGhhh..','.hGhhmhhhmmh.','hhmGhmhmhmmmh','mmmgggLgggmmm','.mvgLtLtTgvm.','...vggtggv...','.....vgv.....']) :
      (dead?['L...........L','vt.........tv','.tv.......vt.','.vmgg...ggmv.','..vmggtggmv..','....ggLgg....','.....gtg.....','......t......']:
        ['g...........g','hg.........gh','.gg.......gg.','.gtgg...ggtg.','..ggghhhggg..','....ggLgg....','.....gtg.....','......g......']);
    stamp(collar,p.chest.x-6,p.chest.y-5,1);
    if(!back)stamp(role==='k'?['ggddddddgg','ggttggttgg','gGgggggggg']:['...ggg...','..ggtgg..','.ggtttgg.'],p.pelvis.x-5,p.pelvis.y-1,1);
  }
  if(heavy && !dead && !back)stamp(['hhmhhmmmvvvmm','vmGGggggggumv','.vmgggLgggmv.','..vggLtTggv..','...vvgggvv...','.....vgv.....'],p.chest.x-6,p.chest.y-3,1);
  drawChessRankArmor(stamp,p.chest,role,team,direction);
  for(const id of legs)if(!behind(id))arm(id);

  const head=p.head;
  if(monster){
    const w=heavy?8:role==='k'?9:7;
    // Keep the rook's existing body palette; green head has the same light
    // and skin material as the other goblins so it reads under the hat.
    const [headHide,headSkin,headLight]=heavy?['#3d703c','#99d25c','#def38a']:[hide,skin,light];
    if(heavy)Object.assign(colors,{z:headHide,s:headSkin,f:headLight});
    const face=offset(head,side*3,1);
    for(const sign of [-1,1]){
      if(side&&side===sign&&role!=='k')continue;
      c.save();c.translate(Math.round(head.x),Math.round(head.y));c.scale(sign,1);
      if(role==='p'||role==='q')stamp([
        '........####','......##ffz#','....##ffsz#.','..##ffsszz#.',
        '##ffszuzz#..','#fszuuzz#...','#sszzz##....','#sszz#......','.zzz#.......'
      ],3,-6,1);
      // A goblin rook wears the stone battlements as a hat. The compact
      // pointed ears emerge below its brim instead of extending the square.
      if(heavy)stamp([
        '.....###.','...##ffz#','..#ffsz#.',
        '#ffsszz#.','#sszz##..','.zz##....'
      ],5,-2,1);
      if(role==='k'&&(!side||sign!==side))stamp([
        '.........##..','.........#h#.','.........#Gh#','........#hGG#',
        '.......#hhGo#','......#hhGGo#','...###hhGGo#.', '###hhhGGGo#..',
        '#hhGGGGoo#...','#GGGooo##....','.#ooo##......','..###........'
      ],5,-13,1);
      c.restore();
    }
    // The hat is still the original, flat stone battlement crest. Under
    // it the rook has a green, rounded goblin head and recognizable jaw.
    disc(head,w+1,8,ink);disc(head,w,7,headHide);disc(offset(head,0,-1),w-1,6,headSkin);
    if(back){
      stamp(heavy?['fffsssssszz','.fsssssszzz','..sssszzzz.','...zzzzzz..']:['fffssssszz','.fssssszzz','..sssszzz.','...zzzzz..'],head.x-5,head.y,1);
    }else{
      disc(face,w-2,5,headSkin);
      if(heavy){
        // Long nose and small bone tusks, no stone visor. At a profile only
        // the near eye is visible, and the nose follows the actual facing.
        const profile=direction===2||direction===6;
        const eyes=profile?[side*1]:[-3,3];
        for(const dx of eyes){
          disc(offset(face,dx,-1),2,2,ink);
          disc(offset(face,dx,-1),1,1,'#ffdd63');
          c.fillStyle=headHide;c.fillRect(Math.round(face.x+dx-1),Math.round(face.y-3),3,1);
        }
        const nose=offset(face,side*2,2);
        disc(nose,3,2,headHide);
        disc(offset(nose,side,-1),2,1,headLight);
        const jaw=offset(face,side,4);
        stamp(profile?['..zzzz..','.G####z.','.zzsszz.','..zzzz..']:['.zzzzzz.','h######h','GsszzssG','.GzzzzG.','..zzzz..'],jaw.x-4,jaw.y-2,1,profile&&side<0);
      }else{
        for(const dx of (Math.abs(side)&&direction%2===0?[side*2]:[-3,3])){
          disc(offset(face,dx,-1),2,2,ink);
          disc(offset(face,dx,-1),1,1,role==='b'?L:'#ffdd63');
        }
        const nose=offset(face,side*2,3);
        if(role==='k'){
          disc(nose,7,4,ink);disc(nose,6,3,light);
          stamp(['.##....##.','.zzzzzzzz.','..g....g..','...gGGg...'],nose.x-5,nose.y-2,1);
        }else if(role==='q')stamp(['.ggggg.','..gGg..','...u...'],nose.x-3,nose.y-3);
        else if(role==='b')disc(nose,3,2,hide);
        else{
          disc(nose,5,2,hide);
          stamp(['h......h','G######G','.GzzzzG.','..zzzz..'],nose.x-4,nose.y-2,1);
        }
      }
    }
    if(!back&&'qkb'.includes(role))stamp(['h...h','.h#h.'],face.x-5,face.y+4,1);
    drawChessCrest(stamp,head,role,team);
    // No metal visor at the rear: the goblin's green neck remains visible.
    if(heavy)Object.assign(colors,{z:hide,s:skin,f:light});
  }else{
    disc(head,7,7,ink);
    disc(head,6,6,dead?bone:royal?'#a65535':shade);
    if(back && dead)stamp(['.hGGGGGGGGo','hGGGGGGGGoo','GGGGGGGGooo','.GGGGGoooo.','..oooouuu..','...vvvvv...'],head.x-5,head.y-1,1);
    if(back && !dead && !royal)stamp(['hmmmmmTmmvv','mmvvvvTvvvS','vvvSSSTSSSS','.vvgGgggvv.','..vTTTTTv..','...SSdSS...'],head.x-5,head.y-1,1);
    if(!back){
      const face=offset(head,side*2,1);
      const profile=Math.abs(direction-4)===2;
      if(dead || role==='n' || heavy)drawChessFaceplate(stamp,face,side,profile,dead);
      else{
        disc(face,5,4,'#c67550');
        disc(offset(face,side,-1),4,4,'#ffbf87');
        for(const dx of (profile?[2*side]:[-2,3])){
          const eye=offset(face,dx,0);
          stamp(['uu.','##.','##.'],eye.x-1,eye.y-1,1,side<0);
        }
        if(role==='k')stamp(['hh...hh','mhhmhhm','.mmhmm.','..vmv..','...v...'],face.x-3,face.y+2,1);
        else stamp(['.uu.'],face.x-2+side,face.y+2,1);
      }
    }
    if(royal && !dead){
      for(const dx of [-1,1])if(back || dx!==side){
        const curl=offset(head,dx*5,3);
        plate(curl,offset(curl,-side*2,role==='q'?7:3),3,role==='q'?'#b15a36':'#80432c');
        disc(curl,1,2,'#f8af55');
      }
    }
    if(role==='k' && dead && !back)stamp(['.hh...hh.','.omG#Gmo.','..mmhmm..','...vGv...','....v....'],head.x-4+side*2,head.y+4);
    drawChessCrest(stamp,head,role,team);
    if(role==='q'){
      for(const dx of [-1,1])if(!side || dx!==side || back)
        stamp(dead?['vv','vm','tT','Lt','T.']:['gg','gG','hg','Lt','T.'],head.x+dx*6-1,head.y);
    }

  }

  // Rotate the implement around the grip. The wrist itself follows the native clip.
  if(!farWeapon)weapon();
  function weapon(){
    const wind=swing?Math.sin(Math.PI*clamp(unit.phase*2)):0;
    const angle=(unit.idle!==undefined ? .09*Math.sin(unit.idle*Math.PI*2) : 0) + (unit.spell ? Math.atan2(unit.spell.dx,-unit.spell.dy)*clamp(unit.phase*3) : gripSide*(clip==='death'?1.5: swing ?
      .3-wind*.85+unit.strike*(tool==='staff' ? .75 : unit.mounted ? 1.66 : 1.4) : .32));
    c.save();
    // Let go of the weapon on impact. Its first bounce is shorter than the fall.
    const toss=clamp((unit.fall??0)*1.55);
    const bounce=toss<.74 ? Math.sin(Math.PI*toss/.74)*20 : Math.sin(Math.PI*(toss-.74)/.26)*4;
    c.translate(Math.round(hand.x*(1-toss)-gripSide*17*toss),Math.round(hand.y*(1-toss)-bounce));
    const reach=paintWeapon(c,tool,angle-gripSide*toss*Math.PI*2,unit.mounted&&swing,colors);
    if(!toss) stamp(['.###','#hm#','#mv#','.##.'],-2,-2,1);
    c.restore();
    if(unit.spell) {
      drawBolt(c,unit,offset(hand,Math.sin(angle)*13,-Math.cos(angle)*13),t,L,bone);
    }
    if(swing && tool!=='wand' && unit.strike>.15 && tool!=='spear' && tool!=='staff'){
      // The cutting edge leaves a short arc centered on the weapon hand.
      for(let i=1;i<=8;i++){
        const theta=angle-gripSide*i*.075*Math.sign(.5-unit.phase);
        disc(offset(hand,Math.sin(theta)*reach,-Math.cos(theta)*reach),1,1,i<4?bone:L);
      }
    }
    if(unit.strike>.6 && tool==='staff'){
      for(let i=0;i<5;i++)disc(offset(hand,(side||1)*(10+i*3),-6+Math.sin(i)*3),2,2,i%2?L:t);
    }
  }
  if(unit.flash) {
    stamp(['...h...','.g.h.g.','..hhh..','ghhhhhg','..hhh..','.g.h.g.','...h...'],p.chest.x-7,p.chest.y-8,2);
    for(const dx of [-1,1]) for(const dy of [-1,1]){
      const r=7+(unit.fall??0)*25;
      disc(offset(p.chest,dx*r,dy*r),1.5,1.5,gold);
    }
  }
}

// Use the horse's actual fetlocks, spine and seat. The spaces between ribs
// and the two leg pairs remain transparent at chess scale.
function paintBoneHorse(c,pose,direction,team,rider) {
  const p={};
  for(const [id,joint] of Object.entries(pose)) p[id]=projectPoint(joint,direction);
  const ink='#20192e', ivory='#fff2c9', shadow='#b6a18d';
  const [dark,dye,glow]=teamColors[team.color];
  const dot=(a,rx,ry,color)=>ellipse(c,a.x,a.y,rx,ry,color);
  const bone=(a,b,width=2,color=ivory)=>{
    limb(c,a,b,width+2,ink);
    limb(c,a,b,width,color);
  };
  const between=(a,b,t,drop=0)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t+drop});
  const legs=(side,color)=>{
    for(const names of [['hip','stifle','hock','rearFetlock','rearHoof'],['shoulder','elbow','frontFetlock','frontHoof']]){
      const chain=names.map(id=>p[id+side]);
      for(let i=1;i<chain.length;i++)bone(chain[i-1],chain[i],i===1?3:2,color);
      dot(chain.at(-1),3,2,ink);
      dot(chain[1],2,2,color);
    }
  };
  const near=p.hipL.depth>p.hipR.depth?'L':'R';
  legs(near==='L'?'R':'L',shadow);
  bone(p.tailBase,p.tailMid,2,shadow);
  bone(p.tailMid,p.tailTip,2,dye);
  bone(p.tailBase,p.chest,4);
  dot(p.pelvis,6,5,ink);
  dot(p.pelvis,5,4,ivory);
  dot(p.pelvis,2,2,ink);
  for(const t of [.12,.44,.76]){
    const top=between(p.pelvis,p.chest,t);
    const bend=between(p.pelvis,p.chest,t-.07,5);
    const tip=between(p.pelvis,p.chest,t+.04,11);
    bone(top,bend,1.6);
    bone(bend,tip,1.6);
  }
  legs(near,ivory);
  bone(p.chest,p.neck,4,shadow);
  bone(p.neck,p.head,3);
  for(const t of [.15,.45,.75])dot(between(p.chest,p.neck,t),3,1,ivory);
  const skull=()=>{
    bone(p['ear'+near],p['earTip'+near],2,shadow);
    bone(p.head,p.muzzle,6);
    dot(p.head,6,6,ink);
    dot(p.head,5,5,ivory);
    const socket=between(p.head,p.muzzle,.14);
    dot(socket,3,3,ink);
    dot(socket,1.5,1.5,glow);
    dot(p.muzzle,1.5,1.5,ink);
    limb(c,p.jaw,p.muzzle,1,ink);
  };
  const inFront=p.head.depth>p.seat.depth+3;
  if(!inFront) skull();
  bone(p.pelvis,p.seat,3,dark);
  dot(p.seat,6,3,dye);
  // Leave the rider's stirrups outside the rib cage.
  for (const t of [.28,.51,.74]) {
    const rib=between(p.pelvis,p.chest,t,3);
    bone(rib,between(p.pelvis,p.chest,t+.04,10),1.8);
  }
  rider(p.seat);
  if(inFront) skull();
}

function paintKnight(c,unit,team) {
  const direction=unit.direction??(unit.piece==='N'?6:2);
  const angle=direction*Math.PI/4;
  const gait=unit.clip==='run'?'gallop':unit.clip==='walk'?'walk':'idle';
  const horse={faceX:-Math.sin(angle),faceY:Math.cos(angle),animationAction:gait,
    playerFrame:(unit.idle??unit.phase??0)*pintoHorseMotion.clips[gait].length,coat:'pinto'};
  const [cloth,clothLight]=teamColors[team.color];
  const palette={...pintoHorseMotion.palette,cloth,clothLight};
  if(team.monster){
    horse.coat='warhorse';
    Object.assign(palette,{body:'#494056',shade:'#292539',light:'#796577',mane:'#ed6630',maneLight:'#ffc359',muzzle:'#36273a'});
  }
  const model={...pintoHorseMotion,palette};
  const pose=pintoHorsePose(horse,0,pintoHorseMotion);
  if(unit.fall) {
    for(const point of Object.values(pose)) point[2]*=1-unit.fall*.73;
  }
  const paintRider=seat=>{
    const rider={...unit,direction,mounted:true,clip:['attack','death','block'].includes(unit.clip)?unit.clip:'idle'};
    const {points}=soldierPose(rider,team);
    c.save();
    c.translate(Math.round(seat.x),Math.round(seat.y));
    c.translate(-Math.round(points.pelvis.x),-Math.round(points.pelvis.y));
    paintRig(c,rider,team);
    c.restore();
  };
  if(team.undead) paintBoneHorse(c,pose,direction,team,paintRider);
  else drawPintoHorse(c,horse,0,model,pose,paintRider);
}

// Cache idle and walking cycles. Attacks and falls retain continuous timing.
export const SOLDIER_SCALE = 1.12;
// Only actors on the field get this multiplier. Portraits and captured
// spectators share the same cached poses at their original size.
export function boardUnitScale(piece,team) {
  if(team.regular || team.court || (team.monster && piece.toLowerCase()==='n'))return 1;
  return 1.3;
}
export const soldierScale = unit => SOLDIER_SCALE * (unit.boardScale ?? 1);
const heights={p:.87, n:.88, k:1, q:1.03};
const roleScale = piece => heights[piece.toLowerCase()] ?? .95;
const resting=new Map();
let actionBrush;
function poseBrush(width,height,x,y){
  const sprite=document.createElement('canvas');
  sprite.width=width;sprite.height=height;
  const ctx=sprite.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingEnabled=false;
  ctx.translate(x,y);
  return ctx;
}
// Independent rhythms, but only twelve reusable sprites per facing.
export function chessIdle(now,id) {
  const period=2360+((id*293)%911);
  return Math.floor(((now/period+id*.381966)%1)*12)/12;
}
function paintCoven(c,unit,team){
  const colors=teamColors[team.color];
  const bow=drawCoven(c,unit,colors,soldierPose(unit,team));
  if(unit.spell)drawBolt(c,unit,bow,colors[1],colors[2],'#aaffdd',true);
}

function paintChristmas(c,unit,team){
  const colors=teamColors[team.color],role=unit.piece.toLowerCase();
  if(role==='n'){
    drawChessReindeer(c,unit,colors,(seat,target)=>{
      const rider={...unit,mounted:true,clip:['attack','death','block','hurt'].includes(unit.clip)?unit.clip:'idle'};
      const pose=soldierPose(rider,team);
      target.save();
      target.translate(Math.round(seat.x),Math.round(seat.y));
      target.translate(-Math.round(pose.points.pelvis.x),-Math.round(pose.points.pelvis.y));
      drawChristmasCourt(target,rider,colors,pose);
      target.restore();
    });
    return;
  }
  const pose=soldierPose(unit,team);
  if(role!=='b' && role!=='r')return drawChristmasCourt(c,unit,colors,pose);
  const muzzle=drawHolidayGuard(c,unit,colors,pose);
  if(muzzle && unit.spell?.flight>0){
    const {dx,dy,flight}=unit.spell;
    const scale=soldierScale(unit)/2;
    const point=u=>({x:muzzle.x+(dx/scale-muzzle.x)*u,y:muzzle.y+(dy/(scale*roleScale(unit.piece))-21-muzzle.y)*u});
    const head=point(flight),tail=point(Math.max(0,flight-.10));
    limb(c,head,tail,4,'#822438');
    limb(c,head,tail,2,'#ffbf46');
    ellipse(c,head.x,head.y,2,2,'#fff7c5');
  }
}

// One restrained silhouette edge from the actual animated Court sprite.
// At native board scale this is a roughly one-pixel dark keyline. Cached
// idle / walk poses reuse the result; projectiles remain unmodified.
let courtPoseBrush,courtOutlineBrush;
function paintCourt(c,unit,team){
  const colors=teamColors[team.color];
  const pen=courtPoseBrush??=poseBrush(160,160,80,104);
  pen.clearRect(-80,-104,160,160);
  pen.save();
  const tip=drawCourt(pen,unit,colors,false,unit.shadow===true);
  pen.restore();
  const mask=courtOutlineBrush??=poseBrush(160,160,80,104);
  mask.clearRect(-80,-104,160,160);
  mask.save();
  mask.drawImage(pen.canvas,-80,-104);
  mask.globalCompositeOperation='source-in';
  mask.fillStyle='#211d30';
  mask.fillRect(-80,-104,160,160);
  mask.restore();
  c.save();
  c.imageSmoothingEnabled=false;
  for(const [x,y] of [[-2,0],[2,0],[0,-2],[0,2],[-1,-1],[1,-1],[-1,1],[1,1]]){
    c.drawImage(mask.canvas,x-80,y-104);
  }
  c.drawImage(pen.canvas,-80,-104);
  c.restore();
  if(unit.spell)drawBolt(c,unit,tip,colors[1],colors[2],'#fff6ca');
}

function paintMonsterWolf(c,unit,team){
 drawCourt(c,unit,teamColors[team.color],true,unit.shadow===true,seat=>{
  const rider={...unit,mounted:true,clip:['attack','death','block','hurt'].includes(unit.clip)?unit.clip:'idle'};
  const {points}=soldierPose(rider,team);
  c.save();c.translate(Math.round(seat.x),Math.round(seat.y));
  c.translate(-Math.round(points.pelvis.x),-Math.round(points.pelvis.y));paintRig(c,rider,team);c.restore();
 });
}

export function drawSoldier(c,unit,team,shadow=false) {
  const {piece,x,y,fall=0}=unit;
  c.save();
  c.translate(Math.round(x),Math.round(y));
  if(team.regular){
    const dye=team.dyed?teamColors[team.color]:null;
    if(fall>0)crumbleCarving(c,piece,fall,shadow,dye);
    else carving(c,piece,0,0,1,dye);
    c.restore();
    return;
  }
  const scale=soldierScale(unit)/2;
  c.scale(scale,scale);
  c.globalAlpha*=1-clamp((fall-.69)/.3);
  if(fall) {
    const kick=Math.sin(Math.PI*clamp(fall/.42));
    const angle=unit.direction*Math.PI/4;
    c.translate(Math.round(Math.sin(angle)*kick*9),Math.round(-Math.cos(angle)*kick*5-(shadow?0:kick*5)));
  }
  // Leave a sliver of space between a crest and the next rank.
  c.scale('kq'.includes(piece.toLowerCase()) ? 1.1 : 1,roleScale(piece));
  const paint=team.christmas?paintChristmas:team.coven?paintCoven:team.court?paintCourt:piece.toLowerCase()==='n'?(team.monster?paintMonsterWolf:paintKnight):paintRig;
  // Project the whole mount and rider together, once, after the native
  // pose has been drawn. The same foot pivot applies to every clip.
  if(paint===paintKnight)c.scale(.94,.865);
  c.imageSmoothingEnabled=false;
  const walking=unit.clip==='walk';
  if(unit.clip&&!walking){
    const actor=shadow ? {...unit,spell:null,flash:false,charge:false,shadow:true} : unit;
    // Projectiles cross the full board. Keep their endpoints in board space.
    if(actor.spell)paint(c,actor,team);
    else {
      const ctx=actionBrush??=poseBrush(160,160,80,104);
      ctx.clearRect(-80,-104,160,160);
      ctx.save();
      paint(ctx,actor,team);
      ctx.restore();
      c.drawImage(ctx.canvas,-80,-104);
    }
  }else {
    const mask=!!(shadow&&team.court&&piece.toLowerCase()==='p');
    const phase=walking?Math.floor(((unit.phase??0)%1)*16)/16:unit.idle;
    const key=[piece,team.color,team.undead,team.monster,team.court,team.coven,team.christmas,unit.direction,walking,phase,mask].join(':');
    if(!resting.has(key)){
      const ctx=poseBrush(80,96,40,74);
      paint(ctx,{...unit,phase,shadow:mask},team);
      // Eight views of two six-role armies, with room for portraits.
      if(resting.size>=1280)resting.delete(resting.keys().next().value);
      resting.set(key,ctx.canvas);
    }
    c.drawImage(resting.get(key),-40,-74);
  }
  c.restore();
}

// Overlay particles are separate from the rig and its cast shadow.
export function drawDefeat(c,[x,y],age,team) {
  if(team.regular||age>=FALL_MS)return;
  const [,tint,light]=teamColors[team.color];
  const spark=(px,py,r,color)=>{
    c.fillStyle=color;
    c.fillRect(Math.round(px)-r,Math.round(py),r*2+1,1);
    if(r)c.fillRect(Math.round(px),Math.round(py)-r,1,r*2+1);
  };
  c.save();
  c.translate(Math.round(x),Math.round(y)+2);
  if(age<330){
    const t=age/330;
    c.globalAlpha=1-t*t;
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5+.18, r=4+(i%3+2)*5*t;
      spark(Math.cos(a)*r,-11+Math.sin(a)*r*.8+7*t*t,i%2,i%3?'#fff6cb':'#ffb441');
    }
  }
  if(age>510){
    // A ring of dust on landing, then drifting embers or cold spirit lights.
    const t=(age-510)/(FALL_MS-510);
    for(let i=0;i<18;i++){
      const a=i*Math.PI/9;
      const r=4+15*Math.sqrt(t);
      c.globalAlpha=.8*(1-t);
      spark(r*Math.cos(a),r*Math.sin(a)*.32,0,i%2?'#fff6c7':tint);
      const rise=clamp((t-i%4*.06)*1.25);
      c.globalAlpha=Math.sin(rise*Math.PI);
      const sx=Math.cos(a)*(4+i%7)+Math.sin(i+rise*5)*2;
      const sy=-rise*(11+i%6*3);
      if(i%4===0)spark(sx,sy,2,team.undead?'#354472':'#995026');
      spark(sx,sy,i%4===0?1:0,team.undead?(i%2?'#93fff0':light):(i%2?'#ffda71':'#fff9dc'));
    }
    const rise=clamp((t-.19)/.81);
    if(rise>0){
      const drift=Math.round(Math.sin(rise*Math.PI*2)*3);
      const height=Math.round(-4-23*rise);
      c.globalAlpha=Math.sin(Math.PI*rise);
      const edge=team.undead?'#324670':'#923b35';
      const core=team.undead?'#85ffeb':'#ffcf59';
      for(let j=4;j>=0;j--) {
        const width=j===0?3:j===1?2:1;
        const px=drift+Math.round(Math.sin(j*.9+rise*5)*j*.55);
        const py=height+j*2;
        ellipse(c,px,py,width+1,2,edge);
        ellipse(c,px,py,width,1,core);
      }
      spark(drift,height,2,'#fffbe1');
    }
  }
  c.restore();
}

const reactions=[
  ['.pp.pp.','ppp.ppp','phpp.pp','ppp.ppp','.pp.pp.','..ppp..','...p...'],
  ['.s...s.','..s.s..','.......','..sss..','.s...s.','.s...s.','..sss..'],
  ['.ss.ss.','.......','.s...s.','.b...b.','.bsssb.','.b...b.','.......'],
  ['...p...','..ppp..','..php..','..ppp..','...p...','.......','...p...'],
  ['..sss..','.s...s.','.....s.','...ss..','...s...','.......','...s...'],
  ['s.s.s.s','.s...s.','s.s.s.s','.......','..ppp..','.p...p.','.......'],
  ['...b...','..bbb..','..hbb..','.bhbbb.','.bhbbb.','.bbbbb.','..bbb..'],
  ['p.....p','.p...p.','..p.p..','...p...','..p.p..','.p...p.','p.....p'],
  ['.......','.......','.......','s..s..s','.......','.......','.......']
];
export function drawReaction(c,[x,y],age,roll,square,scale=1) {
  const t=(age-75-roll%4*45)/850;
  if(t<0 || t>1)return;
  const icon=reactions[(roll>>>3)%reactions.length];
  const side=(square&7)<4?1:-1;
  const colors={p:'#cf3655',h:'#fff1d7',s:'#381f39',b:'#349dd1'};
  c.save();
  c.globalAlpha=Math.min(1,t*9,(1-t)*5);
  c.translate(Math.round(x+side*10*scale),Math.max(8,Math.round(y-20*scale-3*Math.sin(Math.PI*clamp(t*3)))));
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  balloon(c,-6,-6,12,12,-side*4,true,'#fff1ce','#352037');
  icon.forEach((row,j)=>{
    for(let i=0;i<7;i++)if(colors[row[i]])rect(i-3,j-3,1,1,colors[row[i]]);
  });
  c.restore();
}
