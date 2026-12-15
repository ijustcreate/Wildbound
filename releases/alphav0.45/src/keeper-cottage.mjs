export const COTTAGE='keeper-cottage';
export const lodge={id:'ivy-lodge',kind:COTTAGE,x:3856,y:6268,rootY:6268,
 width:156,height:150,size:170,graveyard:true,_biome:'graveyard',
 graveyardFootprint:{x:3784,y:6194,w:144,h:74}};
export const room={x:8000,y:4896};
export const threshold={x:room.x,y:room.y+98};
export const dogBed={x:room.x+65,y:room.y-44};
export const keeperSeat={x:room.x-53,y:room.y-32};
export const cottageBounds={left:room.x-152,right:room.x+152,top:room.y-100,bottom:room.y+100};
const furniture=[
 [-150,-100,59,85], // quilted bed
 [-36,-100,72,42], // hearth
 [42,-66,46,33], // dog basket
 [99,-100,52,38], // cupboard
 [67,14,64,38], // table
 [-150,29,42,56], // potting bench
];
export function cottageBlocked(x,y,r=8){
 x-=room.x;y-=room.y;
 return Math.abs(x)+r>148||Math.abs(y)+r>96||
  furniture.some(([u,v,w,h])=>x+r>u&&x-r<u+w&&y+r>v&&y-r<v+h);
}
export function cottageCompany(t){
 if(!t.keeperHome)return [];
 return [{...t.keeperPair?.man,id:'keeper',name:'Silas',...keeperSeat,face:1,home:true},
  {...t.keeperPair?.dog,id:'dog',name:'Pip',...dogBed,face:-1,home:true}];
}
export function cottageTarget(t,p){
 const near=(a,d)=>Math.hypot(p.x-a.x,p.y-a.y)<d;
 if(t.design.activeRoom===COTTAGE){
  if(near(threshold,39))return {cottage:true,label:'LEAVE COTTAGE'};
  const person=cottageCompany(t).find(a=>near(a,40));
  if(person)return {person,label:person.id==='dog'?'PET PIP':'TALK TO SILAS'};
  if(near(dogBed,39))return {basket:true,label:'READ COLLAR TAG'};
 }else if(!t.design.activeRoom&&p.y>=lodge.y-1&&near(lodge,42))
  return {cottage:true,label:'ENTER KEEPER’S COTTAGE'};
}
export function cottageLights(time){
 return [{owner:'ivy-hearth',x:room.x,y:room.y-62,height:15,radius:163,intensity:.98,
  color:'#ff9a42',flicker:.93+.05*Math.sin(time*12)+.02*Math.cos(time*23)}];
}
