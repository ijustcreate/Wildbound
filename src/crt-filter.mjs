// Display-only preference. Legacy on/off values preserve the original look.
const KEY='wildbound-crt-filter',PROFILE_KEY='wildbound-crt-profile';
export const CRT_PROFILES=Object.freeze(['off','original','aperture','shadow-mask','composite']);
let boundOverlay=null;
const boundSurfaces=new Set();
let applyRegisteredSurface=null;
// Lobby and the landing artwork use separate canvases/DOM from #play.
// Register once when the surface is constructed; the same preference controls
// every world display, never the independent arcade cabinet phosphor effects.
export function registerCrtSurface(surface){
  if(!surface||boundSurfaces.has(surface))return;
  boundSurfaces.add(surface);applyRegisteredSurface?.(surface);
}
// Composite samples only a shared view. The optical mask remains intact in
// split play, where sampling a neighboring camera is never allowed.
export function syncCrtSplitState(renderer){
  if(boundOverlay?.dataset.crtProfile!=='composite')return;
  const split=!!renderer?.splitViews?.length||!!renderer?.fadingSeams;
  if(boundOverlay.dataset.crtSplit!==String(split))boundOverlay.dataset.crtSplit=String(split);
}
const activeProfile=v=>CRT_PROFILES.includes(v)&&v!=='off'?v:'original';
export function crtPhosphorGeometry(width,height,dpr=1){
  dpr=Math.max(1,Math.min(4,Number(dpr)||1));
  const w=Math.max(1,width*dpr),h=Math.max(1,height*dpr);
  // An RGB triplet is always an integral number of physical pixels. A
  // higher-resolution display gets larger groups, not invisible subpixels.
  const triplet=Math.max(3,Math.min(12,Math.round(w/960)*3));
  const scan=Math.max(2,Math.min(8,Math.round(h/300)));
  return {subpixel:triplet/3/dpr,triplet:triplet/dpr,scan:scan/dpr,
    dotRow:Math.max(3,Math.round(triplet*0.85))/dpr,blur:Math.max(.35,.72/dpr)};
}
export function bindCrtFilter(toggle,overlay,storage){
  if(!toggle||!overlay)return;
  boundOverlay=overlay;boundSurfaces.add(overlay);
  try{storage??=globalThis.localStorage;}catch{}
  const select=toggle.tagName==='SELECT';
  let profile='off';
  try{if(storage?.getItem(KEY)==='on')profile=activeProfile(storage?.getItem(PROFILE_KEY));}catch{}
  const updateGeometry=(surface)=>{
    if(profile==='off'||profile==='original')return;
    const rect=surface.getBoundingClientRect(),g=crtPhosphorGeometry(rect.width||globalThis.innerWidth||720,rect.height||globalThis.innerHeight||480,globalThis.devicePixelRatio);
    for(const [key,value] of Object.entries(g))surface.style.setProperty('--crt-'+key,value+'px');
  };
  let observer=null;
  const applySurface=surface=>{
    surface.hidden=profile==='off';surface.dataset.crtProfile=profile;
    if(profile!=='off'&&profile!=='original'){updateGeometry(surface);observer?.observe(surface);}
  };
  applyRegisteredSurface=applySurface;
  const apply=(next,persist=false)=>{
    profile=CRT_PROFILES.includes(next)?next:'off';
    if(select)toggle.value=profile;else toggle.checked=profile!=='off';
    if(observer){observer.disconnect();observer=null;}
    if(profile!=='off'&&profile!=='original'&&typeof ResizeObserver==='function'){
      observer=new ResizeObserver(entries=>{for(const entry of entries)updateGeometry(entry.target);});
    }
    for(const surface of boundSurfaces)applySurface(surface);
    if(persist)try{storage?.setItem(KEY,profile==='off'?'off':'on');if(profile!=='off')storage?.setItem(PROFILE_KEY,profile);}catch{}
  };
  apply(profile);
  toggle.onchange=()=>apply(select?toggle.value:toggle.checked?'original':'off',true);
}
