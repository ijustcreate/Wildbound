// Sunlight in the wardrobe attic. Native stained-glass textures are decoded
// once. Two small affinely projected panes slide along the ground as the sun
// changes direction, then the receiving planes fold the same light up the
// cupboard and rear wall. The wood art remains untouched.
const load = file => {
  if (typeof Image === 'undefined') return null;
  const image = new Image();
  image.src = new URL('../assets/wardrobe-room/' + file, import.meta.url).href;
  return image;
};
const images = ['a', 'b'].map(key => Object.freeze({
  wall: load('church-wall-' + key + '.png'),
  floor: load('church-floor-' + key + '.png'),
  door: load('church-door-' + key + '.png'),
}));
const ready = image => !!(image?.complete && image.naturalWidth > 0);

// [minute, strength, pane A, pane B, vertical fold]. A transform contains
// origin, glass-width axis, glass-height axis. Before the magic interval,
// the glass-width axis runs along the west wall; glass height projects into
// the room, giving the elongated, foreshortened shape of a real side-lit
// window. As the afternoon sun turns, both axes rotate continuously toward
// a shared upright painting. 13:00–15:00 is the natural magic interval.
const keys = [
  [660, 0,   [79,76,0,28,-47,-10],    [79,136,0,28,-47,-10], 1],
  [675, .58, [105,85,4,29,-73,-19],   [105,145,4,29,-73,-19], 1],
  [720, 1,   [134,93,5,27,-102,-27],  [134,153,5,27,-102,-27], 1],
  [750, 1,   [145,69,17,24,-104,-3],   [151,105,14,24,-104,21], .94],
  [765, 1,   [150,48,24,13,-60,36],   [151,69,26,11,-70,58], .7],
  [780, 1,   [113,41,30,0,0,42],      [143,41,30,0,0,42], 0],
  [840, 1,   [114,40,30,0,0,42],      [144,40,30,0,0,42], 0],
  [895, 1,   [116,39,30,0,0,42],      [146,39,30,0,0,42], 0],
  [900, .78, [120,38,30,-1,0,42],     [150,38,30,-1,0,42], .18],
  [902, .45, [144,14,28,4,-7,42],     [179,10,28,4,-7,42], .65],
  [905, 0,   [151,24,30,-4,0,42],     [181,24,30,-4,0,42], 1],
];
const peak = keys.find(k => k[0] === 840);
const absent = Object.freeze({opacity:0, panes: [], fold:0});
const lerp = (a,b,t) => a + (b-a)*t;
const stateOf = g => g?.trainTest?.wardrobeRoom;
const forced = g => {
  const until = Number(stateOf(g)?.forcePortalUntil);
  return Number.isFinite(until) && until > (Number(g?.trainTest?.time) || 0);
};
export function wardrobeSunlightReady(){
  return images.every(part => ready(part.wall) && ready(part.floor) && ready(part.door));
}
export function wardrobeSunlightRoomMinutes(g){
  const minute = Number(stateOf(g)?.roomMinutes);
  return Number.isFinite(minute) ? (minute % 1440 + 1440) % 1440 : NaN;
}
export function wardrobeSunlightPose(g, {force = true} = {}){
  if(!stateOf(g)) return absent;
  if(force && forced(g)) return {opacity:1, panes:[peak[2],peak[3]], forced:true, fold:0, minute:840};
  const minute = wardrobeSunlightRoomMinutes(g);
  if(!Number.isFinite(minute) || minute<=keys[0][0] || minute>=keys.at(-1)[0]) return absent;
  for (let i=0; i<keys.length-1; i++){
    const a=keys[i],b=keys[i+1];
    if(minute<a[0]||minute>b[0])continue;
    const t=(minute-a[0])/(b[0]-a[0]);
    return {
      opacity:lerp(a[1],b[1],t),
      panes:[2,3].map(n=>a[n].map((v,j)=>lerp(v,b[n][j],t))),
      fold:lerp(a[4],b[4],t),forced:false,minute,
    };
  }
  return absent;
}

// This 2.5D room has an authored screen-space ground and flat-facing walls.
// Fold any source quad onto a vertical receiving plane by changing its y
// scale and optionally x shear around the plane's contact edge. At the edge
// the geometry is identical, so no second, disconnected patch appears.
// (At 14:00 the cupboard is the magic alignment and the fold is zero.)
export function wardrobeSunlightFoldPane(transform,contactY,depth=1,shear=0){
  if(!transform)return null;
  const [x,y,ux,uy,vx,vy]=transform;
  return [
    x+(y-contactY)*shear, contactY+(y-contactY)*depth,
    ux+uy*shear,uy*depth,vx+vy*shear,vy*depth,
  ];
}
const rects = (c,boxes)=>{
  c.beginPath();
  for(const [x,y,w,h] of boxes)c.rect(x,y,w,h);
  c.clip();
};
// Disjoint receiver masks preserve wood trim, cabinet footprint and room
// border. The native room's rear wall is a visible upright 31px-high plane.
const FLOOR_RECEIVER = [
  [32,49,72,45],
  [184,49,72,45],
  [32,94,224,111],
];
const WALL_RECEIVER = [
  [31,23,226,26],
  [256,49,7,155],
];
// The painting is only incident light on the two closed leaves. Leave the
// timber center seam and brass handles unpainted. Trim receives a faint
// partial cast during the transition, not a permanent painted pattern.
const DOOR_RECEIVER = [
  [114,40,29,19],[114,66,29,16],[114,59,23,7],[142,59,1,7],
  [147,40,27,19],[147,66,27,16],[147,59,3,7],[155,59,19,7],
];
const TRIM_RECEIVER = [
  [106,36,8,52],[174,36,8,52],[114,34,60,6],[114,82,60,6],
];
const position = (c,origin,scale)=>{
  c.translate(origin.x,origin.y);
  c.scale(scale,scale);
  c.imageSmoothingEnabled = false;
};
function drawPane(c,image,transform){
  if(!ready(image)||!transform)return false;
  const [x,y,ux,uy,vx,vy] = transform;
  c.save();
  c.transform(ux/image.naturalWidth,uy/image.naturalWidth,
              vx/image.naturalHeight,vy/image.naturalHeight,x,y);
  c.drawImage(image,0,0);
  c.restore();
  return true;
}
function drawPass(c,pose,part,receiver,transforms,{pigment,shine,scale=1}){
  if(pose.opacity<=0||scale<=0)return false;
  c.save();
  rects(c,receiver);
  let painted=false;
  // Straight tint gives the pane its recognizable jewel colors. A separate
  // screen pass raises luminance without erasing the oak seams. Both passes
  // use the original transparent lead gaps; no black projected outlines.
  const inheritedAlpha=c.globalAlpha;
  if(pigment>0){
    c.globalCompositeOperation='source-over';
    c.globalAlpha=inheritedAlpha*pose.opacity*scale*pigment;
    for(let i=0;i<images.length;i++)painted=drawPane(c,images[i][part],transforms[i])||painted;
  }
  if(shine>0){
    c.globalCompositeOperation='screen';
    c.globalAlpha=inheritedAlpha*pose.opacity*scale*shine;
    for(let i=0;i<images.length;i++)painted=drawPane(c,images[i][part],transforms[i])||painted;
  }
  c.restore();
  return painted;
}
// Screen-blended jewel transmission: broad beams begin at the physical glass,
// and their narrow colored channels follow the same projection to its far edge.
// Two small quads per color, no per-pixel passes, blur filters or shadow buffers.
const shaftColors=['#d991c1','#f2ba57','#53bcab','#789edb'];
function drawShafts(c,pose){
  if(pose.opacity<=0)return;
  c.save();
  rects(c,FLOOR_RECEIVER);
  c.globalCompositeOperation='screen';
  const alpha=c.globalAlpha*pose.opacity;
  for(let i=0;i<pose.panes.length;i++){
    const [x,y,ux,uy]=pose.panes[i];
    const wy=66+i*60;
    const align=1-pose.fold;
    // When the cast climbs the carved wardrobe, its floor volume terminates
    // at the contact plane. The face itself is projected in the foreground.
    const ax=lerp(x,119+i*30,align), ay=lerp(y,91,align);
    const bx=lerp(x+ux,142+i*30,align), by=lerp(y+uy,95,align);
    const quad=(a,b)=>{
      c.beginPath();
      c.moveTo(31,wy+28*a);
      c.lineTo(lerp(ax,bx,a),lerp(ay,by,a));
      c.lineTo(lerp(ax,bx,b),lerp(ay,by,b));
      c.lineTo(31,wy+28*b);c.closePath();c.fill();
    };
    c.globalAlpha=alpha*lerp(.022,.13,pose.fold);
    c.fillStyle='#ffd798';quad(0,1);
    // Lead divisions appear as a little less light, rather than dark painted
    // outlines. The wood seams and grain remain legible through every ray.
    c.globalAlpha=alpha*lerp(.028,.145,pose.fold);
    for(let j=0;j<4;j++){
      c.fillStyle=shaftColors[(j+i)%shaftColors.length];
      quad(j/4+.014,(j+1)/4-.014);
    }
  }
  c.restore();
}
function drawWallsAt(c,pose){
  // Same pane is bent up the rear upright wall from y=49. It is drawn
  // before props and cupboard, so nearer objects naturally occlude it.
  const transforms=pose.panes.map(pane=>wardrobeSunlightFoldPane(pane,49,.68,.08));
  return drawPass(c,pose,'floor',WALL_RECEIVER,transforms,{pigment:.06,shine:.55,scale:.82});
}
// Windows themselves exist regardless of where the sunlight lands.
export function drawWardrobeWallWindows(c,g,origin,scale=2){
  c.save();
  position(c,origin,scale);
  let count=0;
  for(let i=0;i<images.length;i++){
    const image=images[i].wall;
    if(ready(image)){c.drawImage(image,21,63+i*60);count++;}
  }
  c.restore();
  return count;
}
export function drawWardrobeSunlightWalls(c,g,origin,scale=2){
  const pose=wardrobeSunlightPose(g,{force:false});
  if(pose.opacity<=0)return false;
  c.save();position(c,origin,scale);
  const painted=drawWallsAt(c,pose);c.restore();
  return painted;
}
export function drawWardrobeSunlightFloor(c,g,origin,scale=2){
  // The existing room ground pass invokes this once before the cupboard and
  // actors. Both horizontal and wall receivers belong to that pass.
  // Force Portal at night never creates artificial sun shafts.
  const pose=wardrobeSunlightPose(g,{force:false});
  if(pose.opacity<=0)return false;
  c.save();position(c,origin,scale);
  drawShafts(c,pose);
  const walls=drawWallsAt(c,pose);
  const floor=drawPass(c,pose,'floor',FLOOR_RECEIVER,pose.panes,{pigment:.17,shine:.55});
  c.restore();
  return floor||walls;
}
export function drawWardrobeSunlightDoor(c,g,origin,scale=2){
  if(!stateOf(g)||stateOf(g).doorsOpen)return false;
  const pose=wardrobeSunlightPose(g,{force:true});
  if(pose.opacity<=0)return false;
  c.save();position(c,origin,scale);
  const front=pose.panes.map(pane=>wardrobeSunlightFoldPane(pane,94,1-.18*pose.fold,.09*pose.fold));
  // Light climbs the wooden upper/side trim before it lands squarely in
  // the carved face. This is intentionally weaker than the glass painting.
  const trim=drawPass(c,pose,'floor',TRIM_RECEIVER,front,{pigment:.05,shine:.64,scale:pose.fold*.7});
  const door=drawPass(c,pose,'door',DOOR_RECEIVER,front,{pigment:.92*(1-pose.fold),shine:.65-.49*(1-pose.fold)});
  c.restore();
  return trim||door;
}
// The native game uses two passes for occlusion; this is a convenient
// standalone preview helper with identical draw order.
export function drawWardrobeSunlight(c,g,origin,scale=2){
  const floor=drawWardrobeSunlightFloor(c,g,origin,scale);
  const door=drawWardrobeSunlightDoor(c,g,origin,scale);
  return floor||door;
}
