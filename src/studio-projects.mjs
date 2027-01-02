import {COLORS, SPAWN, id, newProject, validateProject, problems, changes, submit, lamps,
  playState, phase, interact, blocked} from './studio-project.mjs';
import {paintClearing, walk, nearest} from './studio-clearing.mjs';

const prefix='wildbound-clearing-v1:';
const node=(tag,text,cls)=>{
  const el=document.createElement(tag);
  if(text!==undefined)el.textContent=text;
  if(cls)el.className=cls;
  return el;
};
function button(parent,label,fn,disabled=false){
  const b=node('button',label);b.type='button';b.disabled=disabled;b.onclick=fn;parent.append(b);return b;
}
function select(parent,label,list,value,change){
  const el=node('select');el.setAttribute('aria-label',label);
  for(const [key,text] of list)el.add(new Option(text,key));
  el.value=value;el.onchange=()=>change(el.value);parent.append(el);return el;
}
const clone=structuredClone;
export class StudioProjects {
  mount(root){
    this.root=root;root.className='clearing';
    this.keys=new Set();
    root.onkeydown=e=>{
      if(!this.run)return;
      const k=e.key.toLowerCase();
      if(!['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','e','escape'].includes(k))return;
      e.stopPropagation();e.preventDefault();
      if(k==='escape')this.stop();
      else if(k==='e'){if(!e.repeat)this.use();}
      else this.keys.add(k);
    };
    root.onkeyup=e=>this.keys.delete(e.key.toLowerCase());
    root.onfocusout=()=>this.keys.clear();
    if(this.p)this.render();else this.home();
  }
  leave(){
    if(this.drag)this.p=this.drag.before;
    this.keys?.clear();this.run=null;this.drag=null;this.canvas=null;
  }
  home(){
    this.leave();this.p=null;
    const r=this.root;r.replaceChildren();
    const intro=node('div',undefined,'cp-home');
    intro.append(node('small','TEAM STUDIO   /   TRAINING CLEARING'),node('h2','Lanterns at Dusk'),
      node('p','Help a keeper light the way home. Place a keeper and three lanterns, write a greeting, then test the trail in any order. Return for a token and send your project for review.'));
    const bar=node('div',undefined,'cp-bar');
    button(bar,'Start assignment',()=>this.open(newProject(false)));
    button(bar,'Open example copy',()=>this.open(newProject()));
    const file=node('input');file.type='file';file.accept='.json';file.hidden=true;
    button(bar,'Import project copy',()=>file.click());
    const msg=node('p');
    file.onchange=async()=>{
      try{
        const f=file.files[0];if(!f)return;
        if(f.size>500000)throw Error('Choose a project under 500 KB.');
        const data=validateProject(JSON.parse(await f.text()));
        const local=entries.find(({p})=>p.project===data.project && data.snapshot &&
          (p.snapshot===data.snapshot||(data.parent&&p.snapshot===data.parent)));
        this.open(data,undefined,local?.progress);
      }catch(e){msg.textContent=e.message;file.value='';}
    };
    intro.append(bar,file,msg,node('h3','Local assignments'));
    const entries=[];
    for(let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);if(!k?.startsWith(prefix))continue;
      try{
        const data=JSON.parse(localStorage.getItem(k));validateProject(data.p);entries.push({...data,k});
      }catch{intro.append(node('p','An unreadable draft was left untouched.'));}
    }
    for(const {k,p,updated,progress} of entries.sort((a,b)=>b.updated-a.updated)){
      button(intro,[p.scene.title,p.scene.author||'Unassigned',p.status+' · r'+p.revision,new Date(updated).toLocaleString()].join('    /    '),()=>this.open(p,k,progress));
    }
    intro.append(node('p','Drafts and test progress stay on this device. Import always creates a separate copy. Export the project file to share it. No player saves are used.'));
    r.append(intro);
  }
  open(p,k=prefix+id(),progress){
    this.p=p;this.key=k;this.progress=progress;this.selected=p.scene.objects[0]?.id;
    this.history=[];this.future=[];this.panel='Object';this.time=0;
    this.saved=true;this.render();this.save();
  }
  save(){
    try{
      validateProject(this.p);
      localStorage.setItem(this.key,JSON.stringify({p:this.p,progress:this.progress,updated:Date.now()}));
      this.saved=true;this.say('Saved locally');
    }catch(e){this.saved=false;this.say('Unsaved · '+e.message+' · Export a backup before leaving.');}
  }
  say(text){this.status.textContent=text;}
  change(action,before=clone(this.p)){
    if(this.p.status!=='Draft')return;
    action();
    this.history.push(before);if(this.history.length>60)this.history.shift();
    this.future=[];this.save();this.render();
  }
  undo(from,to){
    if(!from.length)return;
    to.push(this.p);this.p=from.pop();this.save();this.render();
  }
  download(){
    const a=node('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(this.p,null,2)],{type:'application/json'}));
    a.download='wildbound-'+this.p.project.slice(0,8)+'-r'+this.p.revision+'-'+this.p.status.replaceAll(' ','-')+'.json';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  field(parent,label,obj,key,max=120,number){
    const row=node('label',label),input=node(max>120?'textarea':'input');
    if(number){input.type='number';[input.min,input.max]=number;}
    input.maxLength=max;input.value=obj[key];input.disabled=this.p.status!=='Draft';
    let recorded=false;
    input.onfocus=()=>{recorded=false;};
    const commit=()=>{
      const next=number?Math.max(number[0],Math.min(number[1],Math.round(Number(input.value)))):input.value;
      if(obj[key]===next||this.p.status!=='Draft')return;
      // Preserve the focused control and the next click. One undo per field edit.
      if(!recorded){
        this.history.push(clone(this.p));if(this.history.length>60)this.history.shift();
        recorded=true;
      }
      obj[key]=next;this.future=[];this.save();
      this.undoButton.disabled=false;this.redoButton.disabled=true;
      this.heading.textContent=this.p.scene.title+'  /  Draft '+this.p.revision;
      if(key==='name')this.objectButtons.get(obj.id).textContent=next||'Unnamed';
      this.refreshChecks();
    };
    input.oninput=commit;
    input.onchange=()=>{commit();input.value=obj[key];};
    row.append(input);parent.append(row);
  }
  add(kind){
    const s=this.p.scene;
    let pos;
    for(let y=120;y<=280&&!pos;y+=80)for(let x=120;x<=520;x+=100){
      if(s.objects.every(o=>Math.hypot(o.x-x,o.y-y)>=54)){pos={x,y};break;}
    }
    if(!pos)return this.say('Move an object to make space.');
    this.change(()=>{
      this.selected=id();this.panel='Object';
      s.objects.push({...pos,id:this.selected,kind,name:kind==='keeper'?'Keeper':'Lantern '+(1+lamps(s).length),color:'',trail:kind==='lantern'});
    });
  }
  render(){
    const r=this.root,p=this.p,s=p.scene,locked=p.status!=='Draft';
    r.replaceChildren();
    const bar=node('div',undefined,'cp-bar');
    this.status=node('small',this.saved===false?'Unsaved · export a backup':'Saved locally');this.status.setAttribute('role','status');
    button(bar,'Projects',()=>{if(this.saved||confirm('Leave unsaved changes?'))this.home();});
    this.heading=node('strong',s.title+'  /  '+p.status+' '+p.revision);
    bar.append(this.heading,this.status);
    if(!this.run){
      this.undoButton=button(bar,'Undo',()=>this.undo(this.history,this.future),!this.history.length);
      this.redoButton=button(bar,'Redo',()=>this.undo(this.future,this.history),!this.future.length);
      button(bar,'Export copy',()=>this.download());
      button(bar,'Test from start',()=>this.start(false));
      button(bar,'Test here',()=>{this.placingStart=true;this.say('Click open ground to start here.');this.canvas.focus();});
      button(bar,'Resume test',()=>this.start(true),!this.progress);
    }else{
      button(bar,'Interact (E)',()=>this.use());
      button(bar,'Restart',()=>this.start(false));
      button(bar,'Return to edit',()=>this.stop());
    }
    const grid=node('div',undefined,'cp-grid'),left=node('div',undefined,'cp-left'),stage=node('div',undefined,'cp-stage'),side=node('div',undefined,'cp-side');
    this.canvas=node('canvas');this.canvas.width=640;this.canvas.height=360;this.canvas.tabIndex=0;
    this.canvas.setAttribute('aria-label','Training clearing');
    stage.append(this.canvas);
    r.append(bar,grid);
    if(this.run){
      grid.classList.add('cp-play');grid.append(stage,side);
      stage.append(node('p','Walk with WASD or arrows · E to interact · Esc to return'));
      this.trace=node('div');side.append(node('small','ISOLATED PLAYTEST'),this.trace);
      const full=node('input');full.type='checkbox';full.onchange=()=>{this.run.full=full.checked;};
      const label=node('label','Simulate full inventory ');label.append(full);side.append(label);
      this.updateTrace();this.canvas.focus();return;
    }
    grid.append(left,stage,side);
    left.append(node('small','LIBRARY'));
    button(left,'+ Keeper',()=>this.add('keeper'),locked||s.objects.some(o=>o.kind==='keeper'));
    button(left,'+ Lantern',()=>this.add('lantern'),locked||s.objects.length>=24);
    left.append(node('small','IN THIS SCENE'));
    this.objectButtons=new Map();
    for(const o of s.objects){
      const b=button(left,o.name||'Unnamed',()=>{this.selected=o.id;this.panel='Object';this.render();});
      this.objectButtons.set(o.id,b);
      b.setAttribute('aria-pressed',String(o.id===this.selected));
    }
    stage.append(node('p',locked?'Review copy · choose Review to leave feedback or start a revision.':'Drag to move · select an object to edit · Quest controls the Trail group.'));
    const checks=node('div');stage.append(checks);
    this.refreshChecks=()=>{
      const issues=problems(s);
      checks.replaceChildren(node('small',issues.length?'CHECKS  /  '+issues.length:'READY TO TEST  /  '+lamps(s).length+' TRAIL LANTERNS'));
      for(const issue of issues)checks.append(node('p',issue,'cp-warning'));
    };
    this.refreshChecks();
    const tabs=node('div',undefined,'cp-bar');
    for(const name of ['Object','Quest','Review']){
      const b=button(tabs,name,()=>{this.panel=name;this.render();});
      b.setAttribute('aria-pressed',String(this.panel===name));
    }
    side.append(tabs);
    const o=s.objects.find(a=>a.id===this.selected);
    if(this.panel==='Object')this.inspector(side,s,o,locked);
    if(this.panel==='Quest')this.quest(side,s);
    if(this.panel==='Review')this.review(side,p,o);
    this.pointer(s,locked);
  }
  inspector(side,s,o,locked){
    if(!o){side.append(node('p','Add a keeper, then place three lanterns. The Trail group connects them to the quest.'));return;}
    side.append(node('h3',o.kind==='keeper'?'Quest giver':'Trail lantern'));
    this.field(side,'Name',o,'name');
    this.field(side,'X',o,'x',10,[48,592]);this.field(side,'Y',o,'y',10,[72,322]);
    if(o.kind==='lantern'){
      const options=Object.keys(COLORS).map(k=>[k,k]);
      side.append(node('small','THIS COPY'));
      select(side,'Instance color',[['','Inherit '+s.color],...options],o.color,v=>this.change(()=>o.color=v)).disabled=locked;
      const row=node('label','Count toward Trail ');
      const box=node('input');box.type='checkbox';box.checked=o.trail;box.disabled=locked;
      box.onchange=()=>this.change(()=>o.trail=box.checked);row.append(box);side.append(row);
      const count=s.objects.filter(a=>a.kind==='lantern'&&!a.color).length;
      side.append(node('small','SHARED COLOR  /  '+count+' INHERITING'));
      select(side,'Template color',options,s.color,v=>this.change(()=>s.color=v)).disabled=locked;
    }
    button(side,'Remove from scene',()=>this.change(()=>{s.objects=s.objects.filter(a=>a!==o);this.selected=null;}),locked);
  }
  quest(side,s){
    side.append(node('h3','Quest triggers'),node('p','Each lantern counts once. Change Trail membership in Object.'));
    for(const [field,label,options] of [
      ['start','Start quest',[['keeper','Speak to keeper'],['arrival','Enter clearing']]],
      ['order','Light Trail group',[['any','In any order'],['sequence','In listed order']]],
      ['delivery','Give reward once',[['keeper','Return to keeper'],['last','Light final lantern']]]
    ]){
      side.append(node('small',label));
      select(side,label,options,s.quest[field],v=>this.change(()=>s.quest[field]=v)).disabled=this.p.status!=='Draft';
    }
    if(s.quest.order==='sequence'){
      const trail=lamps(s);
      for(const [i,o] of trail.entries()){
        button(side,(i+1)+' · '+o.name+(i?' ↑':''),()=>this.change(()=>{
          const a=s.objects.indexOf(o),b=s.objects.indexOf(trail[i-1]);
          [s.objects[a],s.objects[b]]=[s.objects[b],s.objects[a]];
        }),!i||this.p.status!=='Draft');
      }
    }
    this.field(side,'Quest title',s,'title');
    for(const [key,label] of [['opening','Invitation'],['reminder','Reminder · use {remaining}'],['closing','Completion'],['reward','Test reward name']])
      this.field(side,label,s.quest,key,300);
    this.field(side,'Quantity',s.quest,'quantity',10,[1,99]);
  }
  review(side,p,o){
    this.field(side,'Author',p.scene,'author');this.field(side,'Reviewer',p.scene,'reviewer');
    const note=node('textarea');note.placeholder='Playtest or review note';note.maxLength=500;
    side.append(node('small','PIN FEEDBACK'),note);
    const target=select(side,'Pin to',[['','Whole assignment'],...p.scene.objects.map(a=>[a.id,a.name])],o?.id||'',()=>{});
    const addNote=()=>{
      if(!note.value.trim())return false;
      if(p.notes.length>=100){this.say('Note limit reached.');return false;}
      p.notes.push({revision:p.revision,target:target.value,text:note.value.trim(),by:p.status==='Draft'?p.scene.author:p.scene.reviewer});
      return true;
    };
    const finish=()=>{this.history=[];this.future=[];this.save();this.render();};
    button(side,'Save note',()=>{if(addNote())finish();else if(!note.value.trim())this.say('Enter a note first.');});
    if(p.status==='Draft'){
      button(side,'Submit & export',()=>{
        try{
          const next=submit(p);
          if(note.value.trim()){if(!addNote())return;next.notes=clone(p.notes);}
          this.open(next,undefined,this.progress);this.panel='Review';this.render();this.download();
        }catch(e){this.say(e.message);}
      });
    }else{
      if(p.status==='Submitted'){
        for(const status of ['Changes requested','Approved'])button(side,status+' · export',()=>{
          if((note.value.trim()||status==='Changes requested')&&!addNote())return this.say('Add a review note first.');
          p.status=status;finish();this.download();
        });
      }
      button(side,'Start revision',()=>{
        const next=clone(p);next.base=clone(p.scene);next.status='Draft';
        this.open(next,undefined,this.progress);
      });
    }
    side.append(node('h3','Review notes'));
    for(const n of p.notes){
      const item=p.scene.objects.find(a=>a.id===n.target);
      const label='r'+n.revision+' · '+n.by+' · '+(item?.name||(n.target?'Removed':'Assignment'));
      button(side,label,()=>{this.selected=n.target;this.render();},!item);
      side.append(node('p',n.text));
    }
    side.append(node('h3','Changes from base'));
    for(const line of changes(p))side.append(node('p',line));
  }
  pointer(s,locked){
    const c=this.canvas;
    this.placingStart=false;
    const point=e=>{
      const r=c.getBoundingClientRect();
      return {x:Math.round((e.clientX-r.left)*640/r.width),y:Math.round((e.clientY-r.top)*360/r.height)};
    };
    c.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary||this.drag)return;
      const pos=point(e);
      if(this.placingStart){
        if(blocked(s,pos))return this.say('Choose open ground inside the dotted boundary.');
        this.placingStart=false;this.start(false,pos);return;
      }
      const o=[...s.objects].sort((a,b)=>b.y-a.y).find(a=>Math.abs(pos.x-a.x)<=22&&pos.y<=a.y+12&&pos.y>=a.y-58);
      if(!o)return;
      c.setPointerCapture(e.pointerId);
      this.selected=o.id;this.panel='Object';
      this.drag={o,pos,x:o.x,y:o.y,before:clone(this.p),pointer:e.pointerId};
    };
    c.onpointermove=e=>{
      const d=this.drag;if(!d||locked||d.pointer!==e.pointerId)return;
      const pos=point(e);
      d.o.x=Math.max(48,Math.min(592,d.x+pos.x-d.pos.x));
      d.o.y=Math.max(72,Math.min(322,d.y+pos.y-d.pos.y));
    };
    c.onpointercancel=()=>{if(this.drag){this.p=this.drag.before;this.drag=null;this.render();}};
    c.onpointerup=e=>{
      if(this.drag?.pointer!==e.pointerId)return;
      const d=this.drag;this.drag=null;
      if(d&&(d.o.x!==d.x||d.o.y!==d.y))this.change(()=>{},d.before);
      else this.render();
    };
  }
  start(resume,spawn=SPAWN){
    const s=this.p.scene,issues=problems(s);
    if(issues.length)return this.say(issues[0]);
    const state=playState(s,resume?this.progress:undefined);
    this.keys.clear();
    this.run={state,hero:{...spawn,kind:'player',faceX:0,faceY:1},
      message:!resume&&s.quest.start==='arrival'?s.quest.opening:'Approach an object and press E.'};
    this.progress=state;this.save();this.render();
  }
  updateTrace(){
    const s=this.p.scene,{state,message}=this.run;
    this.trace.replaceChildren(node('h3',phase(s,state)),node('p',message),
      node('small','TRAIL  /  '+state.lit.length+' OF '+lamps(s).length));
    for(const o of lamps(s))this.trace.append(node('p',(state.lit.includes(o.id)?'✓ ':'○ ')+o.name));
    this.trace.append(node('strong',s.quest.reward+' × '+state.tokens));
  }
  use(){
    const s=this.p.scene,r=this.run,o=nearest(s,r.hero);
    r.message=o?interact(s,r.state,o,r.full?0:99):'Move closer to the keeper or a lantern.';
    this.save();this.updateTrace();
  }
  stop(){this.run=null;this.keys.clear();this.render();}
  tick(dt){
    if(!this.canvas?.isConnected)return;
    this.time+=dt;
    if(this.run)walk(this.p.scene,this.run.hero,this.keys,dt);
    paintClearing(this.canvas,this.p.scene,this.selected,this.run,this.time);
  }
}
