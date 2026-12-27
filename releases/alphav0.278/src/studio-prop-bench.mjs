import {mountPixelRecipePanel} from './pixel-recipe-panel.mjs';
import {rgbaToSprite,spriteToRgba} from './pixels.mjs';
import {studioStackProps,applyStudioStack} from './sprite-stack-props.mjs';
import {mountPxlView} from './studio-pxl.mjs';

const views=['top','front','side','back'];
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function raster(sprite){
 const c=canvas(sprite.width,sprite.height);c.getContext('2d').putImageData(new ImageData(spriteToRgba(sprite),c.width,c.height),0,0);return c;
}
async function readView(src){
 const img=new Image();img.src=src;await img.decode();
 if(img.width>128||img.height>128)throw Error('Use registered views up to 128 pixels per side.');
 const c=canvas(img.width,img.height),ctx=c.getContext('2d');ctx.drawImage(img,0,0);
 return rgbaToSprite(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height);
}
export function carveProp(faces){
 const {top,front,side,back}=faces,w=top.width,d=top.height,h=front.height;
 if(front.width!==w||back.width!==w||side.width!==d||side.height!==h||back.height!==h)throw Error('Match the top width to front and back, top depth to side width, and all elevation heights.');
 const strip=canvas(w*h,d),ctx=strip.getContext('2d');
 const color=(v,x,y)=>v.palette[v.pixels[y*v.width+x]];
 for(let z=0;z<h;z++)for(let y=0;y<d;y++)for(let x=0;x<w;x++){
  const row=h-1-z,t=color(top,x,y),f=color(front,x,row),s=color(side,y,row),b=color(back,w-1-x,row);
  if([t,f,s,b].includes('transparent'))continue;
  ctx.fillStyle=z===h-1?t:y===d-1?f:y===0?b:x===w-1||x===0?s:t;ctx.fillRect(z*w+x,y,1,1);
 }
 return {strip,w,d,h};
}
export function mountPropBench(host){
 host.innerHTML='<h3>Pixel prop workshop</h3><label>Working view <select></select></label> <label>Import view PNG <input type="file" accept="image/png"></label> <button data-example>Load crate example</button><div data-edit></div><canvas data-face></canvas><canvas data-turn width="180" height="140"></canvas><label>Turntable angle <input type="range" min="0" max="359" value="25"></label><button data-save>Export bottom-first slice strip</button> <button data-view>Export working view</button><p role="status"></p><a href="./assets/studio-art/AI-CODEX-GUIDE.md" target="_blank">AI/Codex workflow and example files</a>';
 const faces={},choice=host.querySelector('select'),face=host.querySelector('[data-face]'),turn=host.querySelector('[data-turn]'),angle=host.querySelector('[type=range]'),status=host.querySelector('[role=status]');
 const project=document.createElement('section');
 project.innerHTML='<label>In-game prop <select></select></label><button data-apply>Apply to selected prop</button> <button data-project>Export editable project</button> <label>Open editable project <input type="file" accept=".json"></label>';
 host.append(project);const target=project.querySelector('select');target.append(...studioStackProps.map(k=>new Option(k,k)));
 project.querySelector('[data-apply]').onclick=()=>{try{if(!stack)throw Error('Make a valid stack first.');applyStudioStack(target.value,stack.strip.toDataURL(),stack.w,stack.d,stack.h);status.textContent='Applied to '+target.value+' on this computer.';}catch(e){status.textContent=e.message;}};
 project.querySelector('[data-project]').onclick=()=>{const data={version:1,target:target.value,views:Object.fromEntries(views.map(k=>[k,raster(faces[k]).toDataURL()]))};const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=target.value+'.prop.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 project.querySelector('input').onchange=async e=>{try{const data=JSON.parse(await e.target.files[0].text());const loaded=await Promise.all(views.map(k=>{if(!data.views?.[k]?.startsWith('data:image/png;base64,'))throw Error('Invalid project view '+k);return readView(data.views[k]);}));views.forEach((k,i)=>faces[k]=loaded[i]);if(studioStackProps.includes(data.target))target.value=data.target;show();}catch(err){status.textContent=err.message;}};
 choice.append(...views.map(v=>new Option(v,v)));let stack,finished,key='',previewStack,previewKey='';
 const slicer=document.createElement('fieldset');slicer.innerHTML='<legend>Four-view slicer</legend><label>Palette colors <input type="number" min="0" max="128" value="24"></label><label>Shading <input type="number" min="0" max="1" step="0.05" value="0.15"></label><label><input type="checkbox"> Rounded cross sections</label><button type="button">Carve with sprite-stacking</button>';
 turn.after(slicer);const carveButton=slicer.querySelector('button');
 carveButton.disabled=!window.desktop?.carveStudioViews;
 carveButton.onclick=async()=>{
  carveButton.disabled=true;
  try{
   const order=['top','side','front','back'],sources=order.map(v=>raster(faces[v])),padding=18;
   const sheet=canvas(sources.reduce((n,c)=>n+c.width+padding,padding),Math.max(...sources.map(c=>c.height))+padding*2);
   let x=padding;const pen=sheet.getContext('2d');for(const c of sources){pen.drawImage(c,x,Math.floor((sheet.height-c.height)/2));x+=c.width+padding;}
   const params=slicer.querySelectorAll('input'),snapshot=JSON.stringify(faces);
   const result=await window.desktop.carveStudioViews({sheet:sheet.toDataURL(),count:faces.front.height,palette:Number(params[0].value),shade:Number(params[1].value),round:params[2].checked});
   const strip=new Image();strip.src=result.image;await strip.decode();
   if(snapshot!==JSON.stringify(faces))throw Error('Views changed during carving. Carve the updated views again.');
   const tile=canvas(strip.width,strip.height);tile.getContext('2d').drawImage(strip,0,0);finished={strip:tile,w:result.w,d:result.d,h:result.h};key=snapshot;show();status.textContent+=' · Upstream carve. '+result.report;
  }catch(err){status.textContent=err.message;}finally{carveButton.disabled=false;}
 };
 const paint=document.createElement('fieldset');paint.innerHTML='<legend>Paint the working view</legend><label>Ink <input type="color" value="#a88854"></label><label><input type="checkbox"> Erase</label><button type="button">Undo stroke</button>';
 face.before(paint);const strokes=[];let painting=false;
 function paintAt(e){
  const sprite=faces[choice.value];if(!sprite)return;
  const box=face.getBoundingClientRect(),scale=Math.min(box.width/sprite.width,box.height/sprite.height);
  const x=Math.floor((e.clientX-box.left-(box.width-sprite.width*scale)/2)/scale),y=Math.floor((e.clientY-box.top-(box.height-sprite.height*scale)/2)/scale);
  if(x<0||y<0||x>=sprite.width||y>=sprite.height)return;
  const color=paint.querySelector('[type=color]').value;
  let index=0;
  if(!paint.querySelector('[type=checkbox]').checked){index=sprite.palette.indexOf(color);if(index<0)index=sprite.palette.push(color)-1;}
  sprite.pixels[y*sprite.width+x]=index;show();
 }
 face.onpointerdown=e=>{if(!faces[choice.value])return;painting=true;strokes.push([choice.value,structuredClone(faces[choice.value])]);if(strokes.length>30)strokes.shift();face.setPointerCapture(e.pointerId);paintAt(e);};
 face.onpointermove=e=>{if(painting)paintAt(e);};face.onpointerup=face.onpointercancel=()=>{painting=false;};
 paint.querySelector('button').onclick=()=>{const entry=strokes.pop();if(entry){choice.value=entry[0];faces[entry[0]]=entry[1];show();}};
 function show(){
  const sprite=faces[choice.value];if(!sprite)return;
  const c=raster(sprite);face.width=c.width;face.height=c.height;face.getContext('2d').drawImage(c,0,0);
  const ctx=turn.getContext('2d');ctx.clearRect(0,0,turn.width,turn.height);stack=null;
  try{
   const state=JSON.stringify(faces);
   if(finished&&key===state)stack=finished;
   else{if(previewKey!==state){previewStack=carveProp(faces);previewKey=state;}stack=previewStack;}
  }catch(e){status.textContent=e.message;return;}
  const {w,d,h,strip}=stack,k=Math.min(3,145/(w+d),115/(h+(w+d)*.5));
  for(let z=0;z<h;z++){ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(90,110-z*k);ctx.scale(k,k*.55);ctx.rotate(Number(angle.value)*Math.PI/180);ctx.drawImage(strip,z*w,0,w,d,-w/2,-d/2,w,d);ctx.restore();}
  status.textContent=w+' × '+d+' pixels per slice · '+h+' layers';
 }
 async function example(){
  try{const sprites=await Promise.all(views.map(v=>readView('./assets/studio-art/example-crate-'+v+'.png')));views.forEach((v,i)=>faces[v]=sprites[i]);show();}catch(e){status.textContent=e.message;}
 }
 mountPixelRecipePanel(host.querySelector('[data-edit]'),{getDraft:()=>faces[choice.value],applyFrame:s=>{faces[choice.value]=s;show();}});
 mountPxlView(host.querySelector('[data-edit]'),s=>{faces[choice.value]=s;show();});
 choice.onchange=show;angle.oninput=show;host.querySelector('[data-example]').onclick=example;
 host.querySelector('[type=file]').onchange=async e=>{const f=e.target.files[0];if(!f)return;const url=URL.createObjectURL(f);try{faces[choice.value]=await readView(url);show();}catch(err){status.textContent=err.message;}finally{URL.revokeObjectURL(url);e.target.value='';}};
 function save(c,name){if(!c)return;const a=document.createElement('a');a.download=name;a.href=c.toDataURL();a.click();}
 host.querySelector('[data-save]').onclick=()=>save(stack?.strip,'prop-bottom-first-slices.png');
 host.querySelector('[data-view]').onclick=()=>save(face,'prop-'+choice.value+'.png');
 const layout=document.createElement('div'),controls=document.createElement('div'),stage=document.createElement('div'),previews=document.createElement('div');
 layout.className='prop-workspace';previews.className='prop-previews';
 controls.append(choice.parentElement,host.querySelector('label:has(input[type=file])'),host.querySelector('[data-example]'),host.querySelector('[data-edit]'),paint);
 const previewPane=(name,content)=>{const figure=document.createElement('figure'),label=document.createElement('figcaption');label.textContent=name;figure.append(label,content);return figure;};
 previews.append(previewPane('Working pixels',face),previewPane('Rotating prop',turn));
 status.dataset.stackStatus='';stage.append(previews,angle.parentElement,status,slicer,host.querySelector('[data-save]'),host.querySelector('[data-view]'),project);
 layout.append(controls,stage);host.querySelector('h3').after(layout);example();
}

export function mountStyleBible(host){
 const refs=[
  ['UI','ui.webp','Keep the active choice distinct at couch distance. Set instructions in clean display text.'],
  ['Characters','characters.webp','Match feet, equipment and facing against the native 43-unit explorer.'],
  ['Creatures and motion','creatures.gif','Keep readable silhouettes through anticipation, contact and recovery.'],
  ['Props and interiors','interiors.jpg','Anchor at the bearing edge. Use a lighter top and a darker front face.'],
  ['Terrain','terrain.png','Group foliage into clusters. Preserve walkable edges beneath painted transitions.'],
  ['Native props','example-crate-front.png','Register the same footprint and material bands across the four elevations.'],
 ];
 const title=document.createElement('h3');title.textContent='Wildbound style bible';host.append(title);
 for(const [name,file,tip] of refs){const figure=document.createElement('figure'),image=new Image(),caption=document.createElement('figcaption');image.src='./assets/studio-art/'+file;image.alt=name+' reference';caption.textContent=name+' — '+tip;figure.append(image,caption);host.append(figure);}
 const archive=document.createElement('section');host.append(archive);
 fetch('./assets/studio-art/reference-index.json').then(r=>r.json()).then(groups=>{
  for(const [name,files] of Object.entries(groups)){
   const section=document.createElement('details'),summary=document.createElement('summary');summary.textContent=name+' ('+files.length+')';section.append(summary);archive.append(section);
   section.addEventListener('toggle',()=>{if(!section.open||section.children.length>1)return;
    for(const file of files){const link=document.createElement('a'),image=new Image();link.href='./'+file;link.target='_blank';image.loading='lazy';image.width=144;image.src=link.href;image.alt=file.split('/').pop();image.title=image.alt;link.append(image);section.append(link);}
   });
  }
 }).catch(()=>{archive.textContent='Reference index unavailable.';});
 const guide=document.createElement('a');guide.textContent='AI/Codex prop guide and labeled examples';guide.href='./assets/studio-art/AI-CODEX-GUIDE.md';guide.target='_blank';host.append(guide);
 const form=document.createElement('form');form.innerHTML='<h4>Add a style reference</h4><label>Category <select></select></label><label>What to copy from this reference <input required></label><label>Reference image <input required type="file" accept="image/*"></label><button>Add reference</button><p role="status"></p>';
 const category=form.querySelector('select'),note=form.querySelector('input'),picker=form.querySelector('[type=file]'),status=form.querySelector('[role=status]'),personal=document.createElement('section');
 category.append(...refs.map(([name])=>new Option(name,name)));host.append(form,personal);
 function show(record){
  const figure=document.createElement('figure'),image=new Image(),caption=document.createElement('figcaption'),url=URL.createObjectURL(record.file);
  image.src=url;image.alt=record.note;image.onload=()=>URL.revokeObjectURL(url);caption.textContent=record.category+' — '+record.note;figure.append(image,caption);personal.append(figure);
 }
 const request=indexedDB.open('wildbound-studio-style',1);
 request.onupgradeneeded=()=>request.result.createObjectStore('references',{autoIncrement:true});
 request.onerror=()=>{status.textContent='Reference library unavailable.';};
 request.onsuccess=()=>{
  const db=request.result,all=db.transaction('references').objectStore('references').getAll();all.onsuccess=()=>all.result.forEach(show);
  form.onsubmit=e=>{e.preventDefault();const file=picker.files[0];if(!file||!note.value.trim())return;
   const record={category:category.value,note:note.value.trim(),file},tx=db.transaction('references','readwrite');tx.objectStore('references').add(record);
   tx.oncomplete=()=>{show(record);status.textContent='Saved reference on this computer.';form.reset();};tx.onerror=()=>{status.textContent=tx.error.message;};
  };
 };
}
