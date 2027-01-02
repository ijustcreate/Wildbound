import {DAY_LENGTH,daylight,lightSources} from './night-cycle.mjs';
import {wildHash,wildLandsGround} from './wild-lands-world.mjs';
import {wildRainWindow,wildCloudCover} from './wild-weather.mjs';
import {railwayTravelSurface} from './railway-water.mjs';
import {runtimeSun,pointLightVisibility} from './realtime-shadows.mjs';
import {worldLightField} from './world-lighting.mjs';
import {weatherBounds,weatherShelters,contains} from './weather-shelter.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const CELL=960,SIZE=384,HEIGHT=184;
const palette=[[231,96,96],[246,167,91],[245,217,112],[113,201,145],[83,181,214],[114,146,222],[184,112,218]];
let art,localArt;
// Rainbows are optical light in localized residual rain, not new saved world objects.
// Both rain and sunlight are evaluated from the existing checkpointed weather clock.
export function rainbowWeather(g,viewer){
 const t=g.trainTest,d=t?.design;
 if(!viewer||viewer.hp<=0||viewer.room||viewer.houseInterior||viewer.trainRide||viewer.pirateRide?.level==='hold'||viewer.underWildIce||t?.activeTwilightReality||!d?.wildLands||d.activeRoom||t.wildLandsOverview)return null;
 if(t.homesteadBoard?.quests?.some(q=>!q.done&&q.card.weather&&Math.hypot(viewer.x-q.x,viewer.y-q.y)<480))return null;
 const biome=wildLandsGround(d,viewer.x,viewer.y);
 if(biome!=='forest'&&biome!=='swamp')return null;
 if(viewer.swimming||railwayTravelSurface(d,viewer.x,viewer.y)==='water')return null;
 const now=g.sky?.elapsed||0,day=Math.floor(now/DAY_LENGTH),storm=wildRainWindow(g.seed,day,biome,0);
 if(!storm)return null;
 const age=now-storm.end,sun=daylight(g);
 if(age< -24||age>42||sun<.26)return null;
 // Not every shower develops a visible bow: a clear sun-facing aperture is required.
 const chance=wildHash((g.seed||0)^75233,day*7+(biome==='forest'?2:5));
 if(chance>.82)return null;
 const cloud=wildCloudCover(g,biome),opening=1-smooth((cloud-.37)/.52);
 const water=smooth((age+24)/19)*(1-smooth((age-5)/37));
 const alpha=water*opening*smooth((sun-.26)/.55);
 if(alpha<.012)return null;
 const gx=Math.floor(viewer.x/CELL),gy=Math.floor(viewer.y/CELL);
 const localX=viewer.x-gx*CELL,localY=viewer.y-gy*CELL;
 const edge=Math.min(localX,CELL-localX,localY,CELL-localY);
 // Fade at cell boundaries: a player never causes the bow to jump to a new spot.
 const local=smooth(edge/135);
 if(local<.025)return null;
 const x=(gx+.5)*CELL,y=(gy+.5)*CELL;
 const a=runtimeSun(g,225,38).azimuth*Math.PI/180;
 const spread=runtimeSun(g,225,38).elevation;
 return {x:x-Math.cos(a)*86,y:y-Math.sin(a)*61,alpha:alpha*local,age,scale:2.04+spread*.003,cloud,moisture:water,sun};
}
function makeArt(){
 const cv=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(SIZE,HEIGHT):document.createElement('canvas');
 cv.width=SIZE;cv.height=HEIGHT;
 const c=cv.getContext('2d'),im=c.createImageData(SIZE,HEIGHT),data=im.data;
 // Full primary spectrum in physical order; broad outer red, narrow violet.
 // Evaluation on the native pixel grid avoids vector stroke/blur edge artifacts.
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<SIZE;x++){
  const dx=(x+.5-SIZE/2)/178,dy=(y+.5-HEIGHT*.91)/168;
  const rad=Math.hypot(dx,dy),angle=Math.atan2(-dy,dx);
  if(angle<-.12||angle>Math.PI+.12)continue;
  const d=(1-rad)*178,edge=smooth((Math.sin(angle)+.035)/.30);
  const variation=.86+.14*Math.sin(x*.052+y*.13);
  // fine aerosol halo, with the two feet dissolved into the residual haze
  const mist=Math.exp(-(((d-5.7)/12.5)**2))*.16;
  const k=d/1.65;
  const u=Math.max(0,Math.min(6,k)),i=Math.floor(u),j=Math.min(6,i+1),f=u-i;
  const spectrum=smooth((d+.75)/1.35)*smooth((11.3-d)/1.5);
  const strength=(mist+spectrum*.55)*edge*variation;
  if(strength<.006)continue;
  const q=(y*SIZE+x)*4,soft=mist/(strength/Math.max(.001,edge*variation));
  for(let n=0;n<3;n++)data[q+n]=Math.round((palette[i][n]*(1-f)+palette[j][n]*f)*(1-soft*.16)+215*soft*.16);
  data[q+3]=Math.round(clamp(strength)*255);
 }
 c.putImageData(im,0,0);return cv;
}
export function drawWildRainbow(c,g,camera,w,h,viewer){
 const bow=rainbowWeather(g,viewer);
 if(!bow||!(camera.zoom>=.25))return false;
 const width=Math.round(SIZE*bow.scale),height=Math.round(HEIGHT*bow.scale);
 const x=Math.round(bow.x-width/2),y=Math.round(bow.y-height*.54),z=camera.zoom;
 if(x+width<camera.x-w/(z*2)||x>camera.x+w/(z*2)||y+height<camera.y-h/(z*2)||y>camera.y+h/(z*2))return false;
 art??=makeArt();
 // Clip work to the visible source rectangle, not an 850-world-pixel
 // offscreen arc. The baked texture already contains the spectral haze.
 const left=Math.max(x,camera.x-w/(2*z)),right=Math.min(x+width,camera.x+w/(2*z));
 const top=Math.max(y,camera.y-h/(2*z)),bottom=Math.min(y+height,camera.y+h/(2*z));
 if(right<=left||bottom<=top)return false;
 const sx=Math.max(0,Math.floor((left-x)*SIZE/width)),sy=Math.max(0,Math.floor((top-y)*HEIGHT/height));
 const ex=Math.min(SIZE,Math.ceil((right-x)*SIZE/width)),ey=Math.min(HEIGHT,Math.ceil((bottom-y)*HEIGHT/height));
 c.save();c.imageSmoothingEnabled=false;
 c.globalAlpha=.88*bow.alpha*(.91+.09*Math.sin(bow.age*.31));c.globalCompositeOperation='source-over';
 c.drawImage(art,sx,sy,ex-sx,ey-sy,x+sx*width/SIZE,y+sy*height/HEIGHT,(ex-sx)*width/SIZE,(ey-sy)*height/HEIGHT);
 c.restore();return true;
}

// Real local light volumes scatter through moist air along the viewing ray.
// At most two visible bright sources per pane; no full rings or particle spam.
const localFrames=new WeakMap();
function localMask(){
 const cv=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(64,48):document.createElement('canvas');
 cv.width=64;cv.height=48;const c=cv.getContext('2d'),im=c.createImageData(64,48),d=im.data;
 for(let y=0;y<48;y++)for(let x=0;x<64;x++){
  const dx=(x-32)/26,dy=(y-24)/16,a=Math.atan2(dy,dx),dist=Math.hypot(dx,dy),off=(dist-.74)*23;
  // forward-scattering limb, incomplete and rapidly feathered toward its ends
  const wedge=smooth((Math.cos(a)-.05)/.68),fade=smooth((off+1.2)/1.3)*smooth((6.6-off)/1.4)*wedge;
  if(fade<.005)continue;const ix=(y*64+x)*4,j=Math.max(0,Math.min(6,Math.floor(off+1)));
  d[ix]=palette[j][0];d[ix+1]=palette[j][1];d[ix+2]=palette[j][2];d[ix+3]=Math.round(fade*116);
 }
 c.putImageData(im,0,0);return cv;
}
export function projectedMoistLightVolumes(g,camera,w,h,viewer,wet){
 if(!viewer||viewer.room||viewer.houseInterior||viewer.trainRide||viewer.underWildIce||g.trainTest?.design?.activeRoom||wet<.18||g.trainTest?.activeTwilightReality)return [];
 const near=Math.max(w,h)/(2*Math.max(.2,camera.zoom))+60;
 const sources=lightSources(g),candidates=sources.filter(s=>s.radius>=65&&s.intensity>=.68&&Math.hypot(s.x-camera.x,s.y-camera.y)<near);
 if(!candidates.length)return [];
 const field=worldLightField(g,sources,null),shelters=weatherShelters(g,weatherBounds(camera,w,h));
 return candidates.sort((a,b)=>b.intensity-a.intensity).slice(0,3).flatMap(s=>{
  if(shelters.some(r=>contains(r.floor,s.x,s.y)))return [];
  const dx=camera.x-s.x,dy=camera.y-s.y,dist=Math.hypot(dx,dy);
  if(dist>Math.min(240,s.radius*1.3)||dist<12)return [];
  const dirX=dx/dist,dirY=dy/dist,z=(s.height||30);
  const at={x:s.x+dirX*17,y:s.y+dirY*17,z:z+14};
  const visible=pointLightVisibility(field,s,at);if(visible<.25)return [];
  return [{x:at.x,y:at.y-at.z*.45,size:Math.min(96,s.radius*.39),angle:Math.atan2(dirY,dirX),alpha:wet*visible*Math.min(1,s.intensity)*smooth(dist/36)*(1-smooth((dist-100)/170))}];
 }).slice(0,2);
}
export function drawMoistLightScatter(c,g,camera,w,h,viewer,wet){
 if(wet<.18)return 0;
 // Visibility and weather shelters update at a bounded 8Hz and only if
 // the camera is within the active humid scene; the sprite is a single cache.
 let m=localFrames.get(c);const clock=Math.floor((g.time||0)*8),cx=Math.floor(camera.x/12),cy=Math.floor(camera.y/12);
 if(!m||m.game!==g||m.clock!==clock||m.cx!==cx||m.cy!==cy){m={game:g,clock,cx,cy,list:projectedMoistLightVolumes(g,camera,w,h,viewer,wet)};localFrames.set(c,m);}
 if(!m.list.length)return 0;localArt??=localMask();c.save();c.imageSmoothingEnabled=false;c.globalCompositeOperation='screen';
 for(const v of m.list){c.save();c.translate(Math.round(v.x),Math.round(v.y));c.rotate(v.angle);c.globalAlpha=v.alpha*.72*(.89+.11*Math.sin((g.time||0)*2.2+v.x));c.drawImage(localArt,-v.size/2,-v.size*.37,v.size,v.size*.75);c.restore();}
 c.restore();return m.list.length;
}
// A lens ghost is the image of a six-bladed aperture.  The hexagonal
// signed distance (max of its three mirrored support planes) gives a
// constant-width optical edge even at the corners.  Chromatic aberration
// radially separates wavelengths: red outside, violet inside.  Bake each
// modest native raster once; four small sprite draws replace the former
// flat polygon ghosts, with no extra screen pass or frame allocations.
const prismGhosts=Object.freeze([
 {axis:.38,radius:.025,angle:.20,alpha:.90,size:26,phase:.13},
 {axis:.84,radius:.043,angle:.24,alpha:.72,size:42,phase:.41},
 {axis:1.34,radius:.065,angle:.17,alpha:.60,size:58,phase:.67},
 {axis:1.66,radius:.108,angle:.29,alpha:.42,size:90,phase:.92},
]);
const prismSpectrum=[[255,68,68],[255,155,61],[255,229,80],[78,225,121],[52,201,255],[88,113,255],[215,72,246]];
let prismArt;
function makePrismGhost(spec){
 const n=spec.size,cv=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(n,n):document.createElement('canvas');
 cv.width=cv.height=n;const c=cv.getContext('2d'),im=c.createImageData(n,n),d=im.data;
 const ca=Math.cos(spec.angle),sa=Math.sin(spec.angle),radius=n*.445,inradius=radius*Math.sqrt(3)/2;
 // A narrow, slightly enlarged red channel at the outer edge and a
 // contracted violet channel at the inner edge.  Rim width is measured in
 // native pixels, not arbitrary screen-space gradient percentages.
 const dispersion=Math.max(1.1,Math.min(2.15,radius*.068)),band=dispersion*2.5;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const ax=x+.5-n/2,ay=y+.5-n/2,rx=ax*ca+ay*sa,ry=-ax*sa+ay*ca;
  const sd=Math.max(Math.abs(rx),Math.abs(rx*.5+ry*.866025404),Math.abs(rx*.5-ry*.866025404))-inradius;
  const u=clamp((dispersion-.4-sd)/(band-.8)),i=Math.min(6,Math.floor(u*6)),j=Math.min(6,i+1),f=u*6-i;
  const edge=smooth((sd+band-dispersion+.7)/1.1)*(1-smooth((sd-dispersion+.55)/1.25));
  const inward=smooth((-sd-.2)/Math.max(2,radius*.32)),fill=inward*.055;
  const phase=Math.atan2(ay,ax),asym=.66+.34*(.5+.5*Math.cos(phase-spec.phase*Math.PI*2));
  const haze=Math.exp(-(((sd-dispersion*.45)/(dispersion+1.3))**2))*.055;
  const alpha=edge*.62*asym+fill+haze;
  if(alpha<.004)continue;
  const k=(y*n+x)*4,chromatic=edge/(edge+fill+haze+.001);
  for(let ch=0;ch<3;ch++)d[k+ch]=Math.round((prismSpectrum[i][ch]*(1-f)+prismSpectrum[j][ch]*f)*chromatic+[235,220,209][ch]*(1-chromatic));
  d[k+3]=Math.round(clamp(alpha)*255);
 }
 c.putImageData(im,0,0);return cv;
}
function drawPrismGhosts(c,sx,sy,dx,dy,span,gain){
 prismArt??=prismGhosts.map(makePrismGhost);
 c.imageSmoothingEnabled=false;
 for(let i=0;i<prismGhosts.length;i++){
  const s=prismGhosts[i],r=span*s.radius,extent=2*r/.89;
  if(r<1.5)continue;
  c.globalAlpha=gain*s.alpha;
  c.drawImage(prismArt[i],Math.round(sx+dx*s.axis-extent/2),Math.round(sy+dy*s.axis-extent/2),Math.max(1,Math.round(extent)),Math.max(1,Math.round(extent)));
 }
}
const prismShelterViews=new WeakMap();
function prismVisibility(c,g,viewer,bow,camera,w,h){
 if(camera.zoom<.25||!bow)return false;
 const width=Math.round(SIZE*bow.scale),height=Math.round(HEIGHT*bow.scale),x=Math.round(bow.x-width/2),y=Math.round(bow.y-height*.54),z=camera.zoom;
 if(x+width<camera.x-w/(z*2)||x>camera.x+w/(z*2)||y+height<camera.y-h/(z*2)||y>camera.y+h/(z*2))return false;
 // A viewport can intersect the broad transparent sprite rectangle yet
 // contain no arc. Bound the actual elliptical spectral band, including
 // feathered feet; no ghost suddenly appears in a clear interior pan.
 const l=Math.max(0,(camera.x-w/(2*z)-x)*SIZE/width),r=Math.min(SIZE,(camera.x+w/(2*z)-x)*SIZE/width);
 const t=Math.max(0,(camera.y-h/(2*z)-y)*HEIGHT/height),b=Math.min(HEIGHT*.91+22,(camera.y+h/(2*z)-y)*HEIGHT/height);
 if(r<=l||b<=t)return false;
 const cx=SIZE/2,cy=HEIGHT*.91;
 const nx=Math.max(l-cx,cx-r,0)/178,ny=Math.max(t-cy,cy-b,0)/168;
 const fx=Math.max(Math.abs(l-cx),Math.abs(r-cx))/178,fy=Math.max(Math.abs(t-cy),Math.abs(b-cy))/168;
 const visibility=smooth((1.075-Math.hypot(nx,ny))/.12)*smooth((Math.hypot(fx,fy)-.875)/.12);
 if(visibility<.001)return false;
 // The real roof floor is also dry if an actor's room flag has not yet
 // been set by a doorway transition. Reuse the existing shelter geometry.
 const tick=Math.floor((g.time||0)*2),key=g.trainTest?.design;let view=prismShelterViews.get(c);
 if(!view||view.game!==g||view.key!==key||view.tick!==tick||Math.abs(view.x-camera.x)>48||Math.abs(view.y-camera.y)>48||view.zoom!==z||view.w!==w||view.h!==h){
  const b=weatherBounds(camera,w,h);b.left-=60;b.right+=60;b.top-=60;b.bottom+=60;
  view={game:g,key,tick,x:camera.x,y:camera.y,zoom:z,w,h,roofs:weatherShelters(g,b)};prismShelterViews.set(c,view);
 }
 return view.roofs.some(s=>contains(s.floor,viewer.x,viewer.y))?0:visibility;
}

// View-space optical bloom on the sun-to-lens axis, separate from the
// world-anchored bow. The existing depth pass remains crisp beneath it.
export function drawRainbowOptics(c,g,camera,w,h,viewer){
 const bow=rainbowWeather(g,viewer);if(!bow)return false;
 const sun=runtimeSun(g,225,38),a=sun.azimuth*Math.PI/180,clear=1-smooth((bow.cloud-.20)/.68);
 const gain=bow.alpha*clear*smooth((bow.age+22)/20)*.88;
 if(gain<.025)return false;
 const cx=w/2,cy=h/2,span=Math.min(w,h),sx=cx+Math.cos(a)*w*.52,sy=cy+Math.sin(a)*h*.42-h*(.19+sun.elevation/140);
 const dx=cx-sx,dy=cy-sy;
 c.save();c.globalCompositeOperation='screen';c.globalAlpha=gain;
 const halo=c.createRadialGradient(sx,sy,0,sx,sy,span*.78);
 halo.addColorStop(0,'#ffecd464');halo.addColorStop(.16,'#ffddac36');halo.addColorStop(.48,'#ffcda213');halo.addColorStop(1,'#ffbe8800');
 c.fillStyle=halo;c.fillRect(0,0,w,h);
 // Short anamorphic streak and subdued chromatic ghosts. No persistent HUD
 // wash, no automatic flare without a true clearing window.
 const streak=c.createLinearGradient(sx-span*.52,sy,sx+span*.52,sy);streak.addColorStop(0,'#fff2bf00');streak.addColorStop(.5,'#fff2bf52');streak.addColorStop(1,'#fff2bf00');
 c.fillStyle=streak;c.fillRect(sx-span*.52,sy-1,span*1.04,2);
 const visibility=prismVisibility(c,g,viewer,bow,camera,w,h);if(visibility)drawPrismGhosts(c,sx,sy,dx,dy,span,gain*visibility);
 c.restore();return true;
}
