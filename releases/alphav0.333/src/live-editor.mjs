import {paintShape} from './live-edit-shapes.mjs';
import {PlacementWorkbench} from './live-edit-workbench.mjs';
import {applyEdit,restoreScene} from './live-edit-replay.mjs';
import {LiveEditState,liveEditScene} from './live-edit-state.mjs';
import {castlePropsAvailable,placementValue,placementTargets,getPlacement,placementOverride} from './live-edit-placement.mjs';
import {collisionSize,terrainSize} from './live-world-grid.mjs';
import {drawCollisionTiles,paintTerrainPoint,terrainBrushes,terrainCellAt} from './live-edit-terrain.mjs';
import {spawnTargets,getSpawn} from './live-edit-spawns.mjs';
import {spawnHit,inspectTarget,refreshInspection,spawnResizeHandle,drawSpawnMarkers,inspectionText} from './live-edit-spawn-inspect.mjs';
import {headwearTargets,headwearFor,applyHeadwear,setHeadwearPicking,setHeadwearPreview,DEFAULT_HEADWEAR_FIT} from './live-edit-headwear.mjs';

const categories = [['inspect','Inspect'],['props','Props'],['buildings','Buildings'],['trees','Trees'],['ground','Ground'],['foliage','Foliage'],['collision','Collision'],['spawns','Spawns'],['characters','Characters']];
const headwearScene = 'characters';
const compass = {N:'North',NE:'Northeast',E:'East',SE:'Southeast',S:'South',SW:'Southwest',W:'West',NW:'Northwest'};
const headwearFields = [['x','Offset X',-30,30,.5],['y','Offset Y',-30,30,.5],['scale','Scale',.25,3,.05],['rotation','Angle',-180,180,1]];
const isDefaultFit = fit => Object.entries(DEFAULT_HEADWEAR_FIT).every(([key,value]) => fit[key] === value);
const guides = {
  inspect:'Click a live unit, spawn marker, object or terrain to inspect native information.',
  props:'Select a prop, then drag it or enter coordinates.',
  buildings:'Select a highlighted building to move its linked layout.',
  trees:'Select a trunk or its canopy, then drag to move it.',
  ground:'Choose square physical/material paint or a soft visual blend.',
  foliage:'Paint native reactive meadow blade density; leave authored crops and collisions untouched.',
  spawns:'Select a spawn marker or area to adjust future spawns.',
  characters:'Select an explorer to adjust equipped headwear.',
};
const element = (tag, label, attributes = {}) => {
  const node = document.createElement(tag);
  if (label) node.textContent = label;
  for (const [name,value] of Object.entries(attributes)) node.setAttribute(name,value);
  return node;
};
const number = (value, places = 1) => Number.isFinite(value) ? Number(value.toFixed(places)) : '';
const pointFromEvent = event => ({x:event.clientX,y:event.clientY});
const endOfBounds = bounds => ({x:bounds.x+(bounds.w ?? bounds.width),y:bounds.y+(bounds.h ?? bounds.height)});
const originalGround = 'original';

export class LiveEditor {
  constructor({root, canvas, getContext, toggleProfiler, clearMouse, authoring = true},runtime) {
    this.getContext = getContext;
    this.toggleProfiler = toggleProfiler;
    this.canvas = canvas;
    this.clearMouse = clearMouse;
    this.authoring = authoring;
    this.state = runtime?.state ?? new LiveEditState();
    this.category = 'props';
    this.active = false;
    this.workbench=new PlacementWorkbench(this);
    // Browser players still load and apply their existing scene edits.
    if(runtime){
      this.toggle=runtime.toggle;
      this.panel=runtime.panel;
      this.loaded=true;
      this.loadError=runtime.loadError;
      this.game=runtime.game;
      this.scene=runtime.scene;
      this.design=runtime.design;
      this.workbench.original=runtime.original;
    }
    this.build(authoring ? root : document.createDocumentFragment());
    if(runtime){
      this.sceneName.textContent=getContext().label || 'Current scene';
      this.workbench.syncView();
      return;
    }
    this.load = this.state.load().catch(error => { this.loadError = error; }).finally(() => { this.loaded = true; });
  }

  build(root) {
    this.toggle ??= element('button','Edit',{'type':'button','class':'live-edit-toggle','aria-expanded':'false','aria-controls':'live-edit-inspector','hidden':''});
    this.toggle.onclick = () => this.setActive(!this.active);
    this.overlay = element('canvas','',{'class':'live-edit-overlay','aria-hidden':'true'});
    this.overlay.hidden = true;
    this.panel ??= element('section','',{'id':'live-edit-inspector','aria-label':'Live editor'});
    this.panel.hidden = true;
    const header = element('header','',{'class':'live-edit-header'});
    this.sceneName = element('small');
    const heading = element('div');
    heading.append(element('h2','Live editor'),this.sceneName);
    const close = this.button('×',() => this.setActive(false),'Close live editor');
    header.append(heading,close);
    const tabs = element('div','',{'class':'live-edit-categories','aria-label':'What to edit'});
    this.tabs = new Map(categories.map(([id,label]) => {
      const tab = this.button(label,() => this.choose(id));
      tab.dataset.category = id;
      tabs.append(tab);
      return [id,tab];
    }));
    this.inspector = element('div','',{'class':'live-edit-fields'});
    this.status = element('p','',{'class':'live-edit-status','role':'status'});
    const footer = element('footer');
    this.undo = this.button('Undo',() => this.history(true));
    this.redo = this.button('Redo',() => this.history(false));
    this.save = this.button('Save',() => this.saveEdits());
    footer.append(this.undo,this.redo,this.save);
    const options = element('div','',{'class':'live-edit-options'});
    const hold = element('label');
    this.hold = element('input','',{type:'checkbox'});
    hold.append(this.hold,document.createTextNode(' Hold simulation'));
    this.profile = this.button('Performance',() => {
      this.profile.setAttribute('aria-pressed',String(!!this.toggleProfiler()));
    });
    this.profile.setAttribute('aria-pressed','false');
    options.append(hold,this.profile);
    this.panel.append(header,tabs,this.inspector,this.status,footer,options);
    this.workbench.build(this.panel);
    root.append(this.toggle,this.overlay,this.panel);
    header.addEventListener('pointerdown',event => this.panelDrag(event,header));
    window.addEventListener('pointermove',event => this.pointerMove(event));
    window.addEventListener('pointerup',event => this.pointerEnd(event));
    window.addEventListener('pointercancel',event => this.pointerEnd(event,true));
    window.addEventListener('resize',() => this.fitPanel());
  }

  button(label,onClick,ariaLabel) {
    const button = element('button',label,{type:'button'});
    if (ariaLabel) button.setAttribute('aria-label',ariaLabel);
    button.onclick = onClick;
    return button;
  }

  setActive(active) {
    const {available} = this.getContext();
    if (active && (!this.authoring || !available || !this.loaded)) return;
    if (!active) {
      this.finishGesture();
      this.clearHatPreview();
    }
    if(!active){this.workbench.compare(false);this.workbench.pending=null;this.workbench.walk=null;}
    this.active = !!active;
    this.workbench.syncView();
    this.panel.hidden = this.overlay.hidden = !this.active;
    this.toggle.textContent = this.active ? 'Done editing' : 'Edit';
    this.toggle.setAttribute('aria-expanded',String(this.active));
    this.canvas.classList.toggle('live-edit-active',this.active);
    setHeadwearPicking(this.game,this.active && this.category === 'characters');
    this.clearMouse?.();
    if (this.active) {
      this.fitPanel();
      this.refresh();
    }
  }

  get holding() { return this.active && !!(this.hold.checked||this.workbench.compared||this.workbench.walk); }

  choose(category) {
    this.finishGesture();
    this.clearHatPreview();
    const focus=this.workbench.view.focus;
    this.workbench.reset();
    this.workbench.view.focus=focus;
    this.category = category;
    this.selected = null;
    this.hatOpen = false;
    this.message = '';
    setHeadwearPicking(this.game,this.active && category === 'characters');
    this.refresh();
  }

  tick() {
    const {game,renderer,available,label} = this.getContext();
    if (this.toggle.hidden === available) this.toggle.hidden = !available;
    if (this.toggle.disabled === !!this.loaded) this.toggle.disabled = !this.loaded;
    if (!available) { if (this.active) this.setActive(false); return; }
    if (!this.loaded || !game || !renderer) return;
    if (this.loadError) this.message = `Could not load edits. ${this.loadError.message}`;
    const scene = liveEditScene(game), design = game.trainTest?.design || null;
    if (scene !== this.scene || game !== this.game || design !== this.design) {
      this.workbench.compare(false);
      this.finishGesture();
      this.clearHatPreview();
      if (game !== this.game) {
        setHeadwearPicking(this.game,false);
        for (const [key,value] of Object.entries(this.state.records(headwearScene,'headwear') || {})) applyHeadwear(game,key,value);
      }
      if(this.game)delete this.game.liveEditView;
      this.workbench.reset();
      this.workbench.view.mapZoom=null;
      this.workbench.original.clear();
      this.game = game;
      this.workbench.syncView();
      this.design = design;
      this.scene = scene;
      this.selected = null;
      this.hatOpen = false;
      this.cursor = null;
      this.sceneName.textContent = label || 'Current scene';
      restoreScene(this.state,game,scene,this.workbench.original);
      setHeadwearPicking(game,this.active && this.category === 'characters');
      if (this.active) this.refresh();
    }
    if (!this.active) return;
    if(this.category==='inspect'&&this.inspectOutput&&this.selected&&performance.now()>(this.inspectAt||0)){
      this.inspectAt=performance.now()+250;
      this.inspectOutput.textContent=inspectionText(this.currentTarget());
    }
    if(this.gesture?.jobs?.length)this.runPaint();
    if (this.pending && this.gesture) {
      const position = this.pending;
      this.pending = null;
      this.applyGesture(position);
    }
  }

  clearHatPreview() {
    if (this.hatDirection && this.selected) setHeadwearPreview(this.game,this.selected.id,null);
    this.hatDirection = null;
    this.hatKey = null;
  }

  inspectHatFacing(target,direction) {
    setHeadwearPreview(this.game,target.id,direction);
    this.hatDirection = direction;
    this.message = '';
    this.refresh();
    const control = direction ? this.inspector.querySelector(`[data-facing="${direction}"]`) : this.inspector.querySelector('.live-edit-follow');
    control?.focus({preventScroll:true});
  }

  keyboard(event) {
    if (!this.active) return false;
    if(event.key==='Escape'&&this.gesture?.jobs){this.finishGesture(true);return true;}
    const field=event.target instanceof Element&&this.panel.contains(event.target)&&event.target.matches('input,select,textarea,[contenteditable]');
    if((!field||event.key==='Escape')&&this.workbench.key(event))return true;
    if (event.key === 'Escape') {
      this.setActive(false);
      this.toggle.focus();
      return true;
    }
    if (event.target instanceof Element && event.target.matches('input,select,textarea,[contenteditable]') && this.panel.contains(event.target)) return false;
    if ((event.ctrlKey || event.metaKey) && (event.code === 'KeyZ' || event.code === 'KeyY')) {
      if (!event.repeat) this.history(event.code === 'KeyZ' && !event.shiftKey);
      return true;
    }
    return false;
  }

  panelDrag(event, header) {
    if (event.button !== 0 || event.target.closest('button')) return;
    event.preventDefault();
    header.setPointerCapture(event.pointerId);
    const rect = this.panel.getBoundingClientRect();
    this.panelMove = {pointer:event.pointerId,x:event.clientX-rect.left,y:event.clientY-rect.top};
  }

  fitPanel(x,y) {
    if (this.panel.hidden || (!this.panel.style.left && x == null)) return;
    const rect = this.panel.getBoundingClientRect();
    this.panel.style.left = `${Math.max(8,Math.min(innerWidth-rect.width-8,x ?? rect.left))}px`;
    this.panel.style.top = `${Math.max(8,Math.min(innerHeight-rect.height-8,y ?? rect.top))}px`;
    this.panel.style.right = 'auto';
  }

  pointerDown(event) {
    if (!this.active) return false;
    if (event.button !== 0 || !this.game || this.gesture) return true;
    const renderer = this.getContext().renderer;
    const position = pointFromEvent(event), point = renderer.screenToWorld(position.x,position.y);
    this.cursor = position;
    this.message = '';
    if(this.workbench.overview&&this.category==='spawns'&&!event.altKey&&!this.targets(point).length){this.workbench.openMapPoint(point);return true;}
    if(this.workbench.overview&&(!this.painting||event.altKey)&&(!['spawns','inspect'].includes(this.category)||event.altKey)){
      this.workbench.openMapPoint(point);
      return true;
    }
    if(this.painting&&!this.softPainting&&event.shiftKey){
      const collision=this.category==='collision';
      const value=terrainCellAt(this.game,point,'original',collision)?.brush;
      if(value){
        if(collision)this.collisionBrush=value;
        else {this.brush=value;this.groundShape='free';}
        this.message='Picked '+value;
      }else this.message='No painted cell here';
      this.refresh();
      return true;
    }
    this.canvas.setPointerCapture(event.pointerId);
    this.gesture = {pointer:event.pointerId,scene:this.scene,position,point,last:point,changes:new Map()};
    if(this.workbench.down(event,point,position)){this.refresh();return true;}
    if(this.category==='spawns'){
      const selected=this.currentTarget(),handle=spawnResizeHandle(selected,p=>renderer.worldToClient(p,position));
      if(handle&&Math.hypot(position.x-handle.x,position.y-handle.y)<=9){
        this.gesture.target=selected;this.gesture.spawnResize=true;this.refresh();return true;
      }
    }
    if(this.softPainting){
      const kind=this.category==='foliage'?'foliage':'blend';
      Object.assign(this.gesture,{soft:{kind,id:'stroke-'+crypto.randomUUID(),value:{x:Math.round(point.x),y:Math.round(point.y),points:[],radius:this.softRadius,softness:this.softness,opacity:this.softOpacity,...(kind==='foliage'?{density:this.foliageDensity}:{material:this.softMaterial})}}});
      this.applyGesture(position);
    }else if (this.painting) {
      Object.assign(this.gesture,{jobs:[],shape:this.shape,brush:this.paintTool,radius:this.brushRadius,seen:new Set()});
      this.applyGesture(position);
    } else {
      const candidates = this.targets(point);
      const target = candidates[0] || null;
      if (target?.id !== this.selected?.id) {
        this.clearHatPreview();
        this.hatOpen = false;
      }
      else if (target && this.category === 'characters') {
        const bounds = headwearFor(this.game,target.id)?.bounds;
        if (bounds) {
          const end = endOfBounds(bounds);
          if (point.x >= bounds.x && point.x <= end.x && point.y >= bounds.y && point.y <= end.y) this.hatOpen = true;
        }
      }
      this.selected = target;
      this.gesture.target = this.selected;
    }
    this.refresh();
    return true;
  }

  pointerMove(event) {
    if (this.panelMove?.pointer === event.pointerId) {
      this.fitPanel(event.clientX-this.panelMove.x,event.clientY-this.panelMove.y);
      return;
    }
    if (!this.active || (event.target !== this.canvas && this.gesture?.pointer !== event.pointerId)) return;
    this.cursor = pointFromEvent(event);
    if (this.gesture?.pointer === event.pointerId&&!this.gesture.released) this.pending = this.cursor;
  }

  pointerEnd(event,cancel = false) {
    if (this.panelMove?.pointer === event.pointerId) this.panelMove = null;
    if (this.gesture?.pointer !== event.pointerId) return;
    if(this.gesture.soft){if(!cancel)this.applyGesture(pointFromEvent(event));this.finishGesture(cancel);return;}
    if(!cancel&&this.gesture.jobs){
      this.gesture.released=true;
      this.pending=null;
      this.applyGesture(pointFromEvent(event));
      return;
    }
    if (!cancel && (this.pending || this.gesture.dragging || (this.gesture.marquee&&this.gesture.end))) this.applyGesture(pointFromEvent(event));
    this.finishGesture(cancel);
  }

  get painting() { return this.category==='ground'||this.category==='collision'||this.category==='foliage'; }
  get softPainting(){return this.category==='foliage'||this.category==='ground'&&this.groundShape==='soft';}
  softRadius=64;softness=.65;softOpacity=1;softMaterial='grass';foliageDensity=1;
  get paintTool() { return this.category==='collision' ? this.collisionBrush : this.brush; }
  brushRadius = 0;
  groundShape='free';
  collisionShape='free';
  get shape(){return this.category==='collision'?this.collisionShape:this.groundShape;}
  get cellSize(){return this.category==='collision'?collisionSize:terrainSize;}

  runPaint(){
    const g=this.gesture;
    const deadline=performance.now()+4;
    const collision=this.category==='collision';
    while(g.jobs.length){
      const {done,value:p}=g.jobs[0].next();
      if(done){g.jobs.shift();continue;}
      const key=p.x+','+p.y;
      if(!g.seen.has(key)){
        g.seen.add(key);
        if(collision){
          const cell=terrainCellAt(this.game,p,p.brush,true);
          const next=p.brush===originalGround?null:p.brush;
          if(cell&&cell.brush!==next)this.preview('collision',cell.id,cell.brush,next);
        }else{
          const change=paintTerrainPoint(this.game,p,p.brush);
          if(change)g.changes.set(change.id,change);
        }
      }
      if(performance.now()>=deadline)break;
    }
    if(g.released&&!g.jobs.length){
      this.message=g.changes.size?g.changes.size.toLocaleString()+' cells changed · Unsaved':'No eligible cells changed';
      this.finishGesture();
    }else if(g.released){
      this.panel.inert=true;
      this.status.textContent='Painting '+g.changes.size.toLocaleString()+' cells · Esc cancels';
    }
  }
  collisionBrush = 'block';

  *brushCells(point) {
    const collision=this.category==='collision', size=collision?collisionSize:terrainSize;
    const r=this.brushRadius;
    for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
      if(this.shape!=='square'&&i*i+j*j>(r+.35)**2)continue;
      const cell=terrainCellAt(this.game,{x:point.x+i*size,y:point.y+j*size},this.paintTool,collision);
      if(cell)yield cell;
    }
  }

  targets(point) {
    if (this.category === 'characters') return headwearTargets(this.game,point);
    if(this.category==='spawns'||this.category==='inspect'){
      const r=this.getContext().renderer,screen=this.cursor;
      const nearby=screen&&r.screenToWorld(screen.x+10,screen.y);
      const tolerance=nearby?Math.max(4,Math.abs(nearby.x-point.x)):12;
      const hit=this.category==='spawns'?spawnHit(this.game,point,Math.min(260,tolerance)):inspectTarget(this.game,point,tolerance);
      return hit?[hit]:[];
    }
    if (this.painting) return [];
    const screen=this.cursor,renderer=this.getContext().renderer;
    const origin=screen&&renderer.screenToWorld(screen.x,screen.y),near=screen&&renderer.screenToWorld(screen.x+4,screen.y);
    const tolerance=origin&&near?Math.min(12,Math.abs(near.x-origin.x)):4;
    return placementTargets(this.game,point,this.category,tolerance);
  }

  currentTarget() {
    if (!this.selected) return null;
    if(this.category==='inspect'||this.selected.inspection==='actor')return refreshInspection(this.game,this.selected);
    if (this.category === 'characters') return headwearTargets(this.game).find(target => target.id === this.selected.id) || null;
    if(this.category==='spawns'){const origin=getSpawn(this.game,this.selected.id);return origin&&this.selected.selectedActor?{...origin,selectedActor:refreshInspection(this.game,this.selected.selectedActor)}:origin;}
    return getPlacement(this.game,this.selected.id);
  }

  applyGesture(position) {
    const gesture = this.gesture;
    if (!gesture || gesture.scene !== this.scene) return;
    const renderer = this.getContext().renderer, point = renderer.screenToWorld(position.x,position.y);
    if(this.workbench.drag(position,point))return;
    if(gesture.soft){
      const {kind,id,value}=gesture.soft,last=value.points.at(-1),p={x:Math.round(point.x),y:Math.round(point.y)};
      if(last&&Math.hypot(last.x-p.x,last.y-p.y)<Math.max(2,value.radius*.12)||value.points.length>=256)return;
      const next={...value,points:[...value.points,p]};
      if(applyEdit[kind](this.game,id,next)){value.points=next.points;gesture.changes.set(id,{kind,id,before:null,after:structuredClone(next)});}
      return;
    }
    if (this.painting) {
      if(!gesture.jobs)return;
      const free=gesture.shape==='free'||gesture.shape==='square';
      if(free||gesture.released){
        const size=this.cellSize;
        const start=free?gesture.last:gesture.point;
        const cols=Math.abs(Math.floor(start.x/size)-Math.floor(point.x/size))+1;
        const rows=Math.abs(Math.floor(start.y/size)-Math.floor(point.y/size))+1;
        if(!free&&gesture.shape!=='line'&&cols*rows>32768){
          this.message='Area too large. Use smaller sections of up to 32,768 cells.';
          this.finishGesture(true);
          return;
        }
        gesture.jobs.push(paintShape(gesture.shape,start,point,size,gesture.radius,gesture.brush));
        gesture.last=point;
        this.runPaint();
      }
    } else if(gesture.spawnResize){
      const {id,x,y,radius}=gesture.target;
      this.preview('spawn',id,{x,y,radius},{x,y,radius:Math.max(42,Math.min(240,Math.round(Math.hypot(point.x-x,point.y-y))))});
    } else if (gesture.target && !gesture.target.readOnly && this.category !== 'characters' && Math.hypot(position.x-gesture.position.x,position.y-gesture.position.y) > 3) {
      const {id,x,y,radius} = gesture.target;
      const before = radius == null ? {x,y} : {x,y,radius};
      const delta = {x:Math.round(x+point.x-gesture.point.x),y:Math.round(y+point.y-gesture.point.y)};
      const kind = this.category === 'spawns' ? 'spawn' : 'placement';
      this.preview(kind,id,before,{...before,...delta});
    }
  }

  preview(kind,id,before,after) {
    if(kind==='collision')this.workbench.contactMap=null;
    if (!applyEdit[kind](this.game,id,after)) {
      this.message = 'That position or surface is unavailable.';
      return false;
    }
    this.message = '';
    if(kind==='placement')this.workbench.remember(id,before);
    const change = {kind,id,before,after};
    if (kind === 'placement') change.record = placementOverride(this.game,id,after);
    if (this.gesture) this.gesture.changes.set(id,change);
    else this.state.remember(kind === 'headwear' ? headwearScene : this.scene,[change]);
    return true;
  }

  finishGesture(cancel = false) {
    this.pending = null;
    if (!this.gesture) return;
    this.panel.inert=false;
    if(this.gesture.jobs?.length)cancel=true;
    this.workbench.end(this.gesture,cancel);
    const {changes,scene} = this.gesture;
    this.gesture = null;
    if (cancel) for (const edit of changes.values()) applyEdit[edit.kind](this.game,edit.id,edit.before);
    else this.state.remember(scene,[...changes.values()]);
    this.refresh();
  }

  history(reverse) {
    this.finishGesture();
    this.message = '';
    this.workbench.contactMap=null;
    if (!this.state.step(reverse,(command,undo) => {
      if (command.scene !== this.scene && command.scene !== headwearScene) {
        this.message = 'Return to the edited scene to undo or redo that change.';
        return false;
      }
      const applied = [];
      for (const edit of command.entries) {
        if (!applyEdit[edit.kind](this.game,edit.id,undo ? edit.before : edit.after)) {
          for (const old of applied.reverse()) applyEdit[old.kind](this.game,old.id,undo ? old.after : old.before);
          this.message = 'The selected edit is unavailable in this scene.';
          return false;
        }
        applied.push(edit);
      }
      return true;
    })) return this.refresh();
    this.refresh();
  }

  async saveEdits() {
    this.finishGesture();
    this.saving = true;
    this.message = '';
    this.refresh();
    try { await this.state.save(); this.message = 'Edits saved.'; }
    catch (error) { this.message = `Save failed. ${error.message}`; }
    this.saving = false;
    this.refresh();
  }

  field(label,value,callback,{min,max,step=1} = {}) {
    const row = element('label',label);
    const input = element('input','',{type:'number',step});
    if (min != null) input.min = min;
    if (max != null) input.max = max;
    input.value = number(value,2);
    input.onchange = () => {
      if (input.value !== '' && input.checkValidity()) value = callback(input.valueAsNumber) ?? value;
      input.value = number(value,2);
    };
    row.append(input);
    return row;
  }

  renderHeadwear(target) {
    const hat = headwearFor(this.game,target.id,this.hatDirection ?? undefined);
    if (!hat) {
      this.inspector.append(element('p','Equip a hat to adjust its fit.'));
      return;
    }
    if (!this.hatOpen) {
      this.inspector.append(this.button(hat.label,() => { this.hatOpen = true; this.refresh(); }));
      return;
    }
    this.hatKey = hat.key;
    this.inspector.append(element('p',`${hat.label} · ${compass[hat.direction]}`));
    const facings = element('div','',{'class':'live-edit-facings','role':'group','aria-label':'Hat facing'});
    for (const [direction,name] of Object.entries(compass)) {
      const button = this.button(direction,() => this.inspectHatFacing(target,direction),`Preview ${name.toLowerCase()}`);
      button.dataset.facing = direction;
      button.title = name;
      button.setAttribute('aria-pressed',String(hat.direction === direction));
      if (headwearFor(this.game,target.id,direction)?.savedValues) button.dataset.adjusted = 'true';
      facings.append(button);
    }
    this.inspector.append(facings);
    const fields = element('div','',{'class':'live-edit-numbers'});
    for (const [key,label,min,max,step] of headwearFields) {
      fields.append(this.field(label,hat.values[key],value => {
        const current = headwearFor(this.game,target.id,hat.direction);
        if (current?.key !== hat.key) { this.refresh(); return; }
        const changed = this.preview('headwear',hat.key,current.savedValues,{...current.values,[key]:value});
        if (changed) facings.querySelector(`[data-facing="${hat.direction}"]`).dataset.adjusted = 'true';
        reset.disabled = isDefaultFit(headwearFor(this.game,target.id,hat.direction).values);
        this.refreshStatus();
        return changed ? value : current.values[key];
      },{min,max,step}));
    }
    const actions = element('div','',{'class':'live-edit-fitting-actions'});
    const follow = this.button('Follow facing',() => this.inspectHatFacing(target,null));
    follow.className = 'live-edit-follow';
    follow.setAttribute('aria-pressed',String(!this.hatDirection));
    const reset = this.button('Reset facing',() => {
      const current = headwearFor(this.game,target.id,hat.direction);
      if (current?.key === hat.key) {
        const base = headwearFor(this.game,target.id,'all').values;
        this.preview('headwear',hat.key,current.savedValues,isDefaultFit(base) ? null : DEFAULT_HEADWEAR_FIT);
      }
      this.refresh();
    });
    reset.className = 'live-edit-reset-facing';
    reset.disabled = isDefaultFit(hat.values);
    actions.append(follow,reset);
    this.inspector.append(fields,actions);
  }

  refresh() {
    if (!this.active) return;
    for (const [id,button] of this.tabs) button.setAttribute('aria-pressed',String(id === this.category));
    this.inspector.replaceChildren();
    this.hatKey = null;
    const target = this.currentTarget();
    if (target) this.inspector.append(element('h3',target.label));
    this.inspectOutput=null;
    if(this.category==='inspect'||target?.inspection==='actor'){
      const details=element('details');details.open=true;details.append(element('summary','Native inspection'));
      this.inspectOutput=element('output',inspectionText(target));this.inspectOutput.style.whiteSpace='pre-line';this.inspectOutput.style.overflowWrap='anywhere';details.append(this.inspectOutput);this.inspector.append(details);
      const origin=target?.originId&&getSpawn(this.game,target.originId);
      if(origin&&!origin.readOnly)this.inspector.append(this.button('Edit exact spawn origin',()=>{this.choose('spawns');this.selected=origin;this.workbench.setCamera(origin,1);this.refresh();}));
      else if(target?.inspection==='spawn'&&!target.readOnly)this.inspector.append(this.button('Edit spawn marker',()=>{this.choose('spawns');this.selected=target;this.refresh();}));
    } else if(this.softPainting){
      if(!terrainBrushes(this.game).length){this.inspector.append(element('p','Paint outdoors in the Wild Lands.'));return;}
      const layer=this.category==='foliage'?'Native reactive grass density':'Soft visual terrain · no collision changes';
      this.inspector.append(element('h3',layer));
      if(this.category==='ground'){
        const mode=element('select','',{'aria-label':'Paint shape'});for(const [v,l] of [['soft','Soft round brush'],['square','Square cell brush'],['free','Discrete freehand'],['box','Filled rectangle']])mode.append(element('option',l,{value:v}));mode.value='soft';mode.onchange=()=>{this.groundShape=mode.value;this.refresh();};this.inspector.append(mode);
        const mat=element('select','',{'aria-label':'Visual ground texture'});for(const k of ['grass','earth','sand','stone','snow','original'])mat.append(element('option',k==='original'?'Erase visual paint':k,{value:k}));mat.value=this.softMaterial;mat.onchange=()=>{this.softMaterial=mat.value;};this.inspector.append(mat);
      }
      const range=(key,label,min,max,step)=>{const row=element('label',label),input=element('input','',{type:'range',min,max,step,'aria-label':label}),out=element('output',String(this[key]));input.value=this[key];input.oninput=()=>{this[key]=Number(input.value);out.textContent=input.value;};row.append(input,out);this.inspector.append(row);};
      range('softRadius','Brush radius (world px)',8,320,8);range('softness','Edge softness',0,1,.05);range('softOpacity','Opacity',.05,1,.05);
      if(this.category==='foliage'){range('foliageDensity','Grass density (0 erase · .5 natural · 1 dense)',0,1,.05);}
      this.inspector.append(element('p',this.category==='foliage'?'Paint native meadow, not the ground texture; living blade motion is retained. 0 removes meadow blades.':'Visual blend only. Use discrete ground brushes for shoreline and physical changes.'));
      this.readout=element('small');this.inspector.append(this.readout);
    }else if (this.painting) {
      const collision=this.category==='collision';
      const brushes=terrainBrushes(this.game);
      if(brushes.length){
        const select=element('select','',{'aria-label':collision?'Collision mode':'Ground material'});
        const choices=collision?[{id:'block',label:'Block movement'},{id:'pass',label:'Clear obstacle'}]:brushes;
        for(const {id,label} of choices)select.append(element('option',label,{value:id}));
        select.append(element('option',collision?'Restore collision':'Original ground',{value:originalGround}));
        const key=collision?'collisionBrush':'brush';
        this[key]??=choices[0].id;
        select.value=this[key];
        select.onchange=()=>{this[key]=select.value;};
        const size=element('select','',{'aria-label':'Brush diameter'});
        for(const r of [0,1,2,3,5,8,12,20])size.append(element('option',r?(r*2+1)+' cells across':'Single cell',{value:r}));
        size.value=this.brushRadius;
        size.onchange=()=>{this.brushRadius=Number(size.value);};
        const shape=element('select','',{'aria-label':'Paint shape'});
        for(const [id,label] of [['free','Freehand'],['square','Square cell brush'],['soft','Soft round visual brush'],['line','Straight line'],['box','Filled rectangle'],['oval','Filled ellipse'],['lake','Lake with beach']]){
          if(!collision||!['lake','soft'].includes(id))shape.append(element('option',label,{value:id}));
        }
        shape.value=this.shape;
        const hint=element('p');
        shape.onchange=()=>{
          this[collision?'collisionShape':'groundShape']=shape.value;
          if(shape.value==='soft'){this.refresh();return;}
          size.hidden=!['free','square','line'].includes(shape.value);
          select.hidden=shape.value==='lake';
          hint.textContent=shape.value==='lake'?'Drag an oval to create a sandy bank, shallows and deep center.':
            collision?'Red blocks movement. Green clears ordinary obstacles. Restore removes overrides.':
            'Drag to paint. Shore raises sand over water. Original ground removes paint.';
        };
        shape.onchange();
        this.readout=element('small');
        this.inspector.append(shape,select,size,hint,this.readout);
      }else this.inspector.append(element('p','Paint outdoors in the Wild Lands at walking view.'));
    } else if (target && this.category === 'characters') {
      this.renderHeadwear(target);
    } else if (target?.readOnly) {
      this.inspector.append(element('p',this.category==='buildings'
        ? 'Fixed structure with linked room entrances.'
        : target.label+' is anchored to its room interaction.'));
    } else if (target) {
      const {id,x,y,radius} = target, kind = this.category === 'spawns' ? 'spawn' : 'placement';
      const before = radius == null ? {x,y} : {x,y,radius};
      const fields = element('div','',{'class':'live-edit-numbers'});
      for (const [key,value] of Object.entries(before)) {
        const origin=kind==='placement'&&this.workbench.relative?this.workbench.room(target):null;
        const offset=origin?.[key]||0;
        const label = origin?(key==='x'?'Room X':'Room Y'):{x:'World X',y:'World Y',radius:'Area radius'}[key];
        fields.append(this.field(label,value-offset,next => {
          const current = this.currentTarget();
          if (!current) { this.refresh(); return; }
          const {x,y,radius} = current, previous = radius == null ? {x,y} : {x,y,radius};
          const base=kind==='placement'?placementValue(current):previous;
          this.preview(kind,id,base,{...base,[key]:next+offset});
          this.refreshStatus();
          return this.currentTarget()?.[key]-offset;
        }));
      }
      this.inspector.append(fields);
      if(kind==='spawn'){
        const facts=element('output',inspectionText(target));facts.style.whiteSpace='pre-line';facts.style.overflowWrap='anywhere';this.inspector.append(facts);
        this.inspector.append(element('p','Drag the square center to move. Drag the outer square to resize circular camps. Count, type and shape are authored; only supported coordinates and radius are editable.'));
        if(target.parentId)this.inspector.append(this.button('Select parent region',()=>{const camp=getSpawn(this.game,target.parentId);if(camp){this.selected=camp;this.refresh();}}));
      }
    }
    this.workbench.refresh(target);
    if(this.category==='characters'&&this.workbench.view.paths)this.inspector.append(element('p',this.workbench.routeId?'Drag a route node. Shift-click to insert after the selected node.':'Select a pirate crew member, Greyhaven castle resident, or Diagon Alley resident to inspect their route.'));
    if (!target && !this.painting) {
      const scope = this.category === 'characters' || this.category === 'props' && castlePropsAvailable(this.design) || this.design?.wildLands && !this.design.activeRoom;
      this.inspector.append(element('p',scope ? guides[this.category] : 'This tool is available outdoors in the Wild Lands.'));
    }
    this.refreshStatus();
  }

  refreshStatus() {
    const dirty = this.state.dirty;
    this.toggle.classList.toggle('has-edits',dirty);
    this.status.textContent = this.message || (this.saving ? 'Saving…' : dirty ? 'Unsaved edits' : 'All edits saved');
    for(const [btn,verb,stack] of [[this.undo,'Undo',this.state.undo],[this.redo,'Redo',this.state.redo]]){
      const item=stack.at(-1)?.entries?.[0];btn.textContent=item?verb+' '+(item.label||item.kind):verb;
      btn.title=btn.textContent;btn.setAttribute('aria-label',btn.textContent);btn.dataset.action=verb;
    }
    this.undo.disabled = !this.state.undo.length;
    this.redo.disabled = !this.state.redo.length;
    this.save.disabled = !dirty || this.saving || !!this.loadError;
  }

  draw(renderer) {
    const width = innerWidth,height = innerHeight;
    if (this.overlay.width !== width || this.overlay.height !== height) {
      this.overlay.width = width;
      this.overlay.height = height;
    }
    const ctx = this.overlay.getContext('2d');
    ctx.clearRect(0,0,width,height);
    if(this.workbench.overview){
      if(this.workbench.fitted){
        const panel=this.panel.getBoundingClientRect();
        const key=[width,height,panel.left,panel.right,renderer.viewport.w,renderer.viewport.h].join('/');
        if(key!==this.fitKey)this.workbench.fullMap();
        this.fitKey=key;
      }
      if(!this.painting&&!['spawns','inspect'].includes(this.category))return;
    }
    if (!this.cursor && !['spawns','inspect'].includes(this.category)) return;
    const screen = this.cursor || {x:width/2,y:height/2}, point = renderer.screenToWorld(screen.x,screen.y);
    const project = world => renderer.worldToClient(world,screen);

    const selected = this.currentTarget();
    if (selected && this.category === 'characters' && this.hatOpen && !this.inspector.querySelector('.live-edit-numbers input:focus')) {
      const key = headwearFor(this.game,selected.id,this.hatDirection ?? undefined)?.key ?? null;
      if (key !== this.hatKey) this.refresh();
    }
    const target = selected || (!this.painting&&this.category!=='inspect' ? this.targets(point)[0] : null);
    if(this.category==='spawns'||this.category==='inspect'&&(target?.inspection==='actor'||target?.inspection==='spawn')){
      const unit=target?.inspection==='actor'?target:target?.selectedActor;
      const origin=unit?.originId?getSpawn(this.game,unit.originId):null;
      drawSpawnMarkers(ctx,this.game,project,width,height,origin||target,unit);
    }
    ctx.strokeStyle = target && this.selected ? '#ffe09b' : '#a9edc7';
    ctx.lineWidth = 2;
    ctx.setLineDash(target && this.selected ? [] : [5,3]);
    if(this.category==='collision'&&terrainBrushes(this.game).length){
      if(!this.workbench.overview)this.workbench.drawCollision(ctx,project,point);
      drawCollisionTiles(ctx,this.design,project);
    }
    if(this.softPainting){const p=project(point),q=project({x:point.x+this.softRadius,y:point.y}),radius=Math.abs(q.x-p.x);ctx.setLineDash([]);ctx.strokeStyle='#fff4b6';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(p.x,p.y,radius,0,Math.PI*2);ctx.stroke();ctx.setLineDash([3,3]);ctx.beginPath();ctx.arc(p.x,p.y,radius*(1-this.softness),0,Math.PI*2);ctx.stroke();if(this.readout)this.readout.textContent='X '+Math.round(point.x)+' · Y '+Math.round(point.y);return;}
    if(this.painting){
      const size=this.cellSize,snap=n=>Math.floor(n/size)*size;
      const from=this.gesture?.point||point;
      const p=project({x:snap(point.x),y:snap(point.y)});
      const q=project({x:snap(point.x)+size,y:snap(point.y)+size});
      const step=q.x-p.x;
      const start=project({x:snap(from.x),y:snap(from.y)});
      const x=Math.min(start.x,p.x),y=Math.min(start.y,p.y);
      const w=Math.abs(start.x-p.x)+step,h=Math.abs(start.y-p.y)+step;
      if(this.readout){
        const info='X '+Math.floor(point.x)+'  Y '+Math.floor(point.y)+'  ·  '+
          (this.gesture?Math.round(w/step)+' × '+Math.round(h/step)+' cells':'Shift-click picks paint');
        if(this.readout.textContent!==info)this.readout.textContent=info;
      }
      ctx.setLineDash([]);
      ctx.lineWidth=1.5;
      ctx.strokeStyle='#fff4b6';
      ctx.fillStyle='#fff4b632';
      if(this.shape==='line'||this.shape==='free'&&(step<6||this.brushRadius>5)){
        const a=this.shape==='line'?start:p;
        ctx.beginPath();ctx.lineCap='round';
        ctx.moveTo(a.x+step/2,a.y+step/2);ctx.lineTo(p.x+step/2,p.y+step/2);
        const diameter=Math.max(4,step*(2*this.brushRadius+1));
        if(this.shape==='line'){
          ctx.lineWidth=diameter;ctx.strokeStyle='#ffe0958c';ctx.stroke();
        }else{
          ctx.beginPath();ctx.arc(p.x+step/2,p.y+step/2,diameter/2,0,Math.PI*2);
          ctx.fill();ctx.stroke();
        }
        ctx.lineCap='butt';
      }else if(this.shape==='box'){
        ctx.fillRect(x,y,w,h);ctx.strokeRect(x,y,w,h);
      }else if(this.shape==='oval'||this.shape==='lake'){
        const colors=this.shape==='lake'?['#dbbe80cc','#56b5bacc','#205773cc']:['#fff4b632'];
        colors.forEach((color,i)=>{
          const inset=i*Math.max(step,Math.floor(Math.min(w,h)/step*.065)*step);
          if(inset>=Math.min(w,h)/2)return;
          ctx.beginPath();ctx.ellipse(x+w/2,y+h/2,w/2-inset,h/2-inset,0,0,Math.PI*2);
          ctx.fillStyle=color;ctx.fill();if(!i)ctx.stroke();
        });
      }else{
        for(const cell of this.brushCells(point)){
          const a=project(cell);
          ctx.fillRect(a.x,a.y,step,step);
          ctx.strokeRect(a.x,a.y,step,step);
        }
      }
      return;
    }
    this.workbench.draw(ctx,project,point);
    if (!target) return;
    const anchor = project(target), bounds = target.bounds;
    if (bounds) {
      const a = project(bounds), b = project(endOfBounds(bounds));
      ctx.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);
    } else {
      const size = target.radius ? Math.abs(project({x:target.x+target.radius,y:target.y}).x-anchor.x) : 13;
      ctx.beginPath();
      ctx.arc(anchor.x,anchor.y,Math.max(8,size),0,Math.PI*2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.strokeRect(anchor.x-2,anchor.y-2,4,4);
  }
}
