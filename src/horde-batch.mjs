// Submit contiguous, unlit, depth-sorted poses. Never cross a building,
// player, damaged actor or effect. The caller can replay the same stamps in 2D.
let batch;
function createBatch(){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{antialias:false,depth:false});
 if(!gl)return null;
 const program=gl.createProgram();
 function shader(type,source){
  const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  gl.attachShader(program,sh);gl.deleteShader(sh);
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec4 rect;
 layout(location=1) in float layer;
 out vec3 uv;
 void main(){
   vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);
   uv=vec3(p,layer);
   gl_Position=vec4((rect.xy+rect.zw*p)*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
 }`);
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 uniform highp sampler2DArray poses;
 in vec3 uv;
 out vec4 color;
 void main(){color=texture(poses,uv);}`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 for(let i=0;i<2;i++){
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i?1:4,gl.FLOAT,false,20,i*16);gl.vertexAttribDivisor(i,1);
 }
 // Texture capacity counts distinct poses. A crowd can reuse one pose
 // hundreds of times without allocating any more texture layers.
 const target=gl.TEXTURE_2D_ARRAY,slots=new Map(),capacity=96,values=new Float32Array(512*5);
 gl.bindTexture(target,gl.createTexture());gl.texStorage3D(target,1,gl.RGBA8,256,320,capacity);
 gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 return (ctx,items)=>{
  if(gl.isContextLost()||items.length*5>values.length)return false;
  if(items.length>capacity&&new Set(items.map(s=>s.image)).size>capacity)return false;
  const m=ctx.getTransform();if(m.b||m.c||m.a<=0||m.d<=0)return false;
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(const s of items){
   left=Math.min(left,s.x);top=Math.min(top,s.y);right=Math.max(right,s.x+s.w);bottom=Math.max(bottom,s.y+s.h);
  }
  const x=Math.floor(m.a*left+m.e),y=Math.floor(m.d*top+m.f);
  const w=Math.ceil(m.a*right+m.e)-x,h=Math.ceil(m.d*bottom+m.f)-y;
  if(w>3072||h>2048)return false;
  if(canvas.width<w||canvas.height<h){canvas.width=Math.ceil(w/256)*256;canvas.height=Math.ceil(h/256)*256;}
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT);
  for(const [i,s] of items.entries()){
   let slot=slots.get(s.image);
   if(slot!=null)slots.delete(s.image);
   else{
    slot=slots.size;
    if(slot>=capacity){const oldest=slots.keys().next().value;slot=slots.get(oldest);slots.delete(oldest);}
    gl.texSubImage3D(target,0,0,0,slot,256,320,1,gl.RGBA,gl.UNSIGNED_BYTE,s.image);
   }
   slots.set(s.image,slot);
   values.set([(s.x*m.a+m.e-x)/w,(s.y*m.d+m.f-y)/h,s.w*m.a/w,s.h*m.d/h,slot],i*5);
  }
  gl.bufferData(gl.ARRAY_BUFFER,values,gl.STREAM_DRAW,0,items.length*5);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,items.length);
  if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())return false;
  ctx.save();ctx.resetTransform();ctx.drawImage(canvas,0,canvas.height-h,w,h,x,y,w,h);ctx.restore();
  return true;
 };
}
export function flushHorde(ctx,items,stats){
 if(!items.length)return;
 let drawn=false;
 if(items.length>=8&&!items.some(s=>s.sx!==undefined)){
  try{if(batch===undefined)batch=createBatch();drawn=batch?.(ctx,items);}
  catch{batch=null;}
 }
 if(!drawn){
  ctx.save();ctx.imageSmoothingEnabled=false;
  for(const s of items)if(s.sx!==undefined)ctx.drawImage(s.image,s.sx,s.sy,128,160,s.x,s.y,s.w,s.h);
  else ctx.drawImage(s.image,s.x,s.y,s.w,s.h);
  ctx.restore();
 }else if(stats){
  stats.batches=(stats.batches||0)+1;stats.instances=(stats.instances||0)+items.length;
 }
 items.length=0;
}
