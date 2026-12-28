import { nearestDesktopPoint } from './wildbound-desktop-traversal.mjs';

export const DESKTOP_WINDOW_STEP = 14;
// Entry reduces the projected surface sprite to desktop perspective, not
// to the former tiny half-height explorer. Ordinary desktop jumps retain
// that landed size, changing elevation only.
export const DESKTOP_EXPLORER_MIN_SCALE=.72;
export const DESKTOP_ENTRY_FALL_SECONDS=.54;
export function desktopExplorerScale(state) {
  const t=Math.max(0,Math.min(1,(state.fallTime??DESKTOP_ENTRY_FALL_SECONDS)/DESKTOP_ENTRY_FALL_SECONDS));
  const eased=t*t*(3-2*t);
  return 1-(1-DESKTOP_EXPLORER_MIN_SCALE)*eased;
}
export function advanceDesktopEntryFall(state,dt,distance=26){
  if(state.fallTime==null)return 0;
  const previous=state.fallTime;
  const elapsed=previous+Math.max(0,dt);
  state.fallTime=Math.min(DESKTOP_ENTRY_FALL_SECONDS,elapsed);
  if(elapsed>=DESKTOP_ENTRY_FALL_SECONDS)state.entryLandingAge=(state.entryLandingAge||0)+Math.max(0,elapsed-DESKTOP_ENTRY_FALL_SECONDS);
  return distance*(state.fallTime**2-previous**2)/DESKTOP_ENTRY_FALL_SECONDS**2;
}
// Animator draws its own lift; cancel that translation inside the reusable
// local stamp, then the overlay applies exactly one desktop-coordinate lift.
export const desktopStampVisualY=(anchorY,jumpHeight=0)=>anchorY+Math.max(0,jumpHeight||0);

const layouts = new WeakMap();

export function desktopRectContains(rect, x, y, padding = 0) {
  return !!rect && x >= rect.x-padding && x < rect.x+rect.width+padding &&
    y >= rect.y-padding && y < rect.y+rect.height+padding;
}

// Front-to-back order decides which window carries the rider. All windows
// share a single ledge height, even over a maximized background window.
export function desktopWindowPlatforms(geometry) {
  if (layouts.has(geometry)) return layouts.get(geometry);
  const platforms = (geometry.windows || [])
    .filter(rect => rect.id && rect.width > 0 && rect.height > 0)
    .map(rect => ({...rect, heightZ: DESKTOP_WINDOW_STEP}));
  layouts.set(geometry, platforms);
  return platforms;
}

export function desktopPlatformAt(platforms, x, y, maxHeight = Infinity) {
  return platforms.find(window => window.heightZ <= maxHeight && desktopRectContains(window,x,y));
}

export function followDesktopPlatform(state, geometry, platforms) {
  if (!state.platformId) return;
  const support = platforms.find(window => window.id === state.platformId);
  if (support) {
    const point = nearestDesktopPoint(geometry.displays,state.x + support.x - (state.platformX??support.x),
      state.y + support.y - (state.platformY??support.y));
    if (point) Object.assign(state,point);
    if (desktopRectContains(support,state.x,state.y)) {
      standOnDesktopPlatform(state,support);
      return;
    }
  }
  stepOffDesktopPlatform(state);
}

export function standOnDesktopPlatform(state, platform) {
  Object.assign(state, {platformId:platform.id,platformX:platform.x,platformY:platform.y,
    groundHeight:platform.heightZ,jumpHeight:0,jumpVelocity:0});
}

export function stepOffDesktopPlatform(state) {
  if (state.groundHeight > 0) {
    Object.assign(state,{jumpHeight:state.groundHeight,groundHeight:0,jumpVelocity:0,jumpAge:.1,jumpMoveInitialized:false});
  }
  state.launchPlatformId=state.platformId||state.launchPlatformId;
  state.platformId = null;
}

export function desktopWindowBlocks(platforms, origin, x, y, height, radius = 0) {
  return platforms.some(rect => rect.heightZ > height+.2 && desktopRectContains(rect,x,y,radius) &&
    !desktopRectContains(rect,origin.x,origin.y,radius));
}

export function desktopFrameBoundary(frame, a, b) {
  if (!frame || desktopRectContains(frame,a.x,a.y) || !desktopRectContains(frame,b.x,b.y)) return null;
  const dx=b.x-a.x,dy=b.y-a.y;
  const edges=[['left',frame.x,a.x,dx],['right',frame.x+frame.width,a.x,dx],
    ['top',frame.y,a.y,dy],['bottom',frame.y+frame.height,a.y,dy]];
  let contact=null;
  for (const [side,edge,start,delta] of edges) {
    const t=(edge-start)/delta;
    if (!(t>=0&&t<=1)||contact&&t>contact.t) continue;
    const x=a.x+dx*t,y=a.y+dy*t;
    if (x<frame.x-.01||x>frame.x+frame.width+.01||y<frame.y-.01||y>frame.y+frame.height+.01) continue;
    contact={x,y,side,t};
  }
  if (!contact) return null;
  const {x,y,side}=contact;
  return {x,y,side};
}

export function desktopPlatformNearEdge(window, frame, contact) {
  if (!window||!frame||!contact) return false;
  if (contact.side==='left' || contact.side==='right') {
    return contact.x>=window.x-30&&contact.x<=window.x+window.width+30&&contact.y>=window.y-30&&contact.y<=window.y+window.height+12;
  }
  return contact.y>=window.y-30&&contact.y<=window.y+window.height+30&&contact.x>=window.x-12&&contact.x<=window.x+window.width+12;
}
