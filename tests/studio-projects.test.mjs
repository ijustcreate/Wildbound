import test from 'node:test';
import assert from 'node:assert/strict';
import {newProject,validateProject,lamps,blocked,problems,changes,submit,playState,phase,interact} from '../src/studio-project.mjs';

test('one template, local override, solid placement and independent import',()=>{
  const p=newProject(),[a,b]=lamps(p.scene);
  a.color='rose';p.scene.color='jade';
  assert.equal(b.color||p.scene.color,'jade');
  assert.equal(a.color,'rose');
  assert.ok(blocked(p.scene,a));
  assert.ok(!blocked(p.scene,{x:320,y:306}));
  const copy=validateProject(JSON.parse(JSON.stringify(p)));
  copy.scene.objects[1].x++;
  assert.notEqual(a.x,copy.scene.objects[1].x);
  assert.equal(a.id,copy.scene.objects[1].id);
});

test('quest restores distinct progress, accepts any order and grants once after failed delivery',()=>{
  const s=newProject().scene,[keeper,a,b,c]=s.objects;
  let run=playState(s);
  interact(s,run,b);assert.deepEqual(run.lit,[]);
  interact(s,run,keeper);interact(s,run,c);interact(s,run,c);
  assert.match(interact(s,run,keeper),/2/);
  c.x+=5;run=playState(s,JSON.parse(JSON.stringify(run)));
  assert.deepEqual(run.lit,[c.id]);
  interact(s,run,b);interact(s,run,a);
  assert.equal(phase(s,run),'Return to keeper');
  s.quest.quantity=3;
  interact(s,run,keeper,0);assert.equal(run.tokens,0);
  interact(s,run,keeper);interact(s,run,keeper);
  assert.equal(run.tokens,3);assert.equal(phase(s,run),'Complete');
  assert.equal(playState(s).tokens,0);
});

test('draft validation allows unfinished work while submission checks ownership and placement',()=>{
  const p=newProject(false);validateProject(p);
  assert.throws(()=>submit(p),/keeper/);
  const full=newProject();assert.throws(()=>submit(full),/author/);
  full.scene.objects[1].x=full.scene.objects[2].x;
  full.scene.objects[1].y=full.scene.objects[2].y;
  assert.match(problems(full.scene).join(),/Separate/);
});

test('revision comparison tracks only a move and one line and keeps the previous snapshot',()=>{
  const p=newProject();Object.assign(p.scene,{author:'A',reviewer:'B'});
  const first=submit(p),next=structuredClone(first);
  next.status='Draft';next.base=structuredClone(first.scene);
  next.scene.objects[2].x+=20;next.scene.quest.closing='Welcome.';
  const second=submit(next);
  assert.equal(second.parent,first.snapshot);
  assert.equal(second.revision,2);assert.equal(changes(second).length,2);
  assert.equal(first.scene.objects[2].x,320);
  assert.ok(!('progress' in second));
});

test('reject foreign, executable, invalid and duplicate project records',()=>{
  for(const mutate of [p=>p.format='other',p=>p.script='test',p=>p.scene.color='constructor',
    p=>p.scene.objects[1].id=p.scene.objects[2].id,p=>p.scene.quest.quantity=0,
    p=>p.scene.objects[0].x=Infinity,p=>p.scene.objects[0].kind='unknown']){
    const p=newProject();mutate(p);assert.throws(()=>validateProject(p));
  }
});

test('arrival trigger, ordered group and automatic reward respect the same once-only gate',()=>{
  const s=newProject().scene,[keeper,a,b,c]=s.objects;
  Object.assign(s.quest,{start:'arrival',order:'sequence',delivery:'last'});
  const run=playState(s);
  assert.match(interact(s,run,c),/Crossing/);
  assert.deepEqual(run.lit,[]);
  for(const o of [a,b,c])interact(s,run,o);
  assert.equal(run.tokens,1);
  interact(s,run,keeper);assert.equal(run.tokens,1);
});
