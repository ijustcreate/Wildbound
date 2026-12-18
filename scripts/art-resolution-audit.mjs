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
const out='art-audit';
fs.mkdirSync(out,{recursive:true});
const rows=[];
add('Native','Interface','Endless king rim crowns','chess-king-beacons','19 × 19',
  'Integer-pixel crowns at tabletop scale; separate blue and red nodes with inward-set bearing arrows.',
  'src/wildbound-chess-beacons.mjs');
function add(status,group,name,id,grid,reason,source){
 rows.push({status,group,name,id,grid,reason,source});
}
const line=(file,text)=>file+':'+(fs.readFileSync(file,'utf8').split(/\r?\n/).findIndex(l=>l.includes(text))+1);
const small=line('src/item-art.mjs','canvas.width = canvas.height = 24');
for(const [id,item] of Object.entries(ITEMS)){
 const custom=item.artPixels?.length===576;
 const sword=swordIds.includes(id),shield=shieldIds.includes(id);
 const native=!custom&&(pieces[id]||hasHandGearIcon(id)||sword);
 const src=sword?'src/sword-art.mjs':shield?'src/shield-faces.mjs':pieces[id]?'src/atelier-sets.mjs':'src/hand-gear-icon-art.mjs';
 add(native?'Native':'Redraw','Inventory',item.name,id,native?'48 × 48':'24 × 24',native?
   (sword||shield?'Native 48px face shared with equipped art.':pieces[id]?'Atelier 48px painter.':'48px hand-gear painter before detail filter.'):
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
