// Display-only preference. Legacy on/off values preserve the original look.
const KEY='wildbound-crt-filter',PROFILE_KEY='wildbound-crt-profile';
export const CRT_PROFILES=Object.freeze(['off','original','aperture','shadow-mask','composite']);
let boundOverlay=null;
let syncFallbackSplit=null;
// Old world-only masks are kept as inert markup for callers from the
// lobby/landing constructors. One final screen mask now covers every view.
export function registerCrtSurface(surface){
  if(!surface)return;
  surface.hidden=true;surface.dataset.crtProfile='off';
}
// Composite samples only a shared view. The optical mask remains intact in
// split play, where sampling a neighboring camera is never allowed.
export function syncCrtSplitState(renderer){
  if(boundOverlay?.dataset.crtProfile!=='composite')return;
  const split=!!renderer?.splitViews?.length||!!renderer?.fadingSeams;
  if(boundOverlay.dataset.crtSplit!==String(split)){boundOverlay.dataset.crtSplit=String(split);syncFallbackSplit?.(String(split));}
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
  if(!overlay)return;
  boundOverlay=overlay;
  // The bootstrap and application may even be separately bundled. Reuse
  // the one DOM-owned binding; attach the Settings control when it exists.
  if(overlay.__wildboundCrtBinding){const b=overlay.__wildboundCrtBinding;syncFallbackSplit=b.syncSplit;b.attachControl(toggle);return;}
  const doc=overlay.ownerDocument??globalThis.document;
  const root=doc?.body;
  if(root&&overlay.parentNode!==root)root.append(overlay);
  // No focusable contents, no interaction, no layout participation. A manual
  // popover can sit above real native modal dialogs and tooltip popovers,
  // unlike a z-index-only overlay inside #play.
  overlay.dataset.crtFinal='true';
  overlay.setAttribute?.('aria-hidden','true');overlay.inert=true;
  let topLayer=!!root&&typeof overlay.showPopover==='function'&&typeof overlay.hidePopover==='function';
  try{storage??=globalThis.localStorage;}catch{}
  let control=null,select=false;
  let profile='off';
  try{if(storage?.getItem(KEY)==='on')profile=activeProfile(storage?.getItem(PROFILE_KEY));}catch{}
  const fallbackMasks=new Map();
  let observer=null,openObserver=null,scheduled=false,listening=false;
  const updateGeometry=(surface)=>{
    if(profile==='off'||profile==='original')return;
    const rect=overlay.getBoundingClientRect(),g=crtPhosphorGeometry(rect.width||globalThis.innerWidth||720,rect.height||globalThis.innerHeight||480,globalThis.devicePixelRatio);
    for(const [key,value] of Object.entries(g))surface.style.setProperty('--crt-'+key,value+'px');
  };
  const isOpen=()=>{try{return overlay.matches(':popover-open');}catch{return false;}};
  const hideTop=()=>{if(isOpen())try{overlay.hidePopover();}catch{}};
  const clearFallback=()=>{for(const mask of fallbackMasks.values())mask.remove();fallbackMasks.clear();};
  const isModal=d=>{try{return d.matches(':modal');}catch{return d.open&&!d.dataset.arcadeManaged;}};
  function applyFallback(){
    if(!doc||topLayer||profile==='off'){clearFallback();return;}
    // Older webviews without the Popover API still cover ordinary root DOM
    // plus the actual modal panel. The fallback is a small child mask, not
    // a second viewport-wide filter.
    const modal=new Set([...doc.querySelectorAll('dialog[open]')].filter(isModal));
    for(const [d,m] of fallbackMasks)if(!modal.has(d)){m.remove();fallbackMasks.delete(d);}
    for(const d of modal){
      let m=fallbackMasks.get(d);
      if(!m){m=doc.createElement('div');m.className='crt-modal-fallback';m.setAttribute('aria-hidden','true');m.inert=true;d.append(m);fallbackMasks.set(d,m);}
      m.dataset.crtProfile=profile;m.dataset.crtSplit=overlay.dataset.crtSplit||'false';m.dataset.crtArcade=overlay.dataset.crtArcade;updateGeometry(m);
    }
  }
  function refreshTop(){
    if(profile==='off'||!root)return;
    const parent=doc.fullscreenElement&&doc.fullscreenElement!==doc.documentElement?doc.fullscreenElement:root;
    if(!parent.contains(overlay)||overlay.parentNode!==parent){hideTop();parent.append(overlay);}
    if(topLayer){
      // Newly shown native dialogs/popovers are appended to the top layer.
      // Re-raise this decorative layer exactly once per open event, never
      // each game frame. Toggling a nonfocusable manual popover does not
      // open/close other popovers or alter pointer hit tests.
      try{hideTop();overlay.setAttribute('popover','manual');overlay.showPopover();if(!isOpen())throw Error('CRT top layer unavailable');}
      catch{topLayer=false;hideTop();overlay.removeAttribute('popover');}
    }
    const cabinet=[...doc.querySelectorAll('dialog[open] :is(.cab-crt,.cab-party-viewport)')].some(e=>!e.hidden&&e.getClientRects().length&&(!e.checkVisibility||e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})));
    overlay.dataset.crtArcade=String(cabinet);
    applyFallback();updateGeometry(overlay);
  }
  function scheduleTop(){
    if(profile==='off'||scheduled)return;
    scheduled=true;queueMicrotask(()=>{scheduled=false;if(profile!=='off')refreshTop();});
  }
  const onToggle=e=>{if(e.target===overlay){if(profile!=='off'&&topLayer&&e.newState==='closed'&&!isOpen())scheduleTop();return;}if(e.newState==='open'&&(e.target?.hasAttribute?.('popover')||e.target?.tagName==='DIALOG'))scheduleTop();};
  const onFull=()=>scheduleTop();
  function setListening(on){
    if(!doc||on===listening)return;listening=on;
    if(on){
      // Attribute-only observation: no child-list or per-frame DOM scan.
      // A native dialog sets open after it is connected, also for generated
      // chess/pet/tool dialogs not present in the initial HTML.
      if(typeof MutationObserver==='function'){openObserver=new MutationObserver(records=>{if(records.some(r=>r.target?.tagName==='DIALOG'))scheduleTop();});openObserver.observe(root,{subtree:true,attributes:true,attributeFilter:['open']});}
      doc.addEventListener('toggle',onToggle,true);doc.addEventListener('fullscreenchange',onFull);
    }else{
      openObserver?.disconnect();openObserver=null;doc.removeEventListener('toggle',onToggle,true);doc.removeEventListener('fullscreenchange',onFull);
    }
  }
  syncFallbackSplit=split=>{for(const mask of fallbackMasks.values())mask.dataset.crtSplit=split;};
  const apply=(next,persist=false)=>{
    profile=CRT_PROFILES.includes(next)?next:'off';
    if(control){if(select)control.value=profile;else control.checked=profile!=='off';}
    observer?.disconnect();observer=null;
    overlay.dataset.crtProfile=profile;
    if(profile==='off'){
      setListening(false);hideTop();overlay.hidden=true;clearFallback();
    }else{
      overlay.hidden=false;setListening(true);refreshTop();
      if(profile!=='original'&&typeof ResizeObserver==='function'){
        observer=new ResizeObserver(()=>{updateGeometry(overlay);for(const m of fallbackMasks.values())updateGeometry(m);});observer.observe(overlay);
      }
    }
    if(persist)try{storage?.setItem(KEY,profile==='off'?'off':'on');if(profile!=='off')storage?.setItem(PROFILE_KEY,profile);}catch{}
  };
  function attachControl(next){
    if(!next)return;control=next;select=control.tagName==='SELECT';if(select)control.value=profile;else control.checked=profile!=='off';
    control.onchange=()=>apply(select?control.value:control.checked?'original':'off',true);
  }
  overlay.__wildboundCrtBinding={attachControl,syncSplit:syncFallbackSplit};
  apply(profile);attachControl(toggle);
}
