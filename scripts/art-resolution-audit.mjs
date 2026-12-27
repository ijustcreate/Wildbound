import {isNeffBeanie} from '../src/neff-beanie-items.mjs';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {ITEMS,itemKind} from '../src/items.mjs';
import {pieces} from '../src/atelier-sets.mjs';
import {hasHandGearIcon} from '../src/hand-gear-icon-art.mjs';
import {shieldIds} from '../src/shield-art.mjs';
import {swordIds} from '../src/sword-art.mjs';
import {REALM_SPRITES} from '../src/realm-art.mjs';
import {FAUNA_SPRITES} from '../src/realm-life.mjs';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const out=process.env.WILDBOUND_ART_AUDIT_DIR||'art-audit';
fs.mkdirSync(out,{recursive:true});
const rows=[];
add('Native','Character','Field mouse / hearth tutor','wizard-mouse','Native 36-joint articulated rodent','Nine model-reference motion clips with a tutorial talk loop, separately resolved round ears, muzzle, tapered segmented tail, and tiny wizard hat.','src/wizard-mouse-motion.mjs');
add('Native','Creature','Squirrel / Hearth Mouse rig','squirrel-mouse','Native 36-joint articulated rodent','Hearth Mouse NPC 6271 motion and pose routing, short muzzle, russet coat, raised articulated brush tail, eight facings.','src/squirrel-mouse-motion.mjs');
add('Native','Character','SCRAP-9 directional head','scrap-head','12 x 18 native pixels','Eight directional CRT faces, muted rear vents, metal bevel, powered and unpowered variants.','src/scrap-head-art.mjs');
add('Native','Character','Hemming pixie tailor','hemming-pixie','Native room-scale pixel clusters','Flying seamstress, depth-sorted dressed miniatures, glitter and animated thread.','src/outfit-keeper-art.mjs');
add('Native','Effect','DeLorean time barrier flux and tyre heat','delorean-time-barrier','Native coach depth raster / 1-5 px sparks','The original cyan conduit paths carry depth-tested pulse segments; heading-aware forward sparks and subtly heated wheel rims fade with actual speed.','src/car-time-art.mjs');
add('Native','Creature','Forest fox and Vixen boss','forest-fox','Quarter-unit grid / 33-joint rig','Rounded articulated contours, direction-aware eyes and curved cream tail boundary; exact NPC 36512 motion, eight facings, 46 editable clips. Visual acceptance pending.','src/forest-fox-pixels.mjs');
add('Native','Equipped','Vixen’s Cowl','vixen-cowl','Native hood / 48 px icons','Fox-head hood with an open face and attached short fur cape; only the head item grants stats.','src/vixen-cowl-art.mjs');
add('Native','Creature','Dreadmane lion','dreadmane-lion','1 px grid / 37-joint rig','Articulated muscle masses, layered mane locks, neck ruff, posed brows, split muzzle, shaped paws and claws. Eight facings and 49 clips; visual acceptance pending.','src/dreadmane-lion-pixels.mjs');
add('Native','Character','Rainwright humanoid and eight-facing gear','rainwright','Native humanoid joints / 48 px inventory icons','Bronze mask, feather crown and shoulders, woven vestment, split wrap, brass bindings, sandals, teal cloak and rainwheel staff.','src/rainwright-gear-art.mjs');
add('Native','Character','Safari Hunter normal humanoid and field gear','safari-hunter-face','Player V1 rig / half-unit fitted gear / 48 px icons','Normal humanoid face and locomotion, fitted pith helmet, pocket vest, leather gear, folded red-lined cape and six editable rifle clips.','src/safari-hunter-motion.mjs');
add('Native','Effect','Broom stardust trails','broom-trails','1–7 px native clusters','Three broom palettes, bristle anchors, world-space fading stars and scene depth sorting.','src/broom-trail.mjs');
add('Native','Environment','Covered wagon open bench and cargo bed','covered-wagon','64 × 128 world footprint / 88 high','Native projected wood planks, open front third, rear opening and occupied canvas fade.','src/maple-frontier.mjs');
add('Native','Environment','Victory reward chest','victory-chest','50 px body / 48 × 22 world footprint','Native walnut and brass planes, hinged lined lid, visible treasure and shared board, homestead, TV and report painter.','src/victory-chest-art.mjs');
add('Native','Environment','Ember Vanguard animated regions and run-and-gun art','ember-vanguard','384 x 216 native cabinet / 32 px source actor cells','Eight palette-specific landscapes, native multidirectional actors, hand anchored fictional rune projector, distinct boss ward silhouettes and animated attract scene.','src/felix-arcade-ember-art.mjs');
add('Native','Environment','Ironwood Siege fantasy stage scenery','ironwood-siege-stage','384 x 216 native cabinet','Four original integer-pixel layered parallax landscapes, consistent horizon and combat belt.','src/felix-arcade-ironwood-art.mjs');
add('Native','Interface','Ironwood Siege original title cover','ironwood-siege-cover','384 x 216 indexed PNG','AI-generated original heroic composition, deliberately palette-reduced for native arcade presentation.','assets/felix-arcade/ironwood-siege-cover.png');
add('Native','Creature','Ironwood Siege enemy anticipation keys','ironwood-enemy-motion','Native enemy pixel silhouettes','Distinct crouch/rear/leap/recovery wolf keys and timer-driven enemy strike poses; no ground warning lines.','src/felix-arcade-ironwood-enemy-animation.mjs');
add('Native','Environment','Wildbound Rally animated scenery and track effects','rally-environment','Native track plus 384 x 216 cabinet view','Physical perimeter fence, rooted trees, rounded mud, road boost strips and short fading tyre marks.','src/felix-arcade-rally-environment.mjs');
add('Native','Interface','Rally full-resolution showroom turnarounds','rally-preview','160 x 160 frames / 64 native headings per car','Native car renderer baked directly at shared world scale, 832 verified unique frames; no normalized car footprints.','src/felix-arcade-rally-preview.mjs');
add('Native','Environment','Frog Crossing vehicle sprite set','frog-crossing-traffic','Native top-down cabinet sprites','Original miniature Wildbound vehicle designs including diesel trailer; distinct proportions and small exhaust.','src/felix-arcade-frog-car-art.mjs');
add('Native','Interface','Prize Claw layered prize and glass chute art','prize-claw-art','Native cabinet scene','Layered extruded prizes, physically recessed glass-lip chute, visible claim pocket.','src/felix-arcade-claw-art.mjs');
add('Native','Character','Ironwood Siege three heroes','ironwood-siege-hero','Native 384 x 216 cabinet / 40-52 px character silhouettes','Original integer raster side-view Barbarian, Archer and Wizard; mirrored gait, idle, light, special, evade and hurt poses, attached weapons and class spell cues.','src/felix-arcade-ironwood-heroes.mjs');
add('Native','Interface','Wild West and Jungle Temple pinball','felix-pinball-tables','384 x 216 cabinet / 154 x 204 1px physics field','Native material palettes, carved bumpers, stone and wood motorized paddles, inlaid playfield, independently animated title scenes; actual Planck collision geometry aligns to rails.','src/felix-arcade-pinball-art.mjs');
add('Native','Environment','Digital Floo CRT fireplace','digital-floo-crt','54 × 52 native room pixels','Beveled CRT casing, stepped glass, single-pixel blue flame clusters and contained scan rows at the existing hearth anchor.','src/felix-arcade-room-art.mjs');
add('Native','Effect','Digital Floo arrival scan','digital-floo-arrival','Native actor/world pixels','Traveler-only top-to-bottom equipment-preserving reveal and single blue raster flash; ordinary emerald Floo unchanged.','src/digital-floo-art.mjs');
add('Native','Environment','Felix’s Arcade and directional cabinets','felix-arcade-room','520 × 320 world room / 58 × 71 native art pixels','Original integer pixel room, seven livery variants with eight projected cabinet headings, independent hearth and native floor-anchor depth.','src/felix-arcade-room-art.mjs');
add('Review','Creature','Whale articulated study','whale-study','320 x 320 native rig surface','Unapproved style replacement: eleven editable joints, eight views, four clips and native part captures.','src/whale-study-rig.mjs');
add('Native','Environment','Whale belly and sailing boat','whale-stomach','960 × 600 layout','Native chamber and boat with animated water, fish, inflow and breathing.','src/whale-native-area.mjs');
add('Native','Environment','Wayfarer cabin furnishings','wayfarer-furnishings','Native scene grid','Four-direction slices projected onto the aft cabin cutaway.','src/wayfarer-furnishings.mjs');
add('Native','Inventory','Fishing catches and castaway boot','fishing-item-art','48 × 48','Native fish and single boot inventory painters.','src/fishing-item-art.mjs');
add('Native','Environment','Whale water and inflow','whale-water','320 × 200 texture / 960 × 600 layout','Pixel water texture, fish and left-side inflow follow the surge cycle.','src/whale-water-art.mjs');
add('Native','Environment','Whale chamber lining','whale-lining','960 × 600 layout','Cached native wet folds and animated highlights follow the chamber breathing motion.','src/whale-chamber-detail.mjs');
add('Review','Creature','Ocean whale','ocean-whale','1135 × 1386 source / 256 × 272 composite','Generated breach sprite, procedural circling shadow and live water spray.','src/ocean-whale-art.mjs');
add('Native','Interface','Endless king rim crowns','chess-king-beacons','19 × 19',
  'Integer-pixel crowns at tabletop scale; separate blue and red nodes with inward-set bearing arrows.',
  'src/wildbound-chess-beacons.mjs');
add('Native','Interface','Wizard Chess meadow','chess-raised-meadow','536 × 358',
  'The raised field and its darker perimeter share the same projected 20 × 14 Endless grass tiles, with flowers rooted in the rotating terrain.',
  'src/wildbound-chess-meadow.mjs');
add('Native','Character','Wizard Chess field armies','chess-field-armies','80 × 96',
  'The pose cache keeps native armor and weapon pixels. Humanoids on the field scale from the foot anchor. Portraits and spectators keep the original size.',
  'src/wildbound-chess-armies.mjs');
add('Native','Equipped','Chess bucklers and heraldry','chess-heraldry','13 × 15 bucklers, 17 px tower shields',
  'Native team crests, skulls, visors and segmented shoulder plates follow the Medieval, Undead and Monster rigs.',
  'src/wildbound-chess-heraldry.mjs');
add('Native','Character','Dusk Coven headgear and shield','chess-coven','17 px wide headgear',
  'Six single-pixel crests and hoods follow the head joint, with the shield centered on the hand.',
  'src/wildbound-chess-coven.mjs');
add('Native','Creature','Wild Court panther tiara','chess-panther-tiara','13 × 8',
  'Team-colored stone set in a narrow gold band with separate profile views anchored to the animated head.',
  'src/wildbound-chess-court.mjs');
add('Native','Character','Christmas chess court and elves','chess-christmas','80 × 96',
  'Winter clothing, gift packs, bell and peppermint crook follow the projected chess rig in eight directions.',
  'src/wildbound-chess-christmas.mjs');
add('Native','Character','Snowmen and nutcracker riflemen','chess-christmas-guards','80 × 96',
  'Native chess poses with jointed twig arms, a top hat and scarf, and a rifle aligned to the firing hand.',
  'src/wildbound-chess-holiday-guard.mjs');
add('Native','Creature','Chess reindeer','chess-reindeer','80 × 96',
  'Eight-facing reindeer with articulated gait, depth-sorted antlers and a moving rider seat.',
  'src/wildbound-chess-reindeer.mjs');
function add(status,group,name,id,grid,reason,source){
 rows.push({status,group,name,id,grid,reason,source});
}
const line=(file,text)=>file+':'+(fs.readFileSync(file,'utf8').split(/\r?\n/).findIndex(l=>l.includes(text))+1);
const small=line('src/item-art.mjs','canvas.width = canvas.height = 24');
for(const [id,item] of Object.entries(ITEMS)){
 if(id==='anaconda_fang'){add('Native','Inventory',item.name,id,'48 x 48','Native curved enamel fang and separate 24px ground pickup.','src/anaconda-fang-art.mjs');continue;}
 if(id==='babblefish'||id==='grey_alien_head'){add('Native','Inventory',item.name,id,'48 x 48','Original native fish icon and articulated alien head icon.','src/grey-alien-art.mjs');continue;}
 const custom=item.artPixels?.length===576;
 const sword=swordIds.includes(id),shield=shieldIds.includes(id);
 const native=!custom&&(isNeffBeanie(id)||id==='white_figure_skates'||pieces[id]||hasHandGearIcon(id)||sword);
 const src=isNeffBeanie(id)?'src/neff-beanie-art.mjs':id==='white_figure_skates'?'src/figure-skate-art.mjs':sword?'src/sword-art.mjs':shield?'src/shield-faces.mjs':pieces[id]?'src/atelier-sets.mjs':'src/hand-gear-icon-art.mjs';
 add(native?'Native':'Redraw','Inventory',item.name,id,native?'48 × 48':'24 × 24',native?
   (isNeffBeanie(id)?'Native 48px knit beanie icon and fitted eight-direction headwear.':id==='white_figure_skates'?'Native 48px figure skate pair and fitted eight-facing blade art.':sword||shield?'Native 48px face shared with equipped art.':pieces[id]?'Atelier 48px painter.':'48px hand-gear painter before detail filter.'):
   (custom?'Preserve authored pixels. Needs a separate 48px version.':'24px source enlarged for the inventory. Draw a dedicated 48px icon.'),native?src:small);
 if(item.slot&&!sword&&!shield)add('Review','Equipped',item.name,id,'Rig scale',
  'Check attachment, visible planes and silhouette against the icon. Slot '+item.slot+' · '+itemKind(id),'src/player-motion.mjs');
}
const seen=new Set();
function sprite(source,id,w,h,kind='Sprite'){
 const key=source+'/'+id;if(seen.has(key))return;seen.add(key);
 const size=w&&h?w+' × '+h:'Unknown';
 const compact=w&&h&&Math.max(w,h)<48;
 add(compact?'Small':'Review',kind,id.split('.').at(-1),id,size,compact?'Both dimensions are below 48px. Check intended display size before redrawing.':'Check display scale and per-frame detail. Sheet dimensions alone do not establish quality.',source);
}
function walk(data,key,file){
 if(!data||typeof data!=='object')return;
 if(data.pixels?.length){
  const side=Math.sqrt(data.pixels.length),square=Number.isInteger(side)?side:null;
  sprite(file,key,data.width||data.w||square,data.height||data.h||square,file.startsWith('authored')?'Rig pixels':'Sprite');
  return;
 }
 if(Array.isArray(data)&&data.length&&typeof data[0]!=='object')return;
 for(const [k,value] of Object.entries(data))if(value&&typeof value==='object')walk(value,key?key+'.'+k:k,file);
}
function files(dir){
 return fs.readdirSync(dir,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>(f.parentPath+'/'+f.name).replaceAll('\\','/'));
}
for(const file of [...files('assets'),...files('worlds'),'authored/rigs.json']){
 if(file.endsWith('.json')){
  const count=rows.length;
  walk(JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')),'',file);
  if(rows.length===count&&/art|atlas|pixel|sprite|rig|animation|parts|stack|layout|recipe|frame|palette|texture/i.test(file))
   add('Review','Art data',file.split('/').at(-1),file,'Data','Check the referenced frames, layers or recipe at destination scale.',file);
 }else if(/\.(png|jpe?g|gif|webp|ico|svg|bmp)$/i.test(file)){
  const b=fs.readFileSync(file),png=file.endsWith('.png'),gif=file.endsWith('.gif');
  sprite(file,file,png?b.readUInt32BE(16):gif?b.readUInt16LE(6):0,png?b.readUInt32BE(20):gif?b.readUInt16LE(8):0,'Image file');
 }
}
for(const [file,bank] of [['src/realm-art.mjs',REALM_SPRITES],['src/realm-life.mjs',FAUNA_SPRITES]]){
 for(const name of Object.keys(bank)){
  let s;try{s=bank[name]}catch{}
  sprite(file,name,s?.width,s?.height,'Realm sprite');
 }
}
for(const file of [...files('src'),'app.mjs'].filter(f=>/\.m?js$/.test(f))){
 const code=fs.readFileSync(file,'utf8');
 const re=/\b(?:function\s+|(?:const|let)\s+)((?:draw|paint|render|makeSprite|createSprite|pixelArt|buildSprite)[A-Z_$]\w*)\s*(?:\(|=\s*\(?[\w, ]*\)?\s*=>)/g;
 const matches=[...code.matchAll(re)];
 if(!matches.length&&!/\.(fillRect|drawImage|putImageData)\(|\bpixels\s*:/.test(code))continue;
 if(!matches.length)matches.push({1:file.split('/').at(-1),index:0});
 let prior=0,n=1;
 for(const m of matches){
  n+=code.slice(prior,m.index).split('\n').length-1;prior=m.index;
  add('Review','Renderer',m[1],file+'#'+m[1],'Variable','Rendering code candidate. Inspect in context for enlargement, missing views or mismatched art.',file+':'+n);
 }
}
const sorted=rows.sort((a,b)=>a.group.localeCompare(b.group)||a.name.localeCompare(b.name));
fs.writeFileSync(out+'/data.js','const art='+JSON.stringify(sorted)+';\n');
const quote=v=>'"'+String(v).replaceAll('"','""')+'"';
fs.writeFileSync(out+'/art-audit.csv','\ufeff'+[Object.keys(rows[0]),...sorted.map(Object.values)].map(row=>row.map(quote).join(',')).join('\r\n'));
console.log(Object.entries(Object.groupBy(rows,r=>r.group)).map(([g,v])=>[g,v.length]),Object.entries(Object.groupBy(rows,r=>r.status)).map(([g,v])=>[g,v.length]));
