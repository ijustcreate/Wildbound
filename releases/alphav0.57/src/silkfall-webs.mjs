import {bridgeBend,DECK_HALF} from './spider-den.mjs';
import {realmHash} from './realm-layout.mjs';

// Silk is plotted once in world pixels. The same points meet in neighbouring
// ground patches, including the loose ends of damaged capture threads.
const mix=(a,b,t)=>a+(b-a)*t;
const point=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)});
function thread(c,a,b,bowX,bowY,color,thick=false){
 const steps=Math.ceil(Math.max(Math.abs(b.x-a.x)+4*Math.abs(bowX),Math.abs(b.y-a.y)+4*Math.abs(bowY)));
 if(!steps)return;
 c.fillStyle=color;
 let lastX,lastY;
 for(let i=0;i<=steps;i++){
  const t=i/steps,k=4*t*(1-t);
  const x=Math.round(mix(a.x,b.x,t)+bowX*k),y=Math.round(mix(a.y,b.y,t)+bowY*k);
  if(lastX!==x||lastY!==y)c.fillRect(x,y,1,thick?2:1);
  lastX=x;lastY=y;
 }
}
function bead(c,p){
 const x=Math.round(p.x),y=Math.round(p.y);
 c.fillStyle='#485874';c.fillRect(x-1,y,3,3);
 c.fillStyle='#aabfd0';c.fillRect(x-1,y,2,2);
 c.fillStyle='#f1f5eb';c.fillRect(x-1,y-1,1,2);
}
export function weave(c,hub,anchors,seed,bands=7,closed=true){
 const rand=n=>realmHash(seed+11,n+3);
 const ribs=anchors.map((end,i)=>{
  const reach=.58+rand(i)*.32;
  const shoulder=point(hub,end,reach);
  thread(c,hub,end,0,0,i%3?'#c3cde293':'#f0ecddae');
  if(i%3===0){
   thread(c,shoulder,end,2,3,'#a1adc26e');
   bead(c,point(shoulder,end,.4));
  }
  return shoulder;
 });
 for(let i=0;i<ribs.length-(closed?0:1);i++){
  const j=(i+1)%ribs.length;
  const mid=point(ribs[i],ribs[j],.5);
  const gap=Math.hypot(ribs[i].x-ribs[j].x,ribs[i].y-ribs[j].y);
  const pull=gap*.2/(Math.hypot(hub.x-mid.x,hub.y-mid.y)||1);
  for(let n=1;n<=bands;n++){
   const t=(n/bands)**1.28;
   const a=point(hub,ribs[i],t),b=point(hub,ribs[j],t);
   const wear=rand(i*113+n);
   if(n>bands*.48&&wear<.18){
    if(wear<.085)thread(c,a,point(a,b,.31),0,3,'#bac4d373');
    continue;
   }
   const sag=t*pull*(.75+wear*.45);
   thread(c,a,b,(hub.x-mid.x)*sag,(hub.y-mid.y)*sag+.6,wear>.78?'#d8dfea9e':'#b0c1d36e');
   if(n>3&&wear>.955)bead(c,a);
  }
 }
}
export function nestSilk(c,x,y,index){
 const hub={x:x-6,y:y+4};
 const ends=Array.from({length:15},(_,i)=>{
  const angle=(i+realmHash(index,i)*.55)*Math.PI*2/15;
  const r=64+realmHash(i,index+72)*74;
  return {x:x+Math.cos(angle)*r,y:y+Math.sin(angle)*r*.72};
 });
 c.save();c.globalAlpha*=.8;
 weave(c,hub,ends,index+32,9);
 // Loose batting under the eggs, pulled sideways towards the strongest lines.
 for(let i=0;i<52;i++){
  const a=point(hub,ends[i%15],.18+realmHash(i,9)*.34);
  const b=point(hub,ends[(i+6)%15],.19+realmHash(i,5)*.42);
  thread(c,a,b,0,realmHash(index,i)*10,'#d9dce455');
 }
 c.restore();
}
export function deckPoint(deck,u,v){
 v+=bridgeBend(deck,u);
 const dx=Math.cos(deck.angle),dy=Math.sin(deck.angle);
 return {x:Math.round(deck.x+u*dx-v*dy),y:Math.round(deck.y+u*dy+v*dx)};
}
export function chasmSilk(c,deck,side){
 const end=deck.span,at=(u,v)=>deckPoint(deck,u,v*side);
 const a=at(-20,49),b=at(end+12,46),deep=at(end*.47,260);
 const hub=at(end*(side===1?.39:.6),153);
 c.save();c.globalAlpha=.65;
 for(let i=0;i<16;i++){
  const offset=realmHash(i,end)*220;
  thread(c,at(-24,70+offset),at(end+20,82+realmHash(end,i)*215),0,13+i%5,'#758ba455');
 }
 const anchors=[a,at(12,25),at(end*.3,25),at(end*.48,25),at(end*.72,25),at(end-12,25),b,
  at(end+26,146),at(end+55,201),at(end+60,281),at(end*.73,237),deep,
  at(end*.26,240),at(-50,277),at(-29,207),at(-22,151)];
 weave(c,hub,anchors,end+side,9);
 thread(c,a,deep,0,14,'#adb6c780');
 thread(c,b,deep,0,11,'#adb6c780');
 c.restore();
}
export function rail(c,a,b,webbed){
 const start={x:a.x,y:a.y-15},finish={x:b.x,y:b.y-15};
 for(const [dy,color] of [[2,'#191a22'],[0,'#594432'],[-1,'#93785a']]){
  thread(c,{x:start.x,y:start.y+dy},{x:finish.x,y:finish.y+dy},0,4,color,false);
 }
 if(webbed){
  const hub=point(a,b,.27);hub.y-=4;
  weave(c,hub,[a,start,point(start,finish,.25),point(start,finish,.56),finish,b,point(a,b,.62)],a.x,4,false);
 }
}
export function post(c,p){
 const x=p.x-3,y=p.y-19;
 c.fillStyle='#21191b';c.fillRect(x-1,y,8,21);
 c.fillStyle='#594330';c.fillRect(x,y+2,5,16);
 c.fillStyle='#a17b4e';c.fillRect(x,y+1,2,14);c.fillRect(x,y,6,2);
 for(const z of [4,6,15]){
  c.fillStyle='#302527';c.fillRect(x-1,y+z,8,2);
  c.fillStyle='#bc9c6e';c.fillRect(x-1,y+z,6,1);
 }
}

// Dark beams are below the planks. Their ends project past the front sill.
export function trestle(c,row){
 for(let i=1;i<row.length;i++){
  const a=row[i-1],b=row[i];
  for(let z=3;z<=10;z++){
   const color=z<8?'#392931':z===9?'#745644':z<13?'#503935':'#1a1824';
   thread(c,{x:a.x,y:a.y+z},{x:b.x,y:b.y+z},0,0,color,true);
  }
  const brace={x:Math.round((a.x+b.x)/2),y:Math.round((a.y+b.y)/2)+18};
  for(const end of [a,b]){
   thread(c,end,brace,0,0,'#161722',6);
   thread(c,end,brace,0,0,'#45333a',3);
  }
 }
}
export function sling(c,deck,side){
 const at=(u,v)=>deckPoint(deck,u,v*side);
 const x=deck.span*.48;
 const knot=at(x,123);
 for(const a of [at(6,DECK_HALF),at(x*.75,DECK_HALF),at(deck.span-6,DECK_HALF),at(deck.span+30,174)]){
  thread(c,a,knot,0,5,'#bac7d18c');
  thread(c,a,knot,1,8,'#7c8da28a');
  bead(c,point(a,knot,.2));
 }
 return knot;
}
