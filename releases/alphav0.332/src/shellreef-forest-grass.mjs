// Authored Shellreef grass pockets traced from the owner's Jan 1 atlas marking.
// Registered at 0.270 screenshot pixels/world unit from the three burrow mouths:
// Watch (16450,-2380), Hive (17675,-2390), Scythe (18020,-1300).
// These are decorative roots only; the native grass shader animates and sorts
// them. No scenery actors, independent updates, gameplay footprints or saves.
import {OLTHOI_PROPS,olthoiIslandAt} from './olthoi-island-layout.mjs';
import {OLTHOI_HIVE_ENTRANCES} from './olthoi-hive-layout.mjs';
const SCALE=.27,OX=-4252,OY=780;
const traces=[[[157,140],[164,133],[177,133],[174,144],[173,153],[164,148]],[[199,139],[206,131],[214,136],[223,139],[223,146],[214,151],[207,145]],[[150,182],[153,166],[174,161],[194,164],[214,174],[239,182],[241,205],[229,218],[218,235],[192,235],[178,229],[169,216],[159,201]],[[148,227],[161,226],[170,229],[181,236],[181,264],[166,262],[148,256],[146,248]],[[231,238],[237,229],[244,230],[245,240],[241,244],[232,243]],[[444,161],[458,159],[471,158],[481,151],[478,144],[474,138],[488,132],[502,132],[500,142],[496,146],[498,165],[485,172],[473,178],[460,171],[452,164]],[[442,172],[448,170],[449,175],[441,177]],[[412,176],[421,175],[428,181],[426,188],[417,186]],[[430,216],[451,218],[461,228],[463,241],[478,250],[491,264],[489,270],[469,273],[451,263],[432,242]],[[477,209],[481,196],[490,183],[505,185],[530,189],[537,200],[537,211],[528,222],[516,233],[499,232],[485,228]],[[535,136],[545,137],[564,149],[577,153],[585,163],[596,166],[601,186],[603,205],[606,233],[596,249],[586,257],[572,260],[563,250],[555,239],[555,235],[565,226],[566,208],[571,194],[566,184],[554,180],[550,175],[541,160]],[[570,442],[574,432],[583,421],[595,416],[601,416],[604,429],[611,433],[608,453],[610,468],[597,470],[585,463],[579,461],[571,450]],[[621,425],[626,424],[631,438],[635,452],[629,454],[622,448]],[[528,499],[532,488],[546,477],[559,478],[574,483],[585,490],[597,501],[612,507],[641,509],[656,513],[655,528],[645,531],[638,532],[633,544],[618,549],[610,554],[595,555],[583,551],[565,544],[547,536],[531,524]]];
const zones=traces.map(points=>({points,left:Math.min(...points.map(p=>p[0])),right:Math.max(...points.map(p=>p[0])),top:Math.min(...points.map(p=>p[1])),bottom:Math.max(...points.map(p=>p[1]))}));
const ISLES=new Set(['watch-islet','hive-islet','shelf-rock']);
function inside(points,x,y){
 let yes=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const a=points[i],b=points[j];
  if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])yes=!yes;
 }
 return yes;
}
export function shellreefGrassMark(x,y){
 if(x<16270||x>18200||y< -2420||y> -800)return -1;
 const px=x*SCALE+OX,py=y*SCALE+OY;
 return zones.findIndex(z=>px>=z.left&&px<=z.right&&py>=z.top&&py<=z.bottom&&inside(z.points,px,py));
}
// Keep tall tops off burrow mouths, their seaward approach, eggs and trunks.
// The short ordinary meadow remains unaffected outside this decor mask.
export function shellreefForestGrassAt(x,y){
 if(shellreefGrassMark(x,y)<0||!ISLES.has(olthoiIslandAt(x,y,-12)))return false;
 for(const e of OLTHOI_HIVE_ENTRANCES){
  if(Math.abs(x-e.mouth.x)<49&&y>=e.mouth.y-40&&y<=e.surface.y+49)return false;
 }
 for(const p of OLTHOI_PROPS){
  if(p.kind==='beach_grass'||p.kind==='olthoi_shell_scatter')continue;
  const radius=p.kind==='olthoi_burrow'?p.size*.39+10:p.kind==='palm'?p.size*.075+12:p.size*.28+9;
  if(Math.abs(x-p.x)<=radius&&Math.abs(y-p.rootY)<=radius*.65+8)return false;
 }
 return true;
}
