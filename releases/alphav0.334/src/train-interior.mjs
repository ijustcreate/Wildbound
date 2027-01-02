import {BLUE_TRAIN_SERVICE} from './train-livery.mjs';
const COMPARTMENT_WALL_DEPTH=5;
function compartmentFurniture(width){
 // Six units of exterior wall. Keep the aisle-facing ends flush for a clear exit.
 const back=6-width/2,h=Math.min(42,Math.max(34,width*.37)); // Stay within the 30-unit interaction radius.
 return {y:back+h/2,h};
}
export const compartmentSeatStandY=seat=>seat.y+seat.h/2+7.25;
function compartmentWallY(width,legacy){
 const oldRow=width/2-23;
 if(legacy)return oldRow;
 const front=compartmentSeatStandY(compartmentFurniture(width));
 const clearRow=front+COMPARTMENT_WALL_DEPTH/2+7+.75;
 return Math.min(oldRow,Math.max(width/2-40,clearRow));
}
function usesCustomCompartments(design,car){
 if(design.interiors?.[car.id])return true;
 if(design.wideCompartmentArt===true)return false;
 for(let view=0;view<8;view++)if(design.art?.[`compartments:body:${view}`]||design.art?.[`compartments:furniture:${view}`])return true;
 return false;
}
export function nativeCompartmentAisle(design,car){
 if(car.kind!=='compartments'||usesCustomCompartments(design,car))return null;
 const wallY=compartmentWallY(car.width),inside=wallY+4,outside=car.width/2-9;
 return {wallY,center:(inside+outside)/2,half:(outside-inside)/2};
}
export function defaultInterior(car,{legacyCompartment=false}={}){
 const L=car.length,W=car.width,out=[],add=(id,kind,x,y,w,h,extra={})=>out.push({id,kind,x,y,w,h,...extra});
 if(car.kind==='seats'){for(let x=-L/2+53,i=0;x<L/2-32;x+=43,i++)for(const side of[-1,1])add('bench-'+i+'-'+side,'seat',x,side*(W/2-23),27,27,{facing:side<0?1:3});}
 if(car.kind==='compartments'){
  const start=-L/2+35,end=L/2-35,count=4,span=(end-start)/count;
  const wallY=compartmentWallY(W,legacyCompartment),back=-W/2+5,front=wallY-2;
  const sofa=legacyCompartment?{y:-W*.22,h:34}:compartmentFurniture(W);
  const table=legacyCompartment?{y:-W*.25,h:22}:sofa;
  for(let i=0;i<count;i++){
   const x=start+i*span,center=x+span/2;
   add('partition-'+i,'wall',x,(back+front)/2,5,front-back);
   add('door-'+i,'door',center,wallY,22,COMPARTMENT_WALL_DEPTH,{open:false});
   for(const side of[-1,1])add('divider-'+i+'-'+side,'wall',center+side*(span/4+5.5),wallY,span/2-11,COMPARTMENT_WALL_DEPTH);
   for(const dx of[-span*.25,span*.25])add('sofa-'+i+'-'+dx,'seat',center+dx,sofa.y,22,sofa.h,{facing:dx<0?0:2});
   add('table-'+i,'table',center,table.y,14,table.h);
  }
  if(!legacyCompartment)add('partition-'+count,'wall',end,(back+front)/2,5,front-back);
 }
 if(car.kind==='caboose'){for(const side of[-1,1])add('caboose-bench-'+side,'seat',-25,side*28,46,23,{facing:side<0?1:3});add('caboose-desk','table',35,-25,28,22);add('caboose-stove','firebox',42,28,18,18);}
 if(car.kind==='engine'){add('controls','console',-L*.21,-W*.31,25,18);add('cab-chair','seat',-L*.25,W*.17,16,16,{facing:1,stool:true});add('firebox','firebox',-L*.12,0,22,36);add('cab-bulkhead','wall',-L*.06,0,6,W-18);}
 return out;
}
export function isTrainChessTable(car,o){
 return car.kind==='caboose'&&o.kind==='table'&&o.id==='caboose-desk';
}
export function trainInterior(d,car){
 return d.interiors?.[car.id]||defaultInterior(car,{legacyCompartment:car.kind==='compartments'&&usesCustomCompartments(d,car)});
}
// Keep the original table key for the middle cup so existing saves still apply.
export function trainCocoaCups(car,objects){
 if(car.kind!=='compartments'||car.service===BLUE_TRAIN_SERVICE)return [];
 const cups=[];
 for(const table of objects.filter(o=>o.kind==='table').slice(0,2)){
  const {id,x,y,w,h}=table;
  if(!cups.length&&h>=30&&w>=12){
   const offset=h/4;
   cups.push({table,id:id+':window',x:x-1.6,y:y-offset,scale:.78},
    {table,id,x:x+1.6,y,scale:.78},
    {table,id:id+':aisle',x:x-1.6,y:y+offset,scale:.78});
  }else cups.push({table,id,x,y,scale:1});
 }
 return cups;
}
