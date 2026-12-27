// Original Wildbound pixel-recipe dragons for Sky Squadron's optional theme.
// A dorsal flight pose is authored around the exact aircraft pivot. The wings
// rotate around the spine, not as a flat screen sprite; height also modifies
// the screen y projection. Keep the long dragon anatomy through edge-on rolls.
import {compilePixelRecipe} from './pixel-recipe.mjs';
import {drawPixelRecipe} from './pixel-recipe-canvas.mjs';
const TYPES=Object.freeze({
 player:{span:18,length:16,body:3.2,colors:['#254b59','#397d79','#77bca3','#c6e6bd','#9f755e','#d3ba85','#e6cf9f'],rider:true},
 scout:{span:11,length:12,body:2.4,colors:['#61383b','#a65345','#d88d66','#f5ce9b','#713b49','#c07667','#f4a177']},
 wing:{span:16,length:13,body:3,colors:['#3f5143','#78915c','#b6ca77','#e0dca1','#535b34','#a9a65d','#ddd9a2']},
 interceptor:{span:15,length:15,body:2.4,colors:['#50384f','#975c82','#cb88a5','#e9c5bd','#64445d','#bf7d8c','#e8ac9e']},
 bomber:{span:20,length:16,body:4.2,colors:['#574236','#98694a','#d6a466','#f1d4a1','#705243','#ba8459','#e8b775']},
 ace:{span:18,length:15,body:3.3,colors:['#253e64','#466eaa','#83a8db','#cce6ec','#414b77','#8a9cb7','#cad0e3'],rider:true},
 boss:{span:26,length:22,body:5.2,colors:['#362d4b','#5d4b80','#987db0','#d6bce6','#493b59','#90688e','#c5a0c3'],rider:true}
});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),cache=new Map();
function buildPose(type,angle,face,flap,flash,res,spanPose){
 const spec=TYPES[type]||TYPES.scout,{length:l,body:b}=spec;
 const w=spec.span*(1+spanPose*.14-[0,.035,.09,.04][flap]);
 const [dark,mid,light,crest,wingDark,wingMid,wingLight]=spec.colors;
 const palate={i:'#192b35',d:dark,m:mid,h:light,c:crest,n:wingDark,v:wingMid,w:wingLight,e:'#fbecac',s:'#563e38',t:'#ab7950',g:'#d7bc77',k:'#2c4255',j:'#b5c8a2',q:'#ede1b8',r:'#a85645'};
 if(flash){for(const k of ['d','m','h','c','n','v','w'])palate[k]=k==='d'||k==='n'?'#b8a9a0':'#f5d6b0';}
 const grid=64*res,rows=Array.from({length:grid},()=>Array(grid).fill('.'));
 const co=Math.cos(angle),si=Math.sin(angle),bottom=co<0;
 const project=([x,y,z=0])=>[(32+x*co-z*si)*res,(32+face*(y+(x*si+z*co)*.36))*res];
 function poly(points,color){const pts=points.map(project);for(let y=Math.max(0,Math.floor(Math.min(...pts.map(p=>p[1]))));y<Math.min(grid,Math.ceil(Math.max(...pts.map(p=>p[1]))));y++){const hits=[];for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [x0,y0]=pts[j],[x1,y1]=pts[i];if((y0>y+.5)===(y1>y+.5))continue;hits.push(x0+(y+.5-y0)*(x1-x0)/(y1-y0));}hits.sort((a,b)=>a-b);for(let i=0;i+1<hits.length;i+=2){for(let x=Math.max(0,Math.floor(hits[i]));x<=Math.min(grid-1,Math.floor(hits[i+1]));x++)rows[y][x]=color;}}}
 function line(a,b,color,weight=.7){const [x,y,z=0]=a,[xx,yy,zz=0]=b;const d=Math.hypot(xx-x,yy-y)||1,dx=(yy-y)/d*weight/2,dy=(x-xx)/d*weight/2;poly([[x+dx,y+dy,z],[xx+dx,yy+dy,zz],[xx-dx,yy-dy,zz],[x-dx,y-dy,z]],color);}
 const f=[0,.10,.19,.09][flap],wingPoint=(side,x,y)=>[side*x,y,(x-b)*f],wing=(side,pts,color)=>poly(pts.map(([x,y])=>wingPoint(side,x,y)),color);
 // Each leading spar and three fingers joins an intentional scalloped membrane.
 // A bank affects the two sides independently, including highlights and width.
 for(const side of si*face>=0?[-1,1]:[1,-1]){
  const root=b*.8, fore=type==='interceptor'?-9.1:-6.4, long=type==='boss'?1.2:1;
  const top=[ [root,-6],[w*.42,fore],[w*.79,fore*long+1],[w,-3],[w*.97,1],[w*.88,7*long],[w*.72,3],[w*.62,8*long],[w*.47,4],[w*.35,8],[root,4] ];
  wing(side,top,'i');const inset=top.map(([x,y],i)=>[root+(x-root)*.94,y*.88]);
  const raised=side*si>.15;wing(side,inset,bottom?'n':raised?'w':'v');
  wing(side,[[root,-5],[w*.42,fore+.8],[w*.8,fore*long+2],[w*.96,-2],[w*.73,2],[w*.42,0],[root,0]],bottom?'v':raised?'w':'v');
  wing(side,[[root,0],[w*.42,0],[w*.72,3],[w*.62,7],[w*.47,4],[w*.35,7],[root,3]],bottom?'n':'v');
  // Long tapered dorsal fingers follow different trajectories, not stripes.
  for(const p of [[w*.88,6.5*long],[w*.62,7.5*long],[w*.35,7.4]])line(wingPoint(side,root,-3.5),wingPoint(side,...p),bottom?'d':'n',.78);
  line(wingPoint(side,root,-5.2),wingPoint(side,w*.42,fore),bottom?'m':'h',1.3);line(wingPoint(side,w*.42,fore),wingPoint(side,w*.79,fore*long+1),bottom?'m':'h',1.1);line(wingPoint(side,w*.79,fore*long+1),wingPoint(side,w,-3),'c',.8);
  // Clawed fore/hind legs fold against the fuselage, aerodynamic in flight.
  for(const [yy,direction] of [[-4,-1],[4,1]]){poly([[side*b*.62,yy,1],[side*(b+2),yy+.8,0],[side*(b+2.6),yy+direction*3,0],[side*(b+.9),yy+direction*2,0]],'i');line([side*b*.65,yy,1],[side*(b+1.7),yy+direction*1.65,0],'m',1.15);}
 }
 // Tail is a tapering S-curve with paired fins, not an aircraft stabilizer.
 const tailBend=type==='interceptor'?2.5:type==='scout'?-1.5:1.4;
 poly([[-b*.6,3],[b*.6,3],[b*.45,l*.57],[tailBend,l*.84],[tailBend*.5,l],[-.35,l+.6],[tailBend-1.75,l*.79],[-b*.55,l*.55]],'i');
 poly([[-b*.35,4],[b*.35,4],[b*.28,l*.56],[tailBend-.4,l*.83],[tailBend*.5,l],[tailBend-1,l*.79],[-b*.38,l*.56]],bottom?'d':'m');
 for(let i=0;i<3;i++){const y=l*.56+i*2.25;poly([[-.8,y],[-2.1,y+2.8],[.7,y+1.0],[1.7,y+2.2],[.8,y-.4]],bottom?'d':'h');}
 // Raised shoulder girdle, tapered neck and horned head. Add a side plane so
 // neither the face nor the body flattens into nothing at the roll quarter.
 poly([[-b,-4],[-b*.8,-7],[-b*.55,-10],[-b*.6,-l+2],[-1.2,-l],[1.2,-l],[b*.6,-l+2],[b*.55,-10],[b*.8,-7],[b,-4],[b,2],[b*.55,7],[-b*.55,7],[-b,2]],'i');
 poly([[-b+.7,-4,1],[-b*.65,-7,1],[-b*.35,-10,1],[-b*.42,-l+2,1],[0,-l+.65,1],[b*.42,-l+2,1],[b*.35,-10,1],[b*.65,-7,1],[b-.7,-4,1],[b-.7,2,1],[b*.35,6,1],[-b*.35,6,1],[-b+.7,2,1]],bottom?'d':'m');
 poly([[-b*.45,-6,2],[-b*.2,-11,2],[0,-l+1,2],[b*.23,-11,2],[b*.45,-6,2],[b*.55,1,2],[0,5,2],[-b*.55,1,2]],bottom?'m':'h');
 // The muzzle is broad at the nostrils and the jaw tapers into the
 // neck. Its pale eyes sit below the horns rather than inside the neck.
 const h=b*.73+1.0;
 poly([[-h*.62,-l-.4,1.5],[h*.62,-l-.4,1.5],[h,-l+1.8,1.5],[h*.82,-l+3.7,1.5],[0,-l+4.7,1.5],[-h*.82,-l+3.7,1.5],[-h,-l+1.8,1.5]],'i');
 poly([[-h*.40,-l+.25,2],[h*.40,-l+.25,2],[h*.73,-l+1.8,2],[h*.56,-l+3,2],[0,-l+4,2],[-h*.56,-l+3,2],[-h*.73,-l+1.8,2]],bottom?'m':'h');
 line([0,-l+.5,2.2],[0,-l+2,2.2],bottom?'m':'c',.9);
 for(const side of [-1,1]){line([side*h*.56,-l+1.3,2.1],[side*h*.52,-l+2.1,2.1],'d',1);line([side*h*.60,-l+2.7,2.5],[side*h*.45,-l+3.1,2.5],'e',.8);}
 for(const side of [-1,1]){poly([[side*b*.43,-l+3,1],[side*(b*.67+1.3),-l+1,1.5],[side*(b*.64+.6),-l+5,1]],'c');poly([[side*b*.34,-l+3,1.6],[side*b*.56,-l+2,1.6],[side*b*.4,-l+1.6,1.6]],'e');}
 for(let i=0;i<3;i++)poly([[-.75,-6+i*4,2.2],[0,-8+i*4,3],[.75,-6+i*4,2.2],[0,-5+i*4,2.2]],bottom?'d':'c');
 if(spec.rider&&!bottom){
  // Saddle pad, seated rider with legs on either side and cap/helm. The high
  // title artwork compiles a second native detail grid, not an enlarged icon.
  poly([[-b*.75,-1,2.1],[b*.75,-1,2.1],[b*.82,3.2,2.1],[-b*.82,3.2,2.1]],'s');
  poly([[-b*.67,-.4,2.3],[b*.67,-.4,2.3],[b*.7,2.8,2.3],[-b*.7,2.8,2.3]],'g');
  for(const side of [-1,1]){line([side*.85,1.3,4.2],[side*b*.84,2.5,2.2],'k',1.2);line([side*.8,-.9,4],[side*b*.68,-4.1,2.5],'t',.7);}
  poly([[-1.7,.6,4.3],[-1.4,-1.8,4.3],[1.4,-1.8,4.3],[1.7,.6,4.3],[1.15,2.2,4.3],[-1.15,2.2,4.3]],'i');poly([[-1.1,.4,5],[-1,-1.8,5],[1,-1.8,5],[1.1,.5,5],[.7,1.7,5],[-.7,1.7,5]],type==='player'?'k':'r');
  poly([[-1.65,-2,5.4],[-1.4,-4.2,5.4],[1.4,-4.2,5.4],[1.62,-2,5.4],[.85,-1.2,5.4],[-.85,-1.2,5.4]],'i');poly([[-1.15,-2.2,5.9],[-.9,-3.65,5.9],[.9,-3.65,5.9],[1.15,-2.1,5.9]],'q');line([-.9,-3.6,6.1],[.9,-3.6,6.1],'j',.8);line([-.75,-1,4.9],[.75,-1,4.9],'t',.6);line([-1.5,-.25,5.3],[-2.6,3.4,3.4],type==='player'?'j':'r',1.1);
 }
 return compilePixelRecipe({width:grid,height:grid,x:-32*res,y:-32*res,palette:palate,rows:rows.map(r=>r.join(''))});
}
export function skyDragonRecipe(type,bank=0,roll=false,dir=1,progress=0,face=-1,flap=0,flash=false,res=1,span=0){
 const angle=roll?Math.round(progress*24)*Math.PI/12*Math.sign(dir||1):Math.round(clamp(bank,-1,1)*5)*Math.PI/35;
 const spanPose=Math.round(clamp(span,-1,1)*2)/2;
 const key=[type,Math.round(angle*1000),face,flap,Number(flash),res,spanPose].join(':');
 if(!cache.has(key)){if(cache.size>=220)cache.delete(cache.keys().next().value);cache.set(key,buildPose(type,angle,face,clamp(flap|0,0,3),flash,res,spanPose));}
 return cache.get(key);
}
export function paintNativeSkyDragon(c,type,x,y,t,flash=false,roll=false,dir=1,scale=1,bank=0,progress=0,span=0){
 const face=type==='player'?1:-1,res=scale>=2?2:1,phase=((t+(type==='boss'?.7:0))%3.4+3.4)%3.4,flap=phase<.58?Math.min(3,Math.floor(phase/.145)):0;
 const recipe=skyDragonRecipe(type,bank,roll,dir,progress,face,flap,flash,res,span);c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));c.scale(scale/res,scale/res);drawPixelRecipe(c,recipe,0,0,0);c.restore();
}
