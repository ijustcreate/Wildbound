import {reduceEffects} from './simulation-cadence.mjs';
// Opt-in material/lighting quality, independent of the AO and shadow toggles.
// Classic is the exact authored look. Balanced deliberately caps optional
// work for low-power devices. Rich is an explicit choice, not a default.
const key='wildbound-pixel-lighting-tier';
const tiers={
 classic:Object.freeze({tier:'classic',materials:0,water:0,atmosphere:0,softShadows:0,particles:0,lightBudget:4,foamFrames:0,fogLayers:0}),
 balanced:Object.freeze({tier:'balanced',materials:1,water:1,atmosphere:1,softShadows:1,particles:1,lightBudget:2,foamFrames:6,fogLayers:1}),
 rich:Object.freeze({tier:'rich',materials:2,water:2,atmosphere:2,softShadows:2,particles:2,lightBudget:3,foamFrames:12,fogLayers:2}),
};
const portableRich=Object.freeze({...tiers.rich,softShadows:1,lightBudget:2,foamFrames:8,fogLayers:1});
const pressured=Object.fromEntries(['balanced','rich'].map(tier=>[tier,Object.freeze({...tiers[tier],water:0,atmosphere:0,softShadows:0,particles:0,lightBudget:1,foamFrames:0,fogLayers:0})]));
let selected;
function storageDefault(){try{return globalThis.localStorage}catch{return null}}
const normalize=x=>Object.hasOwn(tiers,x)?x:'classic';
export function pixelLightTier(storage){if(storage===undefined&&selected!==undefined)return selected;let v;try{v=normalize((storage??storageDefault())?.getItem(key))}catch{v='classic'}if(storage===undefined)selected=v;return v;}
export function setPixelLightTier(value,storage=storageDefault()){selected=normalize(value);try{storage?.setItem(key,selected)}catch{}return selected;}
export function pixelLightQuality(game){const tier=pixelLightTier();if(game&&tier!=='classic'&&reduceEffects(game))return pressured[tier];return tier==='rich'&&globalThis.wildboundHandheld?.enabled?portableRich:tiers[tier];}
globalThis.addEventListener?.('storage',e=>{if(e.key===key||e.key===null)selected=undefined;});
// A compact ACES-inspired rational fit (Narkowicz, 2016), not a full
// ACES color-management pipeline. This acts on generated linear lighting,
// not on authored sprites, existing UI or the final frame.
export function filmicLight(x){x=Math.max(0,Number(x)||0);return Math.min(1,Math.max(0,x*(2.51*x+.03)/(x*(2.43*x+.59)+.14)));}
export function transmittedLight(dot,thickness=.45){return Math.max(0,-dot)*Math.max(0,1-thickness)*.32;}
