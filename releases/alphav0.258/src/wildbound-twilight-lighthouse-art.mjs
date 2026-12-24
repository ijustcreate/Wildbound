import {paintRoomContact} from './ground-contact-art.mjs';
import {drawNorthernBeacon} from './northern-beacon-art.mjs';
import {drawRedwoodDepthObject} from "./redwood-depth-art.mjs";
import {drawNativeBeachProp} from "./beach-props.mjs";
import { TWILIGHT_LIGHTHOUSE, drawTwilightBoundary } from './wildbound-twilight-edge.mjs';
import { LIGHTHOUSE_APPROACH, LIGHTHOUSE_DOCK, LIGHTHOUSE_STEPS, lighthouseStepX, lighthouseShoreRadius, isLighthouseRoom, lighthousePeople } from './wildbound-twilight-lighthouse.mjs';

const { x, y } = TWILIGHT_LIGHTHOUSE;
const rim = { wall: '#647273', shade: '#424a58', dark: '#28343c', light: '#a5a399', trim: '#987b65' };
const poly = (ctx, points, color) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
};
const rect = (ctx, color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
const ellipse = (ctx, color, x, y, width, height) => {
  ctx.beginPath();
  ctx.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
};

const noise=(i,j)=>Math.abs(Math.sin(i*79.71+j*37.23)*1973.4)%1;
let shore;
function islandRaster(){
  const tile=new OffscreenCanvas(544,440), c=tile.getContext('2d');
  c.translate(260,220);
  for(let j=-210;j<212;j+=3)for(let i=-246;i<190;i+=3){
    const d=lighthouseShoreRadius(i,j), n=noise(i,j);
    if(d>1.09)continue;
    const edge=d+.013*(n-.5);
    const patch=Math.sin(i*.09+j*.04)+Math.sin(j*.14-i*.03)+n;
    const path=j>23&&j<171&&Math.abs(i-lighthouseStepX(j))<12+n*6;
    const color=edge>1.04?'#63b6b641':edge>1.01?'#7dc9bc91':edge>.99?'#d5edce':
      edge>.96?'#b69872':edge>.9?'#e1c691':edge>.86?'#b8b572':path?'#bfaa73':
      patch>1.4?'#85a44e':patch>0?'#759949':patch>-.8?'#678942':'#5d803e';
    rect(c,color,i,j,3,3);
    if(d<.87&&!path&&n>.79){
      rect(c,'#456d3e',i-1,j+1,4,1);
      rect(c,'#adc461',i,j-2,1,3);
      rect(c,'#94b453',i+2,j-1,1,3);
      if(n>.994)rect(c,'#ffe7a0',i,j-3,2,2);
    }else if(d>.88&&d<.98&&n>.87)rect(c,n>.96?'#897c61':'#f7daa1',i,j,3,1);
  }
  for(const [i,j] of [[-164,6],[-88,108],[-54,137],[54,117],[85,94],[22,-135],[-146,-77]]){
    drawNativeBeachProp(c,{coastal:true,kind:'beach_grass',x:i,rootY:j,size:33});
  }
  // Turn past the east side of the plinth into the existing entrance steps.
  const walk=LIGHTHOUSE_APPROACH;
  c.save();c.lineCap='round';c.lineJoin='round';
  c.beginPath();for(const [i,j] of walk)c.lineTo(i,j);
  c.lineWidth=25;c.strokeStyle='#a08f60';c.stroke();
  for(let k=1;k<walk.length;k++){
    const [a,b]=walk[k-1],[u,v]=walk[k],n=Math.round(Math.hypot(u-a,v-b)/10);
    for(let m=0;m<n;m++){
      c.save();c.translate(Math.round(a+(u-a)*m/n),Math.round(b+(v-b)*m/n));
      c.rotate(Math.atan2(v-b,u-a));
      rect(c,'#836b50',-3,-9,8,19);
      rect(c,'#dbc59b',-4,-9,7,18);
      c.restore();
    }
  }
  c.restore();
  for(const [i,j] of LIGHTHOUSE_STEPS){
    const wear=Math.max(0,(j-135)/10);
    rect(c,'#967e5c',i-8+wear,j,18-2*wear,6);
    rect(c,'#dbc59b',i-9+wear,j-1,18-2*wear,5);
  }
  const {left,right,top,bottom}=LIGHTHOUSE_DOCK;
  rect(c,'#253e4699',left+3,top+9,right-left,bottom-top+5);
  rect(c,'#493832',left,top,right-left,bottom-top+6);
  for(let i=left;i<right;i+=8){
    rect(c,noise(i,2)>.4?'#b27c52':'#a26b4c',i,top,7,bottom-top);
    rect(c,'#d89c68',i,top,1,bottom-top);
    rect(c,'#84563e',i+4,top+7,1,10+i%17);
    for(const j of [top+3,bottom-5])rect(c,'#553e3b',i+3,j,2,2);
  }
  for(let i=left+4;i<right;i+=42)for(const j of [top,bottom]){
    rect(c,'#473639',i-4,j-8,8,16);
    rect(c,'#855739',i-3,j-7,4,13);
    rect(c,'#dfb876',i-4,j-9,8,4);
    rect(c,'#b08550',i-2,j-8,4,2);
    rect(c,'#c4ac7f',i-4,j-2,8,2);
  }
  return tile;
}

function paintIsland(ctx,time){
  shore??=islandRaster();
  ctx.drawImage(shore,-260,-220);
  for(let i=0;i<100;i++){
    const a=i*2.4, r=(1+.033*Math.sin(5*a)+.024*Math.cos(9*a)+.012*Math.sin(17*a))*(1.04+.02*Math.sin(time*1.5+i));
    const px=Math.round(-27+188*r*Math.cos(a)), py=Math.round(5+178*r*Math.sin(a));
    if(px>90&&py>=-100&&py<-35)continue;
    rect(ctx,'#d7fff0a6',px,py,3+i%8,1);
  }
  ellipse(ctx, '#343d42', 5, -36, 125, 79);
}

export function drawTwilightLighthouseGround(ctx, game, bounds) {
  if (x + 284 < bounds.left || x - 260 > bounds.right || y + 220 < bounds.top || y - 220 > bounds.bottom) return;
  ctx.save();
  ctx.translate(x, y);
  paintIsland(ctx,game.time);
  ctx.restore();
}

export function northernBeaconSubject(bounds,viewers){
  if(x+148<bounds.left||x-148>bounds.right||y+43<bounds.top||y-346>bounds.bottom)return null;
  const obscured=viewers.some(p=>{
    const dx=Math.abs(p.x-x),dy=p.y-y;
    if(dx>129||dy>38||p.nothingDesktop)return false;
    const foot=dy-(p.jumpHeight||p.groundHeight||0);
    // Compare the actor's body with the profile of the roof, gallery and tower.
    const roof=-336+dx*1.05;
    const front=-42+81*Math.sqrt(Math.max(0,1-(dx/122)**2));
    return foot>roof&&dy<front&&dx<(foot<-275?90:foot<-185?115:122);
  });
  return {northernBeacon:true,depth:y+38,opacity:obscured ? .30 : 1};
}

export function drawBeaconSubject(ctx,game,subject){
  ctx.save();ctx.translate(x,y);ctx.globalAlpha*=subject.opacity;
  drawNorthernBeacon(ctx,game.trainTest.twilightLighthouse?.lit,game.time);ctx.restore();
}

function exitSteps(ctx) {
  rect(ctx, '#28242e', -19, 29, 38, 26);
  for (const side of [-1,1]) {
    rect(ctx, '#88674e', side*17-1, 30, 3, 24);
    rect(ctx, '#dfb572', side*17-1, 30, 1, 24);
    rect(ctx, '#2b272a', side*17-3, 25, 7, 10);
    rect(ctx, '#aa7d4c', side*17-2, 25, 5, 8);
    rect(ctx, '#ffda90', side*17-2, 25, 5, 2);
  }
  const edges = ['#ffda90','#deb77a','#c59968','#a57a54'];
  for (let i=0;i<4;i++) {
    const half=15-i, top=31+i*6;
    rect(ctx, '#604b42', -half, top, half*2, 4);
    rect(ctx, edges[i], -half, top, half*2, 2);
    rect(ctx, '#332e31', i%2 ? -6 : 5, top+2, 1, 2);
  }
}

function drawHatch(ctx, x, y, up) {
  if (up) {
    // Recess the head of the ladder into the curved wall.
    rect(ctx, '#20222d', x-15, y-23, 31, 16);
    rect(ctx, '#161923', x-12, y-26, 25, 18);
    rect(ctx, '#b48a5b', x-12, y-27, 25, 3);
    rect(ctx, '#e1b876', x-10, y-27, 21, 1);
    for (const side of [-1,1]) {
      rect(ctx, '#906745', x+side*13-1, y-24, 3, 16);
      rect(ctx, '#d7b276', x+side*13-1, y-23, 3, 2);
      rect(ctx, '#d7b276', x+side*13-1, y-11, 3, 2);
    }
  }
  rect(ctx, '#2b272a', x - 14, y - (up ? 8 : 11), 28, up ? 19 : 22);
  if (!up) rect(ctx, '#968664', x - 14, y - 11, 28, 2);
  rect(ctx, '#81765f', x - 14, y + 7, 28, 4);
  for (const dx of [-5, 5]) rect(ctx, '#c3a771', x + dx, y - 11 - (up ? 8 : 0), 2, 19 + (up ? 8 : 0));
  for (let i = -2; i < 2; i++) rect(ctx, '#a08055', x - 3, y + i * 4 - (up ? 5 : 0), 8, 2);
}

// Keep the exterior below the gallery on its own depth plane. The same
// shoreline, dock and Twilight boundary are visible from both elevations.
const distantBox={left:-850,top:-680,right:850,bottom:680};
function drawViewBelow(ctx,game,bounds) {
  const cx=(bounds.left+bounds.right)/2-x, cy=(bounds.top+bounds.bottom)/2-y;
  ctx.save();
  ctx.translate(x+cx*.45,y+cy*.45);
  rect(ctx,'#36798a',-2500,-2500,5000,5000);
  drawRedwoodDepthObject(ctx,distantBox,distantBox,3,c=>{
    const water=c.createLinearGradient(0,-80,0,460);
    water.addColorStop(0,'#285575');water.addColorStop(.48,'#428e98');water.addColorStop(1,'#275d7d');
    rect(c,water,-850,-680,1700,1360);
    for(let i=0;i<5200;i++){
      const u=noise(i,17)*1700-850,v=noise(i,18)*1360-680;
      rect(c,i%5?'#94d7c725':'#123c5f27',u,v,5+i%39,1+i%5);
    }
    c.save();
    c.translate(0,104);c.scale(.71,.71);
    c.save();c.translate(-x,-y);
    drawTwilightBoundary(c,{left:x-1500,right:x+1500,top:y-1400,bottom:y+1000},0,game,true);
    c.restore();
    paintIsland(c,0);
    drawNativeBeachProp(c,{coastal:true,kind:'rock',beachCliff:true,x:-136,rootY:122,size:180,artSourceX:9460,artSourceRootY:-7618});
    c.restore();
  });
  for(let i=0;i<90;i++){
    const u=noise(i,9)*950-475, v=noise(i,12)*350+80;
    if(Math.abs(u)<156&&v<240)continue;
    rect(ctx,'#c9fff23b',Math.round(u+4*Math.sin(game.time+i)),Math.round(v),3+i%11,1);
  }
  rect(ctx,'#a1c4d51a',-1500,-900,3000,1800);
  ctx.restore();
}

function galleryRail(c,front) {
  const start=front?0:Math.PI;
  for(let i=0;i<=12;i++){
    const a=start+i*Math.PI/12, u=Math.round(118*Math.cos(a)), v=Math.round(82*Math.sin(a));
    rect(c,'#283745',u-2,v-22,4,23);
    rect(c,'#c69255',u-1,v-22,1,20);
    rect(c,'#ffd08a',u-2,v-24,5,3);
  }
  for(const lift of [10,21]){
    for(const [offset,width,color] of [[1,3,'#303942'],[0,1,lift===21?'#eac285':'#987655']]){
      c.beginPath();
      c.ellipse(0,offset-lift,118,82,0,start,start+Math.PI);
      c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
  }
}

function drawLantern(c,lit,time){
  ellipse(c,'#452e3059',4,-15,37,13);
  for(const [v,r,tone] of [[-20,29,'#253843'],[-24,28,'#996341'],[-27,25,'#f0c077'],[-29,22,'#385255']])
    ellipse(c,tone,0,v,r,8);
  rect(c,'#273844',-21,-68,42,37);
  for(let i=-18;i<=14;i+=4){
    const bright=Math.abs(i)<10;
    rect(c,lit?(bright?'#fff5bb':'#e8a846'):(bright?'#93c5c4':'#477a81'),i,-65,4,35);
    for(let j=-64;j<-30;j+=5)rect(c,lit?'#ffd26c':'#5e9097',i,j,4,1);
  }
  for(let i=8;i>0;i--)ellipse(c,lit?'#fffbd733':'#adecf21f',0,-48,i,2*i);
  rect(c,lit?'#fffcec':'#e0fcfb',-2,-56,4,15);rect(c,'#defcfd',-1,-55,1,8);
  for(const i of [-21,-12,11,19]){
    rect(c,'#493a39',i,-69,3,40);
    rect(c,'#e3b474',i,-68,1,39);
  }
  ellipse(c,'#473e3a',0,-68,25,8);
  ellipse(c,'#cd9552',0,-71,25,7);
  ellipse(c,'#39605e',0,-74,21,7);
  ellipse(c,'#699385',-2,-77,15,6);
  rect(c,'#dfb067',-2,-91,4,12);
  ellipse(c,'#ffdb90',0,-91,4,3);
  if(!lit)return;
  c.save();c.translate(0,-48);
  const glow=c.createRadialGradient(0,0,4,0,0,75);
  glow.addColorStop(0,'#ffed9c99');glow.addColorStop(1,'#ffbd5000');
  rect(c,glow,-75,-75,150,150);
  c.rotate(time*.35);
  const beam=c.createLinearGradient(0,0,420,0);
  beam.addColorStop(0,'#fffcd5a8');beam.addColorStop(1,'#ffde7e00');
  poly(c,[[0,-5],[420,-72],[420,72],[0,5]],beam);
  c.restore();
}

function generator(c,powered,time){
  const box=(x,y,w,h,color)=>rect(c,color,x,y,w,h);
  const dark='#24232c',brass='#cd904f',shine='#ffda89';
  // Copper feed elbow and the collars either side of its bend.
  box(-12,-39,40,10,dark);box(18,-54,10,22,dark);
  box(-12,-38,39,7,'#9e583c');box(19,-52,8,20,'#9e583c');
  box(-12,-37,35,2,brass);box(20,-52,2,16,brass);
  for(const x of [2,12]){box(x,-40,5,12,dark);box(x+1,-39,3,10,brass);}
  box(16,-54,14,5,dark);box(17,-53,12,2,shine);
  box(-70,4,74,10,'#443936');box(-72,-37,73,47,dark);
  for(const x of [-68,-13]){
    box(x,8,10,4,'#272631');box(x,8,9,1,'#756759');
  }
  box(-69,-39,68,42,'#40515a');box(-68,-40,66,3,'#87958a');
  box(-69,3,67,3,'#806044');
  for(const x of [-66,-6]){box(x,-37,3,39,'#617677');box(x,4,2,2,shine);}
  // Finned motor, belt and flywheel share the switch's existing footprint.
  box(-61,-34,24,27,dark);
  for(let y=-32;y<-8;y+=5){
    box(-60,y,22,3,'#4c676d');box(-59,y,18,1,'#89988b');
  }
  // The belt runs along the outer tangents of the two unequal wheels.
  for(let i=0;i<21;i++){
    const rise=Math.round(i*.44);
    const offset=powered?0:Math.round(4*Math.sin(i*Math.PI/20));
    box(-55+i,-26-rise+offset,2,3,dark);
    box(-55+i,-14+rise+offset,2,3,dark);
    box(-55+i,-26-rise+offset,2,1,'#a27c56');
  }
  const phase=powered?Math.floor(time*10)*Math.PI/16:0;
  for(const [x,r] of [[-52,6],[-29,15]]){
    ellipse(c,dark,x,-18,r+2,r+1);
    ellipse(c,'#935336',x,-19,r,r);
    ellipse(c,'#e6b462',x,-20,r,r-1);
    ellipse(c,'#28313a',x,-19,r-3,r-3);
    if(r>6)for(let i=0;i<6;i++){
      const a=phase+i*Math.PI/3;
      for(let d=2;d<13;d++)box(x+Math.round(Math.cos(a)*d)-1,-20+Math.round(Math.sin(a)*d),3,2,brass);
    }
    ellipse(c,brass,x,-19,4,4);box(x-2,-21,4,3,shine);
  }
  for(const x of [-61,-56,-51,-46]){
    box(x,-7,3,7,dark);box(x,-7,2,1,'#869488');
  }
  box(-16,-36,9,10,dark);box(-14,-34,5,6,powered?'#8ef2b4':'#dc6540');
  box(-13,-33,3,2,powered?'#dcffc5':shine);
}

function keeperBed(c){
  const box=(x,y,w,h,color)=>rect(c,color,x,y,w,h);
  box(-85,-30,43,30,'#443737');
  box(-86,-36,40,31,'#352831');box(-84,-34,36,27,'#996040');
  box(-86,-41,40,10,'#4a2d2b');box(-85,-40,38,2,'#c38852');
  box(-82,-35,32,24,'#c6ab80');box(-78,-36,23,9,'#a88866');
  box(-77,-36,21,7,'#ecdcaf');box(-75,-36,17,2,'#fff0c5');
  box(-77,-30,4,1,'#c2a677');box(-59,-31,3,2,'#d3bc91');
  box(-83,-28,34,17,'#284457');box(-82,-27,32,12,'#42717b');
  box(-82,-28,32,3,'#79a8a0');box(-79,-24,3,10,'#538687');
  box(-57,-24,2,11,'#315567');box(-82,-17,32,2,'#dfb673');
  for(let x=-80;x<-52;x+=6)box(x,-20,3,2,'#88b2a2');
  box(-85,-12,38,5,'#623926');box(-84,-12,36,2,'#b57944');
  box(-79,-10,8,1,'#835137');box(-62,-9,6,1,'#835137');
  for(const x of [-87,-50])for(const y of [-42,-15]){
    box(x,y,5,11,'#3b2829');box(x+1,y+1,3,8,'#865033');box(x+1,y+1,3,2,'#e5b46d');
  }
}

export function drawTwilightLighthouseInterior(ctx, game, bounds) {
  const room = game.trainTest.design.activeRoom;
  if (!isLighthouseRoom(game.trainTest.design)) return;
  const progress = game.trainTest.twilightLighthouse || {};
  ctx.save();
  const gallery=room.endsWith('lantern');
  if(gallery)drawViewBelow(ctx,game,bounds);
  else rect(ctx, '#22232e', bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
  ctx.translate(x, y);
  if(gallery){
    for(let i=0;i<9;i++){
      const r=72+i*3;
      ellipse(ctx,i===2||i===3?'#a34e42':'#c7b797',0,110-i*9,r,Math.round(r*.49));
      ellipse(ctx,'#816b68',0,108-i*9,r,Math.round(r*.49));
    }
    ellipse(ctx,'#262f3b',0,7,126,89);
    ellipse(ctx,'#b97a50',0,2,125,89);
  }else ellipse(ctx, '#2d303d', 0, 7, 126, 89);
  ellipse(ctx, rim.dark, 0, -5, 121, 88);
  ellipse(ctx, rim.wall, 0, -4, 116, 82);
  ellipse(ctx, '#6f675e', 0, 2, 109, 75);
  ctx.save();
  ctx.clip();
  for (let row = -72; row < 77; row += 9) {
    rect(ctx, row % 2 ? '#736b60' : '#7e7568', -115, row, 230, 8);
    rect(ctx, '#524b4a', -115, row + 8, 230, 1);
    for (let col = -108 + Math.abs(row * 7 % 22); col < 110; col += 38) rect(ctx, '#625950', col, row, 1, 8);
  }
  ctx.restore();
  if (room.endsWith('machine')) {
    drawHatch(ctx, 57, -35, true);
    generator(ctx,progress.powered,game.time||0);
    exitSteps(ctx);
  } else if (room.endsWith('keeper')) {
    drawHatch(ctx, -58, 33, false);
    drawHatch(ctx, 57, -35, true);
    keeperBed(ctx);
    rect(ctx, '#59524d', 40, 14, 40, 25);
    for(const x of [41,73]){
      rect(ctx,'#382b25',x,33,5,11);rect(ctx,'#b6875d',x+1,36,1,7);
    }
    for(const x of [41,60]){
      rect(ctx,'#452e26',x,26,19,12);rect(ctx,'#ae7950',x+1,27,17,9);
      rect(ctx,'#684535',x+3,29,13,6);rect(ctx,'#f2c571',x+7,30,5,2);
    }
    rect(ctx, '#8d745a', 39, 11, 42, 15);
    rect(ctx,'#d8ab77',39,11,42,2);
    rect(ctx, '#c6b291', 56, 14, 11, 7);
    rect(ctx, '#5e4d43', 66, 23, 5, 2);
    rect(ctx, '#ae9668', 75, 15, 3, 7);
  } else {
    galleryRail(ctx,false);
    drawHatch(ctx,-58,33,false);
    drawLantern(ctx,progress.lit,game.time);
    galleryRail(ctx,true);
  }
  ctx.restore();
}

export function drawTwilightIslandPeople(ctx, game, bounds, animator) {
  for (const actor of lighthousePeople(game)) {
    if (actor.x + 55 < bounds.left || actor.x - 55 > bounds.right || actor.y + 30 < bounds.top || actor.y - 55 > bounds.bottom) continue;
    const size = actor.empress ? 40 : 43;
    if(game.liveEditView?.shadows!==false)paintRoomContact(ctx,actor,size);
    animator.draw(ctx, actor, game.time, size);
  }
}
