import {ITEMS} from '/src/items.mjs';
import {outfits,pieces,outfitNames} from '/src/atelier-sets.mjs';
import {detailedItemCanvas} from '/src/item-art.mjs';
import {DEFAULT_APPEARANCE} from '/src/appearance.mjs';
import {loadHumanoidArt} from '/src/humanoid-hd.mjs';
import {drawPlayer,directionVector,playerModelFor,playerMotion,replacePlayerMotion,upgradePlayerToNative} from '/src/player-motion.mjs';

const $ = id => document.getElementById(id);
const key = 'wildbound.itemReviews.v1';
let reviews = {}, stored = true;
try { reviews = JSON.parse(localStorage.getItem(key) || '{}'); }
catch { stored = false; }

const labels = {head:'Headwear',chest:'Chest',shoulders:'Shoulders',neck:'Neck',cape:'Capes',
  back:'Back',hand1:'Main hand',hand2:'Off hand',gloves:'Gloves',pants:'Legs',feet:'Footwear',
  mount:'Mounts',relic:'Relics',inventory:'Inventory'};
const group = item => item.slot || (item.mount?'mount':item.relic?'relic':'inventory');
const order = Object.keys(labels);
const ids = Object.keys(ITEMS).sort((a,b) =>
  Number(b==='arthur_crown')-Number(a==='arthur_crown') ||
  order.indexOf(group(ITEMS[a]))-order.indexOf(group(ITEMS[b])) ||
  ITEMS[a].name.localeCompare(ITEMS[b].name));
for(const type of order){
  const n = ids.filter(id=>group(ITEMS[id])===type).length;
  if(n) $('type').add(new Option(labels[type]+' ('+n+')',type));
}
let current=ids.includes(location.hash.slice(1))?location.hash.slice(1):ids[0];
let visible=ids, direction=0, iconsOnly=false, rig;
let fullSet=new URLSearchParams(location.search).has('sets');
$('type').add(new Option('Three new sets (15)','sets'),1);
if(fullSet){
  $('type').value='sets';
  if(!pieces[current])current=outfits[0].head;
}
const reviewed = id => !!(reviews[id]?.rating || reviews[id]?.feedback.trim());
const cards = new Map();
const thumb = id => {
  const icon=detailedItemCanvas(id);
  const canvas=icon.cloneNode();
  canvas.getContext('2d').drawImage(icon,0,0);
  return canvas;
};
function card(id){
  if(cards.has(id)) return cards.get(id);
  const button=document.createElement('button');
  button.className='card';
  button.dataset.id=id;
  const name=document.createElement('span');
  name.textContent=ITEMS[id].name;
  button.append(name,document.createElement('em'));
  button.onclick=()=>select(id,true);
  cards.set(id,button);
  button.prepend(thumb(id));
  return button;
}
function mark(id){
  const button=cards.get(id);
  if(!button) return;
  button.setAttribute('aria-pressed',id===current);
  const badge=button.querySelector('em');
  badge.hidden=!reviewed(id);
  badge.textContent=reviews[id]?.rating ? reviews[id].rating+' ★' : '✓';
}
function progress(){
  const n=ids.filter(reviewed).length;
  $('count').textContent=n+' / '+ids.length+' reviewed';
  document.querySelector('progress').max=ids.length;
  document.querySelector('progress').value=n;
  $('export').disabled=!n;
  $('advance').disabled=!visible.some(id=>!reviewed(id)&&id!==current);
  $('prev').disabled=$('next').disabled=!visible.length || (visible.length===1 && visible[0]===current);
  $('saved').textContent=stored?(reviewed(current)?'✓ Saved on this device':'Saves on this device'):'Storage unavailable. Export to keep reviews.';
}
function filter(reset=false){
  const query=$('search').value.trim().toLowerCase(), type=$('type').value;
  const status=$('status').value;
  visible=ids.filter(id=>{
    const item=ITEMS[id];
    return (!type || (type==='sets'?pieces[id]:group(item)===type)) &&
      (item.name+' '+id+' '+(outfitNames[pieces[id]?.index]||'')).toLowerCase().includes(query) &&
      (!status || {done:reviewed(id),todo:!reviewed(id),notes:reviews[id]?.feedback.trim(),
        low:reviews[id]?.rating>0 && reviews[id].rating<=2}[status]);
  });
  $('total').textContent=visible.length+' items';
  $('list').replaceChildren(...visible.map(card));
  visible.forEach(mark);
  if(!visible.length){
    const resetBtn=document.createElement('button');
    resetBtn.style.gridColumn='1 / -1';
    resetBtn.textContent='No matches · Clear filters';
    resetBtn.onclick=()=>{ $('search').value=$('type').value=$('status').value='';filter(true); };
    $('list').append(resetBtn);
  }
  if(reset){
    $('list').scrollTop=0;
    if(visible.length&&!visible.includes(current))select(visible[0]);
  }
  progress();
}
function draw(){
  const item=ITEMS[current], inventory=!item.slot&&!item.mount, icon=inventory||iconsOnly;
  $('turn').hidden=icon;
  $('notice').hidden=!inventory;
  $('modes').hidden=inventory;
  const set=pieces[current]&&outfits[pieces[current].index];
  $('set').hidden=!set;
  $('set').setAttribute('aria-pressed',!!set&&fullSet&&!icon);
  $('model').setAttribute('aria-pressed',!icon&&!(set&&fullSet));
  $('icon').setAttribute('aria-pressed',icon);
  $('angle').textContent=['Front','Front left','Left','Back left','Back','Back right','Right','Front right'][direction];
  const c=$('hero').getContext('2d');
  c.clearRect(0,0,384,320);
  c.imageSmoothingEnabled=false;
  if(icon){
    c.drawImage(detailedItemCanvas(current),96,64,192,192);
    return;
  }
  const [faceX,faceY]=directionVector(direction);
  const actor={faceX,faceY,hp:100,appearance:DEFAULT_APPEARANCE,
    inventory:[],equipment:set&&fullSet?{...set}:item.slot?{[item.slot]:current}:{},
    ...(item.mount?{broomMount:{time:.2,item:{type:current}}}:{}),animationAction:'idle',playerFrame:0};
  c.save();
  c.translate(192,256);
  c.fillStyle='#10201877';
  c.beginPath();c.ellipse(0,0,55,10,0,0,Math.PI*2);c.fill();
  const zoom=item.mount?3:5;
  c.scale(zoom,zoom);
  drawPlayer(c,actor,.2,rig);
  c.restore();
}
function stars(n=reviews[current]?.rating||0){
  [...$('stars').children].forEach((star,i)=>{
    star.classList.toggle('on',i<n);
    star.setAttribute('aria-pressed',reviews[current]?.rating===i+1);
  });
  $('clear').hidden=!reviews[current]?.rating;
}
function select(id,scroll=false){
  const previous=current;
  current=id;
  history.replaceState(null,'','#'+id);
  mark(previous);mark(current);
  $('name').textContent=ITEMS[id].name;
  $('meta').textContent=labels[group(ITEMS[id])]+'  ·  '+ITEMS[id].rarity;
  $('thumb').replaceChildren(thumb(id));
  $('note').value=reviews[id]?.feedback||'';
  stars();progress();draw();
  if(scroll){
    cards.get(id)?.scrollIntoView({block:'nearest'});
    if(matchMedia('(max-width:740px)').matches) $('detail').scrollIntoView();
  }
}
function save(rating=reviews[current]?.rating||0){
  reviews[current]={rating,feedback:$('note').value};
  if(!reviewed(current)) delete reviews[current];
  try { localStorage.setItem(key,JSON.stringify(reviews)); stored=true; }
  catch { stored=false; }
  stars();mark(current);
  if($('status').value) filter();
  else progress();
}
function move(step,unreviewed=false){
  const start=ids.indexOf(current);
  for(let i=1;i<=ids.length;i++){
    const id=ids[(start+i*step+ids.length)%ids.length];
    if(visible.includes(id)&&(!unreviewed||!reviewed(id))) return select(id,true);
  }
}
function turn(delta){
  if($('turn').hidden) return;
  direction=(direction+delta+8)%8;
  draw();
}
async function init(){
  const [player]=await Promise.all([fetch('/player.json').then(r=>r.json()),loadHumanoidArt()]);
  replacePlayerMotion(player);
  replacePlayerMotion(upgradePlayerToNative(playerMotion));
  rig=playerModelFor({device:0});
  for(let n=1;n<=5;n++){
    const star=document.createElement('button');
    star.textContent='★';
    star.setAttribute('aria-label',n+' out of 5');
    star.onclick=()=>save(n);
    star.onmouseenter=()=>stars(n);
    $('stars').append(star);
  }
  $('stars').onmouseleave=()=>stars();
  $('clear').onclick=()=>save(0);
  $('note').oninput=()=>save();
  $('search').oninput=$('type').onchange=$('status').onchange=()=>filter(true);
  $('prev').onclick=()=>move(-1);
  $('next').onclick=()=>move(1);
  $('advance').onclick=()=>move(1,true);
  $('left').onclick=()=>turn(1);
  $('right').onclick=()=>turn(-1);
  $('icon').onclick=()=>{iconsOnly=true;draw()};
  $('model').onclick=()=>{iconsOnly=false;fullSet=false;draw()};
  $('set').onclick=()=>{iconsOnly=false;fullSet=true;draw()};
  let start;
  $('stage').onpointerdown=e=>{
    if(e.target.closest('button')||$('turn').hidden) return;
    start=e.clientX;
    $('stage').setPointerCapture(e.pointerId);
  };
  $('stage').onpointermove=e=>{
    if(start==null || Math.abs(e.clientX-start)<32) return;
    turn(Math.sign(start-e.clientX));start=e.clientX;
  };
  $('stage').onpointerup=$('stage').onpointercancel=()=>{start=null};
  document.onkeydown=e=>{
    if(e.target.matches('input,textarea,select')||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='ArrowLeft')turn(1);
    if(e.key==='ArrowRight')turn(-1);
  };
  $('export').onclick=()=>{
    const data=ids.filter(reviewed).map(id=>({id,name:ITEMS[id].name,...reviews[id]}));
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    a.download='wildbound-reviews.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  };
  filter();select(current);
  if(visible.includes(current)) cards.get(current).scrollIntoView({block:'nearest'});
}
init().catch(error=>{ $('name').textContent='Preview failed to load. Refresh to retry.';console.error(error); });
