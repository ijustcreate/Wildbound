// World registration of the owner's 13.1% atlas markup, calibrated using
// the five unchanged mausoleum footings (1.25 display density).
const point=([x,y])=>[Math.round((x+238)/.16375),Math.round((y+721)/.16375)];
const world=line=>line.map(point);
function curve(raw){const p=world(raw),out=[];for(let i=0;i<p.length-1;i++){
 const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(p.length-1,i+2)];
 for(let j=0;j<12;j++){const t=j/12,t2=t*t,t3=t2*t;out.push([0,1].map(k=>.5*(2*b[k]+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(-a[k]+3*b[k]-3*c[k]+d[k])*t3)));}
 }out.push(p.at(-1));return out;}
export const CEMETERY_CAVERNS_GATE=Object.freeze({id:'caverns',name:'Caverns',x:3040,y:6440,approach:{x:3040,y:6580}});
export const CEMETERY_MAIN_CURVE=curve([[76,302],[122,288],[158,283],[222,274],[280,262],[330,253],[386,255],[425,265],[457,288],[483,310],[507,314],[551,303],[601,289],[665,275],[730,277]]);
export const CEMETERY_STATION_CURVE=curve([[254,465],[261,482],[257,505],[254,527],[252,546],[254,570]]);
export const CEMETERY_SIDE_WALKS=Object.freeze([
 [[112,132],[156,132],[211,132]],[[156,132],[156,157],[151,185],[154,201],[154,284],[152,393],[151,452],[154,464],[151,485],[151,532]],
 [[110,201],[154,201],[213,199],[228.4,206.5],[253,205],[344,206.5],[416,203],[464,205],[505,202],[570,199],[605.6,206.5],[660,203]],
 [[418,153],[417,203],[419,245]],[[660,203],[666,226],[671,239],[663,264],[665,275]],
 [[119,393],[151,393],[205,394]],[[93,465],[125,465],[151,452],[165,464],[223,465],[306,465],[347,466],[414,465],[490.4,468.5],[562,464],[620,466],[658,465]],
 [[419,390],[431,397],[466,392],[509,395],[551,397],[586,390],[620,391],[655,390],[668,396],[670,441],[662,460],[658,465]],
 [[414,465],[419,414],[419,390]],[[414,465],[414,497],[415,534]],
 [[371,259],[369,278],[370,302],[374,316],[365,333],[345,339],[341,329],[342,315],[355,305],[369,302]],
 // Short clear approaches: the moved arch sits in a purple grove, rather
 // than on the main road. Its feet and old named mausoleum doors stay reachable.
 [[345,339],[335,346],[315,346],[289,348],[264,348]],[[264,348],[259,345]],
 [[341,329],[341,310],[335,310]],[[374,316],[385,316],[385,310]],
].map(world));
const rawGroves=[
 [[218,161],[230,126],[244,117],[280,113],[305,105],[320,106],[337,139],[342,189],[309,192],[266,190],[227,184]],
 [[501,136],[523,147],[549,159],[565,176],[578,195],[539,196],[503,192],[494,176]],
 [[429,180],[444,186],[445,195],[433,196]],[[169,174],[190,190],[170,190]],[[129,184],[143,181],[145,195],[130,195]],
 [[133,208],[146,207],[143,227],[136,225]],[[164,209],[177,210],[172,226],[163,223]],
 [[228,212],[264,210],[296,208],[327,209],[338,230],[326,244],[278,244],[250,257],[217,259],[219,238]],
 [[105,269],[126,265],[141,269],[141,280],[103,281]],
 [[104,298],[132,294],[141,302],[144,329],[130,344],[109,347],[97,360],[78,365],[83,343],[91,324]],
 [[169,296],[216,295],[256,276],[299,274],[325,267],[336,280],[311,297],[315,328],[314,358],[335,369],[334,409],[305,440],[262,454],[237,451],[232,412],[233,373],[215,364],[167,362],[160,342]],
 [[380,268],[399,265],[425,278],[442,297],[434,311],[414,317],[393,305],[380,288]],
 [[505,211],[533,209],[544,220],[543,232],[519,233],[505,226]],
 [[505,241],[523,237],[538,254],[540,268],[526,275],[506,268]],
 [[568,218],[591,211],[603,218],[604,246],[601,269],[591,282],[575,271],[564,245]],
 [[492,351],[526,329],[557,316],[598,311],[641,299],[681,299],[689,317],[683,343],[665,367],[613,365],[595,373],[589,391],[546,393],[508,386],[479,373]],
 [[498,412],[531,409],[568,402],[592,410],[608,432],[603,450],[574,455],[532,455],[500,453],[492,439]],
 [[506,475],[531,477],[546,463],[579,467],[601,474],[605,500],[610,531],[581,539],[544,537],[516,545],[470,547],[456,538],[480,527],[480,504]],
 [[82,378],[98,380],[101,391],[91,411],[91,440],[82,437]],
 [[47,402],[57,411],[63,446],[74,475],[87,497],[98,530],[84,534],[63,522],[45,496],[39,463],[40,434]],
 [[405,563],[450,566],[502,566],[545,561],[569,563],[598,563],[603,577],[580,584],[553,592],[511,589],[464,592],[433,585],[404,585],[391,575]],
 [[171,563],[194,563],[211,573],[205,581],[184,579],[166,580],[165,572]],
 [[386,474],[398,469],[405,479],[402,488],[390,487]],[[394,404],[408,399],[409,410],[399,412]]
];
export const CEMETERY_GROVES=Object.freeze(rawGroves.map(world));
export const CEMETERY_ANNOTATION_BOUNDS=Object.freeze({left:1650,top:4850,right:5700,bottom:8080});
export const inCemeteryAnnotation=(x,y)=>x>=CEMETERY_ANNOTATION_BOUNDS.left&&x<=CEMETERY_ANNOTATION_BOUNDS.right&&y>=CEMETERY_ANNOTATION_BOUNDS.top&&y<=CEMETERY_ANNOTATION_BOUNDS.bottom;
const dist=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],f=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-a[0]-dx*f,y-a[1]-dy*f);};
function lineIndex(lines,pad=180){const bins=new Map();for(const line of lines)for(let i=1;i<line.length;i++){
 const a=line[i-1],b=line[i];for(let bx=Math.floor((Math.min(a[0],b[0])-pad)/128);bx<=Math.floor((Math.max(a[0],b[0])+pad)/128);bx++)for(let by=Math.floor((Math.min(a[1],b[1])-pad)/128);by<=Math.floor((Math.max(a[1],b[1])+pad)/128);by++){
 const k=bx*1024+by;let list=bins.get(k);if(!list)bins.set(k,list=[]);list.push([a,b]);}}
 return (x,y)=>{let d=Infinity;for(const [a,b]of bins.get(Math.floor(x/128)*1024+Math.floor(y/128))||[])d=Math.min(d,dist(x,y,a,b));return d;};
}
export const cemeteryMainDistance=lineIndex([CEMETERY_MAIN_CURVE,CEMETERY_STATION_CURVE]);
export const cemeterySideDistance=lineIndex(CEMETERY_SIDE_WALKS);
function inPoly(poly,x,y){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
export const cemeteryGroveAt=(x,y)=>CEMETERY_GROVES.some(poly=>inPoly(poly,x,y));
const hash=(x,y,n)=>{let q=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(n|0,1274126177);q=Math.imul(q^(q>>>13),1274126177);return ((q^(q>>>16))>>>0)/4294967296;};
// Fixed, bounded seeded cluster proposals. The native site owner applies
// actual terrain, grave/rail/prop clearances before admitting any tree.
const proposed=[];
for(const [n,poly] of CEMETERY_GROVES.entries()){
 const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]),left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
 const candidates=[],step=112;
 for(let gy=Math.floor(top/step);gy<=Math.floor(bottom/step);gy++)for(let gx=Math.floor(left/step);gx<=Math.floor(right/step);gx++){
  const x=Math.round((gx+.17+.66*hash(gx,gy,n+37))*step),y=Math.round((gy+.17+.66*hash(gy,gx,n+14))*step);
  if(inPoly(poly,x,y))candidates.push({id:'cemetery-grove:'+n+':'+gx+':'+gy,x,y,seed:hash(gx,gy,n+89)*10000});
 }
 if(!candidates.length){const x=Math.round(xs.reduce((a,b)=>a+b,0)/xs.length),y=Math.round(ys.reduce((a,b)=>a+b,0)/ys.length);if(inPoly(poly,x,y))candidates.push({id:'cemetery-grove:'+n+':center',x,y,seed:hash(x,y,n)*10000});}
 const ordered=candidates.sort((a,b)=>a.seed-b.seed);
 for(const p of ordered){if(proposed.length>=240)break;
  if(cemeteryMainDistance(p.x,p.y)<95||cemeterySideDistance(p.x,p.y)<65||Math.hypot(p.x-CEMETERY_CAVERNS_GATE.x,p.y-CEMETERY_CAVERNS_GATE.y)<200||
    proposed.some(o=>Math.hypot(o.x-p.x,o.y-p.y)<76))continue;
  const size=Math.round(112+hash(p.x,p.y,n)*88),kind=hash(p.y,p.x,n+2)>.2?'grave_forest_tree':'leafless_tree';
  proposed.push({...p,rootY:p.y,size,kind,variant:Math.floor(hash(p.x,p.y,n+3)*5),treeType:hash(p.x,p.y,n+4)<.3?'deadwood':'oak',
   graveyard:true,procedural:true,cemeteryGrove:true,_biome:'graveyard',nativeSource:'graveyard',graveyardFootprint:{x:p.x-11,y:p.y-8,w:22,h:16}});
 }
}
export const CEMETERY_GROVE_PROPOSALS=Object.freeze(proposed);
