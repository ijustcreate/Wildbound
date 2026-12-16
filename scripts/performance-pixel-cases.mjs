export async function verifyPixels({control,carsOnly=false,targetRoot=new URL('../src',import.meta.url).href}={}){
 const load=name=>import(targetRoot+'/'+name);
 const base=control||'../test-output/performance-audit/baseline-app/src/',rows=[];
 const canvas=(size=512)=>{const c=document.createElement('canvas');c.width=c.height=size;return c;};
 const pixels=c=>c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data;
 const compare=(name,a,b)=>{a=pixels(a);b=pixels(b);let count=0,max=0;for(let i=0;i<a.length;i+=4){let different=false;for(let k=0;k<4;k++){const n=Math.abs(a[i+k]-b[i+k]);max=Math.max(max,n);different||=n>0;}if(different)count++;}rows.push({name,differentPixels:count,max,passed:max<=(name.startsWith('cached car')?1:0)});};
 const shader=await load('car-pixel-shader.mjs');
 const car=await load('car-art.mjs'),oldCar=await import((control||'../test-output/performance-audit/pixel-control/')+'car-art.mjs');
 for(let angle=0;angle<8;angle++)for(const state of [{},{hoodOpen:true},{braking:true,wheelAngle:.4},{sink:.35}]){const v={x:256,y:300,w:96,h:144,heading:angle*Math.PI/4,...state},g={players:[],scenery:[],time:1,phase:'play'},a=canvas(),b=canvas();oldCar.drawCar(a.getContext('2d'),v,g);car.drawCar(b.getContext('2d'),v,g);compare('car '+angle+' '+JSON.stringify(state),a,b);if(angle===0&&!state.hoodOpen&&!state.braking&&!state.sink){window.pixelImages={reference:a.toDataURL(),actual:b.toDataURL()};}const again=canvas();car.drawCar(again.getContext('2d'),v,g);compare('cached car '+angle+' '+JSON.stringify(state),b,again);}
 const carState={x:256,y:300,w:96,h:144,heading:0,effects:{trackTimer:0,tracks:[],splashes:[]}},carGame={players:[],scenery:[],time:1,phase:'play'},destination=canvas();
 car.drawCar(destination.getContext('2d'),carState,carGame);const reads=shader.carPixelShaderStats().readbacks;for(let frame=0;frame<30;frame++){carState.effects.trackTimer-=1/60;carGame.time+=1/60;car.drawCar(destination.getContext('2d'),carState,carGame);}rows.push({name:'Parked effect timers preserve shell cache',passed:shader.carPixelShaderStats().readbacks===reads});
 carState.hoodOpen=true;car.drawCar(destination.getContext('2d'),carState,carGame);rows.push({name:'Opening hood invalidates cached shell',passed:shader.carPixelShaderStats().readbacks===reads+1});
 const {Game}=await load('core.mjs'),nativePlayer=new Game(()=>.4).addPlayer('keyboard','Cache rider');carState.seats={driver:nativePlayer.id};carGame.players=[nativePlayer];const occupiedReads=shader.carPixelShaderStats().readbacks;for(let frame=0;frame<2;frame++){carGame.time+=1/60;car.drawCar(destination.getContext('2d'),carState,carGame);}rows.push({name:'Animated occupants bypass shell cache',passed:shader.carPixelShaderStats().readbacks===occupiedReads+2});
 if(carsOnly)return {checks:rows.length,failed:rows.filter(r=>!r.passed).length,failures:rows.filter(r=>!r.passed)};
 if(control){
  const before=name=>import(control+name);
  const pair=name=>Promise.all([before(name),load(name)]);
  const humanoids=await pair('humanoid-hd.mjs');
  if(!(await Promise.all(humanoids.map(m=>m.loadHumanoidArt()))).every(Boolean))throw Error('Missing humanoid sheets');
  const gear=await pair('wearable-art.mjs'),fitted=await pair('gear-art.mjs');
  for(let i=0;i<64;i++){
   const images=humanoids.map((m,index)=>{
    const image=canvas(128),c=image.getContext('2d'),x=31+i%3*.25,y=35;
    c.scale(2,2);
    const p={head:{x,y:y-14},chest:{x,y},pelvis:{x:x+1,y:y+8},kneeL:{x:x-3,y:y+15},kneeR:{x:x+3,y:y+16}};
    gear[index].wearableDetails(c,p,{chest:'armor'},{face:'scar'},i%8,i/12);
    m.detailedProcedural(c,p.head,pen=>{
     pen.fillStyle=i%2?'#811265':'#629aac';
     pen.fillRect(25,13,12,8);
     pen.fillStyle='#291430';
     pen.fillRect(24,19,14,2);pen.fillRect(30,13,2,3);
    });
    gear[index].directionalHelmet(c,i%3?'alley_inkcap':'jack_o_lantern',p.head,i%8,{},i/12);
    for(const [slot,id] of ['boots','gloves'].entries()){
     const anchor={x:x+(slot?11:-11),y:y+11};
     fitted[index].fittedGear(c,id,anchor,i%8,i%2?'L':'R',i%16<8?'#209871':'#ba9071');
    }
    return image;
   });
   compare('equipment '+i,...images);
  }
  const fog=await pair('shadow-ground-fog.mjs');
  const games=fog.map(()=>({generatedEnvironment:'shadow',seed:42,time:1,players:[{x:140,y:230,hp:100,faceX:1,faceY:0}],enemies:[]}));
  for(let i=0;i<30;i++){
   const images=fog.map((m,j)=>{
    const g=games[j],image=canvas();g.time+=1/30;g.players[0].x+=4;
    for(const layer of ['base','front'])m.drawShadowGroundFog(image.getContext('2d'),g,{sx:0,sy:0,ex:16,ey:16},layer);
    return image;
   });
   compare('fog '+i,...images);
  }
  const shadows=await pair('realtime-shadows.mjs'),maps=shadows.map(m=>m.emptyShadowMaps(96,96));
  for(let i=0;i<40;i++){
   const images=shadows.map((m,j)=>{
    const image=canvas(256),casters=['actor','tree','lion','bird','rock','forest_bush','golem','fern'].map((kind,k)=>({kind,x:50+k*180,y:340+k*80,radius:70}));
    if(i%5)casters.push({kind:'actor',x:80+i*32,y:240,radius:44,shadowDynamic:true,shadowLift:i%7});
    image.getContext('2d').scale(.16,.16);m.drawRealtimeWorldShadows(image.getContext('2d'),{shadowMaps:maps[j]},0,0,{casters,azimuth:30+Math.floor(i/10)*45,softActors:i>=20});
    return image;
   });
   compare('shadows '+i,...images);
  }
  const caves=await pair('cave-floor-art.mjs');
  for(let mask=1;mask<16;mask++)for(const hallway of [false,true]){
   const images=caves.map(m=>{
    const image=canvas(128),c=image.getContext('2d');c.scale(1.5,1.5);
    m.drawCaveFloorCell(c,4,7,32,42,mask,3,{mask,hallway});
    return image;
   });
   compare('limestone '+mask+' '+hallway,...images);
  }
  const fxRoot='vendor/pixelfx/src/',core=await pair(fxRoot+'core/fx.js');
  for(const name of ['arcane/portal','weather/falling-leaves','water/rain-splash']){
   const effects=await pair(fxRoot+'fx/'+name+'.js');
   for(const angle of [0,.42]){
    const players=core.map((m,j)=>m.createFx(effects[j],{gameplay:true,seed:7,angle}));
    for(let i=0;i<24;i++){
     const frames=core.map((m,j)=>{
      const f=m.createFrame(256,192,-123,-145);
      players[j].update(effects[j].meta.duration/23);players[j].draw(f);return f;
     });
     const passed=['color','light'].every(k=>frames[0][k].every((v,n)=>v===frames[1][k][n]));
     rows.push({name:name+' '+angle+' '+i,passed});
    }
   }
  }
 }
 const trees=await load('forest-tree-art.mjs'),oldTrees=await import(base+'forest-tree-art.mjs');
 for(const treeType of ['oak','birch','pine'])for(const realmPalette of [undefined,'shadow']){const p={x:250,y:340,size:70,seed:42,kind:'tree',treeType,realmPalette},a=canvas(),b=canvas();oldTrees.drawForestTree(a.getContext('2d'),p,1,{});trees.drawForestTree(b.getContext('2d'),{...p},1,{});compare('tree '+treeType+' '+realmPalette,a,b);for(let i=0;i<20;i++)trees.drawForestTree(b.getContext('2d'),{...p},1,{});}
 const {forestWaterLayer}=await load('forest-water-cache.mjs'),oldWater=(await import(base+'forest-water-cache.mjs')).forestWaterLayer;
 if(control){
  // The first atlas can finish asynchronous shader linking mid-row.
  // Compare the two paths only after both renderers have initialized.
  const water=await Promise.all([import(base+'water-surface.mjs'),load('water-surface.mjs')]);
  const deadline=performance.now()+15000;
  while(water.some(m=>m.waterShaderStatus()==='uninitialized')){
   for(const m of water)m.prepareWaterSurface();
   if(performance.now()>deadline)throw Error('Water shader warmup timed out');
   await new Promise(resolve=>setTimeout(resolve,10));
  }
  if(water[0].waterShaderStatus()!==water[1].waterShaderStatus())throw Error('Water shader modes differ');
 }
 const terrain=Array.from({length:2500},(_,i)=>i%50>20&&i%50<29?'water':'grass'),g={terrain,seed:42,time:1,phase:'play',weather:null};
 for(const time of [1,1.05,2]){g.time=time;const original=oldWater({...g}),partial=forestWaterLayer(g,{sx:20,sy:10,ex:25,ey:16});forestWaterLayer(g,{sx:25,sy:10,ex:30,ey:16});for(let y=10;y<16;y++)for(let x=21;x<29;x++){const i=y*50+x,a=canvas(40),b=canvas(40),s=original.tiles.get(i),t=partial.tiles.get(i);a.getContext('2d').drawImage(original.canvas,s.x,s.y,40,40,0,0,40,40);b.getContext('2d').drawImage(partial.canvas,t.x,t.y,40,40,0,0,40,40);compare('water '+time+' '+x+','+y,a,b);}}
 const {defaultTrainDesign}=await load('train-design.mjs'),rider=await load('train-rider-layer.mjs'),oldRider=await import((control||'../test-output/performance-audit/pixel-control/')+'train-rider-layer.mjs');
 const renderer={},oldRenderer={};for(const kind of ['engine','tender','compartments','seats','caboose'])for(let angle=0;angle<8;angle++)for(let state=0;state<7;state++){
  const d=defaultTrainDesign(),def=d.cars.find(c=>c.kind===kind);if(!def)throw Error('Missing '+kind);const car={...def,x:256,y:300,z:0,a:angle*Math.PI/4},local={x:(state-3)*7,y:(state-3)*9,height:state===6?50:0},actor={x:car.x+Math.cos(car.a)*local.x-Math.sin(car.a)*local.y,y:car.y+Math.sin(car.a)*local.x+Math.cos(car.a)*local.y-20,jumpHeight:local.height},options={design:d,time:1,distance:0,speed:0,doors:{},cocoaTaken:new Set(),roofAlpha:state===0?1:state===1?.4:0,riders:[local],omitFurnitureId:state===5?d.interiors?.[car.id]?.[0]?.id:undefined},a=canvas(),b=canvas();
  const paint=c=>{c.fillStyle='#ff00ff';c.fillRect(Math.floor(actor.x)-10,Math.floor(actor.y-local.height)-40,20,40);};
  for(let warm=0;warm<3;warm++){a.getContext('2d').clearRect(0,0,512,512);oldRider.drawTrainRiderLayer(a.getContext('2d'),oldRenderer,actor,[{car,rider:local,options}],paint);}for(let warm=0;warm<3;warm++){b.getContext('2d').clearRect(0,0,512,512);rider.drawTrainRiderLayer(b.getContext('2d'),renderer,actor,[{car,rider:local,options}],paint);}compare('train '+kind+' '+angle+' '+state,a,b);
 }
 return {checks:rows.length,failed:rows.filter(r=>!r.passed).length,failures:rows.filter(r=>!r.passed),shader:shader.carPixelShaderStats(),trees:trees.treeWoodCacheStats()};
}
