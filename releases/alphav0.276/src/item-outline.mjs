// Authored item pixels and their intentional contours are the final art.
// The former generated inner edge pass and Graphics preference are retired.
// Keep these exports as identity/zero compatibility functions for older
// cached render callers and standalone review tools; they cannot restore
// generated outlines. Remove only the obsolete preference, never other data.
const legacyKey='wildbound.graphics.outline';
function forgetLegacyPreference(){
  try{globalThis.localStorage?.removeItem(legacyKey);}catch{}
}
forgetLegacyPreference();
export const outlineWidth=()=>0;
export function setOutlineWidth(){forgetLegacyPreference();return 0;}
export const outlineIcon=image=>image;
