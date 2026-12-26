import test from 'node:test';
import assert from 'node:assert/strict';
import {IRONWOOD_WOLF_KEYS,ironwoodEnemyPose,drawIronwoodEnemyAction} from '../src/felix-arcade-ironwood-enemy-animation.mjs';
const wolf={style:'pounce',wind:.37,reach:33};
const sample=(phase,timer,extra={})=>({type:'wolf',phase,timer,dir:1,hp:43,maxHp:43,...extra});
test('wolf native poses are valid deliberately distinct silhouettes in 32px cells',()=>{
 const keys=Object.values(IRONWOOD_WOLF_KEYS);
 for(const rows of keys){assert.ok(rows.length>=12);for(const [y,x,run] of rows){assert.ok(y>=0&&y<32&&x>=0&&x+run.length<=32);assert.match(run,/^[Osbhef.]+$/);}}
 assert.equal(new Set(keys.map(k=>JSON.stringify(k))).size,keys.length);
 const top=rows=>Math.min(...rows.map(([y])=>y));
 assert.ok(top(IRONWOOD_WOLF_KEYS.rear)<top(IRONWOOD_WOLF_KEYS.crouch)-6);
 assert.ok(top(IRONWOOD_WOLF_KEYS.leap)<top(IRONWOOD_WOLF_KEYS.crouch));
});
test('anticipation crouch/rear hold, contact leap and landing/recovery follow simulation timer',()=>{
 assert.equal(ironwoodEnemyPose(sample('approach',0),wolf),null);
 assert.equal(ironwoodEnemyPose(sample('windup',.37),wolf).key,'crouch');
 assert.equal(ironwoodEnemyPose(sample('windup',.18),wolf).key,'rear');
 assert.equal(ironwoodEnemyPose(sample('windup',.01),wolf).key,'rear');
 assert.equal(ironwoodEnemyPose(sample('strike',.23),wolf).key,'leap');
 assert.equal(ironwoodEnemyPose(sample('strike',.02),wolf).key,'land');
 assert.equal(ironwoodEnemyPose(sample('recover',.52),wolf).key,'land');
 assert.equal(ironwoodEnemyPose(sample('recover',.1),wolf).key,null);
});
test('all other enemy classes use phased keys and only local casting light',()=>{
 for(const [type,style,wind] of [['skeleton','melee',.38],['zombie','tank',.64],['slime','melee',.46],['bat','pounce',.28],['spider','pounce',.3],['ghost','melee',.54],['imp','ranged',.56],['werewolf','pounce',.45],['skeleton_wizard','ranged',.8],['tree_ent','tank',.86],['golem','boss',.95],['beholder','ranged',.75]]){
  const a={type,phase:'windup',timer:wind*.13,dir:1,hp:50,maxHp:50},d={style,wind};
  const p=ironwoodEnemyPose(a,d);assert.ok(p&&p.frame>=0&&p.frame<4);
  assert.ok(p.charge===0||style==='ranged');
  const hit=ironwoodEnemyPose({...a,phase:'strike',timer:style==='pounce'?.23:style==='boss'?.27:.14},d);
  assert.ok(hit&&hit.frame===2&&hit.charge===0);
 }
 const rage=ironwoodEnemyPose({type:'golem',phase:'windup',timer:.95*.66,dir:-1,hp:30,maxHp:100},{wind:.95,style:'boss'});
 assert.equal(rage.t,0);
});
test('wolf draws only native pixel clusters, mirrors left/right and balances canvas saves',()=>{
 const draw=dir=>{const pixels=[];let depth=0;const ctx={save(){depth++},restore(){depth--},fillRect(x,y,w,h){pixels.push([x,y,w,h,this.fillStyle]);}};
  const actor=sample('windup',.1,{dir});
  assert.ok(drawIronwoodEnemyAction(ctx,null,{actor,def:wolf,x:100,y:100,direction:dir>0?6:2,scale:1}));
  assert.equal(depth,0);assert.ok(pixels.length>30);return pixels;
 };
 const left=draw(-1),right=draw(1);
 assert.deepEqual(left,right.map(([x,y,w,h,c])=>[200-x-w,y,w,h,c]));
 assert.ok(right.every(([x,y,w,h])=>x>=84&&x+w<=116&&y>=80&&y+h<=104));
});
test('articulated enemy keys actually draw from native atlas without ground telegraphs',()=>{
 const seq=[];let depth=0;
 const ctx={save(){depth++},restore(){depth--},translate(x,y){seq.push(['translate',x,y]);},scale(x,y){seq.push(['scale',x,y]);},drawImage(...args){seq.push(['atlas',...args.slice(1)]);},fillRect(...args){seq.push(['local-light',...args]);}};
 const atlas={width:512,height:3584};
 const def={style:'ranged',wind:.56};
 const actor={type:'imp',phase:'windup',timer:.1,dir:-1,hp:34,maxHp:34};
 assert.ok(drawIronwoodEnemyAction(ctx,atlas,{actor,def,x:140,y:170,direction:2,scale:1.4}));
 assert.equal(depth,0);
 assert.equal(seq.filter(s=>s[0]==='atlas').length,1);
 assert.ok(seq.filter(s=>s[0]==='local-light').every(s=>Math.abs(s[1])<22&&s[2]<0&&s[3]<=6&&s[4]<=6));
 const castCell=seq.find(s=>s[0]==='atlas')[1];
 seq.length=0;
 assert.ok(drawIronwoodEnemyAction(ctx,atlas,{actor:{...actor,phase:'strike',timer:.14},def,x:140,y:170,direction:2,scale:1.4}));
 assert.equal(depth,0);assert.notEqual(seq.find(s=>s[0]==='atlas')[1],castCell);assert.ok(!seq.some(s=>s[0]==='local-light'));
});
