export const COTTAGE='keeper-cottage';
export const lodge={id:'ivy-lodge',kind:COTTAGE,x:3856,y:6268,rootY:6268,
 width:156,height:150,size:170,graveyard:true,_biome:'graveyard',
 graveyardFootprint:{x:3784,y:6194,w:144,h:74}};
export const room={x:8000,y:4896};
export const threshold={x:room.x,y:room.y+98};
export const dogBed={x:room.x+65,y:room.y-44};
export const keeperSeat={x:room.x-56,y:room.y-32};
export const keeperBed={kind:'bed',x:room.x-146,y:room.y-91,w:52,h:74};
const pillow={x:keeperBed.x+keeperBed.w/2,y:keeperBed.y+22};
export const cottageBounds={left:room.x-152,right:room.x+152,top:room.y-100,bottom:room.y+100};
const fixture=(kind,x,y,w,h,extra={})=>({kind,x:room.x+x,y:room.y+y,w,h,...extra});
const item=(kind,u,v,lit=false)=>({kind,u,v,lit});
export const cottageHouse={
 floors:[fixture('floor',-154,-102,308,204,{material:'wood'})],
 floorZones:[fixture('floor',-42,-99,84,50,{material:'masonry'})],
 walls:[
  fixture('wall',-160,-108,77,12),fixture('window',-83,-108,40,12),
  fixture('wall',-43,-108,86,12),fixture('window',43,-108,40,12),
  fixture('wall',83,-108,77,12),
  fixture('wall',-160,-96,12,192),fixture('wall',148,-96,12,192),
  fixture('wall',-160,96,138,12),fixture('wall',22,96,138,12)
 ],
 doors:[fixture('door',-22,96,44,12,{open:true})],
 furniture:[
  fixture('rug',-56,-6,110,74,{rugPattern:4}),
  fixture('rug',-22,74,44,20,{rugPattern:1}),
  keeperBed,
  fixture('rocker',-67,-42,22,20,{facing:'east'}),
  fixture('floo-hearth',-28,-96,56,38),
  fixture('dog_basket',43,-61,44,31),
  fixture('bookcase',102,-90,44,27),
  fixture('table',68,13,60,38,{surfaceItems:[item('plate',.25,.6),item('mug',.54,.68),item('bread_board',.74,.26)]}),
  fixture('chair',83,55,23,22,{facing:'north'}),
  fixture('plant',-145,-9,20,20),fixture('plant',122,63,22,22),
  fixture('lamp',-86,61,19,18,{lightRadius:88}),
  fixture('desk',-146,28,40,54,{facing:'east',surfaceItems:[item('recipe_book',.48,.65),item('vase',.3,.2),item('candle',.78,.2,true)]}),
  fixture('dresser',104,-35,41,25,{surfaceItems:[item('fruit_bowl',.32,.48),item('vase',.8,.55)]}),
  fixture('wall_clock',-8,-108,16,16),
  fixture('shovel_mount',-56,86,20,9)
 ]
};
const solids=cottageHouse.furniture.filter(f=>!['rug','wall_clock','shovel_mount'].includes(f.kind));
export function cottageBlocked(x,y,r=8){
 return Math.abs(x-room.x)+r>148||Math.abs(y-room.y)+r>96||
  solids.some(f=>x+r>f.x&&x-r<f.x+f.w&&y+r>f.y&&y-r<f.y+f.h);
}
export function cottageCompany(t){
 if(!t.keeperHome)return [];
 return [{...t.keeperPair?.man,id:'keeper',name:'Silas',...(t.keeperAsleep?pillow:keeperSeat),depth:t.keeperAsleep?keeperBed.y+keeperBed.h+.1:keeperSeat.y+11,face:1,home:true,asleep:!!t.keeperAsleep,moving:false,tending:false},
  {...t.keeperPair?.dog,id:'dog',name:'Pip',...dogBed,depth:dogBed.y+15,face:-1,home:true}];
}
export function cottageTarget(t,p){
 const near=(a,d)=>Math.hypot(p.x-a.x,p.y-a.y)<d;
 if(t.design.activeRoom===COTTAGE){
  if(near(threshold,39))return {cottage:true,label:'LEAVE COTTAGE'};
  const person=cottageCompany(t).find(a=>near(a,40));
  if(person)return {person,label:person.id==='dog'?'PET PIP':person.asleep?'SILAS IS SLEEPING':'TALK TO SILAS'};
  if(near(dogBed,39))return {basket:true,label:'READ COLLAR TAG'};
 }else if(!t.design.activeRoom&&p.y>=lodge.y-1&&near(lodge,42))
  return {cottage:true,label:'ENTER KEEPER’S COTTAGE'};
}
export function cottageLights(time){
 return [{owner:'ivy-hearth',x:room.x,y:room.y-62,height:15,radius:163,intensity:.98,
  color:'#ff9a42',flicker:.93+.05*Math.sin(time*12)+.02*Math.cos(time*23)}];
}
