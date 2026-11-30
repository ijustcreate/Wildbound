import test from 'node:test';
import assert from 'node:assert/strict';
import {paintTrainMachinery} from '../src/train-craft.mjs';
import {trainEngineProfile} from '../src/train-construction.mjs';
import {drawTrainPart,trainPaintOrder,trainViewIndex} from '../src/train-art.mjs';
import {defaultTrainDesign,trainInterior} from '../src/train-design.mjs';
import {nativeCompartmentAisle} from '../src/train-interior.mjs';
import {selectTrainOcclusionGroups,trainOcclusionGeometry} from '../src/train-occlusion-geometry.mjs';

test('engine faces and fittings face the camera through eight headings',()=>{
 const d=defaultTrainDesign();
 for(let v=0;v<8;v++){
  const car={...d.cars[0],a:v*Math.PI/4},polys=[],all=[],p={poly(points,color){polys.push({points,color});all.push(points);},line(points){all.push(points);},box(x,y,z,w,h,depth){all.push([[x,y,z],[w,h,depth]]);}};
  const {cabFront,rearX,frontX,centerZ}=trainEngineProfile(car);
  paintTrainMachinery(p,car,d.paint);
  assert.ok(all.flat(2).every(Number.isFinite));
  assert.equal(polys.some(q=>q.color==='#405056'),Math.sin(car.a)>=-1e-6,'smokebox view '+v);
  assert.equal(polys.some(q=>q.points.length>=13&&q.points.every(p=>p[0]===cabFront)),Math.sin(car.a)<-1e-6,'closed rear boiler cap meets the cab in view '+v);
  const fittings=polys.filter(q=>q.color==='#ead09b'||q.color==='#080f15').map(q=>q.points.reduce((s,p)=>s+p[0],0)/q.points.length);
  assert.equal(fittings.length,3);
  if(Math.abs(Math.sin(car.a))>1e-6)for(let i=1;i<fittings.length;i++)assert.ok(Math.sin(car.a)*(fittings[i]-fittings[i-1])>=-1e-6,'fitting order view '+v);
  const faces=polys.filter(q=>q.points.length===4&&q.points.some(p=>p[0]===rearX)&&q.points.some(p=>p[0]===frontX));
  assert.ok(faces.length>0);
  for(const face of faces){const y=(face.points[0][1]+face.points[2][1])/2,z=(face.points[0][2]+face.points[2][2])/2-centerZ;assert.ok(Math.cos(car.a)*y+z>0,'hidden boiler face view '+v);}
 }
});
test('native rear boiler stays behind the lit cab fixtures across all headings',()=>{
 const d=defaultTrainDesign(),ctx={globalAlpha:1,save(){},restore(){}};
 for(let v=0;v<8;v++){
  const car={...d.cars[0],a:v*Math.PI/4},calls=[],rear=Math.sin(car.a)<-1e-6;
  const order=trainPaintOrder(d,car);
  assert.equal(order.indexOf('machinery')<order.indexOf('furniture'),rear,'cab paint order '+v);
  for(const part of order.filter(p=>['machinery','furniture'].includes(p)))drawTrainPart(ctx,d,car,part,{engine:true,primitiveSink:p=>calls.push(p)});
  const plate=calls.findIndex(p=>p.color==='#373f43'),fire=calls.findIndex(p=>p.color==='#edb55d');
  assert.equal(plate>=0,rear,'cab-facing iron plate '+v);
  if(rear)assert.ok(fire>plate,'grate painted over the back plate '+v);
  if(Math.sin(car.a)>1e-6)assert.equal(fire,-1,'hidden rear flame '+v);
  const view=trainViewIndex(car.a),custom={...d,art:{['engine:machinery:'+view]:{}}};
  assert.ok(trainPaintOrder(custom,car).indexOf('furniture')<trainPaintOrder(custom,car).indexOf('machinery'),'authored order '+v);
 }
});
test('coal is drawn between the far and near bunker walls in eight headings',()=>{
 const d=defaultTrainDesign();
 for(let v=0;v<8;v++){
  const car={...d.cars[1],a:v*Math.PI/4},calls=[],ctx={globalAlpha:1,save(){},restore(){}};
  drawTrainPart(ctx,d,car,'body',{primitiveSink:p=>calls.push(p),occlusionCapture:true});
  const coal=calls.findIndex(p=>p.kind==='coal');assert.ok(coal>=0);
  const walls=calls.map((p,i)=>({p,i})).filter(({p})=>p.kind==='poly'&&p.color===d.paint.body&&p.points.every(q=>q[2]===41));
  assert.equal(walls.length,4);
  for(const {p,i}of walls){const x=p.points.reduce((s,p)=>s+p[0],0)/4,y=p.points.reduce((s,p)=>s+p[1],0)/4,near=Math.sin(car.a)*x+Math.cos(car.a)*y>=-1e-6;assert.equal(i>coal,near,'coal lip view '+v);}
 }
});
test('far handrails sit behind the chimney and near handrails stay in front',()=>{
 const d=defaultTrainDesign();
 for(const v of[1,3,5,7]){
  const car={...d.cars[0],a:v*Math.PI/4},calls=[],p={poly(points,color){calls.push({points,color,kind:'poly'});},line(points,color,width){calls.push({points,color,width,kind:'line'});},box(){}};
  paintTrainMachinery(p,car,d.paint);const mouth=calls.findIndex(c=>c.color==='#080f15');assert.ok(mouth>=0);
  const pipes=calls.map((c,i)=>({c,i})).filter(({c})=>c.kind==='line'&&c.width===2&&c.points.length===4);
  assert.equal(pipes.length,2);
  for(const {c,i}of pipes){const near=c.points[0][1]*Math.cos(car.a)>0;assert.equal(i>mouth,near,'pipe/chimney view '+v);}
 }
});
test('seated visitors keep their bench exception separate from other foreground masks',()=>{
 const d=defaultTrainDesign(),car={...d.cars[2],a:Math.PI/4,index:2},ctx={globalAlpha:1,save(){},restore(){}},options={time:0,riders:[],doors:{},occlusionFrame:{parts:new Map()}};
 const normal=trainOcclusionGeometry(ctx,d,car,'furniture',options),seat=trainInterior(d,car).find(o=>o.kind==='seat').id;
 const excluded=trainOcclusionGeometry(ctx,d,car,'furniture',{...options,omitFurnitureId:seat});
 assert.ok(excluded.vertices<normal.vertices);
 assert.equal(trainOcclusionGeometry(ctx,d,car,'furniture',options),normal);
 assert.equal(options.occlusionFrame.parts.size,2);
});
test('a standing rider behind the native aisle gets a solid sill in the actor mask',()=>{
 const design=defaultTrainDesign(),def=design.cars[2],car={...def,a:Math.PI,index:2};
 const aisle=nativeCompartmentAisle(design,car),door=trainInterior(design,car).find(o=>o.kind==='door');
 const rider={x:door.x,y:aisle.center};
 const primitives=(car,rider,open)=>{
  const pieces=[],ctx={globalAlpha:1,save(){this.alpha=this.globalAlpha;},restore(){this.globalAlpha=this.alpha;}};
  drawTrainPart(ctx,design,car,'furniture',{painted:false,riders:[rider],doors:{[car.id+':'+door.id]:open},occlusionCapture:true,primitiveSink:p=>pieces.push(p)});
  return pieces;
 };
 const tallAislePanel=p=>p.kind==='poly'&&p.points.some(q=>q[2]>25)&&p.points.every(q=>Math.abs(q[1]-aisle.wallY)<=3)&&
  Math.max(...p.points.map(q=>q[0]))-Math.min(...p.points.map(q=>q[0]))>=10;
 for(const angle of [Math.PI-.32,Math.PI,Math.PI+.32]){
  for(const open of [false,true]){
   const cutaway=primitives({...car,a:angle},rider,open);
   assert.ok(!cutaway.some(tallAislePanel));
   assert.ok(cutaway.some(p=>p.kind==='poly'&&p.alpha===1&&p.points.every(q=>q[2]===23&&Math.abs(q[1]-aisle.wallY)<=3)));
  }
 }
 assert.ok(primitives({...car,a:0},rider,false).some(tallAislePanel));
 assert.ok(primitives(car,{...rider,y:-20,seat:'sofa'},false).some(tallAislePanel));
 const ctx={globalAlpha:1,save(){this.alpha=this.globalAlpha;},restore(){this.globalAlpha=this.alpha;}};
 const openMesh=trainOcclusionGeometry(ctx,design,car,'furniture',{riders:[rider]});
 const standingInRoom=trainOcclusionGeometry(ctx,design,car,'furniture',{riders:[{...rider,y:-20}]});
 assert.notEqual(openMesh,standingInRoom);
 assert.equal(trainOcclusionGeometry(ctx,design,car,'furniture',{riders:[rider]}),openMesh);
 design.wideCompartmentArt=true;
 design.art[`compartments:furniture:${trainViewIndex(car.a)}`]={};
 assert.ok(primitives(car,rider,false).some(tallAislePanel));
});

test('projected mask ranges keep every intersecting group in painter order',()=>{
 const d=defaultTrainDesign(),ctx={globalAlpha:1,save(){},restore(){}},matched=[];
 let indexed=0,coal=0;
 for(const def of d.cars)for(const a of [0,Math.PI/5,Math.PI*.87]){
  const car={...def,index:d.cars.indexOf(def),a};
  for(const part of ['body','furniture','roof']){
   const mesh=trainOcclusionGeometry(ctx,d,car,part,{roofAlpha:1,riders:[{x:0,y:18}]});
   if(mesh.ranges)indexed++;
   if(mesh.groups.some(g=>g.primitives[0].kind==='coal'))coal++;
   for(const query of [{left:-40,right:40,top:-80,bottom:30,depth:0},
    {left:-120,right:-48,top:-64,bottom:15,depth:-37},{left:1000,right:1100,top:1000,bottom:1100,depth:0}]){
    const expected=mesh.groups.filter(g=>g.depth>=query.depth-1e-6&&g.right>=query.left&&g.left<=query.right&&
     g.bottom>=query.top&&g.top<=query.bottom);
    assert.equal(selectTrainOcclusionGroups(mesh,query,matched),matched);
    assert.deepEqual(matched,expected);
   }
  }
 }
 assert.ok(indexed,'the test exercises multi-range meshes');
 assert.ok(coal,'the test exercises the animated coal bounds');
});
