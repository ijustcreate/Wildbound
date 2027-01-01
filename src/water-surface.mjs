import {beginGpuPass,endGpuPass} from './gpu-performance.mjs';
import {beats,beatFrame} from './pixel-beats.mjs';
import {pixelLightQuality} from './pixel-light-quality.mjs';
import {SCHLICK_WATER_GLSL,paintPixelCaustics} from './pixel-water-atmosphere.mjs';
// Noise adapted from boona13/threejs-grass-water-shaders (MIT); see THIRD_PARTY_WATER.md.
import {waterAt} from './environment.mjs';
import {beginWebGLProgram,readyWebGLProgram} from './webgl-program.mjs';
const vertex='attribute vec2 position;varying vec2 uv;void main(){uv=(position+1.)*.5;gl_Position=vec4(position,0,1);}';
const fragment=`precision highp float;
uniform float time; uniform float quality; varying vec2 uv;
${SCHLICK_WATER_GLSL}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p,float period){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(hash(mod(i,period)),hash(mod(i+vec2(1,0),period)),u.x),mix(hash(mod(i+vec2(0,1),period)),hash(mod(i+vec2(1,1),period)),u.x),u.y);}
float wave(vec2 p){return noise(p+vec2(time*.16,time*.09),40.)*.65+noise(p*2.1-vec2(time*.12,time*.07),84.)*.25+noise(p*4.3+time*.1,172.)*.1;}
void main(){vec2 p=uv*40.;float n=wave(p);vec2 slope=vec2(wave(p+vec2(.08,0))-n,wave(p+vec2(0,.08))-n)*8.;
float light=pow(max(0.,dot(normalize(vec3(-slope,1.)),normalize(vec3(.4,.6,1.)))),18.);
float foam=smoothstep(.74,.81,n)*.32;
 float ripple=pow(max(0.,sin(p.y*8.953539+sin(p.x*2.984513+time)*1.4+time*1.4)),22.)*smoothstep(.46,.68,n);
vec3 color=mix(vec3(.035,.24,.32),vec3(.11,.52,.57),n);color+=light*vec3(.16,.24,.24)+foam+ripple*vec3(.13,.24,.23);
 if(quality>0.){
  // Air-water Fresnel using the existing wave slope, at the game's
  // three-quarter viewing angle. A palette sky term, not a second scene pass.
  vec3 normal=normalize(vec3(-slope,1.));
  float f=waterFresnel(dot(normal,normalize(vec3(.0,.72,.69))));
  float reflectance=clamp(f*(1.+quality*.50),0.,.58);
  color=mix(color,vec3(.30,.53,.57),reflectance);
  float sheen=pow(max(0.,dot(normal,normalize(vec3(-.26,.45,.85)))),28.);
  color+=sheen*reflectance*vec3(.35,.37,.25)*(.8+quality*.2);
 }
 gl_FragColor=vec4(color,1.);}`;
let renderer,pending,failed=false;
export function waterShaderStatus(){return renderer?'webgl':failed?'fallback':'uninitialized';}
function begin(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=400;
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)throw Error('WebGL unavailable');
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer=pending=null;failed=true;});
 canvas.addEventListener('webglcontextrestored',()=>{failed=false;});
 return {canvas,gl,link:beginWebGLProgram(gl,vertex,fragment)};
}
function finish({canvas,gl},program){
 gl.useProgram(program);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const location=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,2,gl.FLOAT,false,0,0);
 const surface=document.createElement('canvas');surface.width=surface.height=400;return {canvas,surface,pen:surface.getContext('2d'),gl,time:gl.getUniformLocation(program,'time'),quality:gl.getUniformLocation(program,'quality'),frame:-1,lastQuality:-1,patterns:new WeakMap(),finePatterns:new WeakMap()};
}
export function prepareWaterSurface(){
 if(!renderer&&!failed)try{
  pending??=begin();
  const program=readyWebGLProgram(pending.gl,pending.link);
  if(program){renderer=finish(pending,program);pending=null;}
 }catch(e){pending=null;failed=true;console.warn('Water shader fallback:',e.message);}
 return !!renderer;
}
export function drawWaterSurface(c,g,x,y,w,h,options={}){
 prepareWaterSurface();
 const t=g.time||0,quality=pixelLightQuality(g),optics=options.fineIce?0:quality.water;
 if(renderer){
  const r=renderer,frame=beatFrame(t,beats.water);
  if(frame!==r.frame||r.lastQuality!==optics){r.gl.uniform1f(r.time,frame/beats.water);r.gl.uniform1f(r.quality,optics);r.lastQuality=optics;const gpuToken=beginGpuPass(r.gl,'water tile');try{r.gl.drawArrays(r.gl.TRIANGLE_STRIP,0,4);}finally{endGpuPass(gpuToken);}r.pen.drawImage(r.canvas,0,0);r.frame=frame;r.patterns=new WeakMap();r.finePatterns=new WeakMap();}
  const fine=options.fineIce===true,patterns=fine?r.finePatterns:r.patterns;
  let pattern=patterns.get(c);
  if(!pattern){
   pattern=c.createPattern(r.surface,'repeat');
   pattern.setTransform({a:fine?2:4,d:fine?2:4});
   patterns.set(c,pattern);
  }
  c.save();c.imageSmoothingEnabled=false;c.fillStyle=pattern;c.fillRect(x,y,w,h);c.restore();
 }
 else{c.fillStyle='#246779';c.fillRect(x,y,w,h);c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.strokeStyle='#88d6d544';for(let row=Math.floor(y/12)*12;row<y+h;row+=12){c.beginPath();for(let px=x;px<=x+w;px+=4)c.lineTo(px,row+Math.sin(px*.08+t+row)*2);c.stroke();}c.restore();}
 const shallow=options.shallow??(waterAt(g,x+w/2,y+h/2)==='shallow');
 c.save();c.fillStyle=shallow?'#8fe5c58c':'#062e4940';c.fillRect(x,y,w,h);
 if(optics&&shallow)paintPixelCaustics(c,{left:x,top:y,width:w,height:h},t,{strength:quality.water>1?.5:.32,quality});
 const wet=kind=>['water','shallow','bridge','floodbridge'].includes(kind);
 c.beginPath();c.rect(x,y,w,h);c.clip();c.lineWidth=1;
 if(options.shoreRipples!==false)for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
   const neighbor=waterAt(g,x+w/2+dx*w,y+h/2+dy*h);
   if(wet(neighbor)&&(!shallow||neighbor!=='water'))continue;
   const pulse=(t*.8+(x+y)*.004)%1,inset=2+pulse*5;
   c.strokeStyle=`rgba(204,255,233,${(1-pulse)*.65})`;c.beginPath();
   for(let n=3;n<=29;n+=3){const wave=Math.sin(n*.35+t*2)*1.2;c.lineTo(dx?x+(dx<0?inset+wave:w-inset-wave):x+n,dy?y+(dy<0?inset+wave:h-inset-wave):y+n);}c.stroke();
 }
 c.restore();
}
