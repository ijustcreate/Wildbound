// One reusable GPU pass for both the expedition and the playable lobby.
const KEY = 'wildbound-cel-shading';
let enabled = false;
try { enabled = globalThis.localStorage?.getItem(KEY) === 'on'; } catch {}
const renderers = new Map();
const unavailable = new Set();
export const celShadingEnabled = () => enabled;
export function setCelShading(value) {
  enabled = !!value;
  try { globalThis.localStorage?.setItem(KEY, enabled ? 'on' : 'off'); } catch {}
  return enabled;
}

const vertex = `attribute vec2 position;
varying vec2 uv;
void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}`;
// Five texture taps, with tone grouping rather than the old nine-tap FXAA
// blur. Preserve the scene hue, transparency, small details and material ramps.
const fragment = `precision mediump float;
uniform sampler2D scene;
uniform vec2 texel;
varying vec2 uv;
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
float matchTone(vec4 a,vec4 b){
 return (1.-smoothstep(.035,.145,length(a.rgb-b.rgb)))*step(.82,b.a)*step(.82,a.a);
}
void main(){
 vec4 c=texture2D(scene,uv);
 vec4 nw=texture2D(scene,uv+vec2(-1.,-1.)*texel);
 vec4 ne=texture2D(scene,uv+vec2(1.,-1.)*texel);
 vec4 sw=texture2D(scene,uv+vec2(-1.,1.)*texel);
 vec4 se=texture2D(scene,uv+vec2(1.,1.)*texel);
 float a=matchTone(c,nw),b=matchTone(c,ne),d=matchTone(c,sw),e=matchTone(c,se);
 // Average only similar nearby pigments; never blur across a silhouette.
 vec3 pigment=(c.rgb*2.+nw.rgb*a+ne.rgb*b+sw.rgb*d+se.rgb*e)/(2.+a+b+d+e);
 float m=luma(pigment),value=m*8.;
 float band=(floor(value)+smoothstep(.31,.69,fract(value)))/8.;
 float toned=mix(m,band,.94);
 // Bright saturated fire, cloth and tiny details keep their original hue.
 vec3 ink=pigment+(toned-m)*vec3(1.);
 float high=max(luma(nw.rgb),max(luma(ne.rgb),max(luma(sw.rgb),luma(se.rgb))));
 float darkEdge=smoothstep(.065,.26,high-luma(c.rgb))*step(.83,c.a);
 ink*=1.-.20*darkEdge;
 gl_FragColor=vec4(clamp(ink,0.,1.),c.a);
}`;

function createRenderer(bucket) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', {alpha:true, premultipliedAlpha:false, antialias:false, depth:false, stencil:false});
  if (!gl) throw Error('WebGL unavailable');
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault(); unavailable.add(bucket);
  });
  canvas.addEventListener('webglcontextrestored', () => { renderers.delete(bucket); unavailable.delete(bucket); });
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader); gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program,'position');
  gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for (const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  for (const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.uniform1i(gl.getUniformLocation(program,'scene'),0);
  return {canvas,gl,texel:gl.getUniformLocation(program,'texel'),width:0,height:0};
}

export function applyCelShading(ctx) {
  if (!enabled || !ctx?.canvas?.width || !ctx.canvas.height) return false;
  // At most two reusable contexts: small arcade/chess panes and large world.
  const bucket=ctx.canvas.width*ctx.canvas.height<=512*512?'small':'world';
  if(unavailable.has(bucket))return false;
  try {
    if(!renderers.has(bucket))renderers.set(bucket,createRenderer(bucket));
    const r=renderers.get(bucket), gl=r.gl, source=ctx.canvas;
    // Cap shader work at 1080p; the existing scene retains its normal resolution.
    const scale=Math.min(1,1920/source.width,1080/source.height);
    const width=Math.max(1,Math.round(source.width*scale)),height=Math.max(1,Math.round(source.height*scale));
    if (r.canvas.width!==width || r.canvas.height!==height) {r.canvas.width=width;r.canvas.height=height;}
    gl.viewport(0,0,width,height);
    if(r.width!==source.width || r.height!==source.height){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
      r.width=source.width;r.height=source.height;
    } else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,source);
    gl.uniform2f(r.texel,1.0/source.width,1.0/source.height);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    ctx.save();
    ctx.resetTransform(); ctx.globalAlpha=1; ctx.globalCompositeOperation='copy';
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(r.canvas,0,0,source.width,source.height);
    ctx.restore();
    return true;
  } catch (error) {
    unavailable.add(bucket);
    console.warn('Cel shading unavailable; keeping the original renderer.',error);
    return false;
  }
}
