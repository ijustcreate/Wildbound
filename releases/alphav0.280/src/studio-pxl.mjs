import {Project,SIGNATURES} from '../vendor/claude-pxl/project.mjs';
import {channels} from '../vendor/claude-pxl/color.mjs';
import {rgbaToSprite} from './pixels.mjs';

export function paintPxlView(recipe){
 const {name,width,height,palette,operations}=recipe;
 if(![width,height].every(n=>Number.isInteger(n)&&n>=1&&n<=128)||!name||!Array.isArray(operations)||operations.length>4096)throw Error('Use a named 1–128 pixel view and up to 4096 operations.');
 const project=new Project(),env=project.env();env.pal(palette);
 const ops=operations.map(([op,...args])=>{
  if(!Object.hasOwn(SIGNATURES,op)||typeof env[op]!=='function')throw Error('Unknown pxl operation '+op);
  return env[op](...args);
 });
 env.sprite(name,{w:width,h:height},...ops);
 const image=project.build(name).img,rgba=new Uint8ClampedArray(width*height*4);
 image.data.forEach((color,i)=>rgba.set(channels(color),i*4));
 return rgbaToSprite(rgba,width,height);
}
export function mountPxlView(host,apply){
 const section=document.createElement('details');section.innerHTML='<summary>Paint with claude-pxl</summary><label>Palette and drawing operations <textarea rows="10" spellcheck="false"></textarea></label><button data-load>Load crate front example</button> <button data-apply>Apply pxl to working view</button> <button data-export>Export .px.js</button><p role="status"></p>';
 host.append(section);const text=section.querySelector('textarea'),status=section.querySelector('[role=status]');
 section.querySelector('[data-load]').onclick=async()=>{try{const r=await fetch('./assets/studio-art/example-crate-front.pxl.json');text.value=await r.text();}catch(e){status.textContent=e.message;}};
 section.querySelector('[data-apply]').onclick=()=>{try{const sprite=paintPxlView(JSON.parse(text.value));apply(sprite);status.textContent='Applied '+sprite.width+' × '+sprite.height+' view.';}catch(e){status.textContent=e.message;}};
 section.querySelector('[data-export]').onclick=()=>{try{
  const r=JSON.parse(text.value);paintPxlView(r);
  const ops=r.operations.map(([op,...args])=>op+'('+args.map(v=>JSON.stringify(v)).join(', ')+')');
  const code='pal('+JSON.stringify(r.palette)+')\nsprite('+JSON.stringify(r.name)+', '+JSON.stringify({w:r.width,h:r.height})+',\n  '+ops.join(',\n  ')+')\n';
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));const a=document.createElement('a');a.href=url;a.download=r.name+'.px.js';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }catch(e){status.textContent=e.message;}};
}
