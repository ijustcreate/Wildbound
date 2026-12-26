// Fixed woodland residents use the ordinary streamed habitat lifecycle.
// Stable keys preserve defeated/hibernated residents across saves.
export const VIXEN_PRESTO={x:17100,y:2500,name:'The Vixen’s Presto'};
const dens=[[16960,1340],[17660,1100],[18080,2330],[17200,2030]];
const positions=(x,y)=>[[0,0],[32,0],[-32,0],[0,32],[0,-32]].map(([dx,dy])=>({x:x+dx,y:y+dy}));
export const GREYHAVEN_FOX_PLANS=[
 {key:'greyhaven-vixen-presto',biome:'tideglass',members:[{kind:'forest_fox',key:'greyhaven-vixen-presto:boss',vixenPresto:true,newArrival:true,positions:positions(VIXEN_PRESTO.x,VIXEN_PRESTO.y)}]},
 ...dens.map(([x,y],i)=>({key:'greyhaven-fox-den:'+i,biome:'tideglass',members:[-1,1].map((side,j)=>({
  kind:'forest_fox',key:`greyhaven-fox-den:${i}:${j}`,newArrival:true,positions:positions(x+side*42,y+side*24),
 }))})),
];
export function initializeVixenPresto(enemy){
 Object.assign(enemy,{vixenPresto:true,boss:true,name:VIXEN_PRESTO.name,hp:440,maxHp:440,damage:24,speed:112});
}
export function dropVixenHide(g,enemy){
 if(!enemy.vixenPresto||enemy.vixenHideDropped)return false;
 enemy.vixenHideDropped=true;
 g.dropLoot(enemy.x,enemy.y+18,'vixen_hide',1,VIXEN_PRESTO.name,true);
 g.message?.('Vixen Hide · take it to Nella Kett at Brinebell’s Net Loft to craft Vixen’s Cowl.');
 return true;
}
