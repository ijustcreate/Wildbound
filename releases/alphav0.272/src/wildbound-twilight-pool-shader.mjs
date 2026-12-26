import {beginWebGLProgram,readyWebGLProgram} from './webgl-program.mjs';

const width=416,height=240,lineLimit=8;
let material,failed=false;
const vertices=`
  attribute vec2 position;
  varying vec2 viewPoint;
  void main() {
    viewPoint=(position+1.0)*0.5;
    gl_Position=vec4(position,0.0,1.0);
  }`;
const fragment=`
  precision highp float;
  varying vec2 viewPoint;
  uniform vec4 view;
  uniform vec4 shores[8];
  uniform vec2 poolEnds;
  uniform float time;

  float hash(vec2 cell) {
    return fract(sin(dot(mod(cell,4096.0),vec2(29.77,83.19)))*8192.73);
  }
  float cloud(vec2 p) {
    vec2 id=floor(p),f=fract(p);
    f=f*f*(3.0-2.0*f);
    return mix(mix(hash(id),hash(id+vec2(1.0,0.0)),f.x),
      mix(hash(id+vec2(0.0,1.0)),hash(id+vec2(1.0,1.0)),f.x),f.y);
  }
  void main() {
    vec2 local=vec2(viewPoint.x,1.0-viewPoint.y)*view.zw;
    float gap=100000.0;
    for(int i=0;i<8;i++) {
      vec4 line=shores[i];
      if(local.x>=line.x && local.x<=line.z) {
        float shore=mix(line.y,line.w,(local.x-line.x)/max(0.1,line.z-line.x));
        gap=min(gap,local.y-shore);
      }
    }
    if(gap<1.0 || gap>=600.0)discard;
    vec2 p=floor((view.xy+local)/2.0)*2.0;
    float tide=sin(p.x*0.023+p.y*0.115-time*1.13);
    float crossWave=sin(p.x*0.049-p.y*0.126+time*1.54);
    vec2 warped=p+vec2(tide*6.0,crossWave*3.0);
    float dust=cloud(warped*vec2(0.008,0.019)+vec2(0.0,time*0.018));
    float knots=cloud(warped*vec2(0.018,0.047)-vec2(time*0.021,0.0));
    float spiral=0.5+0.5*sin(p.x*0.006+p.y*0.029+dust*5.0);
    vec3 color=mix(vec3(0.029,0.036,0.086),vec3(0.139,0.102,0.231),dust*0.58+spiral*0.28);
    color+=vec3(0.062,0.031,0.094)*smoothstep(0.44,0.92,knots*dust*1.54);

    // The silver-blue reflection breaks into staggered horizontal ripples.
    // Range falls off with distance from the foot of the curtain.
    float near=1.0-smoothstep(7.0,112.0,gap);
    float striation=sin(gap*(0.28+0.034*knots)+tide*1.7-time*2.0);
    float reflected=smoothstep(0.04,0.86,striation*0.50+crossWave*0.12+knots*0.63);
    float crest=near*smoothstep(0.70,1.0,reflected)*mix(0.46,1.0,dust);
    color+=vec3(0.055,0.143,0.177)*near*reflected+vec3(0.094,0.165,0.189)*crest;
    color+=vec3(0.084,0.129,0.156)*(1.0-smoothstep(2.0,34.0,gap))*(0.34+dust*0.59);

    float haze=cloud(p*vec2(0.005,0.024)+vec2(time*0.069,-time*0.032));
    float horizon=smoothstep(107.0,263.0,gap+(haze-0.5)*83.0);
    float mist=horizon*(0.25+smoothstep(0.24,0.83,haze)*0.69);
    vec2 cell=floor(warped/vec2(17.0,13.0));
    vec2 flake=fract(warped/vec2(17.0,13.0))-vec2(hash(cell+19.0),hash(cell+41.0));
    float stars=step(0.78,hash(cell))*step(abs(flake.x),0.05)*step(abs(flake.y),0.07);
    color+=vec3(0.33,0.27,0.48)*stars*(0.72+0.28*sin(time*0.8+hash(cell)*38.0))*(1.0-horizon*0.93);
    const vec3 obscurity=vec3(0.022,0.021,0.059);
    color=mix(color,obscurity+vec3(0.068,0.05,0.101)*haze,mist);
    color=mix(color,obscurity,smoothstep(230.0,479.0,gap));
    float side=min(local.x-poolEnds.x,poolEnds.y-local.x);
    gl_FragColor=vec4(color,0.97*smoothstep(0.0,165.0,side)*(1.0-smoothstep(185.0,600.0,gap)));
  }`;

function initialize(){
  if(typeof OffscreenCanvas==='undefined')return false;
  const canvas=new OffscreenCanvas(width,height);
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:true});
  if(!gl)return false;
  material={canvas,gl,pending:beginWebGLProgram(gl,vertices,fragment),lines:new Float32Array(lineLimit*4)};
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();failed=true;material=null;});
  return true;
}

function link(surface){
  const {gl}=surface,program=readyWebGLProgram(gl,surface.pending);
  if(!program)return false;
  surface.program=program;
  surface.pending=null;
  gl.useProgram(program);
  const quad=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,quad);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const position=gl.getAttribLocation(program,'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  surface.uniforms={
    view:gl.getUniformLocation(program,'view'),
    line:gl.getUniformLocation(program,'shores[0]'),
    poolEnds:gl.getUniformLocation(program,'poolEnds'),
    time:gl.getUniformLocation(program,'time'),
  };
  return true;
}

export function paintTwilightPoolShader(c,bounds,time,segments){
  // Fade at the physical ends of the curtain, never at a viewport or atlas tile edge.
  const curtain=segments.filter(line=>line.dx<-2&&Math.max(line.startDrop,line.endDrop)>2);
  const fronts=curtain.filter(line=>
    line.endX<bounds.right&&line.x>bounds.left&&Math.min(line.y,line.endY)<bounds.bottom&&
    Math.max(line.y,line.endY)+620>bounds.top).slice(0,lineLimit);
  if(!fronts.length||failed)return false;
  try{
    if(!material&&!initialize()){failed=true;return false;}
    if(!material.program&&!link(material))return false;
  }catch{
    failed=true;
    return false;
  }
  const {canvas,gl,lines,uniforms}=material;
  const {left,top,right,bottom}=bounds,w=right-left,h=bottom-top;
  lines.fill(-99999);
  for(const [i,line] of fronts.entries()){
    lines.set([line.endX-left-1,line.endY+line.endDrop-top,line.x-left+1,line.y+line.startDrop-top],i*4);
  }
  gl.uniform4f(uniforms.view,left,top,w,h);
  gl.uniform2f(uniforms.poolEnds,Math.min(...curtain.map(s=>s.endX))-left,Math.max(...curtain.map(s=>s.x))-left);
  gl.uniform4fv(uniforms.line,lines);
  gl.uniform1f(uniforms.time,time);
  gl.clearColor(0,0,0,0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  c.save();
  c.imageSmoothingEnabled=false;
  c.drawImage(canvas,left,top,w,h);
  c.restore();
  return true;
}

export const twilightPoolShaderReady=()=>!!material?.program;
