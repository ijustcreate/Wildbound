// Half-unit silhouette drawings: S, SW, W, NW, N. Only symmetric cuts mirror.
// Locks and tails are separate head-bound pieces, never baked character frames.
export const NATIVE_HAIR_REVISION=14;
const v=(...views)=>views;
export const HAIR_CONTOURS={
 crop:v(
 [[-5.5,-1],[-6,-3],[-4.5,-4],[-3,-6],[-1,-6.5],[1,-5.5],[3,-5.5],[5,-4],[5.5,-2],[4,-1],[2,-1.5],[0,-2.5],[-1,-1.5],[-3,-.5],[-4.5,0]],
 [[-5,-2],[-5,-4],[-3,-6],[-.5,-6.5],[2,-5.5],[4.5,-4],[5.5,-2],[4,-.5],[2,-1.5],[0,-2.5],[-2,-1.5],[-4,0]],
 [[-5,-2],[-5.5,-4],[-3.5,-6],[-1,-6.5],[2,-5.5],[4.5,-3],[5,-1],[3.5,-.5],[1,-1.5],[0,-2],[-2,-1.5],[-4,.5]],
 [[-4.5,-2],[-4.5,-4],[-2.5,-6],[-.5,-6.5],[2,-5.5],[4.5,-3],[5,-1],[4,1],[2.5,2],[-1,1],[-3,-.5]],
 [[-5,-2],[-4.5,-4],[-2.5,-6],[0,-6.5],[3,-5.5],[5,-3],[5,0],[4,2],[2.5,2.5],[-2.5,2.5],[-4,1]]),
 bob:v(
 [[-5.5,-3],[-4.5,-5],[-2,-6],[2,-6],[4.5,-5],[5.5,-3],[6,3.5],[4.5,5],[3.5,4],[3.5,-1.5],[-3,-2],[-3.5,4],[-5,5],[-6,3]],
 [[-5,-3],[-4,-5],[-1,-6],[2.5,-5.5],[4.5,-4],[6,1],[5,5],[2,5],[1,-1.5],[-3,-2],[-4,2],[-5,2]],
 [[-5,-3],[-4,-5],[-1,-6],[2.5,-5.5],[4.5,-4],[5.5,1],[5,5],[1,5],[0,-1.5],[-3,-2],[-4,-1]],
 [[-5,-3],[-4,-5],[-1,-6],[3,-5.5],[5,-3],[6,2],[4.5,5],[-3,5],[-5,3]],
 [[-5.5,-3],[-4,-5],[-2,-6],[2,-6],[4,-5],[5.5,-3],[6,3],[4.5,5],[-4.5,5],[-6,3]]),
 long:v(
 [[-5.5,-3],[-4.5,-5],[-2,-6.5],[2,-6.5],[4.5,-5],[5.5,-3],[6,7],[5,10],[3.5,9],[3.5,-2],[-1,-2.5],[-3.5,-1],[-4,8],[-5,10],[-6,7]],
 [[-5,-3],[-4,-5],[-1,-6.5],[2.5,-6],[5,-4],[6,4],[5.5,10],[3,9],[1.5,-1.5],[-2,-2],[-4,6],[-5,7]],
 [[-5,-3],[-4,-5],[-1,-6.5],[2.5,-6],[4.5,-4],[5.5,5],[5,11],[2,10],[1,-2],[-3,-2],[-4,-1]],
 [[-5,-3],[-4,-5],[-1,-6.5],[3,-6],[5,-3],[6,5],[5,11],[2,10],[0,11],[-3,10],[-5,6]],
 [[-5.5,-3],[-4,-5],[-2,-6.5],[2,-6.5],[4,-5],[5.5,-3],[6,7],[4.5,11],[2,10],[0,11],[-3,10.5],[-5,11],[-6,7]]),
 ponytail:v(
 [[-5,-3],[-4,-5],[-1.5,-6],[2,-6],[4,-5],[5,-3],[4,-1],[3,-2],[0,-2.5],[-3,-2],[-4,-1]],
 [[-5,-3],[-4,-5],[-1,-6],[2,-5.5],[4,-4],[4.5,0],[3,1],[2,-2],[-2,-2],[-4,-1]],
 [[-5,-3],[-4,-5],[-1,-6],[2,-5.5],[4,-4],[4.5,0],[3,2],[1,1],[1,-2],[-3,-2],[-4,-1]],
 [[-4.5,-3],[-3.5,-5],[-1,-6],[2,-5.5],[4,-4],[5,-1],[4,2],[1,3],[-2,2],[-4,0]],
 [[-5,-3],[-4,-5],[-2,-6],[2,-6],[4,-5],[5,-3],[4,1],[2,3],[-2,3],[-4,1]]),
 mohawk:v(
 [[-1,-3],[-1.75,-6],[-1.5,-9],[-.5,-8.5],[0,-10],[1,-9],[1.75,-7],[1,-3],[0,-2.5]],
 [[-4,-3.5],[-4,-7],[-2,-9],[-2,-8],[-.5,-10],[1.5,-9],[1,-8],[3,-8],[4,-4],[1,-4.5],[-1,-4],[-2,-3]],
 [[-4.5,-4],[-5,-7],[-3,-9],[-3,-8],[-1,-10],[1,-9],[.5,-8],[3.5,-8.5],[3,-7],[5,-6.5],[6,-3],[5.5,-3.5],[5,1],[4,-2],[3,-4],[1,-4.5],[-2,-4.5]],
 [[-4,-4.5],[-3,-8],[-1,-8],[-1.5,-9],[.5,-10],[2,-8],[2,-9],[4,-7],[4.5,-3],[3.5,2],[2,3],[1,-2],[-1,-4.5]],
 [[-1,2],[-1.75,-6],[-1.5,-9],[-.5,-8.5],[0,-10],[1,-9],[1.75,-7],[1,2],[0,3.5]]),
 curls:v(
 [[-6,-2],[-6.5,-4],[-5,-5],[-4.5,-6.5],[-2,-6.5],[-1,-7],[1,-6.5],[3,-7],[4.5,-5.5],[6,-5],[6.5,-3],[5.5,-2],[6,1],[4.5,2],[3.5,-1],[1,-2],[-1,-1.5],[-3.5,-2],[-4.5,2],[-6,1]],
 [[-6,-3],[-6,-5],[-4,-5.5],[-3,-7],[-1,-6.5],[1,-7],[3,-6],[4.5,-6],[6,-4],[5.5,-2],[6,1],[4,3],[2.5,2],[1,-1.5],[-2,-2],[-4,-1],[-4.5,1],[-6,0]],
 [[-5,-2],[-6,-4],[-5,-6],[-3,-6],[-1,-7],[1,-6.5],[3,-7],[5,-5.5],[6,-3],[5.5,-1],[6,1],[4,3],[2,2],[1,-1],[-2,-2],[-4,-1]],
 [[-5,-2],[-6,-4],[-4.5,-6],[-2,-7],[0,-6.5],[2,-7],[4,-6],[5.5,-4],[5,-2],[6,0],[4,3],[2,2.5],[0,3],[-2,2],[-4,2],[-5,0]],
 [[-6,-2],[-6.5,-4],[-5,-6],[-3,-6],[-1,-7],[1,-6.5],[3,-7],[5,-6],[6.5,-4],[6,-2],[6,1],[4,3],[2,2.5],[0,3],[-2,2],[-4,3],[-6,1]]),
 sidepart:v(
 [[-5,-2],[-5,-4],[-3,-6],[1,-7],[4,-6],[5,-4],[5,-1],[3,-1],[2,-3],[-1,-2],[-4,-1]],
 [[-5,-2],[-5,-4],[-3,-6],[0,-7],[3,-6],[5,-4],[5,0],[3,1],[2,-3],[-2,-2],[-4,-1]],
 [[-5,-2],[-5,-4],[-3,-6],[0,-7],[3,-6],[4.5,-4],[4.5,1],[2,2],[1,-2],[-2,-2],[-4,-1]],
 [[-5,-3],[-4,-5],[-1,-7],[2,-6],[4.5,-4],[5,-1],[4,2],[2,3],[-2,2],[-4,0]],
 [[-5,-3],[-4,-5],[-1,-7],[2,-6],[4.5,-4],[5,-1],[4,2],[2,3],[-2,2],[-4,0]]),
 pixie:v(
 [[-5,-2],[-4.5,-5],[-2,-6],[1,-6.5],[4,-5],[5,-3],[4,-.5],[3,-2],[1,-2.5],[-1,-1.5],[-2,-2],[-4,0]],
 [[-5,-2],[-4.5,-5],[-2,-6],[1,-6.5],[4,-4.5],[4.5,-1],[3,2],[2,1],[1,-2],[-2,-1.5],[-4,0]],
 [[-5,-2],[-4.5,-5],[-2,-6],[1,-6.5],[4,-4.5],[4.5,-1],[3,2.5],[2,2],[1,-2],[-2,-1.5],[-4,0]],
 [[-5,-3],[-4,-5],[-1,-6.5],[2,-6],[4,-4],[4.5,-1],[3,2.5],[1,3.5],[-1,2],[-3,1]],
 [[-5,-3],[-4,-5],[-2,-6],[1,-6.5],[4,-5],[5,-2],[3,1.5],[1,3.5],[-1,2],[-3,1]]),
 waves:v(
 [[-6,-3],[-5,-5],[-2,-6.5],[2,-6.5],[5,-5],[6,-3],[5.5,0],[6.5,3],[5.5,7],[3.5,6],[4,3],[3.5,-1.5],[0,-2.5],[-3.5,-1.5],[-4,3],[-3.5,6],[-5.5,7],[-6.5,3],[-5.5,0]],
 [[-5.5,-3],[-4.5,-5],[-1,-6.5],[2,-6],[5,-4],[6,-1],[5.5,2],[6.5,5],[5,8],[2.5,7],[3,3],[1,-1.5],[-2,-2],[-4,2],[-4,5],[-5.5,5],[-6,2]],
 [[-5,-2],[-5,-4],[-2,-6.5],[2,-6],[4.5,-4],[6,-1],[5.5,2],[6.5,5],[5,8],[2,7],[2.5,3],[1,-1.5],[-2,-2],[-4,-1]],
 [[-5,-3],[-4,-5],[-1,-6.5],[3,-6],[5,-3],[5.5,0],[5,3],[6,5],[4,8],[1,7],[-2,8],[-5,6],[-4.5,3],[-5.5,0]],
 [[-6,-3],[-5,-5],[-2,-6.5],[2,-6.5],[5,-5],[6,-3],[5.5,0],[6.5,3],[5.5,7],[3,8],[0,7],[-3,8],[-5.5,7],[-6.5,3],[-5.5,0]]),
 afro:v(
 [[-7,-2],[-7,-5],[-5,-7],[-2,-8],[2,-8],[5,-7],[7,-5],[7,-1],[6,2],[4,3],[3,-1],[-3,-1],[-4,3],[-6,2]],
 [[-6.5,-2],[-7,-5],[-5,-7],[-2,-8],[2,-8],[5,-6.5],[7,-4],[7,0],[5,3],[2,4],[1,-1.5],[-3,-1.5],[-4,1],[-6,1]],
 [[-5,-2],[-6,-5],[-4,-7],[-1,-8],[3,-7.5],[6,-5],[7,-2],[6,2],[4,4],[1,3],[.5,-1.5],[-3,-1.5]],
 [[-6,-2],[-6,-5],[-4,-7],[-1,-8],[3,-7.5],[6,-5],[7,-2],[6,2],[3,4],[-1,4],[-4,2]],
 [[-7,-2],[-7,-5],[-5,-7],[-2,-8],[2,-8],[5,-7],[7,-5],[7,-1],[6,2],[3,4],[-3,4],[-6,2]]),
 locs:v(
 [[-5.5,-3],[-4,-5],[-2,-6],[2,-6],[4,-5],[5.5,-3],[6,4],[5,7],[4,6],[3.5,-1.5],[1,-2],[-1,-1.5],[-3,-2],[-3.5,5],[-4.5,7],[-6,6]],
 [[-5,-3],[-4,-5],[-1,-6],[2,-5.5],[4,-4],[5.5,-1],[6,5],[4.5,8],[3,6],[1.5,-1.5],[-2,-2],[-3.5,4],[-5,6],[-5.5,2]],
 [[-5,-3],[-4,-5],[-1,-6],[2,-5.5],[4,-4],[5.5,-1],[6,5],[4.5,8],[3,6],[2,7],[1,-1.5],[-3,-2],[-4,-1]],
 [[-5,-3],[-4,-5],[-1,-6],[3,-5.5],[5,-3],[6,5],[4.5,8],[3,6],[1,8],[-1,6],[-3,7],[-5,5]],
 [[-5.5,-3],[-4,-5],[-2,-6],[2,-6],[4,-5],[5.5,-3],[6,5],[4.5,8],[3,6],[1,8],[-1,6],[-3,8],[-5,7],[-6,4]]),
 shag:v(
 [[-5.5,-2],[-5,-5],[-3,-6],[-1,-5.5],[1,-6.5],[4,-5],[5.5,-3],[5,0],[6,2],[4,4],[3.5,1],[3,-2],[1,-1.5],[0,-2.5],[-2,-1.5],[-3,-2],[-4,3],[-5.5,4],[-5,1],[-6,0]],
 [[-5,-2],[-5,-4.5],[-3,-6],[-1,-5.5],[1,-6.5],[4,-5],[5,-2],[4.5,1],[5.5,3],[3,5],[2,1],[1,-1.5],[-1,-2],[-3,-1],[-4,2],[-5.5,2]],
 [[-5,-2],[-5,-4.5],[-3,-6],[-1,-5.5],[1,-6.5],[4,-5],[5,-2],[4.5,1],[5.5,3],[3,5],[1,3],[1,-1.5],[-2,-2],[-4,0]],
 [[-5,-3],[-4,-5],[-2,-6],[-1,-5.5],[1,-6.5],[4,-5],[5,-2],[4.5,1],[5.5,3],[3,5],[1,3],[-1,4.5],[-3,3],[-5,4],[-4.5,0]],
 [[-5.5,-3],[-4.5,-5],[-2,-6],[-1,-5.5],[1,-6.5],[4,-5],[5.5,-3],[5,0],[6,2],[4,4],[2,3],[0,5],[-2,3],[-4,4],[-6,2],[-5,0]]),
 spikes:v(
 [[-5,-2],[-6,-5],[-3.5,-4.5],[-3,-7.5],[-1,-6],[1,-8],[2.5,-6],[5,-7],[4.5,-4],[6,-3],[4,-1],[2,-2],[0,-2.5],[-2,-2],[-4,-1]],
 [[-5,-2],[-6,-5],[-3.5,-4.5],[-3,-7.5],[-1,-6],[1,-8],[2.5,-6],[5,-6.5],[4.5,-4],[6,-2],[4,1],[2,1],[1,-2],[-2,-2],[-4,-1]],
 [[-5,-2],[-6,-5],[-3,-4.5],[-3,-7],[-1,-6],[1,-8],[2.5,-6],[5,-6.5],[4.5,-4],[6,-2],[4,1],[2,2],[1,-2],[-2,-2],[-4,-1]],
 [[-5,-3],[-5.5,-5],[-3,-5],[-3,-7.5],[-1,-6],[1,-8],[2.5,-6],[5,-6.5],[4.5,-4],[6,-2],[4,1],[2,3],[0,2],[-2,3],[-4,0]],
 [[-5,-3],[-6,-5],[-3.5,-4.5],[-3,-7.5],[-1,-6],[1,-8],[2.5,-6],[5,-7],[4.5,-4],[6,-3],[4,1],[2,2],[0,3],[-2,2],[-4,1]])
};
// These tied styles share a close-fitting scalp, but have different attachments.
for(const id of ['braids','twinbraids','topknot','sideponytail'])HAIR_CONTOURS[id]=HAIR_CONTOURS.ponytail;
const undercut=[
 [[-3,-6],[0,-7],[3.5,-6.5],[5,-5],[5,-2],[3.5,-1.5],[2.5,-3],[-1,-2.5],[-4.5,-1],[-5,-3.5]],
 [[-3,-6.5],[0,-7],[3,-6],[4.5,-4.5],[4,-1.5],[2.5,-1],[2,-3],[-2,-2],[-5,-1.5],[-5,-4]],
 [[-4,-6],[0,-7],[3,-6],[4,-4],[3.5,-1.5],[1.5,-1],[1,-3],[-3,-2],[-5,-1],[-5,-4]],
 [[-3,-6.5],[1,-7],[4,-5.5],[5,-3],[4,0],[2.5,1],[1,-1],[-2,-1.5],[-4.5,-3]],
 [[-3,-6.5],[0,-7],[3,-6.5],[5,-4],[4.5,-1],[3,0],[2,1],[-2,1],[-4,0],[-5,-3]],
 [[-4,-5.5],[-1,-7],[3,-6.5],[4.5,-3],[4,0],[2,1],[0,-1],[-3,-1.5],[-5,-3]],
 [[-3,-6],[0,-7],[4,-6],[5,-4],[4,-2],[2,-1],[1,-3],[-2,-2.5],[-4,-1.5],[-4.5,-4]],
 [[-3,-6],[0,-7],[3,-6.5],[5,-4],[5,-1.5],[3,-2],[1,-3],[-2,-1.5],[-4,-2],[-4.5,-4.5]]
];
HAIR_CONTOURS.undercut=undercut;
const partRight={
 5:[[-4.5,-4],[-2,-6],[1,-7],[4,-5.5],[5,-3],[4,1],[2,3],[-1,2],[-4,0]],
 6:[[-4.5,-3],[-4,-5],[-1,-6.5],[2,-6],[4.5,-4.5],[5,-2],[4,-1],[2,-2],[-1,-2],[-1,1],[-3,2],[-4.5,0]],
 7:[[-5,-3],[-4,-5],[-1,-6.5],[2,-6],[4,-4.5],[5,-2],[4,-1],[1,-2.5],[-1,-1.5],[-2,1],[-4,0]]
};
// Shape the six harbor cuts on the same eight-view skull used by the Studio.
const harborCuts={
 orchard_braid:['ponytail',1.04,.45,0], fiddler_curls:['curls',1.10,.85,.45],
 salt_ringlets:['waves',1.12,.85,3], pilot_coil:['ponytail',1.08,.8,.45],
 netmaker_plait:['waves',.98,.2,-2.5], marsh_sweep:['shag',1.06,.65,1.25],
};
for(const [cut,[base,width,lift,length]] of Object.entries(harborCuts)){
 HAIR_CONTOURS[cut]=HAIR_CONTOURS[base].map(contour=>contour.map(([x,y])=>[
  x*width+(cut==='marsh_sweep'?Math.max(0,1+y/7)*1.2:0),y+(y<0?-lift:length*y/8),
 ]));
}
const translate=(p,x,y)=>p.map(([a,b])=>[a+x,b+y]);
const tail=[[-1,-1],[1,-1],[2,1],[2,5],[1,8],[-1,10],[-2,8],[-1,4],[-2,1]];
const braid=[[-1,-1],[1,-1],[1.5,2],[1,4],[1.5,6],[.5,9],[1,11],[0,12],[-1,10],[-.5,7],[-1.5,5],[-1,2]];
const anchorBack=[[0,-1],[4.25,-1],[5.25,-1.3],[3.4,-1],[0,-.6],[-3.4,-1],[-5.25,-1.3],[-4.25,-1]];
const tieRight=[[4.9,-1.6],[4.85,-1.4],[2.45,-1.35],[-1.9,-1.2],[-4.1,-1],[-4.7,-1.3],[-4.6,-1.5],[-2.3,-1.8]];
const tieLeft=tieRight.map((_,d)=>{const [x,y]=tieRight[(8-d)%8];return [-x,y]});
const anchorRight=[[5,-1],[4,0],[1,.5],[-2,0],[-4,-1],[-3.5,-2.5],[-1,-3],[2,-3]];
const anchorLeft=[[-5,-1],[-2,-3],[1,-3],[3.5,-2.5],[4,-1],[2,0],[-1,.5],[-4,0]];
// Compact character crown, fringe and nape sit on separate anchors, so lifting
// the crown keeps a bob at the jaw and keeps long locks over the shoulders.
// Each row gives temple width, crown lift, fringe lift and nape length scale.
const explorerHairFit={
 crop:[1.1,1,.35,.88],bob:[1.025,1.45,.55,.89],long:[1.04,1.05,.48,.97],
 ponytail:[1.12,1.6,.55,.94],mohawk:[1.08,.34,.32,.80],curls:[1.015,.9,.36,.86],
 sidepart:[1.10,.85,.34,.88],undercut:[1.10,.66,.44,.80],pixie:[1.10,.95,.58,.83],
 waves:[1.025,1.17,.46,.94],afro:[1.01,.7,.35,.93],braids:[1.09,1.30,.70,.95],
 locs:[1.06,1.33,.50,.96],topknot:[1.055,1.14,.75,.83],twinbraids:[1.09,1.22,.65,.92],
 sideponytail:[1.08,1.32,.52,.9],shag:[1.055,1.25,.41,.95],spikes:[1.04,.68,.5,.88],
 orchard_braid:[1.06,1.02,.5,.96],fiddler_curls:[.965,.7,.48,.91],salt_ringlets:[.95,.79,.64,.93],
 pilot_coil:[1.06,.9,.64,.88],netmaker_plait:[1.04,1,.67,.92],marsh_sweep:[1.01,.87,.52,.93],
};
const coverBack=new Set(['bob','long','waves','afro','locs','shag','salt_ringlets','netmaker_plait','marsh_sweep']);
// Separate contours for the part and the lock descending from it. Keep
// these in head space so a moving tail never drags the fringe with it.
const forelocks={
 bob:[[-4,-4],[-3.5,-1.25],[-2,-1.75],[-1,-1.25],[1,-1.5],[1.5,-2.5],[2,-1.5],[4,-1.75],[4,-5]],
 long:[[-5,-4],[-4.5,.5],[-3,-1.5],[-1.5,-2],[.5,-3.75],[3,-2],[4.5,.5],[5,-4]],
 ponytail:[[-4.5,-4],[-4,-.5],[-3,-2.25],[-.75,-3],[1,-4]],
 sidepart:[[-5.5,-4],[-5,-1],[-3.5,-.5],[-1,-1.5],[2.5,-4],[2,-5.5]],
 pixie:[[-5,-4],[-5,-.75],[-3,-2],[-2,-1],[-.25,-2.25],[.5,-1.5],[2,-3],[4,-4.5]],
 waves:[[-5,-5],[-5,-.5],[-3,-1.5],[-1,-2],[-.25,-3],[2,-1.5],[4,-1],[5,-4]],
 braids:[[-5,-4],[-4.5,.5],[-3,-1.75],[-1,-2.5],[0,-1.5],[2,-3],[4,-2],[4,-4]],
 twinbraids:[[-5,-4],[-4,-1.25],[-2,-2],[0,-3.25],[2,-2],[4,-1.25],[5,-4]],
 sideponytail:[[-5,-4],[-4.5,-1],[-2,-.5],[.5,-2],[2,-4],[2,-5.5]],
 orchard_braid:[[-5,-3],[-4,-1],[-2,-2],[.5,-1.25],[2.5,-2.5],[4,-4]],
 pilot_coil:[[-5,-4],[-4,-1.5],[-2,-1],[0,-2],[2.5,-4.5],[1,-5.5]],
 marsh_sweep:[[-6,-4],[-5.5,-1.5],[-3,-.5],[0,-2],[2,-4.5],[0,-5]],
};
const windswept=new Set(['pixie','shag','marsh_sweep','sidepart','sideponytail']);

// Close the gap between the styled crown and the projected skull. The
// temple narrows towards the visible ear, leaving the cheek and brow open.
// Cranial cap silhouettes traced to the approved crop's rounded forehead,
// crown and occiput.  These live on the fitted head plane, not the tapered
// hairstyle dimensions.  Profiles have a generous rear arc tucked into the
// nape; back diagonals retain a real turning dome instead of a flat side slab.
const hairRoots=[
 [[-5.6,-.3],[-6.1,-2.3],[-5.8,-4.3],[-4.5,-5.9],[-2.4,-7.1],[0,-7.5],
  [2.6,-7.0],[4.7,-5.7],[5.9,-4.0],[6.15,-2.2],[5.7,-.3],[4.7,-.8],
  [4,-2.5],[1.8,-2.9],[0,-3.1],[-2.1,-2.8],[-4,-2.4],[-4.7,-.8]],
 [[-5.7,-1.9],[-5.7,-3.8],[-4.8,-5.7],[-2.7,-6.9],[-.5,-7.45],
  [2.2,-7.35],[4.5,-6.3],[6,-4.8],[6.75,-2.8],[6.8,-.75],[6.25,1.1],
  [5.1,2.4],[3.5,2.8],[2.65,.7],[2.0,-2.45],[-1,-3.0],[-3.6,-2.35],[-5,-1.55]],
 [[-5.55,-1.95],[-5.75,-3.6],[-4.65,-5.35],[-2.7,-6.8],[-.25,-7.45],
  [2.15,-7.35],[4.45,-6.35],[6,-4.7],[6.85,-2.6],[7.0,-.5],
  [6.45,1.35],[5.25,2.75],[3.65,3.4],[2.15,2.65],[1.45,.8],[1.35,-1.7],
  [-.4,-2.75],[-3.0,-2.95],[-4.7,-2.45]],
 [[-5.6,-1.15],[-5.85,-3.1],[-5.0,-5.0],[-3.4,-6.5],[-1.2,-7.3],
  [1.35,-7.45],[3.7,-6.85],[5.55,-5.5],[6.8,-3.55],[7,-1.2],
  [6.65,.9],[5.45,2.6],[3.6,3.6],[1.5,3.9],[-.6,3.4],[-2.3,2.5],[-3.3,.7]],
 [[-5.8,.5],[-6.4,-1.8],[-6.25,-3.7],[-5.3,-5.5],[-3.25,-6.8],[-.9,-7.45],
  [1.3,-7.45],[3.6,-6.75],[5.45,-5.35],[6.3,-3.6],[6.4,-1.6],[5.8,.8],
  [4.7,2.55],[2.9,3.55],[.5,3.9],[-2.1,3.65],[-4.2,2.6],[-5.4,1.4]],
];
// Individual cuts have sculpted volume and nape lengths; tied hair should be
// snug at the scalp, while waves, shag and textured curls sit farther out.
// [extra crown rise, rear fullness, nape taper] in head units.
const capFit={
 crop:[.05,.12,0],bob:[.16,.3,-.1],long:[.05,.25,-.15],ponytail:[-.12,.15,-.05],
 curls:[.23,.2,-.15],sidepart:[.08,.05,-.2],pixie:[0,-.1,-.22],waves:[.14,.35,0],
 afro:[.25,.7,.0],braids:[-.2,.08,-.12],locs:[.12,.24,-.07],topknot:[-.27,-.05,-.3],
 twinbraids:[-.2,.08,-.12],sideponytail:[-.15,.1,-.08],shag:[.12,.22,.03],
 spikes:[.04,-.03,-.12],orchard_braid:[-.14,.12,-.06],fiddler_curls:[.23,.4,-.1],
 salt_ringlets:[.16,.38,.06],pilot_coil:[-.18,.12,-.15],netmaker_plait:[-.05,.24,.01],
 marsh_sweep:[.18,.24,.02]
};
function fittedCranialCap(style,d){
 const [rise,rear,nape]=capFit[style]||[0,0,0];
 const view=Math.min(d,8-d),mirror=d>4?-1:1;
 return hairRoots[view].map(([x,y])=>{
  const top=Math.max(0,Math.min(1,(-y-3.5)/3.5));
  const side=view===0||view===4?Math.sign(x):1;
  const backness=view===0||view===4?Math.min(1,Math.abs(x)/5):Math.max(0,Math.min(1,(x-1)/4.5));
  const arc=Math.max(0,1-Math.abs(y+2.6)/5.3);
  return [mirror*(x+side*rear*backness*arc),y-rise*top+nape*Math.max(0,y)/4];
 });
}

// Shaved temples expose the skull, but the top must still follow its
// rounded crown. The swept edge has a deliberate nape taper, not a flat
// disconnected visor leaving a bump of bare skin above it.
const fittedUndercut=[
 [[-5.55,-1.15],[-6,-3.0],[-5.5,-4.7],[-4.05,-6.15],[-1.7,-7.45],
  [.8,-7.7],[3.2,-6.9],[5.05,-5.65],[6.05,-3.8],[5.65,-1.25],[4.1,-1.55],
  [3.0,-2.75],[.6,-3.1],[-1.65,-2.7],[-3.8,-1.85]],
 [[-5.55,-1.45],[-5.85,-3.4],[-4.8,-5.4],[-2.55,-6.95],[0,-7.55],
  [2.55,-7.35],[4.85,-6.05],[6.2,-4.25],[6.55,-2.65],[5.85,-1.45],
  [4.2,-1.1],[2.75,-2.45],[.25,-3.15],[-2.9,-2.4],[-4.65,-1.75]],
 [[-5.6,-1.7],[-5.5,-3.75],[-4.45,-5.5],[-2.5,-6.9],[-.2,-7.55],
  [2.1,-7.45],[4.45,-6.5],[5.9,-5.1],[6.75,-3.25],[6.8,-2.25],[5.7,-1.15],
  [3.8,-1.2],[2.3,-1.85],[1,-2.85],[-2.6,-2.7],[-4.65,-1.95]],
 [[-5.65,-1.4],[-5.75,-3.6],[-4.6,-5.55],[-2.2,-7],[.35,-7.5],
  [2.8,-7.2],[4.95,-6],[6.2,-4.25],[6.45,-2.3],[5.8,-.35],[4.8,.3],
  [3.35,.8],[1.35,1.1],[-.7,.5],[-2.65,-.55],[-4.3,-1.55]],
 [[-5.8,-.6],[-6.15,-3],[-5.35,-5.05],[-3.1,-6.8],[-.9,-7.5],
  [1.5,-7.5],[3.7,-6.65],[5.45,-5.05],[6.15,-3.1],[5.8,-.6],[4.15,.4],
  [2.15,1.2],[-.1,1.25],[-2.3,.95],[-4.15,.2]],
];
function shavedCap(d){
 const view=Math.min(d,8-d),m=d>4?-1:1;
 // Slightly asymmetric part lines retain the original handed sweep.
 return fittedUndercut[view].map(([x,y])=>[x*m+(d>4&&view<3&&y< -4?.24:0),y]);
}
function fitExplorerDrawing(style,d,drawing){
 const [width,lift,fringe,fall]=explorerHairFit[style];
 const back=d>=3&&d<=5,profile=d===2||d===6;
 const away=d>4?-1:d>0&&d<4?1:0;
 const widthAt=y=>width+(profile?.04:0)*Math.max(0,1-Math.abs(y+2.7)/4);
 const cap=([x,y])=>{
  const top=Math.max(0,Math.min(1,(-y-2)/4));
  const hairline=Math.max(0,1-Math.abs(y+2)/2.3);
  const nape=y>0?(coverBack.has(style)?y*fall:y*(back?.9:fall)):y;
  return [x*widthAt(y)+away*top*.24,nape-lift*top-(back?0:fringe*hairline)];
 };
 // Ease the crown into the temples instead of scaling the whole
 // silhouette. Long ends sweep behind the jaw as the head turns.
 const ends=([x,y])=>{
  const drop=Math.max(0,Math.min(1,y/9));
  return [x*width+away*drop*(profile?.94:.5),y*fall-.56];
 };
 const crown=style==='undercut'?[shavedCap(d)]:drawing.crown.map(points=>points.map(cap));
 const tied=['ponytail','sideponytail','braids','twinbraids','netmaker_plait','orchard_braid'].includes(style);
 const textured=['curls','afro','fiddler_curls'].includes(style);
 if(style!=='mohawk'){
  for(const side of [-1,1]){
   if(!back&&d!==0&&side!==away)continue;
   if(style==='undercut')continue; // expose the rounded shaved cranium
   const bottom=tied?1.1:coverBack.has(style)?2.0:.15;
   const out=profile?6.5:5.8;
   crown.push([[3.55,-4.9],[out-.85,-3.8],[out,-2.1],[out-.12,-.55],
     [out-.75,bottom],[out-1.6,bottom-.6],[3.8,-2.2]].map(([x,y])=>[side*x,y]));
  }
  if(back&&!coverBack.has(style)&&style!=='undercut'){
   crown.push([[-4,-2],[-3,2.25],[-2,2],[-1,3.25],[0,2.75],[1.5,3.5],[2,2.25],[3.5,2],[4,-3]]);
  }
  if(textured)for(const s of [-1,1]){
   const outer=style==='afro'?7.2:6.1;
   crown.push([[outer-1.7,-6],[outer,-5.5],[outer+.5,-4.5],[outer,-3.5],[outer+.36,-2.5],[outer-.6,-1.75],[outer-1.4,-2]].map(([x,y])=>[x*s,y]));
  }
 }
 if(tied)for(const {x,y,type,front} of drawing.details){
   if(type!=='tie'||!front&&!back&&!profile)continue;
   const [u,v]=ends([x,y]),rootX=u*.76;
   crown.push([[rootX-1.35,-3.7],[rootX+1.35,-3.7],[u+1.2,v+1],[u-1.15,v+1]]);
 }
 const sign=d>4?-1:1;
 if(!back&&forelocks[style]){
  const shift=profile?-2.25:d===0?0:-1.45;
  crown.push(forelocks[style].map(([x,y])=>[sign*(x*(profile?.66:d===0?1:.84)+shift),y-(profile?1.2:d===0?0:.3)]));
 }
 if(windswept.has(style)){
  const wind=style==='marsh_sweep'?1.5:1;
  crown.push([[-5,-4],[-4,-6],[-1.5,-7],[-2.5,-8.25],[.5,-7.5],[2,-8],[1.5,-7],[4,-6],[5,-4]]
   .map(([x,y])=>[sign*(x+(y+4)*.24*wind),y]));
  if(style==='shag'||style==='marsh_sweep'){
   for(const s of (back||d===0?[-1,1]:[sign])){
    crown.push([[3,-4],[5.5,-3],[6,-.5],[7,1],[5.5,.5],[6.5,3],[5,2.5],[5.5,5],[3.5,3]].map(([x,y])=>[s*x,y]));
   }
  }
 }
 if(style==='waves'||style==='salt_ringlets'){
  for(const s of (back||d===0?[-1,1]:[sign])){
   crown.push([[4,-5],[6,-4],[6.5,-2],[6,.5],[7,2],[7,3.5],[6.5,5],[7,6.5],[5,8.5],[5.5,6],[4.5,4],[5,2],[4,0]].map(([x,y])=>[s*x,y]));
  }
 }
 if(back&&style==='bob'){
  const hem=crown[0];
  const index=hem.findIndex(([,y])=>y>4);
  if(index>=0)hem.splice(index+1,0,[d===5?-2:2,4],[0,4.75],[d===5?1.5:-1.5,4.25]);
 }
 if(back&&style==='long'){
  for(const point of crown[0]){
   if(point[1]>8&&Math.abs(point[0])>1&&Math.abs(point[0])<4)point[1]-=1.25;
  }
 }
 // Short overlapping tips preserve the individual cut at the hairline.
 if(!back&&style!=='mohawk'){
  const sweep=style==='undercut';
  const center=profile?-2.5:d===0?0:-1.5;
  const tips={
   shag:[[-3,-3],[-2.5,-1.5],[-1,-2.5],[0,-1.75],[1,-3],[2,-2],[3,-4],[-3,-4]],
   locs:[[-3,-3],[-2,-1.75],[-1,-2.5],[0,-1.5],[1,-2.5],[2,-2],[3,-4],[-3,-4]],
  };
  const tip=sweep?[[-3.5,-2],[-3,-1.3],[-.5,-2.4],[1.75,-3.6],[-2,-4]]:tips[style];
  if(tip)crown.push(tip.map(([x,y])=>[(d>4?-1:1)*(center+x*(profile?.65:1)),y-(profile?.65:0)]));
 }
 if(['afro','curls','fiddler_curls'].includes(style)){
  const radius=style==='afro'?7:6;
  for(const [u,v,r] of [[-.87,3,1.35],[-.56,1,1.45],[-.18,.45,1.2],[.29,.65,1.55],[.7,1.75,1.35],[.91,3.6,1.2]]){
   const x=u*radius*(d>4?-1:1)*(profile&&u<0?.78:1),y=v-(style==='afro'?8.45:style==='curls'?7.7:8.25);
   crown.push([[-1,0],[-.7,-.73],[0,-1],[.72,-.68],[1,.1],[.5,1],[-.6,.85]].map(([a,b])=>[x+a*r,y+b*r]));
  }
 }
 if(style!=='mohawk'&&style!=='undercut'){
  crown.push(fittedCranialCap(style,d));
 }
 if(style==='long'||style==='bob'||style==='locs'||style==='salt_ringlets'){
  // Taper the outer locks separately from the inner curtain.
  const length={long:9.5,bob:4,locs:6,salt_ringlets:8}[style];
  for(const side of [-1,1]){
   if(!back&&d!==0&&side===(d<4?-1:1))continue;
   crown.push([[4,-4],[5.5,-3.5],[6.25,-1],[6.45,.55],[6.25,2.1],[6,length-1],
     [5.25,length+.5],[4.65,length-1.5],[4.45,1],[4,-1]].map(([x,y])=>[side*x,y]));
  }
 }
 return {
  crown,
  rear:drawing.rear.map(points=>points.map(ends)),
  front:drawing.front.map(points=>points.map(ends)),
  details:drawing.details.map(detail=>{
   const [x,y]=(style==='topknot'?cap:ends)([detail.x,detail.y]);
   return {...detail,x,y,front:style==='topknot'||detail.front};
  }),
 };
}

const flowingStyles=new Set(['long','waves','locs','salt_ringlets','ponytail','sideponytail','braids','twinbraids','netmaker_plait','orchard_braid']);
export function hairWind(style,action,phase=0,wind,follow=0){
 if(!flowingStyles.has(style)||['death','sleep'].includes(action))return null;
 const drive=wind??(action==='run'?1:action==='dash'?1.1:action==='walk'?.34:0);
 const strength=Math.round(Math.min(1.16,Math.max(0,drive+follow*.6))*16)/16;
 return strength?{strength,phase:Math.round(phase*48)%48}:null;
}

// Bend along a curved centerline. The root stays pinned, the ends lag
// by almost half a stride and heavier plaits respond less than loose hair.
function trailHair(drawing,style,d,{strength,phase}){
 const braid=/braid|plait/.test(style),loose=['long','waves','locs','salt_ringlets'].includes(style);
 const sn=Math.sin(d*Math.PI/4),cs=Math.cos(d*Math.PI/4);
 const beat=phase*Math.PI/24,drive=strength*(braid?.78:1);
 function warp(x,y,side,center){
  const start=loose?.65:-.4;
  const length=y-start;
  if(length<=0)return [x,y];
  let dx=0,dy=0;
  for(let i=0;i<5;i++){
   const u=Math.min(1,length*(i+.5)/50);
   const ripple=Math.sin(2*beat-3.4*u-.55+side*.42);
   const angle=drive*(.55+.89*u+.30*ripple+.09*Math.sin(beat-u*4))*Math.min(1,u*5);
   dx+=Math.sin(angle);dy+=Math.cos(angle);
  }
  const sweep=length*dx/5,drop=length*dy/5;
  const twist=drive*length*.11*Math.sin(beat-length*.27+side*.4);
  // Turn each cross-section with the strand to keep a raised braid
  // from collapsing to a one-pixel horizontal line.
  const offset=(x-center)*(loose?.55:1);
  const turn=sn*Math.min(1,drive*length*.17);
  const trail=Math.min(sweep,Math.max(0,14.6-Math.abs(center)));
  return [x+sn*trail+cs*(twist+side*sweep*.15)-offset*(1-Math.cos(turn)),
    start+drop-.21*cs*sweep-offset*Math.sin(turn)+drive*Math.max(0,length-7)*.21];
 }
 function curve(poly){
  const side=Math.sign(poly.reduce((a,p)=>a+p[0],0));
  const out=[];
  for(let i=0;i<poly.length;i++){
   const [x,y]=poly[i],[u,v]=poly[(i+1)%poly.length];
   const count=Math.max(1,Math.ceil(Math.abs(y-v)/2));
   for(let j=0;j<count;j++){
    const a=x+(u-x)*j/count,b=y+(v-y)*j/count;
    let left=a,right=a;
    for(let k=0;k<poly.length;k++){
     const [ax,ay]=poly[k],[bx,by]=poly[(k+1)%poly.length];
     if((ay>b)===(by>b))continue;
     const at=ax+(bx-ax)*(b-ay)/(by-ay);
     left=Math.min(left,at);right=Math.max(right,at);
    }
    out.push(warp(a,b,side,(left+right)/2));
   }
  }
  return out;
 }
 return {...drawing,front:drawing.front.map(curve),rear:drawing.rear.map(curve),
  crown:loose?drawing.crown.map(curve):drawing.crown};
}

export function hairDrawing(style,d,frame=0,action='idle',compact=false,motion=null){
 if(style==='none')return {crown:[],rear:[],front:[],details:[]};
 const views=HAIR_CONTOURS[style];if(!views)return null;
 const mirror=d>4&&style!=='undercut'&&style!=='sidepart',index=mirror?8-d:d;
 let crown=style==='sidepart'&&d>4?partRight[d]:views[index];
 if(mirror)crown=crown.map(([x,y])=>[-x,y]);
 const rear=[],front=[],details=[],back=d>=3&&d<=5;
 const sway=motion||['idle','sleep','death'].includes(action)?0:Math.round(Math.sin(frame*.7)*2)/2;
 const addTail=(anchor,shape,near=false)=>{
  const [x,y]=anchor,points=shape.map(([a,b])=>[x+a+sway*Math.max(0,b)/12+(compact?Math.sin(d*Math.PI/4)*Math.min(1,Math.max(0,b/6)):0),y+b]);(near?front:rear).push(points);
  details.push({type:'tie',x,y:y+.5,front:near});
  if(shape===braid)details.push({type:'braid',x,y:y+3,front:near});
 };
 if(style==='orchard_braid')addTail(anchorBack[d],braid);
 if(style==='netmaker_plait'){
  const [x,y]=anchorBack[d];
  addTail([x,y],braid.map(([u,v])=>[u*1.7,v*1.2]));
  for(let i=0;i<4;i++)details.push({type:'braid',x:x+(i%2-.5)*.6,y:y+i*2.75,front:false});
 }
 if(style==='pilot_coil'){
  const [x,y]=anchorBack[d],bun=[[-3,-3],[-1,-4],[2,-4],[4,-2],[4,1],[2,3],[-1,3],[-3,1]];
  const offset=back?0:Math.sign(x||1)*(compact?1.25:1.6);
  const coil=compact?[[-3.25,-1],[-2.75,-2.5],[-1,-3.5],[1,-3.5],[2.75,-2.5],[3.25,-.5],[3,1],[1.5,2.5],[-.5,2.75],[-2.5,1.75]]:bun;
  (back?front:rear).push(translate(coil,x+offset,y-1));
  details.push({type:'coil',x:x+offset,y:y-1,front:back});
 }
 if(style==='salt_ringlets'){
  const lock=[[-1,-3],[1,-3],[2,-1],[1,1],[2,3],[1,5],[2,7],[1,10],[-1,11],[-2,9],[-1,7],[-2,5],[-1,3],[-2,1]];
  for(const [x,y] of [anchorLeft[d],anchorRight[d]]){
   rear.push(translate(lock,x,y+sway*.3));
   details.push({type:'ringlet',x,y,front:back});
  }
 }
 if(style==='ponytail')addTail(anchorBack[d],compact?
  [[-1,-1],[1,-1],[2.5,.5],[2.75,3],[2,5],[2.25,7],[1.5,9],[0,10.5],[.25,8.5],[-1,9.5],[-2,7],[-1.25,4],[-2,2]]:tail);
 if(compact&&['braids','twinbraids','sideponytail'].includes(style)){
  const single=style==='sideponytail',shape=single?tail:braid;
  const shift=style==='braids'?-.6:.08;
  if(!single)addTail([tieLeft[d][0]-shift,tieLeft[d][1]],shape,d===0||d>=6);
  addTail([tieRight[d][0]+shift,tieRight[d][1]],shape,d<=2);
 }else if(style==='braids'){
  addTail(anchorBack[d],braid);
  // Classic braids frame the cheeks more closely than twin pigtails; keep the
  // back weave centered and let the near locks remain visible from the front.
  const inset=compact?.5:1.5;
  const leftBraid=[anchorLeft[d][0]+inset,anchorLeft[d][1]],rightBraid=[anchorRight[d][0]-inset,anchorRight[d][1]];
  if([0,6,7].includes(d))addTail(leftBraid,braid,true);
  if([0,1,2].includes(d))addTail(rightBraid,braid,true);
 }
 if(!compact&&style==='twinbraids'){addTail(anchorLeft[d],braid,d===0||d===6||d===7);addTail(anchorRight[d],braid,d===0||d===1||d===2);}
 if(!compact&&style==='sideponytail')addTail(anchorRight[d],tail,d===0||d===1||d===2);
 if(style==='topknot'){
  const a=[0,compact?-5.9:-6.5],bun=compact?
   [[-1.5,-.5],[-2.7,-1.4],[-2.5,-2.65],[-1.2,-3.5],[1,-3.5],[2.5,-2.6],[2.6,-1.3],[1.25,-.45],[0,0]]:
   [[-2,-1],[-2.5,-3],[-1.5,-4],[1,-4],[2.5,-3],[2,-1],[0,0]];
  crown=[crown,[[-1.5,-8],[1.5,-8],[1.5,-5],[-1.5,-5]],translate(bun,...a)];details.push({type:'tie',x:0,y:a[1]});
 }
 if(['long','waves','locs'].includes(style)&&!back){
  // The rear curtain sits behind shoulders; the main contour contains face-side locks.
  if(compact&&d!==0){
   const side=d>4?-1:1;
   rear.push([[1,-3],[5,-3],[6.25,1],[6.75,6+sway],[5,9.5+sway],[3.8,8],[2,9-sway],[1,5]].map(([x,y])=>[side*x,y]));
  }else rear.push([[-4,-2],[4,-2],[5.5,6+sway],[4,10+sway],[-4,10-sway],[-5.5,6-sway]]);
 }
 const drawing={crown:Array.isArray(crown[0]?.[0])?crown:[crown],rear,front,details};
 if(!compact)return drawing;
 const fitted=fitExplorerDrawing(style,d,drawing);
 return motion?trailHair(fitted,style,d,motion):fitted;
}
