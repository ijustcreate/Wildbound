// Device-local graphics preference, never expedition/session state.
export const GRAPHICS_CAMERA_ZOOM_KEY='wildbound-graphics-camera-zoom';
export const CAMERA_ZOOM_LEVELS=Object.freeze({near:1.18,normal:1,wide:.78});
let mode='normal';
const valid=v=>Object.hasOwn(CAMERA_ZOOM_LEVELS,v)?v:'normal';
try{mode=valid(globalThis.localStorage?.getItem(GRAPHICS_CAMERA_ZOOM_KEY));}catch{}
export const graphicsCameraZoomMode=()=>mode;
export const cameraZoomMultiplier=()=>CAMERA_ZOOM_LEVELS[mode];
export function setGraphicsCameraZoom(value){mode=valid(value);try{globalThis.localStorage?.setItem(GRAPHICS_CAMERA_ZOOM_KEY,mode);}catch{}return mode;}
export function bindGraphicsCameraZoom(control){
 if(!control)return;control.value=mode;
 control.addEventListener('change',()=>setGraphicsCameraZoom(control.value));
 globalThis.addEventListener?.('storage',e=>{if(e.key===GRAPHICS_CAMERA_ZOOM_KEY||e.key===null){try{mode=valid(globalThis.localStorage?.getItem(GRAPHICS_CAMERA_ZOOM_KEY));}catch{mode='normal';}control.value=mode;}});
}
