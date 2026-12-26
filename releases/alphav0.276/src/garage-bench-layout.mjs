// The legacy workshop was a computed point, not a saved furniture item.
// Only relocate the shipped 240x240 Villa bay; other authored layouts keep
// their original bench anchor and can supply an explicitly placed fixture.
export function garageBench(h){
 const authored=h?.furniture?.find(f=>f.kind==='garage-bench'||f.kind==='workbench');
 if(authored)return {x:authored.x+authored.w/2,y:authored.y+authored.h,authored:true};
 const door=h?.doors?.find(d=>d.kind==='garage');
 const floor=h?.floors?.find(f=>f.garageBay)||door&&h.floors.find(f=>f.x<=door.x+door.w/2&&f.x+f.w>=door.x+door.w/2&&Math.abs(f.y+f.h-door.y)<40);
 if(!floor)return;
 const normal={x:floor.x+39,y:floor.y+100};
 const desktopBay=door&&door.x-floor.x===64&&door.y-floor.y===224;
 const publishedBay=!door&&h.walls?.some(w=>w.x===floor.x&&w.y===floor.y+224&&w.w===32)&&h.walls?.some(w=>w.x===floor.x+224&&w.y===floor.y+224&&w.w===32);
 if(h.name!=='The Garden Villa'||h.floorplanVersion!==3||floor.w!==240||floor.h!==240||!desktopBay&&!publishedBay)return normal;
 // Right window: keep a gap to the parked car's rear door and leave a
 // continuous 16px pedestrian lane between chassis and workshop.
 const next={x:floor.x+202,y:floor.y+151};
 const clear=[...(h.furniture||[]),...(h.doors||[])].filter(f=>!f.wallMounted&&!['lamp','ceiling_light','rug'].includes(f.kind)).every(f=>f.x+f.w<=next.x-21||f.x>=next.x+21||f.y+f.h<=next.y-10||f.y>=next.y+25);
 return clear?next:normal;
}
export function benchIntrusion(bench,x,y,r=0){
 if(!bench)return 0;
 const dx=Math.abs(x-bench.x)-20,dy=Math.abs(y-(bench.y-4))-8;
 return Math.max(0,r-(Math.hypot(Math.max(dx,0),Math.max(dy,0))+Math.min(Math.max(dx,dy),0)));
}
export function garageBenchBlocked(h,x,y,r,from,offset=0){
 if(h?.id!=='homestead')return false;
 const b=garageBench(h);
 if(!b||b.authored)return false;
 const next=benchIntrusion(b,x,y,r);
 return next>1e-6&&(!from||next>=benchIntrusion(b,from.x,from.y+offset,r)-1e-6);
}
export const atGarageBench=(b,p)=>!!b&&Math.abs(p.x-b.x)<=28&&p.y>=b.y+6&&p.y<=b.y+32;
