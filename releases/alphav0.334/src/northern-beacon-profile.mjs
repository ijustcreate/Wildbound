// Exterior-only geometry for the north lighthouse. The three interior rooms retain their established floor coordinates.
export const NORTH_LIGHTHOUSE_PROFILE=Object.freeze({
 wallTopRadius:80,wallFlare:10,plinthFlare:.75,galleryScaleX:2.85,
 baseRadius:96,collisionRadiusX:93,collisionRadiusY:75,collisionCenterY:-42,
 shadowRadiusX:101,shadowRadiusY:79,cullRadiusX:108
});
export function northLighthouseWallRadius(y){
 const p=NORTH_LIGHTHOUSE_PROFILE,t=(y+199)/156;
 return Math.round(p.wallTopRadius+p.wallFlare*t*t+Math.max(0,y+51)*p.plinthFlare);
}
export function northLighthouseObscures(dx,dy,foot){
 const p=NORTH_LIGHTHOUSE_PROFILE;
 if(dx>p.cullRadiusX||dy>38)return false;
 const roof=-336+dx*1.05;
 const front=p.collisionCenterY+81*Math.sqrt(Math.max(0,1-(dx/p.baseRadius)**2));
 const halfWidth=foot<-275?90:foot<-185?91:p.baseRadius;
 return foot>roof&&dy<front&&dx<halfWidth;
}
