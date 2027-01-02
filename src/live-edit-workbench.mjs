import {atlas,fitAtlas,zoomAt,overviewZoom} from './live-edit-atlas.mjs';
import {wildLandsTop} from './wild-north-geography.mjs';
import {rugPatterns} from './house-furniture-model.mjs';
import { sampledUnitRoute } from './unit-route-spline.mjs';
import {
  applyPlacement,
  getPlacement,
  placementOverride,
  placementValue,
  scenePlacements,
} from './live-edit-placement.mjs';
import { wildHomestead } from './wild-homestead-layout.mjs';
import { houseFurnitureKinds } from './house-furniture-model.mjs';
import { drawRefinedFurniture } from './furniture-art.mjs';
import { WALL_SECTION_SIZE } from './structure-destruction.mjs';
import { furnishSurface } from './house-surfaces.mjs';
import { routeTargets, unitRoute, routeWorld, routeNode, routeOverride } from './live-edit-routes.mjs';

const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const middle = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
function node(tag, text = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
function saved(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('live-tools-' + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function store(key, value) {
  localStorage.setItem('live-tools-' + key, JSON.stringify(value));
}
const pretty = (k) => k.replaceAll('_', ' ');
const dimensions = {
  rug: [96, 64],
  chair: [24, 24],
  table: [80, 48],
  desk: [80, 40],
  sofa: [96, 48],
  bed: [80, 112],
  bookcase: [96, 32],
  bench: [96, 32],
  counter: [64, 32],
};
function button(label, fn) {
  const b = node('button', label);
  b.type = 'button';
  b.onclick = fn;
  return b;
}
function group(parent, title) {
  const box = node('details');
  box.append(node('summary', title));
  parent.append(box);
  return box;
}
function check(parent, label, on, fn) {
  const row = node('label'),
    input = node('input');
  input.type = 'checkbox';
  input.checked = on;
  input.onchange = () => fn(input.checked);
  row.append(input, document.createTextNode(label));
  parent.append(row);
}
function options(parent, label, entries, current, change) {
  const row = node('label', label),
    list = node('select');
  list.setAttribute('aria-label', label);
  for (const [value, text] of entries) {
    const option = node('option', text);
    option.value = value;
    list.append(option);
  }
  list.value = String(current);
  list.onchange = () => change(list.value);
  row.append(list);
  parent.append(row);
  return list;
}
function tag(ctx, x, y, text) {
  ctx.font = 'bold 12px system-ui';
  const w = ctx.measureText(text).width;
  ctx.fillStyle = '#142b24';
  ctx.fillRect(x, y - 16, w + 10, 20);
  ctx.fillStyle = '#ffe3a7';
  ctx.fillText(text, x + 5, y - 2);
}
const pointIn = (p, r) => p.x >= r.x && p.y >= r.y && p.x <= r.x + r.w && p.y <= r.y + r.h;

export class PlacementWorkbench {
  constructor(editor) {
    this.e = editor;
    this.view = { zoom: 1, expand: false, enemies: true, weather: true, shadows: true };
    this.ids = new Set();
    this.locked = new Set();
    this.original = new Map();
    this.steps = 1;
    this.recent = saved('recent', []);
    this.presets = saved('presets', []);
    this.dock = saved('dock', 'right');
    this.compact = saved('compact', false);
  }
  get game() {
    return this.e.game;
  }
  get enabled() {
    return ['props', 'trees', 'buildings'].includes(this.e.category);
  }
  get home() {
    const d = this.game?.trainTest?.design;
    return d?.wildLands && !d.activeRoom ? wildHomestead(d) : null;
  }
  targets() {
    return scenePlacements(this.game, this.e.category);
  }
  selection() {
    return [...this.ids].map((id) => getPlacement(this.game, id)).filter(Boolean);
  }
  select(list) {
    this.ids = new Set(list.map((t) => t.id));
    this.e.selected = list.at(-1) || null;
  }
  reset() {
    this.ids.clear();
    this.pending = null;
    this.walk = null;
    this.routeId = null;
    this.view.focus = null;
    this.handle = null;
    this.turnPreview = null;
    this.hoverStamp = null;
  }
  remember(id, before) {
    if (!this.original.has(id)) this.original.set(id, before);
  }
  syncView() {
    if (this.game) {
      if (this.e.active) this.game.liveEditView = this.view;
      else delete this.game.liveEditView;
    }
    this.e.canvas.style.scale =
      this.e.active && !this.view.expand && this.view.zoom !== 1 ? String(this.view.zoom) : '';
  }
  get outdoors() {
    const t=this.game?.trainTest;
    return !!t?.design?.wildLands&&!t.design.activeRoom&&!t.wildLandsOverview;
  }
  get overview() { return this.view.mapZoom!=null&&this.view.mapZoom<overviewZoom; }
  openMapPoint(point){
    if(point.x<atlas.x||point.x>atlas.x+atlas.w||point.y<atlas.y||point.y>atlas.y+atlas.h)return;
    this.setCamera(point,1);
  }
  setCamera(point,zoom) {
    this.fitted=false;
    this.view.expand=true;
    this.expandInput.checked=true;
    this.view.focus={x:point.x,y:point.y};
    this.view.mapZoom=zoom;
    this.syncView();
    this.updateNavigation();
  }
  updateNavigation(){
    this.navigation.hidden=!this.outdoors;
    this.zoomLabel.textContent=Math.round((this.view.mapZoom??this.view.zoom)*1000)/10+'%';
    this.navigationHint.textContent=this.overview?
      (this.e.painting?'Drag to paint · Alt-click to zoom here':'Click to zoom here · Gold marks your character'):
      'Scroll to zoom here · Right-drag to pan';
  }
  resetCamera(){
    this.fitted=false;
    if(this.outdoors){
      this.view.expand=false;
      this.expandInput.checked=false;
    }
    this.view.focus=null;
    this.view.mapZoom=null;
    this.view.zoom=1;
    this.syncView();
    this.updateNavigation();
  }
  fullMap(){
    const fit=fitAtlas(this.e.getContext().renderer,this.e.panel);
    this.setCamera(fit,fit.zoom);
    this.fitted=true;
  }
  zoom(factor,pointer) {
    if(this.outdoors){
      const r=this.e.getContext().renderer;
      const from=this.view.mapZoom??r.camera.zoom;
      const next=Math.min(5,from*factor);
      if(next<=fitAtlas(r,this.e.panel).zoom)return this.fullMap();
      const center=this.view.focus??r.camera;
      return this.setCamera(pointer?zoomAt(r,center,from,next,pointer):center,next);
    }
    this.view.zoom = Math.max(0.25, Math.min(4, Math.round(this.view.zoom * factor * 100) / 100));
    this.syncView();
    this.zoomLabel.textContent = Math.round(this.view.zoom * 100) + '%';
  }
  build(panel) {
    this.tools = node('div');
    this.tools.className = 'placement-workbench';
    panel.insertBefore(this.tools, this.e.status);
    const view = group(this.tools, 'Editor view');
    this.zoomLabel = node('output', '100%');
    view.append(
      button('−', () => this.zoom(1 / 1.25)),
      this.zoomLabel,
      button('+', () => this.zoom(1.25)),
      button('Reset view', () => {
        this.resetCamera();
      }),
    );
    for (const [key, label] of [
      ['expand', 'Render beyond player view'],
      ['enemies', 'Show enemies'],
      ['weather', 'Show weather'],
      ['shadows', 'Show shadows'],
      ['paths', 'Show selected unit path'],
      ['debug', 'Show bounds and pivot'],
      ['collision', 'Show collision footprints'],
      ['clearance', 'Show door clearance'],
    ]) {
      check(view, label, !!this.view[key], (v) => {
        this.view[key] = v;
        if (key === 'expand' && !v) this.resetCamera();
        this.syncView();
        this.e.refresh();
      });
    }
    this.expandInput=view.querySelector('input');
    this.navigation=node('div');
    this.navigation.className='live-map-nav';
    this.navigationHint=node('small');
    this.navigation.append(button('Full map',()=>this.fullMap()),button('Return to player',()=>this.resetCamera()),this.navigationHint);
    panel.insertBefore(this.navigation,this.e.inspector);
    check(view, 'Compact inspector', this.compact, (v) => {
      this.compact = v;
      store('compact', v);
      panel.classList.toggle('compact-editor', v);
    });
    panel.classList.toggle('compact-editor', this.compact);
    const dock = (side) => {
      this.dock = side;
      panel.style.left = side === 'left' ? '8px' : '';
      panel.style.right = side === 'right' ? '8px' : 'auto';
      panel.style.top = '53px';
    };
    dock(this.dock);
    options(
      view,
      'Dock',
      [
        ['left', 'Left'],
        ['right', 'Right'],
      ],
      this.dock,
      (s) => {
        dock(s);
        store('dock', s);
      },
    );
    this.transform = group(this.tools, 'Placement tools');
    options(
      this.transform,
      'Grid',
      [
        [1, 'Free'],
        [4, '4 units'],
        [8, '8 units'],
        [16, '16 units'],
        [32, '32 units'],
      ],
      1,
      (v) => (this.steps = Number(v)),
    );
    check(this.transform, 'Lock rugs', false, (v) => {
      this.lockRugs = v;
      this.select(this.selection().filter((t) => !this.isLocked(t)));
      this.e.refresh();
    });
    check(this.transform, 'Snap to nearby edges', false, (v) => (this.alignSnap = v));
    check(this.transform, 'Room coordinates', false, (v) => {
      this.relative = v;
      this.e.refresh();
    });
    this.transform.append(
      node(
        'small',
        'Shift-click to add or remove · Drag empty ground for a marquee · Alt-click to cycle overlaps',
      ),
    );
    this.transform.append(
      button('Lock selection', () => {
        for (const id of this.ids) this.locked.add(id);
        this.select([]);
        this.e.refresh();
      }),
      button('Unlock all', () => this.locked.clear()),
    );
    this.library = group(this.tools, 'Prop palette & presets');
    this.search = node('input');
    this.search.type = 'search';
    this.search.placeholder = 'Find a prop';
    this.search.setAttribute('aria-label', 'Find a prop');
    this.tiles = node('div');
    this.tiles.className = 'prop-tiles';
    this.search.oninput = () => this.palette();
    this.library.append(this.search, this.tiles);
    this.library.ontoggle = () => {
      if (this.library.open) this.palette();
    };
    this.library.append(
      button('Sample selected', () => this.arm(this.templates())),
      button('Duplicate selection', () => this.duplicate()),
    );
    this.presetName = node('input');
    this.presetName.placeholder = 'Arrangement name';
    this.presetName.setAttribute('aria-label', 'Arrangement name');
    this.presetList = node('select');
    this.presetList.setAttribute('aria-label', 'Saved arrangement');
    const sync = () => this.presetList.replaceChildren(...this.presets.map((p) => node('option', p.name)));
    sync();
    this.library.append(
      this.presetName,
      button('Save arrangement', () => {
        const items = this.templates(),
          name = this.presetName.value.trim();
        if (!items.length || !name) return;
        this.presets = this.presets.filter((p) => p.name !== name);
        this.presets.push({ name, items });
        store('presets', this.presets);
        sync();
        this.presetList.value = name;
      }),
      this.presetList,
      button('Place arrangement', () =>
        this.arm(this.presets.find((p) => p.name === this.presetList.value)?.items),
      ),
    );
    this.sceneBox = group(this.tools, 'Scene objects & checks');
    this.list = node('select');
    this.list.setAttribute('aria-label', 'Scene object');
    this.sceneBox.ontoggle = () => {
      if (this.sceneBox.open) this.populate();
    };
    this.sceneBox.append(
      this.list,
      button('Frame selected object', () => {
        const t = getPlacement(this.game, this.list.value);
        if (!t) return;
        this.select([t]);
        this.view.expand = true;
        view.querySelector('input').checked = true;
        this.view.focus = middle(t.bounds);
        if(this.outdoors)this.setCamera(this.view.focus,1);
        this.e.cursor = { x: innerWidth / 2, y: innerHeight / 2 };
        this.syncView();
        this.e.refresh();
      }),
      button('Check layout', () => {
        this.report.textContent = this.audit().join('\n') || 'Doors, seats and tabletop supports are clear.';
      }),
    );
    this.report = node('output');
    this.sceneBox.append(this.report);
    const compare = button('Hold for original layout', () => {});
    this.sceneBox.append(
      compare,
      button('Test walk from here', () => {
        this.walk = 'pick';
        this.e.message = 'Click a starting point, then use arrow keys. Escape returns to editing.';
        this.e.refreshStatus();
      }),
    );
    compare.onpointerdown = (ev) => {
      compare.setPointerCapture(ev.pointerId);
      this.compare(true);
    };
    compare.onlostpointercapture = () => this.compare(false);
    const coordinates = node('input');
    coordinates.placeholder = 'World X, Y';
    coordinates.setAttribute('aria-label', 'World coordinates');
    coordinates.style.width = '130px';
    view.append(coordinates, button('Go to', () => {
      const parts = coordinates.value.trim().split(/[,\s]+/);
      const [x,y] = parts.map(Number);
      const d=this.e.design;
      if(parts.length!==2 || parts.some(v=>!v) || !Number.isFinite(x+y)) {
        this.e.message='Enter two world coordinates, e.g. 6032, 4816.';
      } else if(!d || x<0 || x>d.width || y<wildLandsTop(d) || y>d.height) {
        this.e.message='Choose a point inside the current map.';
      } else {
        this.view.expand = true;
        view.querySelector('input').checked = true;
        this.view.focus = {x,y};
        if(this.outdoors)this.setCamera(this.view.focus,1);
        this.syncView();
        this.e.message='';
      }
      this.e.refresh();
    }),node('small', 'Right-drag to pan the expanded view. Scroll to zoom.'));
    this.e.canvas.addEventListener('contextmenu',ev=>{if(this.e.active)ev.preventDefault();});
    this.e.canvas.addEventListener('pointerdown', (ev) => {
      if (!this.e.active || ![1,2].includes(ev.button) || this.e.gesture || ev.button===1&&!this.outdoors&&!this.view.expand) return;
      if(!this.outdoors&&!this.view.expand&&ev.button===2){
        const {camera}=this.e.getContext().renderer;
        this.view.expand=true;this.expandInput.checked=true;this.view.focus={x:camera.x,y:camera.y};
        this.syncView();this.updateNavigation();
      }
      if(this.outdoors&&!this.view.mapZoom){
        const {camera}=this.e.getContext().renderer;
        this.setCamera(camera,camera.zoom);
      }
      const r = this.e.getContext().renderer,
        screen = { x: ev.clientX, y: ev.clientY },
        p = r.screenToWorld(screen.x, screen.y),
        q = r.screenToWorld(screen.x + 1, screen.y + 1);
      this.pan = {
        id: ev.pointerId,
        screen,
        scale: { x: q.x - p.x, y: q.y - p.y },
        origin: { ...(this.view.focus || r.camera) },
      };
      this.e.canvas.setPointerCapture(ev.pointerId);
      ev.preventDefault();
    });
    window.addEventListener('pointermove', (ev) => {
      if (this.pan?.id !== ev.pointerId) return;
      this.fitted=false;
      const { origin, scale, screen } = this.pan;
      this.view.focus = {
        x: origin.x + (screen.x - ev.clientX) * scale.x,
        y: origin.y + (screen.y - ev.clientY) * scale.y,
      };
    });
    this.e.canvas.addEventListener('lostpointercapture', (ev) => {
      if (this.pan?.id === ev.pointerId) this.pan = null;
    });
    this.e.canvas.addEventListener(
      'wheel',
      (ev) => {
        if (!this.e.active) return;
        ev.preventDefault();
        if(!this.e.gesture&&!this.pan&&ev.deltaY)this.zoom(ev.deltaY > 0 ? 0.8 : 1.25,{x:ev.clientX,y:ev.clientY});
      },
      { passive: false },
    );
  }
  compare(on) {
    if (on && !this.compared) {
      const entries = [...this.original].sort(
        ([a], [b]) => Number(b.startsWith('building:')) - Number(a.startsWith('building:')),
      );
      this.compared = new Map(entries.map(([id]) => [id, placementValue(getPlacement(this.game, id))]));
      for (const [id, base] of entries)
        if (base || id.startsWith('furniture:homestead:editor-')) applyPlacement(this.game, id, base);
    } else if (!on && this.compared) {
      for (const [id, value] of this.compared)
        if (value || id.startsWith('furniture:homestead:editor-')) applyPlacement(this.game, id, value);
      this.compared = null;
    }
  }
  populate() {
    this.list.replaceChildren(
      ...this.targets().map((t) => {
        const o = node('option', t.label + ' · ' + Math.round(t.x) + ', ' + Math.round(t.y));
        o.value = t.id;
        return o;
      }),
    );
    if (this.e.selected) this.list.value = this.e.selected.id;
  }
  palette() {
    const kinds = [...new Set([...this.recent, ...houseFurnitureKinds])].filter(
      (k) => houseFurnitureKinds.has(k) && pretty(k).includes(this.search.value.toLowerCase()),
    );
    this.tiles.replaceChildren(
      ...kinds.map((kind) => {
        const [w, h] = dimensions[kind] || [40, 32],
          asset = { kind, x: 0, y: 0, w, h, artTurn: 0 },
          canvas = node('canvas');
        canvas.width = 78;
        canvas.height = 64;
        const c = canvas.getContext('2d'),
          s = Math.min(70 / w, 54 / (h + 32));
        c.translate((78 - w * s) / 2, 61 - h * s);
        c.scale(s, s);
        drawRefinedFurniture(c, asset);
        const b = button(pretty(kind), () => this.arm([asset]));
        b.prepend(canvas);
        return b;
      }),
    );
  }
  templates() {
    const selected = this.selection();
    if (!selected.length || selected.some((t) => !t.kind)) return [];
    const first = selected[0];
    return selected.map((t) => ({ ...placementValue(t), kind: t.kind, x: t.x - first.x, y: t.y - first.y }));
  }
  arm(items) {
    if (!items?.length) return;
    this.pending = items;
    this.e.message = 'Click to place · Escape cancels';
    this.e.refreshStatus();
  }
  duplicate() {
    const items = this.templates(),
      t = this.selection()[0];
    if (items.length) this.place(items, { x: t.x + 16, y: t.y + 16 });
  }
  place(items, p) {
    const edits = items.map((item) => ({
      id: 'furniture:homestead:editor-' + crypto.randomUUID(),
      before: null,
      after: { ...item, x: Math.round(p.x + item.x), y: Math.round(p.y + item.y) },
    }));
    if (this.command(edits, 'place props')) {
      this.select(edits.map((q) => getPlacement(this.game, q.id)));
      this.pending = null;
      this.recent = [...new Set([items[0].kind, ...this.recent])].slice(0, 6);
      store('recent', this.recent);
      if (this.library.open) this.palette();
      this.e.refresh();
    }
  }
  command(edits, label) {
    const changes = [];
    for (const q of edits) {
      if (!applyPlacement(this.game, q.id, q.after)) {
        for (const old of changes.reverse()) applyPlacement(this.game, old.id, old.before);
        this.e.message = 'This placement is unavailable.';
        this.e.refreshStatus();
        return false;
      }
      this.remember(q.id, q.before);
      changes.push({ ...q, kind: 'placement', label, record: placementOverride(this.game, q.id, q.after) });
    }
    this.e.state.remember(this.e.scene, changes);
    this.e.refresh();
    return true;
  }
  isLocked(t) {
    return this.locked.has(t.id) || (this.lockRugs && t.groundLayer);
  }
  room(t) {
    const h = this.home;
    if (!h?.rooms?.length) return { x: 0, y: 0 };
    return h.rooms.reduce((a, b) =>
      Math.hypot(t.x - a.x, t.y - a.y) < Math.hypot(t.x - b.x, t.y - b.y) ? a : b,
    );
  }
  audit() {
    const h = this.home;
    if (!h) return ['No Homestead in this scene.'];
    const issues = [],
      solid = h.furniture.filter(
        (f) => !f.destroyed && !f.wallMounted && !['rug', 'wall_clock', 'ceiling_light'].includes(f.kind),
      );
    for (const door of h.doors)
      for (const f of solid)
        if (overlap(this.doorArea(door), f))
          issues.push(pretty(f.kind) + ' obstructs ' + door.kind + ' at ' + door.x + ', ' + door.y);
    for (const f of solid) {
      if (
        f.kind === 'chair' &&
        [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ].every(([x, y]) => {
          const p = middle(f);
          return this.game.blocked(p.x + x * (f.w / 2 + 9), p.y + y * (f.h / 2 + 9), 6);
        })
      )
        issues.push('Inaccessible chair at ' + f.x + ', ' + f.y);
      for (const q of furnishSurface(f)) {
        const x = f.x + f.w * (q.u ?? 0.5),
          y = f.y + f.h * (q.v ?? 0.5);
        const section =
          Math.floor((y - f.y) / WALL_SECTION_SIZE) * Math.ceil(f.w / WALL_SECTION_SIZE) +
          Math.floor((x - f.x) / WALL_SECTION_SIZE);
        if (!pointIn({ x, y }, f) || f.sectionDamage?.[section]?.broken)
          issues.push(pretty(q.kind) + ' lacks support on ' + f.kind);
      }
    }
    return issues;
  }
  doorArea(d) {
    return {
      x: d.x - (d.w < d.h ? 12 : 0),
      y: d.y - (d.w >= d.h ? 12 : 0),
      w: d.w + (d.w < d.h ? 24 : 0),
      h: d.h + (d.w >= d.h ? 24 : 0),
    };
  }
  refresh(t) {
    this.updateNavigation();
    const listKey = [this.e.scene, this.e.category, this.game?.boundlessSceneryRevision || 0].join('/');
    if (this.enabled && this.sceneBox.open && this.listKey !== listKey) {
      this.populate();
      this.listKey = listKey;
    }
    this.transform.hidden = this.sceneBox.hidden = !this.enabled;
    this.library.hidden = this.e.category !== 'props' || !this.home || !!this.e.design?.activeRoom;
    if (this.e.category === 'characters' && this.view.paths && this.routeId) {
      const unit = routeTargets(this.game).find((a) => a.id === this.routeId);
      if (unit) this.e.inspector.append(node('h3', unit.label));
    }
    if (!this.enabled || !t || t.readOnly) return;
    const list = this.selection(),
      panel = this.e.inspector;
    panel.append(
      node(
        'small',
        list.length > 1 ? list.length + ' selected' : 'Drag arrows to constrain · Arrows nudge · Shift ×10',
      ),
    );
    if (t.fields?.size) {
      panel.append(
        this.e.field(
          'Tree size',
          t.fields.size,
          (size) => {
            this.edit(t, { size }, 'scale tree');
            return getPlacement(this.game, t.id)?.fields?.size;
          },
          { min: 12, max: 512 },
        ),
      );
    }
    if (t.kind) {
      const dir = ['South', 'West', 'North', 'East'];
      const turn = () => this.edit(t, this.turned(getPlacement(this.game, t.id)), 'rotate ' + t.label);
      const b = button('Turn 90°', turn);
      b.onpointerenter = () => (this.turnPreview = t.id);
      b.onpointerleave = () => (this.turnPreview = null);
      panel.append(b);
      if ('rugPattern' in t.fields)
        options(panel,'Rug pattern',rugPatterns.map((name,i)=>[i,name]),t.fields.rugPattern,v=>this.edit(t,{rugPattern:Number(v)},'change rug pattern'));
      if ('bellFacing' in t.fields)
        options(panel,'Bell facing',['South','Southwest','West','Northwest','North','Northeast','East','Southeast'].map((d,i)=>[i,d]),t.fields.bellFacing,v=>this.edit(t,{bellFacing:Number(v)},'turn harbor bell'));
      if (t.kind === 'chair')
        options(
          panel,
          'Facing',
          dir.map((d, i) => [i, d]),
          t.fields.artTurn,
          (v) => this.edit(t, { artTurn: Number(v) }, 'turn chair'),
        );
      if ('opened' in t.fields)
        check(panel, t.kind === 'wrapped_gift' ? 'Unwrapped' : 'Open chest', t.fields.opened, (v) =>
          this.edit(t, { opened: v }, 'change chest'),
        );
      if ('lightMode' in t.fields)
        options(
          panel,
          'Lamp',
          ['auto', 'on', 'off'].map((k) => [k, k]),
          t.fields.lightMode,
          (v) => this.edit(t, { lightMode: v }, 'change lamp'),
        );
      if ('lightRadius' in t.fields)
        panel.append(
          this.e.field(
            'Light radius',
            t.fields.lightRadius,
            (lightRadius) => {
              this.edit(t, { lightRadius }, 'adjust light');
              return getPlacement(this.game, t.id)?.fields.lightRadius;
            },
            { min: 40, max: 400 },
          ),
        );
      const f = this.home?.furniture.find((f) => 'furniture:homestead:' + f.id === t.id);
      const links = f ? furnishSurface(f).map((q) => pretty(q.kind)) : [];
      if (['chair', 'bench', 'sofa', 'bed', 'chest', 'lamp', 'ceiling_light', 'garage_button'].includes(t.kind))
        links.push(
          {
            chest: 'Storage',
            lamp: 'Light source',
            ceiling_light: 'Light source',
            garage_button: 'Garage door',
            bed: 'Sleep interaction',
          }[t.kind] || 'Seat interaction',
        );
      if (links.length) panel.append(node('small', links.map(pretty).join(' · ')));
    }
    if (list.length > 1) {
      const box = group(panel, 'Align & distribute');
      for (const axis of ['x', 'y'])
        for (const mode of ['start', 'center', 'end', 'distribute'])
          box.append(button(axis.toUpperCase() + ' ' + mode, () => this.arrange(axis, mode)));
    }
  }
  turned(t) {
    const { w, h, artTurn } = t.fields;
    return { x: t.x + (w - h) / 2, y: t.y + (h - w) / 2, w: h, h: w, artTurn: (artTurn + 1) % 4 };
  }
  edit(t, patch, label) {
    const before = placementValue(getPlacement(this.game, t.id));
    return this.command([{ id: t.id, before, after: { ...before, ...patch } }], label);
  }
  arrange(axis, mode) {
    const dim = axis === 'x' ? 'w' : 'h',
      list = this.selection().sort((a, b) => a.bounds[axis] - b.bounds[axis]);
    if (list.length < 2 || list.some((t) => t.readOnly)) return;
    const start = list[0].bounds[axis],
      end = Math.max(...list.map((t) => t.bounds[axis] + t.bounds[dim])),
      gap = (end - start - list.reduce((n, t) => n + t.bounds[dim], 0)) / (list.length - 1);
    let cursor = start;
    this.command(
      list.map((t) => {
        const b = t.bounds,
          v = placementValue(t),
          pos =
            mode === 'center'
              ? (start + end - b[dim]) / 2
              : mode === 'end'
                ? end - b[dim]
                : mode === 'distribute'
                  ? cursor
                  : start;
        cursor += b[dim] + gap;
        return { id: t.id, before: v, after: { ...v, [axis]: Math.round(t[axis] + pos - b[axis]) } };
      }),
      mode + ' props',
    );
  }
  handles(t, project) {
    const b = t.bounds,
      p = project(middle(b));
    const result = [
      ['x', p.x + 38, p.y],
      ['y', p.x, p.y - 38],
      ['move', p.x, p.y],
    ];
    if (t.kind === 'rug' || t.fields?.size)
      for (const [sx, sy] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        const c = project({ x: b.x + sx * b.w, y: b.y + sy * b.h });
        result.push(['scale' + sx + sy, c.x, c.y]);
      }
    if (t.kind) {
      const c = project({ x: b.x + b.w, y: b.y });
      result.push(['turn', c.x + 13, c.y - 13]);
    }
    return result;
  }
  down(ev, point, pos) {
    const e = this.e,
      g = e.gesture,
      r = e.getContext().renderer,
      project = (p) => r.worldToClient(p, pos);
    if (this.walk === 'pick') {
      if (!this.game.blocked(point.x, point.y, 7)) this.walk = { ...point, faceX: 0, faceY: 1, step: 0 };
      else e.message = 'Choose walkable ground to start.';
      return true;
    }
    if (this.walk || this.compared) return true;
    if (e.category === 'characters' && this.view.paths) {
      const actors = routeTargets(this.game),
        actor = actors.find((t) => t.id === this.routeId);
      if (actor) {
        const before = unitRoute(this.game, actor.id),
          nodes = before.nodes;
        const i = nodes.findIndex((n) => {
          const p = project(routeWorld(this.game, n));
          return Math.hypot(p.x - pos.x, p.y - pos.y) < 9;
        });
        if (i >= 0) {
          this.nodeIndex = i;
          g.route = { id: actor.id, i, before, override: routeOverride(this.game, actor.id) };
          return true;
        }
        if (ev.shiftKey) {
          if (!nodes.length) return true;
          const i = Math.min(this.nodeIndex ?? nodes.length - 1, nodes.length - 1),
            n = routeNode(this.game, point, nodes[i]);
          if (n) {
            const next = nodes.slice();
            next.splice(i + 1, 0, n);
            e.preview('route', actor.id, routeOverride(this.game, actor.id), { nodes: next });
            this.nodeIndex = i + 1;
          }
          return true;
        }
      }
      const unit = actors.find((t) => Math.hypot(t.x - point.x, t.y - 14 - point.y) < 32);
      this.routeId = unit?.id;
      this.nodeIndex = null;
      if (unit) {
        e.selected = null;
        e.message = unit.label;
        return true;
      }
    }
    if (!this.enabled) return false;
    if (this.pending) {
      this.place(this.pending, point);
      return true;
    }
    const selected = e.currentTarget();
    let handle;
    if (selected?.bounds && !selected.readOnly && !ev.altKey && !ev.shiftKey)
      handle = this.handles(selected, project).find(([, x, y]) => Math.hypot(pos.x - x, pos.y - y) < 8)?.[0];
    const candidates = e.targets(point).filter((t) => !this.isLocked(t));
    const index = ev.altKey ? (candidates.findIndex((t) => t.id === selected?.id) + 1) % candidates.length : 0;
    const target = handle ? selected : candidates[index];
    if (!target) {
      if (!ev.shiftKey) this.select([]);
      g.marquee = true;
      g.additive = [...this.ids];
      return true;
    }
    if (ev.shiftKey) {
      const list = this.selection();
      this.select(this.ids.has(target.id) ? list.filter((t) => t.id !== target.id) : [...list, target]);
      return true;
    }
    if (!this.ids.has(target.id)) this.select([target]);
    else e.selected = target;
    if (target.readOnly) return true;
    if (handle === 'turn') {
      g.turn = target;
      this.turnPreview = target.id;
      return true;
    }
    g.handle = handle || 'move';
    g.members = g.handle.startsWith('scale') ? [target] : this.selection().filter((t) => !t.readOnly);
    g.target = target;
    g.peers = this.alignSnap ? this.targets().filter((t) => !this.ids.has(t.id)) : [];
    return true;
  }
  drag(pos, p) {
    const e = this.e,
      g = e.gesture;
    if (g.route) {
      const { id, i, before } = g.route,
        n = routeNode(this.game, p, before.nodes[i]);
      if (n) {
        const nodes = before.nodes.slice();
        nodes[i] = n;
        e.preview('route', id, g.route.override, { nodes });
      }
      return true;
    }
    if (g.marquee) {
      g.end = p;
      return true;
    }
    if (!g.members) return false;
    if (!g.dragging && Math.hypot(pos.x - g.position.x, pos.y - g.position.y) < 3) return true;
    g.dragging = true;
    let dx = g.handle === 'y' ? 0 : p.x - g.point.x,
      dy = g.handle === 'x' ? 0 : p.y - g.point.y;
    const t = g.target,
      b = t.bounds;
    const snap = (v, start) => Math.round((start + v) / this.steps) * this.steps - start;
    if (g.handle !== 'y') dx = snap(dx, t.x);
    if (g.handle !== 'x') dy = snap(dy, t.y);
    this.guide = null;
    if (this.alignSnap && g.members.length === 1 && g.handle === 'move') {
      for (const axis of ['x', 'y']) {
        const dim = axis === 'x' ? 'w' : 'h',
          delta = axis === 'x' ? dx : dy;
        let best = 5,
          adjust = 0,
          line;
        const compare = (subject, peer, wall) => {
          if (
            !overlap(
              { x: subject.x + dx - 48, y: subject.y + dy - 48, w: subject.w + 96, h: subject.h + 96 },
              peer,
            )
          )
            return;
          const pairs = wall
            ? [
                [0, 1],
                [1, 0],
              ]
            : [
                [0, 0],
                [1, 1],
                [0.5, 0.5],
                [0, 1],
                [1, 0],
              ];
          for (const [k, j] of pairs) {
            const n = peer[axis] + peer[dim] * k - (subject[axis] + delta + subject[dim] * j);
            if (Math.abs(n) < best) {
              best = Math.abs(n);
              adjust = n;
              line = peer[axis] + peer[dim] * k;
            }
          }
        };
        for (const peer of g.peers) compare(b, peer.bounds, false);
        for (const wall of this.home?.walls || []) compare(t.footprint || b, wall, true);
        if (line != null) {
          (this.guide ??= {})[axis] = line;
          if (axis === 'x') dx += adjust;
          else dy += adjust;
        }
      }
    }
    const previous = [];
    for (const member of g.members) {
      const before = placementValue(member),
        after = { ...before, x: before.x + dx, y: before.y + dy };
      if (g.handle.startsWith('scale')) {
        const right = g.handle[5] === '1',
          bottom = g.handle[6] === '1';
        const factor = Math.max(
          0.1,
          Math.min(8, 1 + ((right ? dx : -dx) * b.w + (bottom ? dy : -dy) * b.h) / (b.w * b.w + b.h * b.h)),
        );
        Object.assign(after, before);
        if (before.size) after.size = Math.max(12, Math.min(512, Math.round(before.size * factor)));
        else {
          after.w = Math.max(4, Math.min(1024, Math.round(before.w * factor)));
          after.h = Math.max(4, Math.min(1024, Math.round(before.h * factor)));
          if (!right) after.x += before.w - after.w;
          if (!bottom) after.y += before.h - after.h;
        }
      }
      const current = placementValue(getPlacement(this.game, member.id)),
        prior = g.changes.get(member.id);
      if (!e.preview('placement', member.id, before, after)) {
        for (const [id, value, change] of previous) {
          applyPlacement(this.game, id, value);
          if (change) g.changes.set(id, change);
          else g.changes.delete(id);
        }
        break;
      }
      g.changes.get(member.id).label = (g.handle.startsWith('scale') ? 'scale ' : 'move ') + member.label;
      previous.push([member.id, current, prior]);
    }
    g.delta = { x: dx, y: dy };
    return true;
  }
  end(g, cancel) {
    if (g.turn) {
      this.turnPreview = null;
      if (!cancel) {
        const before = placementValue(g.turn);
        this.e.preview('placement', g.turn.id, before, { ...before, ...this.turned(g.turn) });
      }
    }
    if (!cancel && g.marquee && g.end) {
      const r = {
        x: Math.min(g.point.x, g.end.x),
        y: Math.min(g.point.y, g.end.y),
        w: Math.abs(g.end.x - g.point.x),
        h: Math.abs(g.end.y - g.point.y),
      };
      const all = this.targets();
      this.select(
        all.filter(
          (t) => !this.isLocked(t) && (g.additive.includes(t.id) || (!t.readOnly && overlap(r, t.bounds))),
        ),
      );
    }
    this.guide = null;
  }
  key(ev) {
    const e = this.e;
    if (ev.key === 'Escape' && (this.walk || this.pending || e.gesture)) {
      this.walk = null;
      this.pending = null;
      e.finishGesture(true);
      e.message = '';
      e.refresh();
      return true;
    }
    const vector = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
    if (!vector) return false;
    const dx = vector[0] * (ev.shiftKey ? 10 : 1) * this.steps,
      dy = vector[1] * (ev.shiftKey ? 10 : 1) * this.steps;
    if (this.walk && this.walk !== 'pick') {
      for (let i = 0; i < Math.max(4, Math.abs(dx), Math.abs(dy)); i++) {
        const p = { x: this.walk.x + vector[0], y: this.walk.y + vector[1] };
        if (this.game.blocked(p.x, p.y, 7)) break;
        this.walk = { ...p, faceX: vector[0], faceY: vector[1], step: (this.walk.step || 0) + 0.13 };
      }
      return true;
    }
    if (!this.enabled || !this.ids.size) return false;
    const list = this.selection().filter((t) => !t.readOnly);
    this.command(
      list.map((t) => {
        const v = placementValue(t);
        return { id: t.id, before: v, after: { ...v, x: t.x + dx, y: t.y + dy } };
      }),
      'nudge selection',
    );
    return true;
  }
  drawCollision(ctx, project, point) {
    const r = this.e.getContext().renderer,
      focus = this.e.cursor || { x: innerWidth / 2, y: innerHeight / 2 };
    const origin = r.screenToWorld(focus.x - 110, focus.y - 90),
      end = r.screenToWorld(focus.x + 110, focus.y + 90);
    const cell = Math.max(3, Math.ceil(Math.abs(end.x - origin.x) / 36));
    const left = Math.floor(origin.x / cell) * cell,
      top = Math.floor(origin.y / cell) * cell;
    const cols = Math.max(1, Math.min(40, Math.ceil((end.x - left) / cell))),
      rows = Math.max(1, Math.min(40, Math.ceil((end.y - top) / cell)));
    const revision = [
      this.e.scene,
      cell,
      this.game.boundlessSceneryRevision,
      this.game.house?.destructionRevision,
      Math.floor(this.game.time),
    ].join('/');
    if (this.contactMap?.revision !== revision) this.contactMap = { revision, values: new Map() };
    const values = this.contactMap.values,
      deadline = performance.now() + 2;
    const size = project({ x: point.x + cell, y: point.y + cell }),
      base = project(point);
    ctx.fillStyle = '#ed80605c';
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const x = left + i * cell,
          y = top + j * cell,
          key = x + ',' + y;
        if (!values.has(key)) {
          if (performance.now() >= deadline) continue;
          if (values.size > 8192) values.clear();
          values.set(key, this.game.blocked(x + cell / 2, y + cell / 2, 7));
        }
        if (values.get(key)) {
          const at = project({ x, y });
          ctx.fillRect(at.x, at.y, size.x - base.x, size.y - base.y);
        }
      }
  }
  draw(ctx, project, point) {
    const e = this.e,
      g = e.gesture;
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineWidth = 1.5;
    const rect = (b, color) => {
      const a = project(b),
        z = project({ x: b.x + b.w, y: b.y + b.h });
      ctx.strokeStyle = color;
      ctx.strokeRect(a.x, a.y, z.x - a.x, z.y - a.y);
    };
    if (this.enabled) {
      if (this.view.collision) this.drawCollision(ctx, project, point);
      if (this.view.clearance) for (const d of this.home?.doors || []) rect(this.doorArea(d), '#f3a56e');
      for (const t of this.selection()) {
        rect(t.bounds, '#ffe09b');
        if ((this.view.collision || this.view.debug) && t.footprint && !t.groundLayer)
          rect(t.footprint, '#63c8fb');
        if (this.view.debug) {
          const a = project(t);
          ctx.fillStyle = '#fa94d0';
          ctx.fillRect(a.x - 3, a.y - 3, 6, 6);
        }
        if (t.id === e.selected?.id && !t.readOnly) {
          const handles = this.handles(t, project),
            origin = handles[2];
          for (const [kind, x, y] of handles) {
            ctx.fillStyle = ctx.strokeStyle = kind === 'x' ? '#ff977f' : kind === 'y' ? '#89ebb1' : '#ffe4a5';
            if (kind === 'x' || kind === 'y') {
              ctx.beginPath();
              ctx.moveTo(origin[1], origin[2]);
              ctx.lineTo(x, y);
              ctx.stroke();
              ctx.beginPath();
              ctx.moveTo(x, y);
              if (kind === 'x') {
                ctx.lineTo(x - 8, y - 5);
                ctx.lineTo(x - 8, y + 5);
              } else {
                ctx.lineTo(x - 5, y + 8);
                ctx.lineTo(x + 5, y + 8);
              }
              ctx.fill();
            } else if (kind === 'turn') {
              ctx.beginPath();
              ctx.arc(x, y, 5, 0, Math.PI * 2);
              ctx.stroke();
            } else ctx.fillRect(x - 3, y - 3, 7, 7);
          }
        }
      }
      const stamp = [
        e.category,
        point.x,
        point.y,
        this.game.boundlessSceneryRevision || 0,
        this.lockRugs,
        this.locked.size,
      ].join('/');
      if (!g && stamp !== this.hoverStamp) {
        this.hoverStamp = stamp;
        this.hover = e.targets(point).find((t) => !this.isLocked(t));
      }
      const hover = !g && this.hover;
      if (hover && e.cursor && this.e.canvas.matches(':hover'))
        tag(ctx, e.cursor.x + 14, e.cursor.y + 24, hover.label);
      if (this.turnPreview) {
        const t = getPlacement(this.game, this.turnPreview);
        if (t?.kind) {
          const next = this.turned(t);
          rect(next, '#9de9ff');
          const a = project(next);
          tag(ctx, a.x, a.y, ['South', 'West', 'North', 'East'][next.artTurn]);
        }
      }
    }
    if (g?.marquee && g.end)
      rect({ x: g.point.x, y: g.point.y, w: g.end.x - g.point.x, h: g.end.y - g.point.y }, '#a5d9ff');
    if (g?.delta) tag(ctx, e.cursor.x + 14, e.cursor.y + 25, 'Δ ' + g.delta.x + ', ' + g.delta.y);
    if (this.guide)
      for (const axis of Object.keys(this.guide)) {
        const p = project({ ...point, [axis]: this.guide[axis] });
        ctx.strokeStyle = '#b6f0cb';
        ctx.beginPath();
        ctx.moveTo(axis === 'x' ? p.x : 0, axis === 'y' ? p.y : 0);
        ctx.lineTo(axis === 'x' ? p.x : innerWidth, axis === 'y' ? p.y : innerHeight);
        ctx.stroke();
      }
    if (this.pending) {
      const p = project(point),
        q = project({ x: point.x + 1, y: point.y + 1 });
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(q.x - p.x, q.y - p.y);
      ctx.globalAlpha = 0.65;
      for (const asset of this.pending) drawRefinedFurniture(ctx, asset);
      ctx.restore();
    }
    if (this.walk && this.walk !== 'pick') {
      const p = project(this.walk);
      const r = e.getContext().renderer,
        q = project({ x: this.walk.x + 1, y: this.walk.y + 1 });
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(q.x - p.x, q.y - p.y);
      const actor = {
        ...this.game.players[0],
        ...this.walk,
        x: 0,
        y: 0,
        moving: true,
        walking: true,
        room: null,
      };
      r.animator.draw(ctx, actor, this.game.time, 43);
      ctx.restore();
      tag(ctx, p.x + 10, p.y, 'Walk test');
    }
    if (
      e.category === 'characters' &&
      this.view.paths &&
      this.routeId &&
      routeTargets(this.game).some((a) => a.id === this.routeId)
    ) {
      const nodes = unitRoute(this.game, this.routeId).nodes,
        points = nodes.map((n) => project(routeWorld(this.game, n)));
      ctx.strokeStyle = '#8cf3db';
      ctx.lineWidth = 2;
      const loop = !!nodes[0]?.level;
      const samples = sampledUnitRoute(nodes, loop);
      ctx.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const n = samples[i],
          p = project(routeWorld(this.game, n));
        if (i === 0 || samples[i - 1].level !== n.level) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      if (loop && samples.length && samples.at(-1).level === nodes[0].level)
        ctx.lineTo(points[0].x, points[0].y);
      ctx.stroke();
      points.forEach((p, i) => {
        ctx.fillStyle = i === this.nodeIndex ? '#ffcf79' : '#acf4e3';
        ctx.fillRect(p.x - 4, p.y - 4, 9, 9);
      });
    }
    ctx.restore();
  }
}
