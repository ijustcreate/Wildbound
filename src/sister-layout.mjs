export const trialRoom=id=>typeof id==='string'&&id.startsWith('sister-trial-');
export const halls=[1400,860,320];
export const door={x:800,y:1584};
export const axis=door.x;
export const causeway=34;
export const sealY=i=>halls[i]-236;
export const hallWidth=i=>i===1?201:222;

// Half of each north wall, in local ground coordinates. The south cutaway
// follows the same plan. Project wall height above this edge, never into it.
const sanctuary=[[0,196],[90,196],[154,164],[202,116],[222,76]];
const crossing=[[0,180],[114,180],[201,93]];
export function hallDepth(i,dx,r=0){
 const side=i===1?crossing:sanctuary;
 if(dx>hallWidth(i)-r)return -Infinity;
 let depth=side[0][1]-r;
 for(let k=1;k<side.length;k++){
  const [x,y]=side[k-1],[u,v]=side[k],slope=(v-y)/(u-x);
  depth=Math.min(depth,y+(dx-x)*slope-r*Math.hypot(1,slope));
 }
 return depth;
}
export const hallAt=(i,x,y,r=0)=>Math.abs(y-halls[i])<=hallDepth(i,Math.abs(x-axis),r);
export const pillars=halls.flatMap((cy,i)=>[-1,1].flatMap(side=>
 (i===2?[-1,0,1]:[-1,1]).map(row=>({
  x:axis+side*(row===0?(side<0?188:178):i===1?126:144),y:cy+row*98,
  kind:'pillar',side,rx:15,ry:10,variant:(i+row+1+(side>0?2:0))%4,
 }))));
export const tombs=[{x:716,y:1537},{x:884,y:1537},{x:895,y:1272}]
 .map(a=>({...a,kind:'tomb',side:Math.sign(a.x-axis),rx:25,ry:13}));
export const props=[...pillars,...tombs];
export const font={x:axis,y:halls[0],rx:44,ry:34};
export function trialBlocked(t,x,y,r=0){
 const stage=t?.reedwatch?.trials?.[t.design.activeRoom]?.stage||0;
 if(stage<2&&y<sealY(stage)+r)return true;
 const bridge=Math.abs(x-axis)<=causeway-r&&y>=halls[2]&&y<=halls[0];
 if(!bridge&&!halls.some((_,i)=>hallAt(i,x,y,r)))return true;
 if(Math.hypot((x-font.x)/(font.rx+r),(y-font.y)/(font.ry+r))<1)return true;
 return props.some(a=>Math.abs(a.x-x)<a.rx+r&&Math.abs(a.y-y)<a.ry+r);
}

// Old trials may have been saved standing where the two outer pillars now sit.
export function recoverTrialPillarFooting(t,p,r=11){
 const moved=pillars.find(a=>a.y===halls[2]&&Math.abs(a.x-p.x)<a.rx+r&&Math.abs(a.y-p.y)<a.ry+r);
 if(!moved)return false;
 const x=moved.x-moved.side*(moved.rx+r+1);
 if(trialBlocked(t,x,p.y,r))return false;
 p.x=x;return true;
}
