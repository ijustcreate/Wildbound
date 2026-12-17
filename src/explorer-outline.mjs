// Visible part IDs and paint order. The whole sleeve has one ID so its
// elbow disappears into the fabric. Blue marks the soft shoulder junction.
// Track the support of each layer in device pixels. The same bounds apply
// to both its color and its coverage, including rotated or mirrored gear.
// This pen is private to the outline painter. The overwhelming majority of
// layers never set an effect. Watch writes instead of querying four native
// properties for every texel. After a write, consult the real state for
// the rest of this actor, including nested save/restore and rejected values.
function effectCheck(c){
 const active=()=>c.filter!=='none'||c.shadowBlur||c.shadowOffsetX||c.shadowOffsetY;
 const names=['filter','shadowBlur','shadowOffsetX','shadowOffsetY'];
 const descriptors=names.map(name=>Object.getOwnPropertyDescriptor(Object.getPrototypeOf(c),name));
 if(!Object.isExtensible(c)||descriptors.some(d=>!d?.get||!d.set))return {active,begin(){}};
 let dirty=true;
 names.forEach((name,i)=>{
   const {get,set}=descriptors[i];
   Object.defineProperty(c,name,{configurable:true,get,set(value){
     dirty=true;
     set.call(this,value);
   }});
 });
 return {active:()=>dirty&&active(),begin(){dirty=!!active();}};
}
export function layerBounds(c,effects=effectCheck(c)){
 const b={reset(){this.x=this.y=c.canvas.width;this.r=this.b=0;}};
 let m;
 for(const name of ['translate','scale','rotate','setTransform','transform','resetTransform','restore']){
   const fn=c[name].bind(c);
   c[name]=(...args)=>{m=null;fn(...args);};
 }
 function full(){b.x=b.y=0;b.r=b.b=c.canvas.width;}
 for(const name of ['stroke','fill','strokeRect','fillText','strokeText','putImageData']){
   const fn=c[name].bind(c);
   c[name]=(...args)=>{full();fn(...args);};
 }
 function mark(x,y,w,h){
   if(effects.active()||!Number.isFinite(x+y+w+h))return full();
   m??=c.getTransform();
   const u=m.a*x+m.c*y+m.e,v=m.b*x+m.d*y+m.f;
   const ax=m.a*w,ay=m.b*w,bx=m.c*h,by=m.d*h;
   b.x=Math.min(b.x,Math.floor(u+Math.min(0,ax)+Math.min(0,bx))-2);
   b.y=Math.min(b.y,Math.floor(v+Math.min(0,ay)+Math.min(0,by))-2);
   b.r=Math.max(b.r,Math.ceil(u+Math.max(0,ax)+Math.max(0,bx))+2);
   b.b=Math.max(b.b,Math.ceil(v+Math.max(0,ay)+Math.max(0,by))+2);
 }
 const rect=c.fillRect.bind(c),image=c.drawImage.bind(c);
 c.fillRect=(x,y,w,h)=>{mark(x,y,w,h);rect(x,y,w,h);};
 // Dense procedural meshes draw hundreds of tiny rectangles under one
 // transform. Accumulate their exact local extent, then project it once.
 const tracked=c.fillRect;
 // A costume grid has one fixed transform from save through restore.
 // Keep every fractional blend and its draw order, but project the
 // enclosing rectangle only once. Image bounds still use drawImage.
 c.__costumeGrid=()=>{
   if(c.fillRect!==tracked)return null;
   let l=Infinity,t=Infinity,r=-Infinity,d=-Infinity;
   return {
     set fillStyle(value){c.fillStyle=value;},
     set imageSmoothingEnabled(value){c.imageSmoothingEnabled=value;},
     drawImage(...args){c.drawImage(...args);},
     fillRect(x,y,w,h){
       l=Math.min(l,x,x+w);t=Math.min(t,y,y+h);
       r=Math.max(r,x,x+w);d=Math.max(d,y,y+h);
       rect(x,y,w,h);
     },
     restore(){
       if(l!==Infinity)mark(l,t,r-l,d-t);
       c.restore();
     }
   };
 };
 c.__pixelGrid=()=>{
   if(c.fillRect!==tracked)return null; // editor capture owns the hook
   let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
   return {
     pixel(x,y){
       left=Math.min(left,x);top=Math.min(top,y);
       right=Math.max(right,x);bottom=Math.max(bottom,y);
       rect(x,y,.5,.5);
     },
     finish(){if(left!==Infinity)mark(left,top,right-left+.5,bottom-top+.5);}
   };
 };
 b.rect=rect;
 c.drawImage=(src,...a)=>{
   if(a.length===2)mark(a[0],a[1],src.videoWidth||src.naturalWidth||src.width,src.videoHeight||src.naturalHeight||src.height);
   else mark(...a.slice(-4));
   image(src,...a);
 };
 return b;
}
class Parts{
 constructor(){
   this.pen=document.createElement('canvas').getContext('2d');
   this.effects=effectCheck(this.pen);
   this.bounds=layerBounds(this.pen,this.effects);
   this.map=document.createElement('canvas').getContext('2d');
 }
 begin(n){
   for(const c of [this.pen,this.map]){
     if(c.canvas.width!==n)c.canvas.width=c.canvas.height=n;
     c.resetTransform();c.clearRect(0,0,n,n);c.imageSmoothingEnabled=false;
   }
   this.effects.begin();this.bounds.reset();this.order=0;return this.pen;
 }
 stamp(id,anchor,raw,depth){
   const c=this.pen,n=c.canvas.width;
   const b=this.bounds,x=Math.max(0,b.x),y=Math.max(0,b.y),w=Math.min(n,b.r)-x,h=Math.min(n,b.b)-y;
   this.order++;
   b.reset();
   if(w<=0||h<=0)return;
   raw.drawImage(c.canvas,x,y,w,h,x,y,w,h);
   c.save();c.resetTransform();
   if(depth){
   // With opaque source, the destination term (1 - source alpha)
   // vanishes. Source-atop then gives the same mask inside the bounds.
   c.globalCompositeOperation=c.globalAlpha===1&&!this.effects.active()?'source-atop':'source-in';
   c.fillStyle='rgb('+id*32+','+this.order*6+',0)';
   // These two fills only color the existing coverage. Neither one
   // contributes any geometry to the next layer.
   b.rect(x,y,w,h);
   if(anchor){
     const g=c.createRadialGradient(...anchor,3,...anchor,10);
     const ink='rgba('+id*32+','+this.order*6+',255,';
     g.addColorStop(0,ink+'1)');g.addColorStop(1,ink+'0)');
     c.globalCompositeOperation='source-atop';c.fillStyle=g;b.rect(anchor[0]-10,anchor[1]-10,20,20);
   }
   this.map.drawImage(c.canvas,x,y,w,h,x,y,w,h);
   }
   c.clearRect(x,y,w,h);c.restore();b.reset();
 }
}

// Sample only the assembled figure. Shadows and interaction markers stay outside this pass.
const canvas=()=>document.createElement('canvas');
let sharedShader;
function shader(surface){
 surface.width=surface.height=432;
 const gl=surface.getContext('webgl',{antialias:false,depth:false,premultipliedAlpha:false});
 if(!gl)return null;
 const program=gl.createProgram();
 function attach(type,source){
   const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(program,s);
 }
 attach(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}');
 attach(gl.FRAGMENT_SHADER,`
 precision highp float;
 uniform sampler2D image,parts;
 uniform float size,width,shade;
 // Red identifies connected pieces. Green records which was painted last.
 // Keep the outer stroke full strength and interior contours narrower.
 float overlap(vec4 a,vec4 b,vec3 color,vec3 neighbor){
   if(min(a.a,b.a)<.5)return 0.;
   float id=floor(a.r*255./32.+.5),other=floor(b.r*255./32.+.5);
   if(id==other){
     if(id==6. && color.r<.66 && color.g<.40 && neighbor.r>.67 && neighbor.g>.45)return .73;
     if((id==4.||id==5.)&&color.g>color.r&&color.g<.65&&neighbor.r>neighbor.g+.08&&neighbor.g>.42)return .68;
     return 0.;
   }
   if(a.g<=b.g||min(id,other)==0.)return 0.;
   // Only different leg IDs meet here. Leave the seat and knee joins open.
   if(max(id,other)<4.)return id+other==5. ? 1.25 : 0.;
   if(id==7.&&other==6.)return 1.34;
   // Darkening the hand by the same amount as a sleeve can land
   // exactly on the trouser color. Deepen only exposed skin contacts.
   if(id>=4. && color.r>color.g+.10 && color.g>.41)return 1.+shade*.88;
   if(max(id,other)==6.)return .94;
   return .88*(1.-max(a.b,b.b));
 }
 void main(){
   vec2 uv=gl_FragCoord.xy/size;
   vec4 base=texture2D(image,uv);
   gl_FragColor=base;
   // Stroke inward so the source silhouette and all one-pixel
   // negative spaces remain identical to the painted version.
   if(base.a<.5)return;
   // The unlined Explorer tile tags its hem one blue step above the cloth.
   if(distance(base.rgb*255.,vec3(102.,116.,79.))<.7){
     gl_FragColor=vec4(mix(vec3(102.,116.,78.),vec3(53.,69.,40.),clamp((1.-shade)/.48,0.,1.))/255.,base.a);
     return;
   }
   vec4 part=texture2D(parts,uv);
   float weight=0.;
   for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){
     vec2 delta=vec2(float(x),float(y));
     float d=dot(delta,delta);
     // The center cannot be an edge and corners exceed both radii.
     // At width 1 the outer weight vanishes beyond 2 and the inner
     // comparison already stops at 1. Fractional widths need both rings.
     if(d==0.||d>5.||(width==1.&&d>2.))continue;
     vec4 sampleColor=texture2D(image,uv+delta/size);
     if(sampleColor.a<.5)weight=max(weight,mix(step(d,2.),step(d,5.),width-1.));
     else if(d>0.&&d<=width*width)
       weight=max(weight,overlap(part,texture2D(parts,uv+delta/size),base.rgb,sampleColor.rgb));
   }
   gl_FragColor=vec4(base.rgb*mix(1.,shade,weight),base.a);
 }`);
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const p=gl.getAttribLocation(program,'p');
 gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
 for(const [unit,name] of ['image','parts'].entries()){
 gl.activeTexture(gl.TEXTURE0+unit);
 gl.uniform1i(gl.getUniformLocation(program,name),unit);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 }
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
 const uniforms=['size','width','shade'].map(k=>gl.getUniformLocation(program,k));
 return (src,w,s,map)=>{
   const n=src.width;
   gl.viewport(0,0,n,n);
   [n,w,s].forEach((v,i)=>gl.uniform1f(uniforms[i],v));
   gl.activeTexture(gl.TEXTURE1);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,map.canvas);
   gl.activeTexture(gl.TEXTURE0);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
   gl.drawArrays(gl.TRIANGLES,0,3);
   return surface;
 };
}
function software(c,w,s,map,out){
 const n=c.canvas.width,frame=c.getImageData(0,0,n,n),a=frame.data,src=a.slice();
 const parts=map?.getImageData(0,0,n,n).data;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=4*(y*n+x);if(src[i+3]<128)continue;
   if(src[i]===102&&src[i+1]===116&&src[i+2]===79){
     const strength=Math.min(1,(1-s)/.48);
     a[i]=102-49*strength;a[i+1]=116-47*strength;a[i+2]=78-38*strength;continue;
   }
   let weight=0;
   const id=parts?Math.round(parts[i]/32):0;
   for(let j=2;j>=-2;j--)for(let k=-2;k<=2;k++){
     const d=j*j+k*k,q=i+4*(j*n+k);
     if(!d||d>5||(w===1&&d>2))continue;
     if(x+k<0||x+k>=n||q<0||q>=src.length){weight=Math.max(weight,d<=2?1:w-1);continue;}
     if(src[q+3]<128){weight=Math.max(weight,d<=2?1:w-1);continue}
     if(!parts||d>w*w||parts[i+3]<128||parts[q+3]<128)continue;
     const other=Math.round(parts[q]/32);
     let v=0;
     if(id===other){
       if(id===6&&src[i]<169&&src[i+1]<102&&src[q]>170&&src[q+1]>114)v=.73;
       if((id===4||id===5)&&src[i+1]>src[i]&&src[i+1]<166&&src[q]>src[q+1]+20&&src[q+1]>107)v=.68;
     }else if(parts[i+1]>parts[q+1]&&id&&other){
       const high=Math.max(id,other);
       if(id===7&&other===6)v=1.34;
       else if(id>=4&&src[i]>src[i+1]+25&&src[i+1]>104)v=1+s*.88;
       else v=high<4?(id+other===5?1.25:0):high===6?.94:.88*(1-Math.max(parts[i+2],parts[q+2])/255);
     }
     weight=Math.max(weight,v);
   }
   if(weight)for(let l=0;l<3;l++)a[i+l]=src[i+l]*(1-weight*(1-s));
 }
 if(out.canvas.width!==n)out.canvas.width=out.canvas.height=n;
 out.putImageData(frame,0,0);return out.canvas;
}
class Outline{
 constructor(){
   this.parts=new Parts();this.output=canvas().getContext('2d');
   // Both assembled layers feed WebGL. Forcing CPU storage here makes
   // every part copy wait for a graphics readback.
   this.raw=canvas().getContext('2d');
   if(sharedShader===undefined){
     const surface=canvas();
     sharedShader=null;
     try{sharedShader=shader(surface)}catch(e){console.warn(e)}
     surface.onwebglcontextlost=()=>{sharedShader=null;};
   }
   this.width=2;this.darkness=.48;
 }
 begin(n){
   this.parts.begin(n);
   const c=this.raw;
   if(c.canvas.width!==n)c.canvas.width=c.canvas.height=n;
   c.clearRect(0,0,n,n);c.imageSmoothingEnabled=false;return c;
 }
 finish(silhouette){
   const w=this.width,s=1-this.darkness;
   return silhouette||!w?this.raw.canvas:sharedShader?sharedShader(this.raw.canvas,w,s,this.parts.map):software(this.raw,w,s,this.parts.map,this.output);
 }
}

const key='wildbound.graphics.outline';
const normalize=value=>[0,1,1.5,2].includes(value)?value:2;
function readWidth(){
 try{return normalize(Number(globalThis.localStorage?.getItem(key)??2));}catch{return 2;}
}
let width=readWidth(),regularOutline,largeOutline;
export const outlineWidth=()=>width;
export function setOutlineWidth(value){
 width=normalize(value);
 try{globalThis.localStorage?.setItem(key,String(width));}catch{}
 return width;
}

// Inventory icons are cached at their native resolution. Leave the source
// pixels intact for editors, dyes and the next thickness change.
export function outlineIcon(image){
 if(!width||!image.getContext||image.width!==image.height)return image;
 const c=image.getContext('2d');
 if(!c.getImageData||!c.putImageData)return image;
 return software(c,width,.52,null,c);
}

// Assemble the color and depth maps together, painting each layer once.
// Keep interaction geometry in the caller's coordinates.
export function drawOutlinedExplorer(target,paint,large){
 // Keep the two native sizes warm. Alternating a hat and a bare head
 // otherwise reallocates all three 2D canvases and the WebGL drawing buffer.
 const effect=large?(largeOutline??=new Outline()):(regularOutline??=new Outline());
 const n=large?432:288,scale=3,x=n/2,y=x+36;
 effect.width=width;
 const raw=effect.begin(n),pen=effect.parts.pen;
 // Outlines change RGB only. Keep identical layer compositing for a
 // projected shadow, without assembling a depth map or shading it.
 const silhouette=target.__shadowSilhouette;
 for(const field of ['__motion','__fringe','__kit','__pants','__boots','__gloves','__shoulders'])
   pen[field]=target[field];
 pen.__unlined=true;
 pen.setTransform(scale,0,0,scale,x,y);
 pen.__assembledLayer=(id,joints)=>{
   const side=id.endsWith('R')?1:0,arm=/^(?:Upper arm|Arm|Forearm) /.test(id);
   const group=id==="Hood rim"?7:/Head|Hair/.test(id)?6:arm?4+side:id.startsWith('Leg ')?2+side:
     /Held|Weapon|Shield|Scarf|Fitted scarf|Cape/.test(id)?7:1;
   const joint=arm&&joints?.['shoulder'+id.slice(-1)];
   const pt=joint&&pen.getTransform().transformPoint(joint);
   effect.parts.stamp(group,pt?[pt.x,pt.y]:null,raw,!silhouette&&width);
 };
 pen.save();
 try{
   const result=paint(pen);
   // A completed stamp consumed and cleared its layer. Only a painter
   // that left extra detail after its final stamp has anything to blend.
   const b=effect.parts.bounds;
   if(b.r>b.x&&b.b>b.y)raw.drawImage(pen.canvas,0,0);
   target.imageSmoothingEnabled=false;
   const resultSurface=effect.finish(silhouette);
   // GL viewport starts at bottom left. 2D and software output are n by n.
   target.drawImage(resultSurface,0,resultSurface.height-n,n,n,-x/scale,-y/scale,n/scale,n/scale);
   return result;
 }finally{pen.restore();pen.__assembledLayer=null;}
}
