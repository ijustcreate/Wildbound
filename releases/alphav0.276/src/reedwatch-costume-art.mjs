// Half-unit stamps are attached inside the existing face and clothing transforms.
const plum='#32182a',wine='#681f36',red='#a1293b',light='#e3544e',ivory='#ffebbd',gold='#eda747';
export function costumeFor(actor,model,items){
 const gear=actor.equipment;
 if(!gear)return actor;
 const original=(slot)=>{
  const id=gear[slot];
  if(/^reedwatch_(klothow|lakesis)_/.test(id))return null;
  return id?.startsWith?.('reedwatch_')&&!model.wearables?.[id]&&!items[id]?.wornArt&&!actor.itemArtItems?.[id]?id:null;
 };
 const head=original('head'),chest=original('chest'),shoulders=original('shoulders');
 if(!head&&!chest&&!shoulders)return actor;
 const maskBlock=gear.head&&!head;
 const spirit=chest==='reedwatch_spirit_robe';
 const out={...actor,reedwatchKit:{head,chest,shoulders,spirit,maskBlock}};
 if(head==='reedwatch_daka_crown')out.equipment={...gear,head:null};
 if(spirit){
  out.appearance={...actor.appearance,skin:'#abe3ae'};
  out.equipment={...gear,pants:'ghost_mist',feet:null};
 }
 return out;
}
const dot=(c,color,x,y,w=1,h=1)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
function stroke(c,color,points,width=1){
 c.fillStyle=color;
 const half=width/2;
 for(let i=1;i<points.length;i++){
  const [x,y]=points[i-1],[u,v]=points[i],steps=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
  for(let j=0;j<=steps;j++)c.fillRect(Math.round(x+(u-x)*j/steps-half),Math.round(y+(v-y)*j/steps-half),width,width);
 }
}
function panel(c,color,points){
 let low=Infinity,high=-Infinity;
 for(const p of points){low=Math.min(low,p[1]);high=Math.max(high,p[1]);}
 // Preserve the garment grid's integer rows and rounded endpoints.
 // Most rows have only two crossings, including concave flaps.
 let painted=false;
 for(let y=Math.floor(low);y<high;y++){
  let left,right,cuts;
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length];
   if((a[1]>y)===(b[1]>y))continue;
   const x=Math.round(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]));
   if(left===undefined)left=x;
   else if(right===undefined)right=x;
   else (cuts??=[left,right]).push(x);
  }
  if(right===undefined)continue;
  if(!painted){c.fillStyle=color;painted=true;}
  if(!cuts)c.fillRect(Math.min(left,right),y,Math.abs(right-left),1);
  else{
   cuts.sort((a,b)=>a-b);
   for(let j=0;j<cuts.length;j+=2)c.fillRect(cuts[j],y,cuts[j+1]-cuts[j],1);
  }
 }
}
// The editor's pixel collector only exposes fillRect.
function grid(c,x,y,sx=.5){
 if(c.save){
  c.save();c.translate(x,y);c.scale(sx,.5);return c.__costumeGrid?.()??c;
 }
 return {fillRect(u,v,w,h){
  c.fillStyle=this.fillStyle;
  c.fillRect(x+(sx<0?u+w:u)*sx,y+v/2,w*Math.abs(sx),h/2);
 }};
}
const headGrid=(c,h,d)=>grid(c,h.x,h.y,d>0&&d<4?-.5:.5);
export function drawAgeLines(c,p,d,skin){
 if(d>=3&&d<=5)return;
 c=headGrid(c,p.head,d);
 const v=Math.min(d,8-d),cx=[0,4,7][v];
 const dark=parseInt((skin||'#d49c72').slice(1,3),16)<134;
 const shade=dark?'#351c2199':'#67363894',glint=dark?'#f4c9a977':'#fff3dcbb';
 for(const side of v===2?[-1]:[-1,1]){
  const x=cx+side*(v===1&&side>0?3:5);
  stroke(c,shade,[[x-side*2,2],[x,3],[x+side*2,2]]);
  dot(c,glint,x-1,4,2);
  dot(c,shade,x+side*2,0,2);
  stroke(c,shade,[[cx+side*2,5],[cx+side*3,6],[cx+side*3,8]]);
 }
 dot(c,shade,cx-4,-6,v===2?4:7);dot(c,glint,cx-3,-5,4);
 dot(c,shade,cx-3,-4,v===2?3:5);
 dot(c,shade,cx-2,9,3);c.restore?.();
}
const fans=new Map();
function boneFan(c,v){
 if(typeof document==='undefined'||!c.drawImage)return paintBoneFan(c,v);
 let cache=fans.get(v);
 if(!cache){
  cache=document.createElement('canvas');cache.width=56;cache.height=52;
  const b=cache.getContext('2d');b.translate(28,36);
  paintBoneFan(b,v);
  fans.set(v,cache);
 }
 c.imageSmoothingEnabled=false;c.drawImage(cache,-28,-36);
}
function paintBoneFan(b,v){
  const edge='#302b2b',shadow='#ac805d',base='#edd3a5';
  const turn=[0,.63,1,.63,0][v],back=v>2;
  // A shallow brow band supporting a second, swept-back arch.
  const arch=(angle,r)=>{
   const x=Math.sin(angle)*(12+10*r),y=Math.cos(angle)*(6+15*r);
   return [x*(1-turn*.25)-turn*(1+r*7),-4-y+(back?4:0)+turn*x*.21];
  };
  const curve=(a,z,r)=>Array.from({length:36},(_,i)=>arch(a+(z-a)*i/35,r));
  const ribs=[];
  for(const side of [-1,1]){
   const [x,y]=arch(side*1.44,.94);
   if(turn&&side===1&&!back)continue;
   stroke(b,edge,[[x,y],[x,y+10]],2);
   dot(b,gold,x,y+4,1,2);
   dot(b,edge,x-2,y+8,5,5);dot(b,base,x-1,y+9,3,3);dot(b,ivory,x-1,y+9,2,2);
  }
  ribs.push(curve(-1.46,1.46,.88),curve(-1.46,1.46,.41));
  const count=v===2?4:6;
  for(let i=0;i<=count;i++){
   const a=(i/count-.5)*2.9;
   ribs.push([arch(a,0),arch(a-.10,.38),arch(a-.09,.77),arch(a,1)]);
  }
  ribs.push(curve(-1.5,1.5,0));
  // Outline the whole lattice once so the crossing bones stay connected.
  for(const path of ribs)stroke(b,edge,path,4);
  for(const [i,path] of ribs.entries()){
   stroke(b,shadow,path,3);
   stroke(b,base,path.map(([x,y])=>[x,y-.5]),2);
   stroke(b,'#fff4d6',path.map(([x,y])=>[x-.5,y-1]),1);
   if(i>=2&&i<ribs.length-1){
    const [x,y]=path.at(-1);
    dot(b,edge,x-2,y-2,5,4);dot(b,base,x-1,y-1,3,2);dot(b,ivory,x-1,y-1,2);
   }
  }
}
function covering(c,v,archer){
 if(v>=3)return;
 const x=[0,4,7][v],right=v===0?10:12;
 const edge=archer?'#210f20':'#460e24',cloth=archer?'#432237':'#a01e30';
 panel(c,edge,[[-10,1],[x-4,4],[x+1,2],[right,4],[right-1,9],[x,14],[-8,9]]);
 panel(c,cloth,[[-9,3],[x-3,5],[x+1,3],[right-1,5],[right-2,8],[x,12],[-6,8]]);
 stroke(c,archer?'#d44245':'#eb4d46',[[-8,3],[x-4,5],[x+1,3],[right-1,5]]);
 stroke(c,archer?'#28172a':wine,[[-6,6],[x-1,10],[right-2,7]]);
 if(!archer)stroke(c,ivory,[[x-2,9],[x,6],[x+2,9]]);
}
export function drawReedwatchHead(c,h,d,kit){
 c=headGrid(c,h,d);
 const {head,chest}=kit,v=Math.min(d,8-d);
 if(head==='reedwatch_daka_crown'){
  boneFan(c,v);
  if(v<3){
   const x=[-11,-9,-6][v];
   dot(c,plum,x,2,4,5);dot(c,gold,x+1,3,2,3);dot(c,ivory,x+1,7,2,3);
  }
 }
 if(head==='reedwatch_trooper_helmet'){
  const shell=[[-13,-5],[-10,-13],[-5,-16],[6,-16],[12,-10],[14,3],[10,10],[3,12],[-10,9],[-14,2]];
  panel(c,plum,shell);panel(c,'#ccac85',shell.map(([x,y])=>[x*.92,y*.92]));
  panel(c,ivory,[[-11,-5],[-7,-12],[5,-14],[10,-10],[11,-5]]);
  stroke(c,'#966d50',[[-5,-14],[-2,-11],[-4,-9],[-2,-7]]);
  if(v<3){
   const left=[-10,-7,0][v];
   dot(c,'#25232c',left,-4,12-left,5);dot(c,'#9be19b',left+2,-3,9-left);
   panel(c,ivory,[[left,1],[12,1],[9,7],[left+3,6]]);
   for(let i=0;i<3;i++)dot(c,plum,[0,4,8][v]+2*i-2,5,1,3);
  }
 }
 if(chest==='reedwatch_sentry_coat'&&!head&&!kit.maskBlock)covering(c,v,false);
 if(head==='reedwatch_archer_hood'){
  covering(c,v,true);
  if(v!==4){
   stroke(c,plum,[[-12,-7],[-16,-4],[-15,1]],5);
   stroke(c,red,[[-12,-7],[-16,-4],[-15,1]],3);
   dot(c,gold,-12,2,4,4);dot(c,wine,-11,3,2,2);
  }
 }
 if(head==='reedwatch_aktropaw_hood'||head==='reedwatch_elder_klothow_hood'||head==='reedwatch_elder_lakesis_hood'){
  const split=head==='reedwatch_aktropaw_hood',round=head.includes('lakesis');
  const brim=round?[[-18,-2],[-14,-11],[-6,-16],[4,-17],[14,-12],[18,-4],[8,-7],[0,-10],[-9,-6]]:
   split?[[-14,-5],[-11,-21],[0,-13],[10,-22],[14,-6],[1,-10]]:
   [[-14,-5],[-6,-15],[6,-24],[6,-16],[12,-7],[2,-10]];
  panel(c,plum,brim);panel(c,red,brim.map(([x,y])=>[x*.9,y+1]));
  stroke(c,light,[[-12,-7],[-5,-12],[3,-14],[10,-10]],2);
  for(const side of [-1,1]){
   const x=side*12;
   panel(c,wine,[[x-2,-6],[x+2,-6],[x+side*4,18],[x-2,14]]);
   dot(c,red,x-1,-5,2,19);
  }
 }
 c.restore?.();
}

// The cape is separate from the translucent, rising tails of the robe.
export function drawSpiritCape(c,p,d,time){
 const side=[0,1,1,1,0,-1,-1,-1][d],wind=Math.sin(time*3);
 const x=(p.shoulderL.x+p.shoulderR.x)/2,y=(p.shoulderL.y+p.shoulderR.y)/2;
 c=grid(c,x,y);
 const tip=(side||-.56)*25+wind*3;
 const points=[[-13,-2],[0,-6],[13,-2],[tip+7,23],[tip+6,19],[tip+5,30],
   [tip+1,26],[tip-1,44],[tip-3,31],[tip-7,37],[tip-5,22],[tip-9,25]];
 panel(c,'#281929',points);
 panel(c,'#643948',points.map(([u,v])=>[u*.92,v*.92]));
 panel(c,'#894356',[[-11,-1],[-2,-4],[tip,26],[tip-6,19]]);
 stroke(c,'#b36968',[[-11,0],[0,-4],[10,-1]],2);
 stroke(c,'#432537',[[4,0],[tip+4,23]],2);
 dot(c,'#9a555b',tip-5,37,2,3);dot(c,'#643948',tip+5,31,2,2);
 c.restore?.();
}
export function drawSpiritHem(c,p,time){
 c=grid(c,p.pelvis.x,p.pelvis.y);
 for(let i=0;i<5;i++){
  const x=(i-2)*3,y=19+5*Math.sin(i*3.8+time*2);
  const u=x+Math.sin(time*3+i)*3-3;
  panel(c,'#254543',[[x-3,-5],[x+3,-4],[u+3,y-7],[u-2,y+3],[u-1,y-4],[u-4,y]]);
  panel(c,i%2?'#659579':'#91c799',[[x-2,-4],[x+2,-4],[u+1,y-7],[u-2,y]]);
  stroke(c,'#c3f4b0',[[x-1,-3],[u,y-8]],1);
  const t=(time*.85+i*.37)%1;
  dot(c,i%2?'#8cbe8c':'#b2f4bf',u*1.5,y+8-t*10,2,2);
 }
 c.restore?.();
}
export function drawReedwatchCloth(c,p,d,kit,time){
 const {chest,shoulders,spirit}=kit;
 if(!chest&&!shoulders)return;
 const robe=chest?.endsWith('_robe')&&!spirit;
 const archer=chest==='reedwatch_archer_coat',talia=chest==='reedwatch_sentry_coat';
 const duel=chest==='reedwatch_duel_coat',merrin=chest==='reedwatch_merrin_jacket';
 const trooper=chest==='reedwatch_trooper_plate',daka=chest==='reedwatch_daka_robe';
 const x=(p.shoulderL.x+p.shoulderR.x)/2,y=(p.shoulderL.y+p.shoulderR.y)/2;
 const back=d>=3&&d<=5,side=d===2||d===6;
 c=grid(c,x,y,side?.38:.5);
 const waist=2*(p.pelvis.y-y),end=2*(Math.max(p.footL.y,p.footR.y)-y)-1;
 const cloth=chest==='reedwatch_elder_lakesis_robe'?'#aa3436':chest==='reedwatch_elder_klothow_robe'?'#84263f':spirit?'#643948':merrin?'#40283c':duel?'#692747':archer?'#803032':daka?'#782e38':trooper?'#dbc296':red;
 if(robe||archer||talia||duel||merrin){
  const length=robe?end:waist+(duel?16:10);
  const spread=robe?19:12;
  panel(c,plum,[[-7,waist-5],[7,waist-5],[spread,length-2],[3,length],[0,length-3],[-spread,length]]);
  for(let j=-2;j<=2;j++){
   const top=j*3,bottom=j*spread*.39;
   panel(c,j%2?cloth:archer?'#764332':duel||merrin?'#512337':wine,
    [[top-2,waist-4],[top+2,waist-4],[bottom+3,length-3],[bottom-2,length-1]]);
  }
 }
 if(chest){
  panel(c,cloth,[[-9,0],[8,0],[6,waist],[-6,waist]]);
  panel(c,spirit?'#7eb790':trooper?'#f5dcbc':plum,[[-5,0],[4,0],[0,waist*.66]]);
  if(!back){
   stroke(c,archer?'#cb875a':spirit?'#a8d79f':trooper?'#8a3430':'#d6554e',[[-7,1],[4,waist-3]],2);
   if(robe)stroke(c,'#ce4442',[[7,1],[-4,waist-2]],2);
  }
  if(!spirit){
   dot(c,plum,-8,waist-3,16,4);dot(c,'#8b5239',-8,waist-2,16,2);
   dot(c,gold,-2,waist-3,5,4);dot(c,plum,-1,waist-2,3,2);
  }
  if(!trooper){
   for(const s of [-1,1]){
    const flap=[[s*2,2],[s*10,-6],[s*15,-3],[s*10,3],[s*3,6]];
    panel(c,plum,flap);
    panel(c,cloth,flap.map(([u,v])=>[u*.89,v+.8]));
    stroke(c,spirit?'#a15b65':merrin?'#856174':duel?'#b7617e':light,[[s*12,-3],[s*4,3]],2);
   }
  }
  if((spirit||archer||daka)&&!back){
   dot(c,plum,-3,2,6,6);dot(c,spirit?'#c8f4be':gold,-2,3,4,4);
   dot(c,spirit?'#3b816c':wine,-1,4,2,2);
   if(daka)for(const s of [-1,1])for(let j=0;j<4;j++)dot(c,ivory,s*(3+j),7+j*3,2,2);
  }
 }
 if(shoulders==='reedwatch_trooper_pauldrons')for(const s of [-1,1]){
  panel(c,plum,[[s*6,-2],[s*12,-2],[s*15,6],[s*7,5]]);
  panel(c,ivory,[[s*7,-1],[s*11,-1],[s*13,4],[s*8,4]]);
 }
 if(shoulders==='reedwatch_talzin_mantle')for(const s of [-1,1]){
  for(let j=0;j<3;j++){
   const u=s*(12+j*4),v=-13+6*j;
   panel(c,plum,[[s*5,6],[u,v],[u-s*2,v+8],[s*9,8]]);
   panel(c,red,[[s*7,5],[u-s*2,v+3],[s*10,6]]);
   stroke(c,light,[[s*8,4],[u-s*2,v+3]]);
  }
 }
 c.restore?.();
}
