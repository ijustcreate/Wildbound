const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
// Share the existing muted, temporary-profile native Electron survey setup.
const source=fs.readFileSync(path.join(__dirname,'verify-maple-heritage.cjs'),'utf8');
const start=source.indexOf(' p.mapleWest=true;t.finalGame.western=true;');
const end=source.indexOf(' return {images,checks,failure:',start);
if(start<0||end<0)throw Error('Heritage harness changed');
const body=`
 p.mapleWest=true;t.finalGame.western=true;g.openingBoard=false;
 const {mapleTeamTarget,useMapleTeam,tickMapleTeam}=await import('./src/maple-horse-team.mjs');
 const {wagonLocal,wagonForRider,wagonSeat}=await import('./src/maple-wagon.mjs');
 const {carProject}=await import('./src/car-projection.mjs');
 const {tickNightEquipment}=await import('./src/night-equipment.mjs');
 const {carSupport}=await import('./src/car-surface.mjs');
 mapleTeamTarget(g,p);
 const {horses,wagons}=t.finalGame.mapleTeams,w=wagons[0],h=horses[0];
 const startPose={x:w.x,y:w.y,heading:w.heading};
 place(w.x,w.y+100);
 shot('empty-side',{x:w.x,y:w.y-20,zoom:1.05});
 const driver=g.addPlayer('wagon-driver','Driver'),passenger=g.addPlayer('wagon-passenger','Passenger');
 for(const a of [driver,passenger])Object.assign(a,{mapleWest:true,hp:100,invuln:999});
 useMapleTeam(g,driver,{action:'hitch',wagon:w,horse:h});
 useMapleTeam(g,driver,{action:'seat',wagon:w});
 useMapleTeam(g,passenger,{action:'seat',wagon:w,passenger:true});
 for(let i=0;i<8;i++){
  w.heading=i*Math.PI/4;w.speed=0;
  Object.assign(h,{x:w.x+Math.sin(w.heading)*105,y:w.y-Math.cos(w.heading)*105,heading:w.heading});
  Object.assign(driver,wagonSeat(w));Object.assign(passenger,wagonSeat(w,true));
  Object.assign(p,carProject(w,0,86),{groundHeight:0});
  check('rear prompt '+i,mapleTeamTarget(g,p)?.action==='rear');
  useMapleTeam(g,p,mapleTeamTarget(g,p));
  check('bed support '+i,carSupport(g,p)===26&&wagonForRider(g,p)===w);
  Object.assign(p,{faceX:-Math.sin(w.heading),faceY:Math.cos(w.heading),equipment:{hand1:'bow',hand2:'occupied'},bowAiming:true});
  shot('occupied-'+i,{x:w.x,y:w.y-20,zoom:1.05});
  useMapleTeam(g,p,mapleTeamTarget(g,p));
  check('rear exit '+i,p.groundHeight===0&&!wagonForRider(g,p));
 }
 Object.assign(w,startPose);Object.assign(driver,wagonSeat(w));Object.assign(passenger,wagonSeat(w,true));
 w.speed=0;useMapleTeam(g,p,{action:'rear',wagon:w});
 const q=wagonLocal(w,p),startX=w.x;
 for(let i=0;i<10;i++)g.update(.05,{keyboard:{},'wagon-driver':{y:-1,x:.25},'wagon-passenger':{}});
 const moved=wagonLocal(w,p);
 check('normal update carries rear rider through turn',w.x!==startX&&Math.abs(q.side-moved.side)<.01&&Math.abs(q.along-moved.along)<.01&&p.groundHeight===26);
 w.speed=0;
 const old=wagonLocal(w,p);g.update(.05,{keyboard:{x:-.3},'wagon-driver':{},'wagon-passenger':{}});
 check('normal walking inside bed',Math.hypot(old.side-wagonLocal(w,p).side,old.along-wagonLocal(w,p).along)>.1);
 for(let i=0;i<25;i++)g.update(.05,{keyboard:{x:-1},'wagon-driver':{},'wagon-passenger':{}});
 check('walk off rear lands clear',!wagonForRider(g,p)&&!p.groundHeight&&!p.jumpHeight&&wagonLocal(w,p).along>90);
 // Inspect actual projectiles produced by the ordinary hold/release input path.
 for(const moving of [false,true])for(const weapon of ['bow','rifle','wand']){
  Object.assign(w,startPose,{speed:0});Object.assign(driver,wagonSeat(w));Object.assign(passenger,wagonSeat(w,true));
  Object.assign(h,{x:w.x+105,y:w.y,heading:w.heading});
  place(w.x,w.y);useMapleTeam(g,p,{action:'rear',wagon:w});
  Object.assign(p,{equipment:{hand1:weapon,hand2:weapon==='wand'?null:'occupied'},inventory:[{type:'arrow',qty:99},{type:'cartridge',qty:99}],mana:100,attack:0,charge:0,rifleReload:0,faceX:-1,faceY:0});
  g.arrows=[];g.spells=[];g.rifleShots=[];g.enemies=[];
  let fired;
  const original=g.attack;
  g.attack=function(...args){const result=original.apply(this,args);fired=[...this.arrows,...this.spells,...this.rifleShots].at(-1);return result;};
  for(let i=0;i<18;i++)g.update(.05,{keyboard:{attack:true,aimX:-1,holdPosition:true},'wagon-driver':moving?{y:-1}:{},'wagon-passenger':{}});
  g.update(.05,{keyboard:{aimX:-1,holdPosition:true},'wagon-driver':moving?{y:-1}:{},'wagon-passenger':{}});
  g.attack=original;
  check(weapon+' '+moving+' normal release',fired?.launchVehicle===w.id&&fired?.launchHeight===26&&fired.vx<0);
  shot(weapon+(moving?'-moving':'-parked'),{x:w.x-30,y:w.y-20,zoom:1.05});
  if(fired){
   const launchX=fired.launchX;
   const target={id:9000,kind:'wolf',x:launchX-120,y:fired.y,hp:1000,maxHp:1000};g.enemies=[target];
   for(let i=0;i<12;i++){g.tickProjectiles(.05);tickNightEquipment(g,.05);}
   check(weapon+' '+moving+' clears rear',fired.x<launchX-75);
   check(weapon+' '+moving+' damages rear target',target.hp<1000);
   g.enemies=[];
  }
 }
 w.speed=0;useMapleTeam(g,p,{action:'rear',wagon:w,riding:true});
 shot('empty-after-exit',{x:w.x,y:w.y-20,zoom:1.05});
 check('cover restored after exit',!g.players.some(a=>wagonForRider(g,a)===w));
 useMapleTeam(g,passenger,{action:'leave',wagon:w});
 check('passenger exit keeps driver',w.driver===driver.id&&passenger.mapleWagonId==null);
`;
const generated=source.slice(0,start)+body+source.slice(end);
const file=path.join(__dirname,'.maple-wagon-harness.cjs');
fs.writeFileSync(file,generated.replace("'maple-heritage'","'maple-wagon'"));
try{const result=cp.spawnSync(process.execPath,[file],{stdio:'inherit'});process.exitCode=result.status??1;}
finally{fs.unlinkSync(file);}
