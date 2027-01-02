// Device-local graphics preference, never expedition/session state.
export const GRAPHICS_CAMERA_ZOOM_KEY='wildbound-graphics-camera-zoom';
export const CAMERA_ZOOM_LEVELS=Object.freeze({closest:1.38,near:1.18,normal:1,wide:.78,wider:.64,far:.52,farther:.4,panorama:.26,first_person:1.18});
let mode='normal';
const boundControls=new Set();
const shoulderLevels=Object.freeze(['panorama','farther','far','wider','wide','normal','near','closest']);
const valid=v=>Object.hasOwn(CAMERA_ZOOM_LEVELS,v)?v:'normal';
try{mode=valid(globalThis.localStorage?.getItem(GRAPHICS_CAMERA_ZOOM_KEY));}catch{}
export const graphicsCameraZoomMode=()=>mode;
export const cameraZoomMultiplier=()=>CAMERA_ZOOM_LEVELS[mode];
export function setGraphicsCameraZoom(value){mode=valid(value);try{globalThis.localStorage?.setItem(GRAPHICS_CAMERA_ZOOM_KEY,mode);}catch{}for(const c of boundControls)c.value=mode;return mode;}
export function stepGraphicsCameraZoom(direction){
 if(!direction)return mode;
 // Experimental first person is an explicit settings choice, never entered by a bumper.
 if(mode==='first_person')return direction<0?setGraphicsCameraZoom('closest'):mode;
 const index=shoulderLevels.indexOf(mode),next=Math.max(0,Math.min(shoulderLevels.length-1,index+Math.sign(direction)));
 return next===index?mode:setGraphicsCameraZoom(shoulderLevels[next]);
}
export function bindGraphicsCameraZoom(control){
 if(!control)return;boundControls.add(control);control.value=mode;
 control.addEventListener('change',()=>setGraphicsCameraZoom(control.value));
 globalThis.addEventListener?.('storage',e=>{if(e.key===GRAPHICS_CAMERA_ZOOM_KEY||e.key===null){try{mode=valid(globalThis.localStorage?.getItem(GRAPHICS_CAMERA_ZOOM_KEY));}catch{mode='normal';}control.value=mode;}});
}

// The experimental near-eye mode is rendered only in a safe solo outdoor view.
// All other contexts use the original Near multiplier, not an extreme zoom.
export function firstPersonCameraTarget(g,renderer,party,w,h){
 if(mode!=='first_person'||g?.phase!=='play'||g.openingBoard||g.portalTransition||g.worldTravel||g.realm||g.liveEditView?.expand||!g.trainTest?.design?.wildLands||g.trainTest.design.activeRoom||g.trainTest.wildLandsOverview||g.trainTest.preparing||renderer.cameraOverride||renderer.hordeCamera||renderer.splitChild||g.players?.length!==1||party.length!==1)return null;
 const p=party[0];
 if(!p||p.hp<=0||p.room||p.ui||p.trainRide||p.vehicleId||p.brinebellBoat||p.pirateRide||p.broomMount||p.wingHover||p.swimming||p.northernAquarium||p.northernTunnel||p.mountainDescent||p.redwoodFall||p.nothingDesktop||p.rvCabin||p.stableHorseId||p.courtSeat||p.bedRest||p.carriedBy)return null;
 const x=Number(p.faceX)||0,y=Number(p.faceY)||0,dist=Math.hypot(x,y),fx=dist?x/dist:0,fy=dist?y/dist:1;
 const zoom=2.35,look=Math.max(19,Math.min(42,Math.min(w,h)/zoom*.32));
 return {id:p.id,x:p.x+fx*look,y:p.y+fy*look-10-Math.min(35,p.jumpHeight||0),zoom,fx,fy};
}
export function paintFirstPersonCamera(c,w,h,view,progress=1){
 if(!view||progress<=0||!w||!h)return;
 // A screen-edge near-eye aperture suggests looking into the 2.5D world
 // without warping scene geometry or breaking click-to-world coordinates.
 const radius=Math.max(w,h)*.64,inner=Math.min(w,h)*.18;
 c.save();c.globalAlpha*=Math.min(1,progress);const lens=c.createRadialGradient(w/2+view.fx*w*.055,h/2+view.fy*h*.055,inner,w/2,h/2,radius);
 lens.addColorStop(0,'rgba(13,22,29,0)');lens.addColorStop(.7,'rgba(13,22,29,.04)');lens.addColorStop(1,'rgba(13,22,29,.38)');c.fillStyle=lens;c.fillRect(0,0,w,h);c.restore();
}
