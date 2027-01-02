import {growthScale} from './strange-mushroom.mjs';

// Preserve the native ordinary light and Dreamember reveal base radii (which
// differ intentionally). Share the character's smooth linear growth curve so
// all visual and gameplay callers agree, including at the start and expiry.
export const isGrowthLantern=id=>id==='lantern'||id==='dreamember_lantern';
export const lanternGrowthScale=(p,id='lantern')=>isGrowthLantern(id)?growthScale(p):1;
export const lanternLightRadius=(p,base,id='lantern')=>base*lanternGrowthScale(p,id);
export const maxRenderedLightRadius=source=>Math.min(source.lanternGrowth>1?560:500,source.radius||1);
