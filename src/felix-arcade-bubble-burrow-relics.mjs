// Reachable required relic routes. All coordinates are feet anchors on the
// existing authored collision platforms; not generic random floating pickups.
export const BURROW_TIME_LIMITS=Object.freeze([80,85,90,95,100,110]);
const anchors=[
 [[94,163],[214,125],[187,54]],
 [[151,162],[245,108],[305,67]],
 [[90,159],[190,121],[252,65]],
 [[70,157],[145,119],[190,77]],
 [[90,164],[177,124],[228,81]],
 [[93,159],[192,123],[195,52]]
];
const colors=[['#9b642f','#e9ad54','#ffe3a1'],['#365b87','#84c9ed','#e4fbff'],['#79508a','#cba4e5','#fff0e4']];
const points=[120,220,350],seconds=[3,4,6];
export function burrowTimeLimit(stage){return BURROW_TIME_LIMITS[stage-1]??BURROW_TIME_LIMITS[0];}
const relicSets=anchors.map(list=>Object.freeze(list.map(([x,y],id)=>Object.freeze({id,x,y,hw:5,h:9,value:points[id],seconds:seconds[id],colors:Object.freeze(colors[id])}))));
export function burrowRelics(stage){return relicSets[stage-1]||relicSets[0];}
export const burrowRelicCount=mask=>[0,1,2].filter(i=>mask&(1<<i)).length;
export function burrowVisualPlatform(p,width=384,left=17,right=367){
 const x=p.x<=left+1?0:p.x,end=p.x+p.w>=right-1?width:p.x+p.w;
 return {...p,x,w:end-x}; // artwork only; collision and wrap use original p
}
export function drawBurrowRelic(c,r,clock){
 const x=Math.round(r.x),y=Math.round(r.y-9+Math.sin(clock*2.6+r.id*1.6)*1.4),[dark,mid,light]=r.colors;
 const rect=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(a,b,w,h);};
 c.save();c.globalAlpha=.28;rect(x-4,r.y-2,8,2,dark);c.globalAlpha=.12;rect(x-5,y-4,11,8,mid);rect(x-4,y-5,9,10,mid);c.globalAlpha=1;
 if(r.id===0){rect(x-3,y-4,6,8,dark);rect(x-5,y-2,10,4,dark);rect(x-3,y-3,6,6,mid);rect(x-4,y-1,8,3,mid);rect(x-3,y-3,3,2,light);rect(x+2,y+1,2,2,dark);}
 else if(r.id===1){rect(x-1,y-5,3,10,dark);rect(x-4,y-2,9,5,dark);rect(x-2,y-3,5,7,mid);rect(x-3,y-2,6,3,mid);rect(x-2,y-3,2,3,light);rect(x+1,y+2,2,2,dark);}
 else{rect(x-3,y-4,6,1,dark);rect(x-4,y-3,8,6,dark);rect(x-3,y+3,6,1,dark);rect(x-3,y-3,6,6,mid);rect(x-2,y-3,3,2,light);rect(x+1,y+2,2,1,dark);}
 if(Math.sin(clock*4+r.id)>0.80){rect(x+5,y-5,1,5,light);rect(x+3,y-3,5,1,light);}c.restore();
}
