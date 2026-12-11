import { nearestDesktopPoint } from './wildbound-desktop-traversal.mjs';

export const DESKTOP_WINDOW_STEP = 14;
const layouts = new WeakMap();

export function desktopRectContains(rect, x, y, padding = 0) {
  return !!rect && x >= rect.x-padding && x < rect.x+rect.width+padding &&
    y >= rect.y-padding && y < rect.y+rect.height+padding;
}

function overlaps(a, b) {
  return Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x) >= 8 &&
    Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y) >= 8;
}

export function desktopWindowPlatforms(geometry) {
  if (layouts.has(geometry)) return layouts.get(geometry);
  const ordered = [];
  for (const rect of [...(geometry.windows || [])].reverse()) {
    if (!rect.id || !(rect.width > 0 && rect.height > 0)) continue;
    const below = ordered.reduce((height, other) => overlaps(rect,other) ? Math.max(height,other.heightZ) : height,0);
    ordered.push({...rect,heightZ:Math.min(3*DESKTOP_WINDOW_STEP,below+DESKTOP_WINDOW_STEP)});
  }
  const platforms = ordered.reverse();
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
    const edge=contact.side==='left'?window.x+window.width:window.x;
    return Math.abs(edge-contact.x)<=30&&contact.y>=window.y-30&&contact.y<=window.y+window.height+12;
  }
  const edge=contact.side==='top'?window.y+window.height:window.y;
  return Math.abs(edge-contact.y)<=30&&contact.x>=window.x-12&&contact.x<=window.x+window.width+12;
}
