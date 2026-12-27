// Portable, data-only training projects. No game saves, scripts or external asset paths.
export const COLORS = {amber:'#ffce79', mist:'#83e4ff', jade:'#96f59d', rose:'#ff9c93'};
export const SPAWN = {x:320,y:306};
export const id = () => crypto.randomUUID();
export const lamps = scene => scene.objects.filter(o=>o.kind==='lantern' && o.trail);
export const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
export const inside = p => Number.isInteger(p.x) && Number.isInteger(p.y) &&
  p.x>=48 && p.x<=592 && p.y>=72 && p.y<=322;
export const blocked = (scene,p) => !inside(p) || scene.objects.some(o=>distance(o,p)<24);

export function newProject(example=true) {
  const objects = example ? [
    ['keeper','Rowan',232,254],['lantern','Crossing',116,146],
    ['lantern','North trail',320,102],['lantern','East bend',514,204]
  ].map(([kind,name,x,y])=>({id:id(),kind,name,x,y,trail:kind==='lantern',color:''})) : [];
  return {format:'wildbound-clearing-1',project:id(),revision:0,parent:'',snapshot:'',
    status:'Draft',notes:[],base:null,scene:{
      title:'Lanterns at Dusk',author:'',reviewer:'',color:'amber',objects,
      quest:{start:'keeper',order:'any',delivery:'keeper',
        opening:'Light the trail before the travelers arrive.',reminder:'Only {remaining} left to light.',
        closing:'The crossing is safe. Thank you!',reward:'Trail token',quantity:1}
    }};
}

const check = (ok,message='Invalid training project.')=>{if(!ok)throw Error(message);};
const str = (s,n=120)=>typeof s==='string' && s.length<=n;
const key = s=>str(s,64) && /^[a-zA-Z0-9-]+$/.test(s);
const shape = (v,keys)=>check(v && typeof v==='object' && !Array.isArray(v) &&
  Object.keys(v).sort().join('|')===keys.split(' ').sort().join('|'));

function validateScene(s) {
  shape(s,'title author reviewer color objects quest');
  check([s.title,s.author,s.reviewer].every(v=>str(v)) && Object.hasOwn(COLORS,s.color) && str(s.color));
  check(Array.isArray(s.objects) && s.objects.length<=24);
  const seen=new Set();
  for(const o of s.objects){
    shape(o,'id kind x y name color trail');
    check(key(o.id) && !seen.has(o.id) && inside(o) && str(o.name) &&
      ['keeper','lantern'].includes(o.kind) && typeof o.trail==='boolean' &&
      str(o.color) && (!o.color || Object.hasOwn(COLORS,o.color)) &&
      (o.kind==='lantern'||(!o.trail&&!o.color)),'Invalid or duplicate scene object.');
    seen.add(o.id);
  }
  const q=s.quest;
  shape(q,'opening reminder closing reward quantity start order delivery');
  check(['keeper','arrival'].includes(q.start)&&['any','sequence'].includes(q.order)&&
    ['keeper','last'].includes(q.delivery),'Unsupported quest trigger.');
  check([q.opening,q.reminder,q.closing,q.reward].every(v=>str(v,300)) &&
    Number.isInteger(q.quantity) && q.quantity>=1 && q.quantity<=99);
}

export function validateProject(p) {
  shape(p,'format project revision parent snapshot status notes base scene');
  check(p.format==='wildbound-clearing-1' && key(p.project),'Choose a Wildbound clearing v1 project.');
  check(Number.isSafeInteger(p.revision) && p.revision>=0 && p.revision<1000000 &&
    (!p.revision ? p.snapshot==='' : key(p.snapshot)) && (p.parent===''||key(p.parent)));
  check(['Draft','Submitted','Changes requested','Approved'].includes(p.status));
  validateScene(p.scene);
  if(p.base!==null)validateScene(p.base);
  check(Array.isArray(p.notes) && p.notes.length<=100);
  for(const note of p.notes){
    shape(note,'target text by revision');
    check((note.target===''||key(note.target)) && str(note.text,500) && str(note.by)
      && Number.isSafeInteger(note.revision) && note.revision>=0 && note.revision<=p.revision);
  }
  return p;
}

export function problems(s) {
  const list=[];
  if(!s.title.trim())list.push('Give the assignment a title.');
  if(s.objects.filter(o=>o.kind==='keeper').length!==1)list.push('Place one keeper.');
  if(!lamps(s).length)list.push('Add a lantern to the Trail group.');
  if(Object.values(s.quest).some(v=>typeof v==='string'&&!v.trim()))list.push('Complete all dialogue and reward fields.');
  for(const [i,o] of s.objects.entries()){
    if(!o.name.trim())list.push('Name object '+(i+1)+'.');
    if(distance(o,SPAWN)<32)list.push(o.name+' blocks the starting point.');
    const other=s.objects.slice(i+1).find(b=>distance(o,b)<48);
    if(other)list.push('Separate '+o.name+' and '+other.name+'.');
  }
  return list;
}

export function changes(p){
  const s=p.scene,b=p.base,rows=[];
  const compare=(label,a,old,keys)=>{
    const display=v=>v==null||v===''?'default':String(v);
    for(const k of keys)if(a[k]!==old[k])rows.push(label+' · '+k+' · '+display(old[k])+' → '+display(a[k]));
  };
  compare('Assignment',s,b||{},['title','author','reviewer','color']);
  compare('Quest',s.quest,b?.quest||{},Object.keys(s.quest));
  for(const o of s.objects){
    const prev=b?.objects.find(a=>a.id===o.id);
    if(!prev)rows.push('Added '+o.kind+' · '+o.name);
    else compare(o.name,o,prev,['name','x','y','color','trail']);
  }
  for(const o of b?.objects||[])if(!s.objects.some(a=>a.id===o.id))rows.push('Removed '+o.name);
  if(b && s.quest.order==='sequence' && lamps(s).map(o=>o.id).join()!==lamps(b).map(o=>o.id).join())
    rows.push('Trail order · '+lamps(s).map(o=>o.name).join(' → '));
  return rows;
}

export function submit(p){
  validateProject(p);
  const errors=problems(p.scene);
  check(!errors.length,errors.join(' '));
  check(p.scene.author.trim() && p.scene.reviewer.trim(),'Enter an author and reviewer.');
  return validateProject({...structuredClone(p),revision:p.revision+1,parent:p.snapshot,snapshot:id(),status:'Submitted'});
}

export function playState(s,old={}){
  const lit=lamps(s).filter(o=>old.lit?.includes(o.id)).map(o=>o.id);
  return {started:s.quest.start==='arrival'||!!old.started,lit,tokens:old.tokens||0};
}
export function phase(s,state){
  return state.tokens?'Complete':!state.started?'Meet the keeper':
    lamps(s).length===state.lit.length?'Return to keeper':'Light the trail';
}
export function interact(s,state,o,capacity=99){
  const q=s.quest,left=lamps(s).length-state.lit.length;
  const deliver=()=>{
    if(q.quantity>capacity)return 'Inventory full. Free space and return to the keeper.';
    state.tokens=q.quantity;
    return q.closing+'  +'+q.quantity+' '+q.reward;
  };
  if(o.kind==='keeper'){
    if(state.tokens)return q.closing;
    if(!state.started){state.started=true;return q.opening;}
    if(left)return q.reminder.replaceAll('{remaining}',String(left));
    return deliver();
  }
  if(!o.trail)return 'Outside the Trail group.';
  if(!state.started)return 'Talk to the keeper first.';
  if(state.lit.includes(o.id))return 'Already lit. '+left+' remaining.';
  if(state.tokens)return q.closing;
  const next=lamps(s).find(a=>!state.lit.includes(a.id));
  if(q.order==='sequence'&&next!==o)return 'Light '+next.name+' first.';
  state.lit.push(o.id);
  if(left===1&&q.delivery==='last')return deliver();
  return left===1?'All lit. Return to the keeper.':o.name+' lit. '+(left-1)+' remaining.';
}
