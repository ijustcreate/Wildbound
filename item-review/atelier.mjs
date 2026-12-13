import {drawPlayer,playerModelFor,playerMotion,replacePlayerMotion,upgradePlayerToNative} from '/src/player-motion.mjs';
import {DEFAULT_APPEARANCE} from '/src/appearance.mjs';
import {loadHumanoidArt} from '/src/humanoid-hd.mjs';
import {detailedItemCanvas} from '/src/item-art.mjs';
await loadHumanoidArt();
replacePlayerMotion(await (await fetch('/player.json')).json());
replacePlayerMotion(upgradePlayerToNative(playerMotion));
const rig=playerModelFor({device:0});
function surface(w,h=w){
 const v=document.createElement('canvas');v.width=w;v.height=h;
 const c=v.getContext('2d');c.imageSmoothingEnabled=false;return c;
}
function explorer(equipment={}){
 const c=surface(72,104);c.translate(36,98);c.scale(2,2);
 drawPlayer(c,{faceX:0,faceY:1,hp:100,appearance:DEFAULT_APPEARANCE,equipment,inventory:[],animationAction:'idle',playerFrame:0},.2,rig);
 return c.canvas;
}
const base=explorer();
const board=document.querySelector('#board');
import * as artSource from '/src/atelier-pixels.mjs';
function toCanvas({data,w,h,palette}){
 const c=surface(w,h);
 data.forEach((a,i)=>{if(a){c.fillStyle=palette[a];c.fillRect(i%w,Math.floor(i/w),1,1)}});
 return c.canvas;
}
const [head,coat,glove,legs,boot]=['head','coat','glove','legs','boot'].map(k=>(...args)=>toCanvas(artSource[k](...args)));
function pen(...args){
 const p=artSource.pen(...args),finish=p.finish;
 return {...p,finish:()=>toCanvas(finish())};
}
function outfit(s,items){
 const c=surface(72,104);
 const cape=pen(s,72,104);
 cape.p('0',26,52,46,52,54,82,48,80,45,85,28,85,23,81,18,83);
 cape.p('1',26,55,20,80,27,76,30,58);
 cape.l('c',19,82,24,79,29,84,43,84,48,79,53,81);
 c.drawImage(cape.finish(),0,0);
 // Hide the hair behind the helmet, retaining the original fringe and chin.
 c.drawImage(base,27,32,18,18,27,32,18,18);
 c.drawImage(base,0,50,72,54,0,50,72,54);
 c.drawImage(items[3],3,2,26,29,24,66,24,22);
 const feet=pen(s,72,104);
 feet.pair(()=>{
  feet.p('g',28,84,34,84,34,97,24,97,24,95,28,92);
  feet.p(s===2?'2':'i',25,95,29,92,33,93,32,95);
  feet.l(s===2?'4':'j',26,94,29,93,31,93);
  feet.p('1',27,84,34,84,33,93,29,91);
  feet.p('2',28,85,32,86,30,91);
  feet.l('3',29,86,30,89);
  feet.l(s===1?'t':'e',27,85,31,87,34,85);
  feet.l(s===1?'i':'d',28,91,32,93);
  if(s===2)feet.d('v',29,88);
 });
 c.drawImage(feet.finish(),0,0);
 const arms=pen(s,72,104);
 arms.pair(()=>{
  arms.p('0',23,55,29,55,29,65,24,68,22,65);
  arms.p('1',23,56,27,55,25,65,23,64);
  arms.l('2',23,59,23,63);arms.l('d',23,62,28,63);
 });
 c.drawImage(arms.finish(),0,0);
 c.drawImage(items[1],0,1,32,30,19,46,34,28);
 const hands=pen(s,72,104);
 hands.pair(()=>{
  hands.p('g',22,65,27,66,28,70,26,73,22,72,21,70);
  hands.p(s===2?'2':'i',22,67,25,68,25,71,22,70);
  hands.l(s===2?'4':'j',22,68,23,70);
  hands.l('h',26,68,27,70);
  hands.p('1',21,61,29,63,27,68,21,66);
  hands.p('2',21,62,27,63,24,66,22,65);
  hands.l('3',22,62,25,63);
  hands.l(s===1?'t':'e',21,66,27,68);
  if(s===2)hands.d('t',25,65);
  if(!s)hands.d('f',24,64);
 });
 c.drawImage(hands.finish(),0,0);
 c.drawImage(head(s,true),20,14);
 return c.canvas;
}
const names=['Klothow’s Spire','Lakesis’s Canopy','Moonsteel'];
const old=['reedwatch_klothow_hood','reedwatch_lakesis_hood','moon_helm'];
const slots=['Head','Chest','Gloves','Legs','Boots'];
const accents=['#d4acff','#ade893','#abdafa'];
const ctx=board.getContext('2d');
board.width=1260;board.height=1120;
ctx.imageSmoothingEnabled=false;
function rect(x,y,w,h,fill){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h)}
function text(t,x,y,font,color='#fff1d4',align='left'){
 ctx.fillStyle=color;ctx.textAlign=align;ctx.font=font;ctx.fillText(t,x,y);
}
const art={};
rect(0,0,1260,1120,'#161424');
text('W I L D B O U N D    /    A R T   S T U D I E S',40,42,'bold 15px Segoe UI','#e8be7d');
text('Three silhouettes',38,97,'bold 49px Georgia');
text('CURRENT',1115,52,'bold 13px Segoe UI','#c0b9cc','center');
text('HEADWEAR',1115,72,'bold 13px Segoe UI','#c0b9cc','center');
for(let s=0;s<3;s++){
 const y=120+s*318, accent=accents[s];
 rect(30,y,1200,306,'#242237');
 rect(30,y,250,306,['#43305e','#214546','#293d60'][s]);
 rect(30,y,4,306,accent);
 const items=[head(s,false),coat(s),glove(s),legs(s),boot(s)];
 const worn=outfit(s,items);
 const slug=['spire','canopy','moonsteel'][s];
 art[slug+'-worn']=worn;
 ctx.fillStyle='#17152588';ctx.beginPath();ctx.ellipse(155,y+277,67,9,0,0,7);ctx.fill();
 ctx.drawImage(worn,47,y-17,216,312);
 text(names[s],306,y+49,'bold 32px Georgia',accent);
 text(['Velvet  /  Star brass','Leaf silk  /  Rowan berries','Blue steel  /  Garnet'][s],986,y+47,'17px Segoe UI','#cdc6da','right');
 for(let i=0;i<5;i++){
  const x=306+i*140;
  const icon=surface(32);
  if(!i)icon.drawImage(items[0],0,0,32,40,3,0,26,32);
  else icon.drawImage(items[i],0,0);
  art[slug+'-'+slots[i]]=icon.canvas;
  rect(x,y+73,124,124,'#38354c');
  ctx.drawImage(icon.canvas,x+14,y+87,96,96);
  text(slots[i],x+62,y+222,'600 16px Segoe UI','#eee6db','center');
  ctx.drawImage(icon.canvas,x+46,y+245);
 }
 rect(1018,y+26,1,250,'#51495f');
 ctx.drawImage(detailedItemCanvas(old[s]),1067,y+30,96,96);
 ctx.drawImage(explorer({head:old[s]}),1061,y+117,108,156);
 ctx.drawImage(worn,45,y+240,36,52);
}
text('32 × 32 inventory icons    /    Front-facing outfit studies',36,1097,'16px Segoe UI','#bcb2cf');
text('01   —   03',1218,1097,'bold 15px Segoe UI','#e8be7d','right');
document.querySelector('#save').href=board.toDataURL();
window.art=art;window.ready=true;
