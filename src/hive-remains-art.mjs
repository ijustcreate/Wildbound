// Sparse static half-resolution bone fragments. Paint only under the live creep
// mask; each bone has an irregular organic occlusion edge and varied yaw.
const pixels=new Map(),anchors=[[155,271,.6],[291,318,-.8],[421,274,1.6],[161,127,2.3],[395,125,-2.2],[91,202,.3],[465,394,1.1],[657,151,-.6],[760,142,1.3],[806,232,2.4],[683,208,-2.5],[730,506,.8],[781,552,2.8],[895,547,-1.4],[827,529,.2]];
const rgb=[[178,154,137],[219,199,172],[112,91,95]];
for(const [index,[x,y,ang]] of anchors.entries()){
 const cs=Math.cos(ang),sn=Math.sin(ang);
 const put=(u,v,shade=0)=>{const gx=Math.round(x*.5+u*cs-v*sn),gy=Math.round(y*.5+u*sn+v*cs);const field=Math.sin(u*.67+index*2.3)+Math.cos(v*.54-u*.42+index)+Math.sin((u+v)*.27);if(field<-.75)return;pixels.set(gx+gy*512,{rgb:rgb[shade],a:field<-.25?.46:field<.3?.67:.87});};
 const seg=(x,y,a,b,shade=0)=>{let d=Math.max(1,Math.abs(a-x),Math.abs(b-y));for(let k=0;k<=d;k++)put(Math.round(x+(a-x)*k/d),Math.round(y+(b-y)*k/d),shade);};
 // Skull sockets, jaw, spine, bowed ribs, jointed limb fragments.
 if(index%3!==1){for(let j=-4;j<=3;j++)for(let i=-3;i<=3;i++){if(i*i/12+j*j/19<=1&&!(j===0&&(i===-2||i===2)))put(i,j,j< -1?1:0);}seg(-2,4,2,4);put(0,2,2);}
 if(index%3!==2){seg(5,1,5,10,1);for(let j=1;j<=4;j++){const k=j*2;seg(5,k,1,k+1);seg(1,k+1,2,k+2);seg(5,k,9,k+1);seg(9,k+1,8,k+2);}}
 for(const [a,b,c,d] of [[-7,2,-10,8],[12,1,16,5],[10,11,14,15]]){seg(a,b,c,d,1);put(a-1,b);put(c+1,d);}
}
export const hiveRemainsPixel=(x,y)=>pixels.get(x+y*512);
