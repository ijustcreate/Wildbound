// Static lobby fixtures retain their depth slot and authored world geometry.
// Cache only the small on-screen raster of each fixture in an exact transform.
// A moving camera still paints normally. Do not cache animated actors or UI.
import {handheldPerformanceProfile} from './handheld-profile.mjs';
import {railwayRasterReady,watchRailwayRaster} from './railway-raster-health.mjs';
const rooms=new WeakMap();
export function paintHandheldLobbyProp(owner,c,id,o,extent,parts,paint,create=()=>document.createElement('canvas')){
 if(!handheldPerformanceProfile()){paint(c);return 'direct';}
 const m=c.getTransform?.(),w=c.canvas?.width,h=c.canvas?.height;
 if(!m||!w||!h||w*h>720*480||m.a<=0||m.d<=0||m.b!==0||m.c!==0||c.globalAlpha!==1||
   c.globalCompositeOperation!=='source-over'||c.filter&&c.filter!=='none'){paint(c);return 'direct';}
 const x=Math.max(0,Math.floor(m.a*(o.x+extent.x)+m.e)-2),y=Math.max(0,Math.floor(m.d*(o.y+extent.y)+m.f)-2);
 const right=Math.min(w,Math.ceil(m.a*(o.x+extent.x+extent.w)+m.e)+2),bottom=Math.min(h,Math.ceil(m.d*(o.y+extent.y+extent.h)+m.f)+2);
 if(right<=x||bottom<=y)return 'culled';
 const width=right-x,height=bottom-y,key=[w,h,m.a,m.d,m.e,m.f,o.x,o.y,x,y,width,height,...parts].join('|');
 let props=rooms.get(owner);if(!props){props=new Map();rooms.set(owner,props);}
 let entry=props.get(id);if(!entry){entry={seen:null,key:null,canvas:null};props.set(id,entry);}
 if(entry.seen!==key){entry.seen=key;paint(c);return 'direct';}
 if(entry.key!==key||!railwayRasterReady(entry.canvas)){
  const surface=railwayRasterReady(entry.canvas)?entry.canvas:create();surface.width=width;surface.height=height;
  const pen=surface.getContext('2d');if(!pen){paint(c);return 'direct';}
  pen.setTransform(m.a,0,0,m.d,m.e-x,m.f-y);pen.imageSmoothingEnabled=c.imageSmoothingEnabled;
  paint(pen);watchRailwayRaster(surface,'handheld-lobby-prop');entry.canvas=surface;entry.key=key;
 }
 c.save();c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;c.drawImage(entry.canvas,x,y);c.restore();
 return 'cached';
}
// Deliberately conservative bounds (all shadows included); clipping in the
// actual viewport is safe. Keep the authored fixture art and label untouched.
export const LOBBY_CACHED_PROP_BOUNDS=Object.freeze({
 environment:{x:-78,y:-56,w:156,h:112},
 difficulty:{x:-48,y:-151,w:96,h:194},
 'chess-table':{x:-80,y:-60,w:160,h:118},
 'dice-count':{x:-76,y:-55,w:152,h:110},
 'character-station':{x:-76,y:-57,w:152,h:115}
});
