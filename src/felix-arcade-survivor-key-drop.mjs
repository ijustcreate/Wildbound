// Deterministic independent key roll; no mutation of enemy/upgrade PRNG.
export const HUNT_REGULAR_KEY_PERIOD=96;
export function huntKeyDrop(uid,seed,boss=false){return !!boss||((Math.imul(uid,0x45d9f3b)^seed)>>>0)%HUNT_REGULAR_KEY_PERIOD===0;}
