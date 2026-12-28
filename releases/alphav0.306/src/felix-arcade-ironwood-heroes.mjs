/** Original native 384x216 Ironwood side-view explorer art and class tuning.
 * All geometry is rasterized to the game's integer pixel grid; no external
 * sprite or top-down explorer sheet is reused. Feet are anchored at (x,y).
 */
const attacks=(...a)=>a.map(([time,active,damage,reach,depth,knock])=>({time,active,damage,reach,depth,knock}));
export const IRONWOOD_HEROES=Object.freeze([
 {id:'barbarian',name:'BARBARIAN',subtitle:'SWORD',hint:'CLOSE COMBAT',special:'WAR CRY',color:'#e5b36b',speed:80,manaRegen:9,manaCost:28,
  light:attacks([.29,.105,18,37,18,37],[.32,.12,22,42,19,50],[.43,.15,34,46,22,94]),heavy:{time:.57,active:.22,damage:43,reach:50,depth:30,knock:105}},
 {id:'archer',name:'ARCHER',subtitle:'LONGBOW',hint:'QUICK SHOTS',special:'FAN SHOT',color:'#9cce9d',speed:93,manaRegen:13,manaCost:25,
  light:attacks([.38,.18,17,142,12,14],[.36,.16,19,150,12,19],[.48,.25,29,164,15,30]).map(a=>({...a,projectile:'arrow',speed:275})),
  heavy:{time:.62,active:.26,damage:23,reach:160,depth:12,knock:45,projectile:'arrow',speed:257,fan:true}},
 {id:'wizard',name:'WIZARD',subtitle:'RUNE STAFF',hint:'ARCANE BURST',special:'NOVA',color:'#c1b6fc',speed:74,manaRegen:16,manaCost:32,
  light:attacks([.45,.22,21,112,15,25],[.47,.23,23,120,15,32],[.56,.29,32,132,17,43]).map(a=>({...a,projectile:'orb',speed:192,splash:22})),
  heavy:{time:.68,active:.34,damage:47,reach:83,depth:45,knock:80,nova:true}}
].map(Object.freeze));
export const ironwoodHero=id=>IRONWOOD_HEROES.find(h=>h.id===id)||IRONWOOD_HEROES[0];
const C={
 barbarian:{skin:'#b8764c',mid:'#dc9e70',light:'#f3c899',hair:'#5a342c',hairHi:'#a05d36',cloth:'#754840',lightCloth:'#ac7761',boot:'#553c35',metal:'#d5d0b6',accent:'#dca45d'},
 archer:{skin:'#a97661',mid:'#dba78c',light:'#f2c9a1',hair:'#77372b',hairHi:'#c96d41',cloth:'#315b48',lightCloth:'#62966a',boot:'#523b35',metal:'#cacead',accent:'#d2ba7d'},
 wizard:{skin:'#8b594f',mid:'#c58a76',light:'#ebbaa2',hair:'#b8a8c3',hairHi:'#eee0c9',cloth:'#45466b',lightCloth:'#777db4',boot:'#473b54',metal:'#c1b5e6',accent:'#f4c078'}
};
const ink='#2e2831',darker='#3b3340',shadow='#50404a',clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function box(c,x,y,w,h,color){if(w<=0||h<=0)return;c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function line(c,x1,y1,x2,y2,color,width=1){
 x1=Math.round(x1);x2=Math.round(x2);y1=Math.round(y1);y2=Math.round(y2);let dx=Math.abs(x2-x1),dy=-Math.abs(y2-y1),sx=x1<x2?1:-1,sy=y1<y2?1:-1,e=dx+dy;
 for(;;){box(c,x1-Math.floor(width/2),y1-Math.floor(width/2),width,width,color);if(x1===x2&&y1===y2)break;const e2=2*e;if(e2>=dy){e+=dy;x1+=sx;}if(e2<=dx){e+=dx;y1+=sy;}}
}
function shape(c,points,color){ // integer scanline polygon, no antialias shimmer
 const ymin=Math.floor(Math.min(...points.map(p=>p[1]))),ymax=Math.ceil(Math.max(...points.map(p=>p[1])));
 for(let y=ymin;y<ymax;y++){const xx=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];if((a[1]<=y+.5&&b[1]>y+.5)||(b[1]<=y+.5&&a[1]>y+.5))xx.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));}xx.sort((a,b)=>a-b);for(let i=0;i+1<xx.length;i+=2){const x=Math.ceil(xx[i]-.5),r=Math.ceil(xx[i+1]-.5);box(c,x,y,r-x,1,color);}}
}
function leg(c,a,k,b,p,far=false){
 // Outline the entire bent leg once, then fill adjoining planes. The knee
 // is a volume, not two dark square caps; the shin tapers into the boot.
 line(c,...a,...k,ink,far?5:6);line(c,...k,...b,ink,5);
 line(c,...a,...k,far?shadow:p.cloth,far?3:4);
 line(c,...k,...b,p.boot,3);
 line(c,a[0]+1,a[1],k[0]+1,k[1]-1,far?p.boot:p.lightCloth,1);
 line(c,k[0]+1,k[1],b[0]+1,b[1]-1,far?shadow:'#a18165',1);
}
// Jointed limbs share a continuous contour: draw both segment outlines,
 // then the upper sleeve and forearm planes, so elbows don't acquire a dark
 // double-joint or disconnected extra hand.
function arm(c,a,e,h,p,clothed,far=false){
 const upper=clothed?p.cloth:p.skin, lower=far?p.skin:p.mid;
 line(c,...a,...e,ink,clothed?6:5);line(c,...e,...h,ink,4);
 line(c,...a,...e,upper,clothed?4:3);line(c,...e,...h,lower,2);
 line(c,a[0],a[1]-1,e[0],e[1]-1,far?p.skin:clothed?p.lightCloth:p.light,1);
 line(c,e[0],e[1]-1,h[0],h[1]-1,far?p.skin:p.light,1);
}
function hand(c,x,y,p,far=false){
 box(c,x-1,y-1,3,3,ink);box(c,x-1,y-1,2,2,far?p.skin:p.mid);
 box(c,x-1,y-1,2,1,far?p.mid:p.light);
}
// Eight keyed contacts keep the native feet and gait timing.
export const IRONWOOD_GAIT_STRIDE=5;
// Each planted foot travels backwards by the same distance that the hero
// advances per keyframe. The opposite foot lifts and swings forward.
const gait=[
 [[7,-1],[-8,-3],0], [[2,-1],[-5,-5],1], [[-3,-1],[1,-6],0], [[-8,-1],[6,-3],1],
 [[-8,-3],[7,-1],0], [[-5,-5],[2,-1],1], [[1,-6],[-3,-1],0], [[6,-3],[-8,-1],1]
];
function gaitFeet(phase){const whole=Math.floor(phase),i=((whole%8)+8)%8,q=phase-whole,a=gait[i],b=gait[(i+1)%8],point=j=>a[j].map((v,k)=>Math.round(v+(b[j][k]-v)*q));return [point(0),point(1),a[2]];}
export function ironwoodReadySwordOffset(step=0){const sway=Math.round(Math.sin(step*Math.PI/4)*2);return [11+sway,-15+Math.abs(sway)%2];}
export function ironwoodHeroPose(actor={}){
 const hero=ironwoodHero(actor.heroClass),a=actor.attack;
 const hurt=actor.hurt>0,rolling=a?.kind==='dodge',jumping=actor.airborne===true||Number(actor.jumpHeight)>0,walking=actor.moving&&!a&&!hurt&&!jumping;
 const progress=a?clamp(a.elapsed/a.time,0,1):0;
 const phase=a?Math.min(5,Math.floor(progress*6)):0;
 const walkPhase=walking?(actor.walkPhase??(actor.anim||0)*10):0,step=((Math.floor(walkPhase)%8)+8)%8;
 const feet=walking?gaitFeet(walkPhase):[[-4,-1],[4,-1],0];
 const body=rolling?[[-2,1,4,5,2,0][phase],[7,4,1,2,6,3][phase]]:jumping?[1,-Math.min(12,Math.max(3,Number(actor.jumpHeight)||6))]:hurt?[-5,5]:a&&hero.id==='barbarian'?[[-4,-5,4,7,3,0][phase],[2,0,-1,3,3,0][phase]]:[0,walking?feet[2]:Math.floor((actor.anim||0)*1.8)%3===1?1:0];
 return {hero,action:hurt?'hurt':rolling?'dodge':jumping?'jump':a?.kind|| (walking?'walk':'idle'),phase,progress,step,feet,body};
}
function boot(c,x,y,p,back=false){box(c,x-2,y-4,5,4,ink);box(c,x-1,y-4,3,3,p.boot);box(c,x-1,y-3,3,1,back?shadow:'#a18165');box(c,x-1,y-1,5,2,ink);box(c,x,y-1,3,1,p.boot);}
function sword(c,hand,tip,p){
 const dx=tip[0]-hand[0],dy=tip[1]-hand[1],len=Math.max(1,Math.hypot(dx,dy)),u=[dx/len,dy/len],v=[-u[1],u[0]];
 const point=(along,side)=>[hand[0]+u[0]*along+v[0]*side,hand[1]+u[1]*along+v[1]*side];
 // A real narrow tang, short crossguard, straight blade taper and tip.
 // Keep the keyed attack endpoint: this changes appearance, never reach.
 // Barbarian timing is intentionally authored around the existing active hit:
 // wind-back, raised anticipation, forward contact, downward follow-through,
 // trailing recovery and guarded ready; the shield remains on the near forearm.
 line(c,...point(-3,0),...point(4,0),ink,3);line(c,...point(-2,0),...point(4,0),p.accent,1);
 shape(c,[point(3,-2.5),point(len-4,-2),point(len+1,0),point(len-4,2),point(3,2.5)],ink);
 shape(c,[point(4,-1.5),point(len-4,-1),point(len-1,0),point(len-4,1),point(4,1.5)],p.metal);
 line(c,...point(5,-1),...point(Math.max(5,len-4),-1),'#fff0ce',1);
 line(c,...point(3,-3),...point(3,3),ink,3);line(c,...point(3,-3),...point(3,3),p.accent,1);
}
// Original broad iron cap with a warm leather rim and recognisable open face.
function helmet(c,x,y,back=false){
 shape(c,[[x-6,y-4],[x-5,y-8],[x-2,y-10],[x+3,y-9],[x+6,y-5],[x+5,y-2],[x+1,y-3],[x-4,y-1]],ink);
 shape(c,[[x-5,y-5],[x-4,y-8],[x-1,y-9],[x+2,y-8],[x+5,y-5],[x+4,y-3],[x-4,y-3]],'#87999a');
 shape(c,[[x-4,y-8],[x-1,y-9],[x+2,y-8],[x+4,y-6],[x-1,y-6],[x-4,y-5]],'#bfc7b9');
 line(c,x-5,y-3,x+4,y-3,'#c6a16b',1);box(c,x-3,y-2,2,3,'#665b53');
 if(back){box(c,x-4,y-2,8,4,'#566869');box(c,x-3,y-2,6,1,'#a5ada0');box(c,x-2,y+2,4,3,'#55382e');}
 else{box(c,x+4,y-3,2,3,ink);box(c,x+4,y-3,1,2,'#c9b78b');}
}
// Rounded strapped wooden shield; front forearm stays anchored under its boss.
function shield(c,x,y,tilt=0){const w=tilt?5:6;shape(c,[[x-w+2,y-8],[x+w-2,y-8],[x+w,y-5],[x+w,y+4],[x+w-2,y+7],[x-1,y+9],[x-w+2,y+7],[x-w,y+4],[x-w,y-5]],ink);
 shape(c,[[x-w+2,y-7],[x+w-2,y-7],[x+w-1,y-4],[x+w-1,y+3],[x+w-3,y+6],[x-1,y+8],[x-w+3,y+6],[x-w+1,y+3],[x-w+1,y-4]],'#a78c63');
 shape(c,[[x-w+3,y-6],[x+w-3,y-6],[x+w-2,y-3],[x+w-2,y+3],[x+w-4,y+5],[x-1,y+6],[x-w+4,y+5],[x-w+2,y+3],[x-w+2,y-3]],'#725143');
 line(c,x-3,y-5,x-3,y+4,'#a7754d',1);line(c,x+2,y-5,x+2,y+4,'#986747',1);line(c,x-w+2,y-6,x+w-2,y-6,'#e4c28b',1);box(c,x-2,y-2,5,5,ink);box(c,x-1,y-1,3,3,'#c9ccb0');box(c,x-1,y-1,2,1,'#f5e6c6');box(c,x-3,y-5,1,1,'#d9ba7c');box(c,x+3,y+4,1,1,'#d9ba7c');}
// For gameplay's pure depth movement, a real front/back view instead of a
// side silhouette moonwalking north/south. Attacks stay on their true side axis.
function barbarianDepth(c,actor,pose,p,back){const bob=pose.body[1],s=pose.action==='walk'?Math.round(Math.sin(pose.step*Math.PI/4)*3):0,y=bob;const feet=[[-4,-1+(s>0?-2:0)],[4,-1+(s<0?-2:0)]];
 for(const [i,f] of feet.entries()){leg(c,[i?3:-3,-13+y],[f[0],-7+y],f,p,back?i===0:i===1);boot(c,...f,p,back);}
 const swordX=back?8:-8,shieldX=-swordX;arm(c,[swordX*.6,-24+y],[swordX,-20+y],[swordX,-16+y+s*.3],p,false,true);sword(c,[swordX,-16+y+s*.3],[swordX*1.8,-32+y+s*.3],p);hand(c,swordX,-16+y+s*.3,p,true);
 shape(c,[[-8,-25+y],[0,-28+y],[8,-25+y],[7,-16+y],[5,-13+y],[-5,-13+y],[-7,-16+y]],ink);shape(c,[[-7,-24+y],[0,-27+y],[7,-24+y],[6,-17+y],[4,-14+y],[-4,-14+y],[-6,-17+y]],p.cloth);line(c,-4,-25+y,4,-16+y,p.boot,3);line(c,-4,-25+y,4,-16+y,p.accent,1);box(c,-5,-16+y,10,2,ink);box(c,-1,-16+y,3,2,p.accent);
 box(c,-4,-36+y,9,12,ink);box(c,-3,-35+y,7,9,back?p.hair:p.mid);if(!back){box(c,-3,-31+y,2,1,ink);box(c,2,-31+y,2,1,ink);box(c,-1,-28+y,3,2,p.hair);box(c,-1,-30+y,2,1,p.light);}helmet(c,0,-31+y,back);
 arm(c,[shieldX*.6,-24+y],[shieldX,-20+y],[shieldX,-17+y-s*.25],p,false);hand(c,shieldX,-17+y-s*.25,p);shield(c,shieldX,-18+y-s*.25);
}
function bow(c,grip,draw,p,fan=false){const [x,y]=grip,top=[x-6,y-13],mid=[x,y],end=[x-6,y+13];
 // The wooden stave's centre is the grip; the nock is behind it, not under the bow hand.
 line(c,...top,x-2,y-9,ink,3);line(c,x-2,y-9,...mid,ink,3);line(c,...mid,x-2,y+9,ink,3);line(c,x-2,y+9,...end,ink,3);
 line(c,...top,x-2,y-9,'#d6b577',1);line(c,x-2,y-9,...mid,'#b39159',1);line(c,...mid,x-2,y+9,'#b39159',1);line(c,x-2,y+9,...end,'#d6b577',1);
 const notch=[x-6-draw,y];line(c,...top,...notch,'#e8dbc0',1);line(c,...notch,...end,'#e8dbc0',1);
 if(draw>2){line(c,notch[0],y,x+9,y,'#f7e5aa',1);box(c,x+8,y-1,2,3,p.metal);if(fan){line(c,notch[0],y,x+9,y-4,'#d0f0bb',1);line(c,notch[0],y,x+9,y+4,'#d0f0bb',1);}}
}
function staff(c,hand,tip,p,glow){const dx=tip[0]-hand[0],dy=tip[1]-hand[1],len=Math.max(1,Math.hypot(dx,dy)),tail=[Math.round(hand[0]-dx/len*12),Math.round(hand[1]-dy/len*12)];line(c,...tail,...tip,ink,3);line(c,...tail,...tip,'#a77954',2);line(c,tail[0]+1,tail[1],tip[0]+1,tip[1],'#e2b27b',1);
 shape(c,[[tip[0],tip[1]-5],[tip[0]+3,tip[1]-2],[tip[0]+3,tip[1]+2],[tip[0],tip[1]+5],[tip[0]-3,tip[1]+2],[tip[0]-3,tip[1]-2]],ink);
 shape(c,[[tip[0],tip[1]-3],[tip[0]+2,tip[1]-1],[tip[0]+2,tip[1]+2],[tip[0],tip[1]+3],[tip[0]-2,tip[1]+1],[tip[0]-2,tip[1]-1]],'#868fd1');
 shape(c,[[tip[0],tip[1]-3],[tip[0]+1,tip[1]-1],[tip[0],tip[1]+2],[tip[0]-1,tip[1]-1]],glow?'#f5ffea':'#c6d7ff');}
function bodyArt(c,actor,pose,p){
 const {hero:h,action,phase,feet,body}=pose,roll=action==='dodge',hurt=action==='hurt',heavy=action==='heavy',cast=action==='light'||heavy,wizard=h.id==='wizard',archer=h.id==='archer';
 const [lean,bob]=body,baseX=lean,baseY=bob,hip=[baseX,-13+baseY],nearShoulder=[baseX+1,-25+baseY],farShoulder=[baseX-3,-25+baseY];
 let f1=feet[0],f2=feet[1];if(roll){f1=[[-7,-1],[-10,-2],[-8,-5],[-3,-8],[-6,-1],[-4,-1]][phase];f2=[[5,-1],[5,-4],[5,-7],[3,-6],[7,-1],[4,-1]][phase];}else if(action==='jump'){f1=[-5,baseY+4];f2=[4,baseY+1];}else if(hurt){f1=[-9,-1];f2=[4,-1];}else if(cast){if(h.id==='barbarian'){f1=[-5-(phase>=2&&phase<5?4:0),-1];f2=[5+(phase>=2&&phase<5?5:0),-1];}else{f1=[-5-(phase===3?3:0),-1];f2=[5+(phase>=3&&phase<5?3:0),-1];}}
 // Far leg, arm and cape behind torso (two distinct silhouettes remain visible).
 const farK=[Math.round((hip[0]+f1[0])/2)-1,-7+baseY];leg(c,[hip[0]-2,hip[1]],farK,[f1[0],f1[1]-3],p,true);boot(c,...f1,p,true);
 if(wizard||archer){
  const trail=actor.moving?Math.round(Math.sin(pose.step*Math.PI/4)*2):0;
  shape(c,[[baseX-6,-27+baseY],[baseX+2,-25+baseY],[baseX-6,-6+baseY],[baseX-12-trail,-9+baseY],[baseX-10,-22+baseY]],ink);
  shape(c,[[baseX-6,-25+baseY],[baseX,-24+baseY],[baseX-7,-8+baseY],[baseX-10-trail,-10+baseY],[baseX-8,-21+baseY]],wizard?'#555783':'#32604f');
  line(c,baseX-7,-23+baseY,baseX-10-trail,-10+baseY,p.lightCloth,1);
 }
 const nearK=[Math.round((hip[0]+f2[0])/2)+(cast?2:1),-7+baseY];leg(c,[hip[0]+3,hip[1]],nearK,[f2[0],f2[1]-4],p);boot(c,...f2,p);
 let farHand=[baseX-4,-17+baseY],nearHand=[baseX+6,-18+baseY],elbow=[baseX+3,-21+baseY],farElbow=[baseX-5,-21+baseY];
 const pull=cast&&archer?[3,9,10,1,0,0][phase]:0;
 if(action==='walk'){const swing=Math.round(Math.sin(pose.step*Math.PI/4)*5);
   nearHand=[baseX+(archer?10:wizard?8:9)+Math.round(swing*.35),-17+baseY];
   farHand=[baseX-3-swing,-18+baseY];elbow=[baseX+2+Math.round(swing*.45),-21+baseY];farElbow=[baseX-4-Math.round(swing*.42),-21+baseY];}
 if(!cast&&archer){nearHand[0]+=3;elbow=[baseX+5,-21+baseY];}
 if((action==='idle'||action==='walk')&&h.id==='barbarian'){const sway=action==='walk'?Math.round(Math.sin(pose.step*Math.PI/4)*2):0;nearHand=[baseX+10+sway,-20+baseY];elbow=[baseX+4+Math.round(sway*.5),-19+baseY];}
 if(!cast&&wizard){nearHand[0]+=2;elbow=[baseX+4,-21+baseY];}
 if(roll||action==='jump'){nearHand=[baseX+(roll?[7,10,11,4,8,6][phase]:9),-19+baseY+(roll?[2,-1,-3,-3,1,1][phase]:0)];farHand=[baseX-4,-18+baseY];elbow=[baseX+4,-23+baseY];farElbow=[baseX-6,-22+baseY];}
 if(hurt){nearHand=[baseX-2,-24+baseY];farHand=[baseX-7,-20+baseY];elbow=[baseX+3,-23+baseY];}
 if(cast&&h.id==='barbarian'){nearHand=(heavy?[[-8,-20],[-9,-29],[14,-24],[16,-15],[5,-12],[9,-20]]:[[-5,-22],[-6,-28],[13,-23],[15,-15],[6,-13],[10,-20]])[phase];nearHand=[nearHand[0]+baseX,nearHand[1]+baseY];elbow=[baseX+([-7,-7,5,8,4,4][phase]),baseY+([-24,-26,-24,-19,-17,-21][phase])];farHand=[baseX+[-2,-5,-5,-3,-2,-2][phase],baseY+[-18,-20,-18,-17,-16,-18][phase]];farElbow=[baseX-4,-22+baseY];}
 if(cast&&archer){nearHand=[baseX+13,-23+baseY];farHand=[nearHand[0]-6-pull,nearHand[1]];elbow=[baseX+7,-24+baseY];farElbow=[baseX-5,-23+baseY+(pull>2?0:4)];}
 if(cast&&wizard){nearHand=[baseX+(heavy?[5,1,2,8,10,4]:[6,3,5,11,9,5])[phase],-20+baseY+(heavy?[0,-8,-14,-12,-4,0]:[0,-6,-7,-3,-1,0])[phase]];farHand=[baseX-6,-17+baseY];elbow=[baseX+3+Math.round((nearHand[0]-baseX)*.35),-24+baseY+Math.round((nearHand[1]+20-baseY)*.4)];farElbow=[baseX-5,-22+baseY];}
 // Barbarian/archer hold the weapon in their back arm. The same existing
 // weapon-hand keyframes are retained, but the far shoulder, sleeve, grip
 // and weapon now paint BEFORE the torso and head, never across the chest.
 const weaponBehind=!wizard;
 const swordOffsets=cast?(heavy?[[-18,-4],[-9,-24],[25,-2],[22,10],[-17,9],[12,-15]]:[[-16,-8],[-8,-21],[21,-2],[18,10],[-12,9],[11,-15]])[phase]:roll?[-12,4]:h.id==='barbarian'&&(action==='idle'||action==='walk')?ironwoodReadySwordOffset(action==='walk'?pose.step:0):[9,16];
 if(weaponBehind){
  arm(c,farShoulder,elbow,nearHand,p,archer,true);
  if(archer)bow(c,nearHand,pull,p,heavy);else sword(c,nearHand,[nearHand[0]+swordOffsets[0],nearHand[1]+swordOffsets[1]],p);
  hand(c,...nearHand,p,true);
 }else{arm(c,farShoulder,farElbow,farHand,p,true,true);hand(c,...farHand,p,true);}
 // Torso tailored to class: broad leather cuirass vs fitted tunic vs full robe.
 const broad=h.id==='barbarian'?8:6;
 shape(c,[[baseX-broad,-26+baseY],[baseX+5,-27+baseY],[baseX+broad,-22+baseY],[baseX+5,-13+baseY],[baseX-5,-13+baseY],[baseX-broad+1,-22+baseY]],ink);
 shape(c,[[baseX-broad+1,-25+baseY],[baseX+4,-26+baseY],[baseX+broad-1,-22+baseY],[baseX+4,-14+baseY],[baseX-4,-14+baseY],[baseX-broad+2,-21+baseY]],p.cloth);
 shape(c,[[baseX-2,-25+baseY],[baseX+4,-25+baseY],[baseX+5,-21+baseY],[baseX+3,-16+baseY],[baseX-2,-17+baseY]],p.lightCloth);
 if(wizard){
  shape(c,[[baseX-5,-17+baseY],[baseX+4,-17+baseY],[baseX+7,-4+baseY],[baseX+2,-2+baseY],[baseX-8,-5+baseY]],ink);
  shape(c,[[baseX-4,-17+baseY],[baseX+3,-16+baseY],[baseX+6,-5+baseY],[baseX+1,-4+baseY],[baseX-7,-6+baseY]],p.cloth);
  line(c,baseX+2,-16+baseY,baseX+4,-5+baseY,p.lightCloth,2);line(c,baseX-6,-6+baseY,baseX+5,-5+baseY,p.accent,1);
 }else{
  if(h.id==='barbarian'){shape(c,[[baseX-6,-25+baseY],[baseX-2,-26+baseY],[baseX-1,-23+baseY],[baseX-3,-21+baseY],[baseX-5,-22+baseY]],p.skin);box(c,baseX-5,-25+baseY,3,1,p.mid);}
  line(c,baseX-4,-26+baseY,baseX+4,-16+baseY,p.boot,3);line(c,baseX-3,-26+baseY,baseX+5,-17+baseY,p.accent,1);
  box(c,baseX-5,-16+baseY,10,3,ink);box(c,baseX-4,-15+baseY,8,1,p.boot);box(c,baseX+1,-16+baseY,3,3,p.accent);
 }
 if(archer){line(c,baseX-7,-24+baseY,baseX-10,-12+baseY,ink,5);line(c,baseX-7,-24+baseY,baseX-10,-12+baseY,'#9d7250',3);line(c,baseX-8,-28+baseY,baseX-6,-24+baseY,p.metal,1);box(c,baseX-10,-28+baseY,2,2,'#e2c89f');}
 // Head uses one stable profile; the leading hair too follows the tilt.
 const hx=baseX+(hurt?-1:2),hy=-31+baseY;
 // Short continuous neck joins head to collar instead of balancing on outline.
 box(c,hx-2,hy+4,5,4,ink);box(c,hx-1,hy+4,3,3,p.skin);box(c,hx,hy+4,2,2,p.mid);
 box(c,hx-4,hy-5,9,11,ink);box(c,hx-3,hy-4,7,9,p.mid);box(c,hx,hy-4,4,6,p.light);box(c,hx+4,hy-1,2,3,ink);box(c,hx+4,hy,1,2,p.mid);box(c,hx+1,hy-1,2,1,ink);box(c,hx+3,hy+3,1,1,p.skin);
 if(h.id==='barbarian'){
  shape(c,[[hx-5,hy-6],[hx+2,hy-7],[hx+5,hy-4],[hx+3,hy-2],[hx-2,hy-3],[hx-4,hy+2],[hx-6,hy]],ink);
  shape(c,[[hx-4,hy-5],[hx+1,hy-6],[hx+4,hy-4],[hx+2,hy-3],[hx-2,hy-4],[hx-4,hy]],p.hair);box(c,hx-3,hy-5,3,1,p.hairHi);
  box(c,hx+1,hy+2,3,4,p.hair);box(c,hx+2,hy+3,2,1,p.hairHi);
  helmet(c,hx,hy,[3,5].includes(actor.direction)&&!cast);
 }else if(archer){
  shape(c,[[hx-6,hy-6],[hx+2,hy-7],[hx+5,hy-4],[hx+2,hy-3],[hx-3,hy-2],[hx-4,hy+3],[hx-6,hy+5],[hx-8,hy+8],[hx-11,hy+7],[hx-9,hy+4]],ink);
  shape(c,[[hx-5,hy-5],[hx+1,hy-6],[hx+3,hy-4],[hx-3,hy-3],[hx-5,hy+1],[hx-7,hy+6],[hx-9,hy+7],[hx-7,hy+3]],p.hair);
  box(c,hx-5,hy-4,4,1,p.hairHi);box(c,hx-8,hy+3,2,2,p.accent);
 }else{
  box(c,hx-5,hy-3,3,10,p.hair);box(c,hx-4,hy,1,6,p.hairHi);
  shape(c,[[hx-9,hy-4],[hx-4,hy-6],[hx-1,hy-14],[hx+2,hy-10],[hx+4,hy-5],[hx+9,hy-3],[hx+8,hy-1],[hx-7,hy-1]],ink);
  shape(c,[[hx-7,hy-4],[hx-3,hy-5],[hx-1,hy-12],[hx+1,hy-9],[hx+3,hy-4],[hx+7,hy-3],[hx+6,hy-2],[hx-6,hy-2]],p.cloth);
  line(c,hx-3,hy-5,hx+3,hy-4,p.accent,1);box(c,hx-1,hy-9,1,4,p.lightCloth);box(c,hx+1,hy-5,2,2,p.accent);
 }
 // The visible foreground hand is a separate anatomical limb from the
 // rear weapon arm. For an archer it draws the string; a heavy barbarian
 // attack supports the grip. Otherwise it swings freely in front of the body.
 if(weaponBehind){
  let frontHand=farHand,frontElbow=farElbow;
  if(action==='idle'){frontHand=[baseX-3,-15+baseY];frontElbow=[baseX-4,-20+baseY];}
  else if(action==='walk'){const s=Math.round(Math.sin(pose.step*Math.PI/4)*4);frontHand=[baseX-3-s,-15+baseY];frontElbow=[baseX-4-Math.round(s*.45),-20+baseY];}
  else if(cast&&archer){frontElbow=[baseX-3-Math.round(pull*.18),-21+baseY+(pull>2?0:2)];}
  else if(cast&&h.id==='barbarian'){frontHand=farHand;frontElbow=farElbow;}
  else if(cast&&heavy){frontElbow=[baseX+[-3,-3,2,6,5,1][phase],baseY+[-23,-25,-26,-22,-18,-21][phase]];}
  else if(roll||action==='jump'){frontHand=[baseX-3,-18+baseY];frontElbow=[baseX-1,-22+baseY];}
  const shoulder=[baseX-2,-24+baseY];arm(c,shoulder,frontElbow,frontHand,p,archer,false);
  // Shoulder blends into collar at one edge while the forearm is distinct.
  box(c,shoulder[0]-1,shoulder[1],3,2,archer?p.cloth:p.skin);box(c,shoulder[0]-1,shoulder[1]-1,2,1,archer?p.lightCloth:p.mid);hand(c,...frontHand,p,false);if(h.id==='barbarian')shield(c,frontHand[0]-2,frontHand[1]-2,cast&&phase===2?1:0);
 }else{arm(c,nearShoulder,elbow,nearHand,p,true);const tip=cast?(heavy?[[-1,-18],[-10,-15],[0,-22],[10,-20],[18,-8],[1,-18]]:[[2,-18],[0,-21],[4,-20],[20,-9],[14,-12],[4,-18]])[phase]:roll?[13,-9]:[0,-19];staff(c,nearHand,[nearHand[0]+tip[0],nearHand[1]+tip[1]],p,cast);hand(c,...nearHand,p);}
}
export function drawIronwoodHero(c,actor={},x=actor.x,y=actor.y,scale=1,flash=false){
 if(!c||!Number.isFinite(x)||!Number.isFinite(y))return false;
 const pose=ironwoodHeroPose(actor),p=C[pose.hero.id];c.save();c.translate(Math.round(x),Math.round(y));c.scale((actor.dir<0?-1:1)*scale,scale);
 c.imageSmoothingEnabled=false;if(flash&&typeof c.filter==='string')c.filter='brightness(1.55) saturate(.76)';
 if(pose.hero.id==='barbarian'&&!actor.attack&&(actor.direction===0||actor.direction===4)){c.restore();c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);c.imageSmoothingEnabled=false;if(flash&&typeof c.filter==='string')c.filter='brightness(1.55) saturate(.76)';barbarianDepth(c,actor,pose,p,actor.direction===4);}else bodyArt(c,actor,pose,p);c.restore();return true;
}
export function drawIronwoodHeart(c,x,y,amount=1,scale=1){
 const pixels=['0110110','1111111','1111111','0111110','0011100','0001000'];c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
 for(let y=0;y<pixels.length;y++)for(let x=0;x<pixels[y].length;x++)if(pixels[y][x]==='1'){box(c,x,y,1,1,x<7*amount?(y===1&&x<3?'#ffb69e':'#db5d59'):'#654249');}c.restore();
}

