// Original small Burrow miner and motion-specific grounded enemy poses.
// Every part is native pixel geometry, no canvas allocations or frame buffers.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),R=(c,x,y,w,h,col)=>{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
export const BURROW_SKY_BANDS=Object.freeze([
 ['#203d5c','#2a4e6b','#355e7b','#42748e','#508a9e'],
 ['#263f60','#31546f','#3c6580','#4a7690','#588b9c'],
 ['#292f57','#36426a','#485780','#596c98','#687fa3'],
 ['#24486a','#355b7d','#467194','#6090aa','#82acba'],
 ['#2b365c','#3a4b70','#465d83','#5a7390','#6a859b']
]);
export function burrowSkyColor(wave,y){const colors=BURROW_SKY_BANDS[clamp(wave-1,0,4)];return colors[y<6?0:y<12?1:y<19?2:y<25?3:4];}
const skyNight=['#17263e','#1a3049','#213c56','#294c66','#355b70'];
const skyBlend=(a,b,t)=>{const A=parseInt(a.slice(1),16),B=parseInt(b.slice(1),16);return '#'+[16,8,0].map(q=>Math.round((A>>q&255)*(1-t)+(B>>q&255)*t).toString(16).padStart(2,'0')).join('');};
export function burrowSkyDarkness(time){const t=((time%84)+84)%84,smooth=v=>v*v*(3-2*v);return t<24?0:t<37?smooth((t-24)/13):t<60?1:t<74?1-smooth((t-60)/14):0;}
export function drawBurrowSky(c,w,fy,wave,time=0){
 const night=burrowSkyDarkness(time),bands=BURROW_SKY_BANDS[clamp(wave-1,0,4)].map((v,i)=>skyBlend(v,skyNight[i],night));
 for(let y=0;y<fy;y++)R(c,0,y,w,1,bands[y<6?0:y<12?1:y<19?2:y<25?3:4]);
 // Bounded classic pixel clouds: drift behind the HUD, pale blue highlights
 // and flat stepped silhouettes; night clouds dim rather than flash.
 if(wave!==3&&wave!==5){
  for(let i=0;i<4;i++){const x=Math.floor(((w+66)+(i*111+time*(2.1+.16*i))%(w+66))%(w+66))-38,y=8+(i%3)*5;
   const shade=skyBlend('#7199a9','#354c61',night),body=skyBlend('#9cb9bd','#465e72',night),light=skyBlend('#b6ced0','#52687a',night);
   c.save();c.globalAlpha=.55;R(c,x,y+6,35,2,shade);R(c,x+3,y+3,27,4,body);R(c,x+8,y+1,17,5,body);R(c,x+13,y-1,9,2,body);R(c,x+9,y+1,5,1,light);R(c,x+15,y-1,6,1,light);R(c,x+4,y+5,26,1,body);c.restore();
  }
 }
 if(night>.34){c.save();c.globalAlpha=night*.6;for(let i=0;i<12;i++){const x=(i*73+17)%w,y=2+(i*7)%26;if((i+Math.floor(time/4))%5!==0)R(c,x,y,1,1,'#d4e0d8');}c.restore();}
 return night;
}
function brush(c,x,y,scale=1,flip=false){const k=scale;return(a,b,w,h,col)=>{const l=flip?-a-w:a;R(c,x+l*k,y+b*k,w*k,h*k,col);};}
const ink='#29313c',hair='#6e4a3a',skin='#e8bc8b',skinShade='#aa775d',cream='#fce0ad',hat='#c99146',hatShade='#8d613b',hatLit='#f7c76a',coat='#5f9c90',coatDark='#3c6b68',coatLit='#8cbcaf',boot='#604b47',sole='#322f37',glove='#af8057',lamp='#ffdfa2';
function head(f,dir,blink=false,bob=0){const y=-11+bob,back=dir===2,side=dir===1||dir===3;
 f(-5,y+2,10,7,ink);f(-4,y+2,8,6,back?hair:skin);f(-4,y+7,8,1,back?hair:skinShade);
 if(!back){f(-3,y+3,6,3,cream);f(-4,y+5,1,2,skinShade);if(side){f(3,y+4,2,2,skin);f(2,y+3,1,1,ink);if(!blink){f(1,y+3,1,1,'#fcf2c9');f(2,y+4,1,1,ink);}f(1,y+7,3,1,skinShade);}
  else {if(!blink){f(-2,y+4,1,2,ink);f(2,y+4,1,2,ink);f(-2,y+4,1,1,'#ececd7');f(2,y+4,1,1,'#ececd7');}else{f(-2,y+5,1,1,ink);f(2,y+5,1,1,ink);}f(0,y+5,1,2,skinShade);f(-1,y+7,3,1,'#a57059');}}
 else {f(-3,y+3,6,3,'#8c5e45');f(-2,y+4,4,1,'#a77550');}
 f(-5,y,10,3,hatShade);f(-4,y-1,8,3,hat);f(-3,y-2,6,1,hatLit);f(-6,y+2,12,2,ink);f(-6,y+1,12,1,hatLit);f(-5,y+2,10,1,hat);
 if(back){f(-1,y,2,2,'#866041');}else if(side){f(3,y,2,3,hatShade);f(4,y,2,2,lamp);f(5,y,1,1,'#fff6c6');}
 else{f(-1,y-1,3,3,hatShade);f(0,y-1,2,2,lamp);f(0,y-1,1,1,'#fff6c6');}}
function body(f,back=false,bob=0){const y=-2+bob;f(-4,y,8,8,ink);f(-3,y,6,7,coat);f(-3,y+1,1,5,coatLit);f(2,y+1,1,5,coatDark);f(-3,y+5,6,1,boot);f(-1,y+5,2,1,'#d6b07b');
 if(back){f(-3,y+1,6,5,'#886841');f(-2,y+1,4,1,'#c29c62');f(-1,y+2,2,3,'#aa854d');f(-2,y+5,4,1,boot);}else{f(-2,y,2,2,'#d4c2a1');f(0,y,2,2,'#d4c2a1');f(-1,y+2,2,3,'#9dc5b7');}}
function arm(f,x,y,len=4,raise=false){f(x,y,2,len,ink);f(x+(x<0?0:1),y,1,Math.max(1,len-1),coatDark);f(x,y+(raise?0:len-1),2,2,glove);}
function leg(f,x,y,dy=0){f(x,y,2,4,ink);f(x,y,2,3,coatDark);f(x-1,y+2+dy,3,2,sole);f(x-1,y+2+dy,3,1,boot);}
export function drawBurrowMiner(c,a,x,y,{pose='idle',dir=a.dir||0,time=0,scale=1}={}){
 const flip=dir===1,f=brush(c,Math.round(x),Math.round(y),scale,flip),phase=Math.floor((Math.abs(a.x||0)+Math.abs(a.y||0))/3)%4;
 const blink=pose==='idle'&&(Math.floor(time*8)%37===36),bob=pose==='idle'?Math.floor(time*2)%4===2?-1:0:pose==='walk'&&phase%2===1?-1:0;
 if(pose==='climb'){
  const down=dir===0,k=(Math.floor((a.y||0)/3)%4+4)%4,stride=(down?3-k:k)%4;
  // Both hands/feet alternate on the ladder rungs. Facing the wall keeps the
  // backpack visible, with a slight front-face turn on descent.
  body(f,!down,0);head(f,down?0:2,false,0);
  const aY=[-6,-8,-3,-2][stride],bY=[-3,-2,-6,-8][stride];
  arm(f,-6,aY,4,true);arm(f,4,bY,4,true);f(-6,aY,2,2,glove);f(4,bY,2,2,glove);
  leg(f,-3,3,stride<2?-1:1);leg(f,2,3,stride<2?1:-1);return;
 }
 if(pose==='fall'){
  // Braced bent knees, lifted elbows and open face. Falling is visibly unlike
  // running or climbing; the hat stays attached to the explorer.
  leg(f,-3,1,-1);leg(f,2,3,-1);body(f,false,-1);head(f,0,false,-1);arm(f,-6,-6,5,true);arm(f,4,-5,4,true);f(-6,-7,2,2,glove);f(5,-6,2,2,glove);return;
 }
 const stepping=pose==='walk',swing=stepping?[0,2,0,-2][phase]:0;
 if(dir===2){leg(f,-3,3,swing>0?-1:0);leg(f,2,3,swing<0?-1:0);body(f,true,bob);arm(f,-5,-1+(swing<0?-1:0),4);arm(f,3,-1+(swing>0?-1:0),4);head(f,2,blink,bob);}
 else{
  leg(f,-3,3,swing>0?-1:0);leg(f,2,3,swing<0?-1:0);body(f,false,bob);arm(f,-5,-1-(stepping?swing:0),4);
  if(pose==='attack'){arm(f,4,-2,3,true);f(5,-2,3,2,glove);f(7,-2,3,1,'#dfc47e');}
  else arm(f,3,-1+(stepping?swing:0),4);
  head(f,dir,blink,bob);
 }
}
const enemyPal={
 skeleton:{body:'#c4c4b8',shade:'#84918f',head:'#dddcc9',eyes:'#302e39',limb:'#cdd2c0'},
 skeleton_wizard:{body:'#8d70a7',shade:'#654b85',head:'#d7d4c3',eyes:'#51416a',limb:'#d6cae7'},
 zombie:{body:'#68907b',shade:'#456b62',head:'#9cba8c',eyes:'#e9e4ab',limb:'#a2b49a'},
 golem:{body:'#8a847e',shade:'#595b63',head:'#aaa297',eyes:'#f4c677',limb:'#b4a294'},
};
export function drawBurrowGroundPose(c,id,a,x,y,{pose,dir=a.dir||0,time=0,scale=1}={}){
 if(!['fall','climb'].includes(pose))return false;
 const f=brush(c,Math.round(x),Math.round(y),scale,dir===1),phase=Math.floor((a.y||0)/3)%4;
 if(id==='slime'){
  if(pose==='climb'){f(-4,-7,8,15,'#294b43');f(-3,-7,6,14,'#69a56c');f(-2,-6,4,9,'#a1d290');f(-2,-3,1,2,'#233e38');f(1,-3,1,2,'#233e38');}
  else{f(-5,-4,10,10,'#294b43');f(-4,-7,8,13,'#63ad76');f(-3,-9,6,4,'#8bca83');f(-2,-6,4,3,'#c4e5a4');f(-2,-1,1,2,'#31493c');f(2,-1,1,2,'#31493c');f(-4,6,2,2,'#80c58a');f(2,6,2,2,'#80c58a');}
  return true;
 }
 const p=enemyPal[id];if(!p)return false;const stone=id==='golem',mage=id==='skeleton_wizard';
 const fA=pose==='climb'?(dir===0?3-phase:phase):0;
 // Torso and helmet are kept readable, limb placement conveys actual motion.
 f(-4,-2,8,7,'#33313d');f(-3,-2,6,6,p.body);f(-3,-1,1,4,p.shade);f(2,-1,1,4,p.shade);
 if(id==='skeleton'){for(let n=0;n<3;n++){f(-2,-1+n*2,4,1,p.head);f(0,-2+n*2,1,2,'#31313b');}}
 if(mage){f(-4,3,8,3,p.shade);f(-1,-2,2,5,'#c3a3d5');}
 if(stone){f(-4,-2,8,2,p.head);f(-3,1,3,2,p.shade);f(1,2,2,1,p.shade);}
 f(-5,-10,10,7,'#302f3b');f(-4,-9,8,6,p.head);f(-3,-9,5,1,stone?'#d0b9a0':'#f1e5c9');f(-3,-6,2,2,p.eyes);f(1,-6,2,2,p.eyes);f(-1,-4,3,1,p.shade);
 if(mage){f(-5,-10,10,2,p.shade);f(-3,-13,6,3,p.body);f(-1,-14,2,2,p.head);}
 if(stone){f(-5,-8,2,4,p.body);f(3,-8,2,4,p.body);}
 if(pose==='fall'){f(-7,-5,3,5,p.shade);f(-7,-6,2,2,p.limb);f(4,-5,3,5,p.shade);f(5,-6,2,2,p.limb);f(-3,4,3,3,p.limb);f(1,3,3,3,p.limb);}
 else{const left=fA<2?-7:-3,right=fA<2?-3:-7;f(-6,left,2,5,p.limb);f(4,right,2,5,p.limb);f(-3,4,2,fA<2?3:2,p.limb);f(2,4,2,fA<2?2:3,p.limb);}
 return true;
}
export function burrowHeadBleed(a,id,x,y,scale,grid,T,FY,COLS,ROWS){
 if(id==='hero'||id==='spider'||a.phase||a.falling||!Number.isFinite(a.gy))return [];
 const cx=Math.floor(a.x/T),cy=Math.floor(a.y/T),tall=id==='golem'&&a.large,bleed=tall?8:id==='skeleton_wizard'?6:id==='bat'||id==='slime'?2:5,width=Math.max(7,Math.round((tall?12:9)*scale)),half=width/2;
 const out=[];for(let xx=cx-1;xx<=cx+1;xx++){if(xx<0||xx>=COLS||cy<=0||cy>=ROWS||!grid.isEmpty(xx,cy))continue;let roof=cy;if(tall&&roof>1&&grid.isEmpty(xx,roof-1))roof--;if(grid.isEmpty(xx,roof-1))continue;const lo=Math.max(xx*T+1,Math.round(x-half)),hi=Math.min((xx+1)*T-1,Math.round(x+half));if(hi>lo)out.push({x:lo,y:roof*T+FY-bleed,w:hi-lo,h:bleed});}
 return out;
}
const gems={ruby:['#883947','#d95d6b','#ffc2a5'],sapphire:['#3d628f','#68a6d6','#c4ecff'],emerald:['#35695d','#60c68d','#b8f5bb'],amethyst:['#67448b','#b389d9','#f1d0fb']};
export function drawBurrowEmbeddedLoot(c,item,x,y,exposed,time=0){
 const f=brush(c,Math.round(x),Math.round(y)+(exposed?Math.round(Math.sin(time*4+item.x)*1.2):0)),kind=item.kind;
 if(!exposed){
  // All buried rewards share one identical locked chest silhouette; no
  // reward colour, icon or animation discloses the contents through stone.
  f(-6,-3,12,9,'#3c302e');f(-5,-5,10,3,'#8b6946');f(-6,-2,12,2,'#bd9156');f(-5,0,10,5,'#795637');
  f(-4,0,8,3,'#a97847');f(-5,4,10,1,'#553f35');f(-5,-3,10,1,'#d8aa6a');
  f(-4,-4,1,8,'#cfac70');f(3,-4,1,8,'#cfac70');f(-1,-2,3,4,'#e0c17e');f(0,0,1,1,'#604b37');
  return;
 }
 if(exposed){f(-6,6,12,2,'#18232b');}
 if(kind==='pick'){f(-2,-5,4,4,'#819798');f(-5,-4,10,2,'#c0d3cf');f(-5,-3,2,2,'#748984');f(3,-3,2,2,'#748984');f(-1,-3,2,8,'#b68b5e');f(-1,2,1,3,'#e8b878');f(-3,-5,6,1,'#f1f3d7');}
 else if(kind==='hose'){f(-5,-4,10,8,'#25594d');f(-4,-4,8,7,'#72bd9c');f(-3,-2,6,3,'#244f47');f(-2,-1,4,1,'#a7e3b7');f(3,0,2,4,'#a8d4bc');f(4,3,4,2,'#dfba76');f(4,3,2,1,'#ffe0a1');}
 else{const col=gems[kind]||gems.amethyst;f(-4,-4,8,6,col[0]);f(-2,-6,4,1,col[1]);f(-4,-5,8,3,col[1]);f(-5,-2,10,3,col[1]);f(-3,1,6,2,col[0]);f(-2,3,4,1,col[0]);f(-1,4,2,1,col[0]);f(-3,-4,3,2,col[2]);f(-2,-2,1,2,col[2]);f(2,-1,2,2,col[0]);}
 // A few visible facets in stone; the complete object floats only when exposed.
 if(Math.floor(time*5+item.x)%5===0){f(5,-5,1,3,'#fff4c7');f(4,-4,3,1,'#fff4c7');}
}
export function drawBurrowSlimeTrail(c,t,x,y,time){const f=brush(c,x,y);c.save();c.globalAlpha=clamp(t.t,0,1);f(-7,0,15,2,'#3f6d52');f(-5,-1,10,1,'#8ac881');f(2,-2,4,1,'#c1e4a1');f(-6,1,3,1,'#63986d');const phase=Math.floor(time*7+t.x*2)%5;
 for(const dir of [-1,1]){const mask=dir<0?1:2;if(!(t.edgeMask&mask))continue;const dx=dir*7;f(dx,1,2,2,'#437756');f(dx+(dir<0?0:1),3,1,2+phase%3,'#8cc58a');f(dx+(dir<0?0:1),5+phase%3,1,2,'#a9d99b');}c.restore();}
export function drawBurrowFizzle(c,k,fy){const life=clamp(k.t/(k.max||.35),0,1),x=k.x,y=k.y+fy;c.save();c.globalAlpha=Math.min(1,life*2);R(c,x,y,life>.65?2:1,life>.65?2:1,k.c||'#a9d79a');if(life>.5){R(c,x-1,y,3,1,'#d0edac');R(c,x,y-1,1,3,'#cce9a7');}c.restore();}
export function drawBurrowCampfire(c,x,y,time=0,lit=true){const phase=Math.floor(time*9)%4,f=brush(c,x,y);f(-6,-1,12,3,'#334b48');for(const [a,b]of [[-6,-1],[-3,1],[2,1],[5,-1]])f(a,b,3,2,'#65786b');f(-4,-2,8,2,'#855d41');f(-3,-3,6,2,'#a9784c');if(!lit)return;
 f(-3,-7,6,5,'#b66b42');f(-2,-9-(phase%2),4,7,'#ef9d50');f(-1,-11+(phase%2),2,4,'#f8c86c');f(0,-6,2,4,'#ffe6a1');f(-2,-4,4,2,'#f6bb60');c.save();c.globalAlpha=.4;for(let i=0;i<3;i++){const dy=9+((Math.floor(time*6)+i*3)%10);f(i%2?-1:1,-dy,2,1,'#b6c5bc');}c.restore();}
export function drawBurrowSurfaceScenery(c,x,y,wave,variant=0){const f=brush(c,x,y),cold=wave===4,crystal=wave===3;
 if(variant%3===0){f(-1,-10,3,11,'#6b5143');const shades=cold?['#496975','#8bb1b2','#d8e8dd']:crystal?['#525b70','#7f8296','#adb9c3']:['#3d6d57','#5d8f6b','#91b07b'];f(-5,-11,10,5,shades[0]);f(-4,-14,8,5,shades[1]);f(-2,-15,5,2,shades[2]);f(-6,-9,12,3,shades[0]);f(-4,-10,5,1,shades[2]);f(2,-7,4,2,shades[1]);}
 else if(variant%3===1){f(-6,-3,12,4,'#465f54');f(-5,-5,10,3,cold?'#94a9a6':'#6a9965');f(-4,-7,7,3,cold?'#cadbd0':'#81b072');f(-2,-7,3,1,'#c6d59a');f(3,-4,2,2,wave===5?'#d9a26b':'#e0bc7c');}
 else{f(-5,-2,10,3,'#465b5e');f(-4,-5,8,4,cold?'#9cb9be':'#7d8b81');f(-2,-6,5,2,cold?'#e2ebdc':'#abb8a2');f(2,-3,2,1,'#5a736d');}}
