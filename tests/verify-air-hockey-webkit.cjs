const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{webkit}=require('playwright');
const root=path.resolve(__dirname,'..'),base=process.argv[2]||'http://127.0.0.1:8765';
const output=process.argv[3]||path.join(root,'review');fs.mkdirSync(output,{recursive:true});
(async()=>{const browser=await webkit.launch({headless:true});let cases=[];
try{
for(const [width,height] of [[390,844],[320,568],[1280,720]]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:height>width,isMobile:height>width,deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/tests/felix-arcade-air-hockey.browser.html');await page.waitForFunction(()=>window.qa);
 assert.ok(await page.evaluate(()=>qa.open()));const d=page.locator('#felix-arcade-cabinet');
 assert.ok(await d.isVisible());let g=await d.boundingBox();assert.ok(g.x>=-1&&g.y>=-1&&g.x+g.width<=width+1&&g.y+g.height<=height+1,JSON.stringify(g));
 let c=await page.locator('.ah-table').boundingBox();assert.ok(Math.abs(c.width/c.height-(height>width?9/16:16/9))<.02);
 assert.equal(await page.locator('.ah-table').evaluate(el=>getComputedStyle(el).touchAction),'none');
 assert.equal(await page.evaluate(()=>qa.sleep()),true);
 await page.screenshot({path:path.join(output,'air-hockey-menu-'+width+'.png')});
 await page.getByRole('button',{name:'2 PLAYERS'}).click();await page.evaluate(()=>qa.tick(65));
 assert.equal(await page.locator('.ah-stage').getAttribute('data-phase'),'playing');
 if(height>width){
  // Real WebKit PointerEvent routing, simultaneous non-primary pointers.
  const r=await page.evaluate(()=>{let a=qa.centroid(0),b=qa.centroid(1);qa.point('pointerdown',11,.15,.67);qa.point('pointerdown',22,.85,.33);qa.tick(18);
   let n1=qa.centroid(0),n2=qa.centroid(1);
   qa.point('pointermove',11,.95,.10);qa.point('pointermove',22,.1,.88);qa.tick(24);let c1=qa.centroid(0),c2=qa.centroid(1);
   qa.point('pointerup',11,.95,.10);qa.point('pointermove',22,.75,.20);qa.tick(24);let e1=qa.centroid(0),e2=qa.centroid(1);qa.point('pointercancel',22,.75,.20);
   return {a,b,n1,n2,c1,c2,e1,e2};});
  assert.ok(Math.abs(r.n1.x-r.a.x)>50&&Math.abs(r.n2.x-r.b.x)>50,JSON.stringify(r));
  assert.ok(r.c1.y>320&&r.c2.y<320,JSON.stringify(r));
  assert.ok(Math.abs(r.e1.x-r.c1.x)<3&&Math.abs(r.e2.x-r.c2.x)>35,JSON.stringify(r));
  cases.push({viewport:[width,height],check:'simultaneous dual touch, center boundary, independent release',r});
 }else{
  await page.keyboard.down('KeyD');await page.keyboard.down('ArrowLeft');const r=await page.evaluate(()=>{let a=qa.centroid(0),b=qa.centroid(1);qa.tick(20);return {a,b,c:qa.centroid(0),d:qa.centroid(1)}});
  assert.ok(r.c.x>r.a.x+30&&r.d.x<r.b.x-30,JSON.stringify(r));await page.keyboard.up('KeyD');await page.keyboard.up('ArrowLeft');
  cases.push({viewport:[width,height],check:'simultaneous desktop keyboard',r});
 }
 await page.screenshot({path:path.join(output,'air-hockey-play-'+width+'.png')});
 await page.getByRole('button',{name:'Pause or resume match'}).click();assert.equal(await page.locator('.ah-stage').getAttribute('data-phase'),'paused');
 await page.getByRole('button',{name:'RESUME',exact:true}).click();assert.equal(await page.locator('.ah-stage').getAttribute('data-phase'),'playing');
 await page.getByRole('button',{name:'Exit air hockey'}).click();assert.equal(await page.evaluate(()=>qa.isOpen()),false);
 assert.equal(await page.evaluate(()=>qa.world().players[0].consumeInput),true);
 assert.deepEqual(errors,[]);await page.close();
}
const page=await browser.newPage({viewport:{width:1280,height:720}});await page.goto(base+'/tests/felix-arcade-air-hockey.browser.html');await page.waitForFunction(()=>window.qa);
assert.ok(await page.evaluate(()=>qa.open('pad:0')));
await page.evaluate(()=>{qa.pad(0,[0,0],[0]);qa.tick();});
assert.equal(await page.locator('.ah-stage').getAttribute('data-phase'),'lobby');
await page.evaluate(()=>{qa.pad(0);qa.pad(0,[0,1]);qa.pad(0);qa.pad(0,[0,0],[0]);qa.tick(65)});
assert.equal(await page.locator('.ah-stage').getAttribute('data-phase'),'playing');
const r=await page.evaluate(()=>{qa.pad(1,[0,0],[0]);qa.pad(1);qa.pad(0);let a=qa.centroid(0),b=qa.centroid(1);qa.pad(0,[0,1]);qa.pad(1,[0,-1]);qa.tick(18);return {a,b,c:qa.centroid(0),d:qa.centroid(1),owns:[qa.owns(0),qa.owns(1)],players:qa.world().players.length};});
assert.ok(r.c.y>r.a.y+30&&r.d.y<r.b.y-30&&r.owns.every(Boolean)&&r.players===1,JSON.stringify(r));cases.push({check:'two separate pads without second adventure avatar',r});
await page.evaluate(()=>qa.pad(0,[0,0],[9]));assert.equal(await page.locator('.ah-stage').getAttribute('data-phase'),'paused');
await page.evaluate(()=>qa.close('controller-disconnected'));assert.equal(await page.evaluate(()=>qa.isOpen()),false);
assert.equal(await page.evaluate(()=>qa.closed().includes('controller-disconnected')),true);
await page.evaluate(()=>qa.open('keyboard'));await page.getByRole('button',{name:'1 PLAYER'}).click();const solo=await page.evaluate(()=>{qa.tick(140);return {a:qa.centroid(0),b:qa.centroid(1)}});assert.ok(solo.a.n&&solo.b.n);await page.screenshot({path:path.join(output,'air-hockey-solo.png')});
cases.push({check:'solo CPU visible, disconnect close and modal re-open',solo});
await page.evaluate(()=>{qa.close();qa.open('keyboard',true,{match:'duo',secondControllerIndex:1,secondDevice:'pad:1'});qa.tick(65)});
assert.equal(await page.locator('.ah-stage').getAttribute('data-phase'),'playing');
assert.equal(await page.evaluate(()=>qa.owns(1)),true);
assert.equal(await page.locator('.ah-player strong').nth(1).textContent(),'PLAYER 2');
await page.evaluate(()=>{qa.close();qa.open('keyboard',true,{match:'solo'});qa.tick(65)});
assert.equal(await page.locator('.ah-player strong').nth(1).textContent(),'CPU');
cases.push({check:'accept invite opens 2P and preassigns second pad; decline opens CPU'});
await page.evaluate(()=>{qa.close();qa.open('keyboard',true);qa.tick()});
assert.ok(await page.getByText('JOIN THE MATCH?').isVisible());
await page.keyboard.press('Enter');assert.ok(await page.getByText('JOIN THE MATCH?').isVisible());
await page.evaluate(()=>{qa.pad(1);qa.pad(1,[0,0],[0]);qa.tick()});
assert.equal(await page.locator('.ah-player strong').nth(1).textContent(),'PLAYER 2');
assert.equal(await page.locator('.ah-stage').getAttribute('data-phase'),'playing');
await page.evaluate(()=>{qa.close();qa.open('keyboard',true);qa.pad(1);qa.pad(1,[0,0],[1]);qa.tick()});
assert.equal(await page.locator('.ah-player strong').nth(1).textContent(),'CPU');
cases.push({check:'in-overlay invitation requires invited pad opt-in; owner Enter cannot accept; invited B declines to CPU'});
await page.close();
fs.writeFileSync(path.join(output,'webkit-receipt.json'),JSON.stringify(cases,null,2));console.log('PASS',cases.length,'WebKit checks',JSON.stringify(cases));
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
