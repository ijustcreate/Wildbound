import {rugPatterns} from './house-furniture-model.mjs';
import {drawProp} from './environment.mjs';
import {drawTemple} from './temple.mjs';
import {defaultHouse,houseLibrary,LOW_FURNITURE,furnitureHeight,upgradeHouseFeatures,saveHouseVersion,activateHouse,validateHouse,carveDoor,contains,houseDraft,preserveHouseDraft,flushHouseStorage} from './house-design.mjs';
import {drawFurniture,drawHouseCar,drawVehicleWheels,drawWindow} from './house-render.mjs';
import {drawHouseWall,drawHouseDoor} from './house-architecture-art.mjs';
import {SURFACE_PROPS,SURFACE_FURNITURE,furnishSurface} from './house-surfaces.mjs';
import {rotateHouseFurniture} from './furniture-art.mjs';
import {EDITABLE_LOCATIONS} from './location-designs.mjs';
const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
const groups=['floors','paths','pools','walls','doors','furniture','vehicles','trees','scenery','spawnPoints'];
export class HouseBuilder {
 constructor(options={}){this.options=options;const lib=houseLibrary();this.id=lib.active;this.house=structuredClone((lib.designs.find(d=>d.id===lib.active)||lib.designs[0]).house);this.house.vehicles ||= [];this.undo=[];this.redo=[];this.tool='select';this.view={zoom:1,x:800,y:800};const draft=houseDraft();if(draft?.house&&groups.filter(k=>!['vehicles','scenery','spawnPoints'].includes(k)).every(k=>Array.isArray(draft.house[k]))){this.id=draft.id;this.house=upgradeHouseFeatures(structuredClone(draft.house));this.house.vehicles ||= [];this.legacyDraft=!!(lib.designs.find(d=>d.id===draft.id)?.house.floorplanVersion===2&&!draft.house.floorplanVersion);}if(options.layout){this.house=structuredClone(options.layout);this.house.vehicles??=[];this.id=null;this.legacyDraft=false;}}
 cue(name){(this.options.sound||globalThis.window?.wildboundSound)?.(name);}
 snapshot(){this.undo.push(JSON.stringify(this.house));if(this.undo.length>60)this.undo.shift();this.redo=[];}
 message(text){this.status.textContent=text;}
 mount(root){this.house.scenery??=[];this.root=root;root.className='house-builder';root.replaceChildren();
 const toolbar=node('div');toolbar.className='house-toolbar';root.append(toolbar);
 if(this.options.mountPicker)this.options.mountPicker(toolbar);
 if(!this.options.locationId){const locations=node('select');locations.setAttribute('aria-label','Edit location');locations.append(new Option('House','house'));locations.append(new Option('Railway · dev test','railway'));for(const d of EDITABLE_LOCATIONS)locations.append(new Option(d.name,d.id));locations.onchange=async()=>{if(locations.value==='railway'){const {TrainEditor}=await import('./train-editor.mjs');await new TrainEditor().mount(root);return;}if(locations.value==='house')return;const{LocationEditor}=await import('./location-editor.mjs');new LocationEditor(locations.value).mount(root);};toolbar.append(locations);}
 const button=(text,fn)=>{const b=node('button',text);b.type='button';b.onclick=async()=>{b.disabled=true;try{await fn();}catch(e){this.message('Not applied: '+e.message);}finally{b.disabled=false;}};toolbar.append(b);return b;};
 const versions=node('select');versions.setAttribute('aria-label','Saved house version');for(const d of houseLibrary().designs){const o=node('option',d.house.name);o.value=d.id;o.selected=d.id===this.id;versions.append(o);}versions.onchange=()=>{this.snapshot();this.id=versions.value;this.house=structuredClone(houseLibrary().designs.find(d=>d.id===this.id).house);this.legacyDraft=false;this.selected=null;this.mount(root);};if(!this.options.locationId)toolbar.append(versions);
 this.name=node('input');this.name.value=this.house.name;this.name.maxLength=60;this.name.setAttribute('aria-label','House design name');this.name.onchange=()=>{this.snapshot();this.house.name=this.name.value;this.draw();};toolbar.append(this.name);
 const commit=async(asNew=false)=>{
  if(this.options.onSave){this.house.name=this.name.value;await this.options.onSave(this.house);this.cue('save');this.message('Saved and active for this location. Existing encounter progress is preserved.');return;}
  this.house.name=this.name.value;this.id=saveHouseVersion(this.house,asNew?null:this.id);
  this.cue('save');
  this.legacyDraft=false;preserveHouseDraft(this.house,this.id);await flushHouseStorage();
  const detail={message:'Saved and active for House expeditions.'};window.dispatchEvent(new CustomEvent('wildbound-house-applied',{detail}));
  this.mount(root);this.message(detail.message);
 };
 button('Save & use in game',()=>commit());
 if(!this.options.locationId){button('Save as new',()=>commit(true));button('Use this version',()=>commit());}
 this.saveState=node('strong');this.saveState.className='house-save-state';this.saveState.setAttribute('role','status');toolbar.append(this.saveState);
 if(this.legacyDraft)button('Show current layout',async()=>{
  const old=structuredClone(this.house);old.name='Unfinished original-house draft';saveHouseVersion(old,null,false);
  const lib=houseLibrary();this.id=lib.active;this.house=structuredClone(lib.designs.find(d=>d.id===lib.active).house);
  this.legacyDraft=false;this.selected=null;this.mount(root);await flushHouseStorage();
  this.message('Current layout shown. Your older unfinished draft is saved as a separate version.');
 });
 button('Undo',()=>{if(!this.undo.length)return;this.redo.push(JSON.stringify(this.house));this.house=JSON.parse(this.undo.pop());this.selected=null;this.mount(root);});
 button('Redo',()=>{if(!this.redo.length)return;this.undo.push(JSON.stringify(this.house));this.house=JSON.parse(this.redo.pop());this.selected=null;this.mount(root);});
 button('New from template',()=>{this.snapshot();this.id=null;this.house=structuredClone(this.options.template||defaultHouse());this.house.name=this.options.locationId?this.house.name:'New house';this.selected=null;this.mount(root);});
 button('Export',()=>{this.house.name=this.name.value;if(!validateHouse(this.house))throw Error('Save a valid layout before exporting.');const a=node('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(this.house,null,2)],{type:'application/json'}));a.download=this.house.name.replace(/[^\w-]/g,'_')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);});
 const label=node('label','Import house '),file=node('input');file.type='file';file.accept='.json';file.onchange=async()=>{try{const h=JSON.parse(await file.files[0].text());if(!validateHouse(h))throw Error('Invalid layout. Keep the board starting area clear.');this.snapshot();this.house=h;this.id=null;this.selected=null;this.mount(root);this.message('Imported. Save as new to keep this house.');}catch(e){this.message(e.message);}};label.append(file);toolbar.append(label);
 button('Zoom −',()=>this.setZoom(this.view.zoom-.1));
 button('100%',()=>this.resetView());
 button('Zoom +',()=>this.setZoom(this.view.zoom+.1));
 const viewHint=node('span','Wheel: zoom · middle-drag or Shift-drag: pan');viewHint.className='house-view-hint';toolbar.append(viewHint);
 const body=node('div');body.className='house-workspace';root.append(body);this.canvas=node('canvas');this.canvas.width=this.canvas.height=800;this.canvas.setAttribute('aria-label','House map. Select a tool and drag to build; edit precise positions in the inspector.');body.append(this.canvas);
 const side=node('aside');body.append(side);side.append(node('h3','Build your house'));
 const tools=node('select');tools.setAttribute('aria-label','Building tool');for(const t of ['select','erase','floor','wall','fence','door horizontal','door vertical','garage door','pool','path','tree','furniture','vehicle']){const o=node('option',t);o.value=t;o.selected=t===this.tool;tools.append(o);}tools.onchange=()=>this.tool=tools.value;side.append(tools);
 this.vehicle=node('select');this.vehicle.setAttribute('aria-label','Vehicle type');for(const [kind,label] of [['car','car'],['pickup','Pickup · Black'],['pickup-red','Pickup · Red'],['time-machine','Time machine'],['rv','Motorhome RV']]){
 const option=node('option',label);option.value=kind;this.vehicle.append(option);
 }side.append(this.vehicle);
 this.furniture=node('select');this.furniture.setAttribute('aria-label','Furniture type');for(const kind of ['wall_clock','lamp','ceiling_light','garage_button','chest','sofa','bed','bookcase','piano','table','chair','desk','counter','sink','stove','dresser','rug','plant','mailbox','bench'])this.furniture.append(node('option',kind));side.append(this.furniture);
 side.append(node('p','Drag to place rooms, walls, fences, water and furniture. Doors cut an opening in a wall. Select and drag objects to move them. Drag the gold corner handles to resize. Rotate and duplicate in the inspector.'));
 if(this.options.locationId){this.sceneObjects=node('div');this.sceneObjects.className='location-object-list';this.sceneObjects.style='display:grid;gap:3px;max-height:260px;overflow:auto';side.append(node('h4','Scene contents'),this.sceneObjects);}
 this.inspector=node('div');side.append(this.inspector);const add=node('button','Add object (edit position below)');add.onclick=()=>this.place({x:1152,y:1152},{x:1216,y:1216});side.append(add);
 side.append(node('p','Gold area: keep clear for the board and party. The blue pool is deep water. Monkeys and skeletons can open doors; animals cannot. Dragons cannot fit through normal doors.'));
 this.status=node('p',this.legacyDraft?'Showing an older unfinished draft. The active house uses the newer layout. Show current layout to keep this draft as a separate version.':'Drafts recover automatically. Save & use applies the visible layout to your current House expedition and future House maps.');this.status.role='status';root.append(this.status);
 this.canvas.tabIndex=0;
 const point=e=>{const r=this.canvas.getBoundingClientRect(),scale=.5*this.view.zoom,sx=(e.clientX-r.left)/r.width*this.canvas.width,sy=(e.clientY-r.top)/r.height*this.canvas.height;return {x:(sx-this.canvas.width/2)/scale+this.view.x,y:(sy-this.canvas.height/2)/scale+this.view.y};};
 this.canvas.onwheel=e=>{e.preventDefault();this.zoomAt(e.clientX,e.clientY,e.deltaY<0?.1:-.1);};
 this.canvas.onpointerdown=e=>{if(e.button===1||e.button===2||(e.button===0&&e.shiftKey)){this.panStart(e);this.canvas.focus();try{this.canvas.setPointerCapture(e.pointerId);}catch{}this.canvas.style.cursor='grabbing';return;}if(e.button!==0)return;const p=point(e);this.canvas.focus();try{this.canvas.setPointerCapture(e.pointerId);}catch{}this.pointerStart(p);};
 this.canvas.onpointermove=e=>{if(this.panDrag){this.panMove(e);return;}const p=point(e);if(this.drag)this.pointerMove(p);else this.canvas.style.cursor=this.tool==='select'?(this.handleAt(p)?'nwse-resize':this.hit(p)?'grab':'default'):'crosshair';};
 this.canvas.onpointerup=e=>{if(this.panDrag){this.panEnd(e);return;}this.pointerEnd(point(e));};
 this.canvas.oncontextmenu=e=>e.preventDefault();
 this.canvas.onpointercancel=()=>{if(this.panDrag){this.panEnd();return;}if(this.drag?.changed){this.house=JSON.parse(this.undo.pop());this.selected=null;}this.drag=null;this.from=null;this.inspect();this.draw();};
 this.canvas.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();[...toolbar.querySelectorAll('button')].find(b=>b.textContent===(e.shiftKey?'Redo':'Undo'))?.click();}if(e.key==='Escape')this.canvas.onpointercancel();};
 this.inspect();this.draw();
 }
 bounds(){if(!this.selected)return null;const r=this.selected.item;return ['trees','scenery','spawnPoints'].includes(this.selected.key)?{x:r.x-r.size*.4,y:r.y-r.size*.4,w:r.size*.8,h:r.size*.8}:r;}
 hit(p){let found=null;for(const key of groups)for(const item of (this.house[key]||[]))if(['trees','scenery','spawnPoints'].includes(key)?Math.hypot(item.x-p.x,item.y-p.y)<item.size*.4:contains(item,p.x,p.y))found={key,item};return found;}
 handleAt(p){const r=this.bounds();if(!r)return null;if(p.x>r.x+r.w*.25&&p.x<r.x+r.w*.75&&p.y>r.y+r.h*.25&&p.y<r.y+r.h*.75)return null;const tolerance=10/(.5*this.view.zoom);return [{x:r.x,y:r.y,name:'nw'},{x:r.x+r.w,y:r.y,name:'ne'},{x:r.x,y:r.y+r.h,name:'sw'},{x:r.x+r.w,y:r.y+r.h,name:'se'}].find(h=>Math.hypot(p.x-h.x,p.y-h.y)<tolerance);}
 setZoom(zoom){this.view.zoom=Math.max(.35,Math.min(2.4,Math.round(zoom*100)/100));this.draw();}
 resetView(){this.view={zoom:1,x:800,y:800};this.draw();}
 zoomAt(clientX,clientY,delta){const r=this.canvas.getBoundingClientRect(),before=this.pointAt(clientX,clientY),zoom=Math.max(.35,Math.min(2.4,Math.round((this.view.zoom+delta)*100)/100));if(zoom===this.view.zoom)return;this.view.zoom=zoom;const after=this.pointAt(clientX,clientY);this.view.x+=before.x-after.x;this.view.y+=before.y-after.y;this.draw();}
 pointAt(clientX,clientY){const r=this.canvas.getBoundingClientRect(),scale=.5*this.view.zoom,sx=(clientX-r.left)/r.width*this.canvas.width,sy=(clientY-r.top)/r.height*this.canvas.height;return {x:(sx-this.canvas.width/2)/scale+this.view.x,y:(sy-this.canvas.height/2)/scale+this.view.y};}
 panStart(e){this.panDrag={clientX:e.clientX,clientY:e.clientY,x:this.view.x,y:this.view.y};}
 panMove(e){const d=this.panDrag,r=this.canvas.getBoundingClientRect(),scale=.5*this.view.zoom;this.view.x=d.x-(e.clientX-d.clientX)/r.width*this.canvas.width/scale;this.view.y=d.y-(e.clientY-d.clientY)/r.height*this.canvas.height/scale;this.draw();}
 panEnd(){this.panStart=null;this.panDrag=null;this.canvas.style.cursor='default';}
 pointerStart(p){
  if(this.tool!=='select'){this.from=p;return;}
  const handle=this.handleAt(p);if(!handle)this.selected=this.hit(p);
  this.inspect();this.draw();if(!this.selected)return;
  this.drag={start:p,original:{...this.selected.item},handle:handle?.name,changed:false};this.canvas.style.cursor=handle?'nwse-resize':'grabbing';
 }
 pointerMove(p){const d=this.drag;if(!d||!this.selected)return;const dx=Math.round((p.x-d.start.x)/16)*16,dy=Math.round((p.y-d.start.y)/16)*16;if(!d.changed&&!dx&&!dy)return;if(!d.changed){this.snapshot();d.changed=true;}const r=this.selected.item,o=d.original;
  if(!d.handle){r.x=Math.max(16,Math.min(1584-(r.w||32),o.x+dx));r.y=Math.max(16,Math.min(1584-(r.h||32),o.y+dy));}
  else if(['trees','scenery','spawnPoints'].includes(this.selected.key))r.size=Math.max(32,Math.min(160,o.size+(d.handle.includes('e')?dx:-dx)*2));
  else {let left=o.x,top=o.y,right=o.x+o.w,bottom=o.y+o.h;if(d.handle.includes('w'))left=Math.max(16,Math.min(right-16,o.x+dx));else right=Math.min(1584,Math.max(left+16,o.x+o.w+dx));if(d.handle.includes('n'))top=Math.max(16,Math.min(bottom-16,o.y+dy));else bottom=Math.min(1584,Math.max(top+16,o.y+o.h+dy));Object.assign(r,{x:left,y:top,w:right-left,h:bottom-top});}
  if(['trees','scenery','spawnPoints'].includes(this.selected.key)&&Number.isFinite(o.rootY))r.rootY=o.rootY+(r.y-o.y);
  this.inspect();this.draw();this.message('Drag to move · corner handles resize · snapped to 16 pixels · Undo available');
 }
 finishDoor(original){if(this.selected?.key!=='doors')return;const item=this.selected.item;this.house.doors=this.house.doors.filter(d=>d!==item);this.house.walls.push({x:original.x,y:original.y,w:original.w,h:original.h,kind:original.kind==='gate'?'fence':'wall'});carveDoor(this.house,item);}
 pointerEnd(p){if(this.drag){if(this.drag.changed){this.finishDoor(this.drag.original);this.cue('buildPlace');}this.drag=null;this.canvas.style.cursor='grab';this.inspect();this.draw();}else if(this.from){const snap=p=>({x:Math.max(16,Math.min(1536,Math.round(p.x/16)*16)),y:Math.max(16,Math.min(1536,Math.round(p.y/16)*16))});this.place(snap(this.from),snap(p));}this.from=null;}
 place(a,b){
 if(['select','erase'].includes(this.tool)){let found=null;for(const key of groups)for(const item of (this.house[key]||[]))if(['trees','scenery','spawnPoints'].includes(key)?Math.hypot(item.x-b.x,item.y-b.y)<32:contains(item,b.x,b.y))found={key,item};if(found&&this.tool==='erase'){this.snapshot();this.house[found.key]=this.house[found.key].filter(i=>i!==found.item);found=null;this.cue('buildRemove');}this.selected=found;this.inspect();this.draw();return;}
 this.snapshot();let r={x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.max(16,Math.abs(a.x-b.x)),h:Math.max(16,Math.abs(a.y-b.y))},key;
 if(this.tool==='pool')r.waterType='pool';
 if(this.tool==='tree'){key='trees';r={x:a.x,y:a.y,size:80};}
 else if(this.tool.startsWith('door')||this.tool==='garage door'){r={x:a.x,y:a.y,w:this.tool==='garage door'?128:(this.tool.endsWith('horizontal')?64:16),h:this.tool==='garage door'?16:(this.tool.endsWith('horizontal')?16:64),open:false};if(this.tool==='garage door')r.kind='garage';carveDoor(this.house,r);key='doors';}
 else {key=({floor:'floors',wall:'walls',fence:'walls',pool:'pools',path:'paths',furniture:'furniture',vehicle:'vehicles'})[this.tool];if(!key)return;if(['wall','fence'].includes(this.tool)){r.kind=this.tool;if(r.w>=r.h)r.h=16;else r.w=16;}if(this.tool==='furniture')r.kind=this.furniture.value;if(this.tool==='vehicle'){r={id:'vehicle-'+Date.now(),kind:this.vehicle.value,x:a.x,y:a.y,w:this.vehicle.value==='rv'?96:80,h:({pickup:160,'pickup-red':160,'time-machine':144,rv:208})[this.vehicle.value]||128,heading:0,occupiable:true};}this.house[key] ||= [];this.house[key].push(r);}
 if(key==='trees')this.house.trees.push(r);this.selected={key,item:r};this.inspect();this.draw();this.cue('buildPlace');this.message('Unsaved changes. Save a version to use this layout.');
 }
 inspect(){this.inspector.replaceChildren();if(!this.selected)return;const {item,key}=this.selected;this.inspector.append(node('h4',item.kind||key));for(const k of ['x','y',...(['trees','scenery','spawnPoints'].includes(key)?['size']:['w','h'])]){const l=node('label',k.toUpperCase()),input=node('input');input.type='number';input.min=8;input.max=1584;input.step=16;input.value=item[k];input.onchange=()=>{const value=Number(input.value);if(!Number.isFinite(value))return;this.snapshot();if(k==='y'&&Number.isFinite(item.rootY))item.rootY+=value-item.y;item[k]=value;this.draw();this.message('Unsaved position change.');};l.append(input);this.inspector.append(l);}const del=node('button','Remove selected');del.onclick=()=>{this.snapshot();this.house[key]=this.house[key].filter(i=>i!==item);this.selected=null;this.inspect();this.draw();};this.inspector.append(del);
 if(key==='spawnPoints'){for(const prop of ['kind','hp','speed','damage','faction']){const label=node('label',prop),input=node('input');input.type=['kind','faction'].includes(prop)?'text':'number';input.value=item[prop]??0;input.onchange=()=>{this.snapshot();item[prop]=input.type==='text'?input.value:Number(input.value);this.draw();};label.append(input);this.inspector.append(label);}}
 if(['trees','scenery'].includes(key)){const label=node('label','Native prop'),select=node('select');for(const kind of ['tree','snow_tree','palm','leafless_tree','rock','bush','grass','fern'])select.add(new Option(kind,kind));select.value=item.kind||'tree';select.onchange=()=>{this.snapshot();item.kind=select.value;item.procedural=true;this.draw();};label.append(select);this.inspector.append(label);const species=node('select');species.ariaLabel='Tree species';for(const type of ['oak','birch','pine'])species.add(new Option(type,type));species.value=item.treeType||'oak';species.onchange=()=>{this.snapshot();item.treeType=species.value;this.draw();};this.inspector.append(species);}
 if(key==='vehicles'){item.unitCategory='vehicle';item.unitType ||= 'car';for(const [property,defaultValue,min,max,step] of [['maxSpeed',280,40,500,10],['acceleration',150,20,400,10],['brakePower',270,40,600,10],['reverseSpeed',105,20,220,5],['steering',2.35,.4,5,.1],['wheelBase',72,32,160,4],['maxSteer',.58,.15,1.1,.05]]){const l=node('label',property),input=node('input');input.type='number';input.min=min;input.max=max;input.step=step;input.value=item[property]??defaultValue;input.onchange=()=>{this.snapshot();item[property]=Math.max(min,Math.min(max,Number(input.value)||defaultValue));this.draw();};l.append(input);this.inspector.append(l);}this.inspector.append(node('p','Mountable unit · four seats · front wheels steer independently; driver controls movement and passengers keep their own aim.'))}
 if(key==='furniture'&&item.kind==='rug'){
  const label=node('label','Rug pattern'),select=node('select');
  rugPatterns.forEach((name,i)=>select.add(new Option(name,i)));
  select.value=item.rugPattern??0;
  select.onchange=()=>{this.snapshot();item.rugPattern=Number(select.value);this.draw();};
  label.append(select);this.inspector.append(label);
 }
 if(key==='furniture'&&['lamp','ceiling_light'].includes(item.kind)){const label=node('label','Lighting mode'),mode=node('select');for(const value of ['auto','on','off'])mode.append(new Option(value,value));mode.value=item.lightMode||'auto';mode.onchange=()=>{this.snapshot();item.lightMode=mode.value;this.draw();};label.append(mode);this.inspector.append(label);const radiusLabel=node('label','Light radius'),radius=node('input');radius.type='number';radius.min=40;radius.max=400;radius.value=item.lightRadius||160;radius.onchange=()=>{this.snapshot();item.lightRadius=Math.max(40,Math.min(400,Number(radius.value)||160));this.draw();};radiusLabel.append(radius);this.inspector.append(radiusLabel);}
 if(key==='trees')for(const [property,options] of [['treeType',['auto','oak','birch','pine']],['leafHabit',['auto','evergreen','deciduous']]]){const label=node('label',property==='treeType'?'Tree type':'Leaf habit'),select=node('select');for(const value of options)select.append(new Option(value,value));select.value=item[property]||'auto';select.onchange=()=>{this.snapshot();if(select.value==='auto')delete item[property];else item[property]=select.value;this.draw();this.message('Unsaved tree change.');};label.append(select);this.inspector.append(label);}
 if(key==='floors'){
  const label=node('label','Floor material'),select=node('select');for(const value of ['wood','checker','carpet','cement'])select.append(new Option(value,value));select.value=item.material||'wood';
  select.onchange=()=>{this.snapshot();item.material=select.value;this.house.floorZones=[];this.draw();};label.append(select);this.inspector.append(label);
 }
 if(key==='furniture'&&SURFACE_FURNITURE.includes(item.kind)){
  this.inspector.append(node('h4','On this surface'));const select=node('select');select.setAttribute('aria-label','Surface prop');for(const kind of SURFACE_PROPS)select.append(new Option(kind.replaceAll('_',' '),kind));
  const add=node('button','Add surface prop');add.onclick=()=>{if(furnishSurface(item).length>=10){this.message('This surface already has ten props.');return;}this.snapshot();item.surfaceItems=structuredClone(furnishSurface(item));item.surfaceItems.push({kind:select.value,u:.5,v:.5});this.inspect();this.draw();};this.inspector.append(select,add);
  furnishSurface(item).forEach((prop,index)=>{
   const row=node('section');row.append(node('strong',prop.kind.replaceAll('_',' ')));
   for(const axis of ['u','v']){const label=node('label',axis==='u'?'Across surface':'Along surface'),input=node('input');input.type='range';input.min=.1;input.max=.9;input.step=.05;input.value=prop[axis]??.5;input.setAttribute('aria-label',prop.kind+' '+axis);input.onchange=()=>{this.snapshot();item.surfaceItems=structuredClone(furnishSurface(item));item.surfaceItems[index][axis]=Number(input.value);this.draw();};label.append(input);row.append(label);}
   const remove=node('button','Remove '+prop.kind.replaceAll('_',' '));remove.onclick=()=>{this.snapshot();item.surfaceItems=structuredClone(furnishSurface(item));item.surfaceItems.splice(index,1);this.inspect();this.draw();};row.append(remove);this.inspector.append(row);
  });
 }
 const rotate=node('button','Rotate 90°');rotate.disabled=key==='trees';rotate.onclick=()=>{
  this.snapshot();const old={...item};
  if(key==='furniture'){
   rotateHouseFurniture(item);
   if(SURFACE_FURNITURE.includes(item.kind))item.surfaceItems=furnishSurface(item).map(prop=>({...prop,u:1-(prop.v??.5),v:prop.u??.5}));
  }
  [item.w,item.h]=[item.h,item.w];
  this.finishDoor(old);this.inspect();this.draw();this.cue('buildRotate');
 };
 const copy=node('button','Duplicate');copy.onclick=()=>{this.snapshot();const duplicate={...item,x:Math.min(1504,item.x+32),y:Math.min(1504,item.y+32)};if(key==='doors')carveDoor(this.house,duplicate);else this.house[key].push(duplicate);this.selected={key,item:duplicate};this.inspect();this.draw();this.cue('buildPlace');};this.inspector.append(rotate,copy);
 if(key==='furniture'&&LOW_FURNITURE[item.kind]){const label=node('label','Jumpable surface'),toggle=node('input');toggle.type='checkbox';toggle.checked=furnitureHeight(item)>0;toggle.onchange=()=>{this.snapshot();item.jumpable=toggle.checked;item.surfaceHeight=LOW_FURNITURE[item.kind];this.draw();};label.append(toggle);this.inspector.append(label);}else if(key==='walls'||key==='doors'||item.kind==='bookcase'){this.inspector.append(node('p',item.kind==='window'?'Glass window: break the pane to shoot through. Blocks movement.':'Tall obstacle: cannot jump onto this.'));}

}
 draw(){
 if(this.sceneObjects){const scroll=this.sceneObjects.scrollTop;this.sceneObjects.replaceChildren();for(const key of ['furniture','trees','scenery','vehicles','spawnPoints'])for(const item of this.house[key]||[]){const b=node('button',item.locationKind||item.kind||key);b.onclick=()=>{this.selected={key,item};this.view.x=item.x;this.view.y=item.y;this.inspect();this.draw();};this.sceneObjects.append(b);}this.sceneObjects.scrollTop=scroll;}
 if(this.options.onDraft)this.options.onDraft(this.house);else preserveHouseDraft(this.house,this.id);
 if(this.saveState){const lib=houseLibrary(),saved=lib.designs.find(d=>d.id===this.id),dirty=!saved||JSON.stringify(saved.house)!==JSON.stringify(this.house);this.saveState.textContent=this.legacyDraft?'Older draft · active layout differs':dirty?'Draft saved · not applied':lib.active===this.id?'Active layout: '+this.house.name:'Saved · not active';this.saveState.style.color=dirty?'#f3cb79':'#a8d6bb';}
 const c=this.canvas.getContext('2d'),scale=.5*this.view.zoom;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,this.canvas.width,this.canvas.height);c.setTransform(scale,0,0,scale,this.canvas.width/2-this.view.x*scale,this.canvas.height/2-this.view.y*scale);c.fillStyle='#173c2c';c.fillRect(-this.canvas.width/scale,-this.canvas.height/scale,this.canvas.width*2/scale,this.canvas.height*2/scale);for(const [key,color] of [['floors','#aa8960'],['paths','#928769'],['pools','#256379']])for(const r of (this.house[key]||[])){c.fillStyle=key==='floors'&&this.options.locationId==='temple'?'#6c7b5f':color;c.fillRect(r.x,r.y,r.w,r.h);}for(const wall of this.house.walls)(wall.kind==="window"?drawWindow:drawHouseWall)(c,wall);for(const door of this.house.doors)drawHouseDoor(c,door);for(const f of this.house.furniture)drawFurniture(c,f,{house:this.house});for(const v of this.house.vehicles||[])drawHouseCar(c,v);for(const actor of this.house.spawnPoints||[])this.options.sceneAnimator?.draw(c,{...actor,hp:actor.hp||100,animationAction:'idle'},0,actor.size||47);for(const t of [...this.house.trees,...this.house.scenery])drawProp(c,{...t,kind:t.kind||'tree',procedural:true},0,{environment:this.options.locationId==='temple'?'temple':'house',generatedEnvironment:this.options.locationId==='temple'?'temple':'house',scenery:this.house.trees});if(this.options.locationId==='temple')drawTemple(c,{house:this.house,generatedEnvironment:'temple',time:0},null);c.strokeStyle='#ffffff0d';c.lineWidth=1;for(let n=0;n<=1600;n+=32){c.beginPath();c.moveTo(n,0);c.lineTo(n,1600);c.moveTo(0,n);c.lineTo(1600,n);c.stroke();}c.fillStyle='#d8bd4830';c.fillRect(700,700,200,178);c.fillStyle='#f3dfa0';c.font='18px sans-serif';c.textAlign='center';c.fillText('BOARD & PARTY',800,792);if(this.selected){const r=this.bounds();c.strokeStyle='#ffe28c';c.lineWidth=4;c.strokeRect(r.x,r.y,r.w,r.h);const size=8/scale;c.fillStyle='#ffe28c';for(const [x,y] of [[r.x,r.y],[r.x+r.w,r.y],[r.x,r.y+r.h],[r.x+r.w,r.y+r.h]]){c.fillRect(x-size/2,y-size/2,size,size);c.strokeStyle='#173c2c';c.lineWidth=2;c.strokeRect(x-size/2,y-size/2,size,size);}}}
}
