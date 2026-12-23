const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
// Reuse the isolated, muted heritage Electron harness.
const source=fs.readFileSync(path.join(__dirname,'verify-maple-heritage.cjs'),'utf8');
const start=source.indexOf(' p.mapleWest=true;t.finalGame.western=true;');
const end=source.indexOf(' return {images,checks,failure:',start);
if(start<0||end<0)throw Error('Heritage harness changed');
const body=`
 p.mapleWest=true;t.finalGame.western=true;
 const {mapleTeamTarget,useMapleTeam,tickMapleTeam}=await import('./src/maple-horse-team.mjs');
 mapleTeamTarget(g,p);
 const {horses,wagons}=t.finalGame.mapleTeams,w=wagons[0],h=horses[0];
 view('stable',X(117),Y(280));
 Object.assign(p,{x:w.x,y:w.y});
 check('needs horse',mapleTeamTarget(g,p)?.action==='need');
 Object.assign(h,{x:w.x+105,y:w.y});
 useMapleTeam(g,p,mapleTeamTarget(g,p));
 check('hitched',w.horseId===h.id);
 useMapleTeam(g,p,mapleTeamTarget(g,p));
 const before=w.x;
 for(let i=0;i<12;i++)tickMapleTeam(g,p,{y:-1,attack:i===0},{},.05);
 check('driver moves wagon',w.x!==before);
 shot('driving',{x:w.x+40,y:w.y,zoom:1.05});
 useMapleTeam(g,p,{action:'leave',wagon:w});
 useMapleTeam(g,p,{action:'mount',horse:h});
 const next=w.x;
 for(let i=0;i<12;i++)tickMapleTeam(g,p,{y:-1},{},.05);
 check('rider moves wagon',w.x!==next);
 shot('riding',{x:h.x-45,y:h.y,zoom:1.05});
 useMapleTeam(g,p,{action:'dismount',horse:h});
 useMapleTeam(g,p,{action:'unhitch',horse:h});
 check('unhitched',!w.horseId);
 // Real business and main homestead wall boundaries, with the original
 // right-side dismount deliberately aimed toward the building.
 const {businesses}=await import('./src/maple-court.mjs');
 const buildings=businesses.map(b=>({left:b.left,right:b.right,top:b.top,bottom:b.front})).concat(
  house.floors.map(f=>({left:f.x,right:f.x+f.w,top:f.y,bottom:f.y+f.h})));
 const indoors=(x,y)=>buildings.some(b=>x>b.left&&x<b.right&&y>b.top&&y<b.bottom);
 const beside=(rect,horse)=>{
  const options=[];
  for(let side=0;side<4;side++)for(const d of [16,20,24])for(const f of [.35,.5,.65]){
   const x=side===0?rect.left-d:side===1?rect.right+d:rect.left+(rect.right-rect.left)*f;
   const y=side===2?rect.top-d:side===3?rect.bottom+d:rect.top+(rect.bottom-rect.top)*f;
   const heading=[0,Math.PI,Math.PI/2,-Math.PI/2][side];
   if(!indoors(x,y)&&!g.blocked(x,y,12,false,false,false,0,0,false,{...p,mapleHorseId:horse.id}))options.push({x,y,heading});
  }
  return options[0];
 };
 const horseTest=(name,rect,horse)=>{
  tick({});const position=beside(rect,horse);
  check(name+' adjacent clear ground',!!position);if(!position)return;
  Object.assign(horse,position,{speed:0});place(horse.x,horse.y);
  useMapleTeam(g,p,{action:'mount',horse});tick({});const at={x:horse.x,y:horse.y};
  tick({interact:true});
  check(name+' safe dismount',!p.mapleHorseId&&!indoors(p.x,p.y)&&!g.blocked(p.x,p.y,8,false,false,false,0,0,false,p)&&Math.hypot(p.x-at.x,p.y-at.y)>20);
  check(name+' stays on 1871 layer',p.mapleWest===true&&horse.x===at.x&&horse.y===at.y);
  shot(name,{x:horse.x,y:horse.y-20,zoom:2});
  if(!p.mapleHorseId){const dx=p.x-horse.x,dy=p.y-horse.y,len=Math.hypot(dx,dy),before={x:p.x,y:p.y};
   tick({x:dx/len,y:dy/len});check(name+' can walk away',Math.hypot(p.x-before.x,p.y-before.y)>1);}
  if(p.mapleHorseId){delete p.mapleHorseId;delete horse.rider;}
 };
 horseTest('copper-office-wall',buildings[2],horses[0]);
 horseTest('clover-homestead-wall',buildings[businesses.length],horses[1]);
 // A horse saved indoors cannot teleport the player out through a wall.
 tick({});const enclosed=businesses[0];
 Object.assign(horses[2],{x:(enclosed.left+enclosed.right)/2,y:(enclosed.top+enclosed.front)/2,heading:0,speed:0});
 place(horses[2].x,horses[2].y);useMapleTeam(g,p,{action:'mount',horse:horses[2]});
 tick({});const stuck={x:p.x,y:p.y};tick({interact:true});
 check('biscuit stays mounted indoors',p.mapleHorseId===horses[2].id&&horses[2].rider===p.id&&p.x===stuck.x&&p.y===stuck.y);
 delete p.mapleHorseId;delete horses[2].rider;tick({});

 // Free riding runs through the ordinary Game.update path. Find a clear
 // patch of the western field and do immediate axis changes without throttle.
 const safe=[];for(let yy=-3;yy<=3;yy++)for(let xx=-3;xx<=3;xx++){
  const q={x:X(120)+xx*45,y:Y(270)+yy*45};
  if([[-20,0],[20,0],[0,-20],[0,20],[0,0]].every(([dx,dy])=>!g.blocked(q.x+dx,q.y+dy,12,false,false,false,0,0,false,p)))safe.push(q);
 }
 check('clear western riding ground',safe.length>0);
 if(safe.length){
  Object.assign(h,safe[0],{heading:0,speed:0});place(h.x,h.y);
  useMapleTeam(g,p,{action:'mount',horse:h});tick({});
  for(const [dx,dy] of [[-1,0],[0,1],[1,0],[0,-1],[-.707,-.707]]){
   const at={x:p.x,y:p.y};tick({x:dx,y:dy});
   check('direct movement '+dx+','+dy,(p.x-at.x)*dx+(p.y-at.y)*dy>2);
  }
  shot('free-ride-northwest',{x:p.x,y:p.y-18,zoom:3});
  const stop={x:p.x,y:p.y};tick({});check('immediate stop',Math.hypot(p.x-stop.x,p.y-stop.y)<.01);
  tick({jump:true});check('mounted jump',p.jumpHeight>0);
  shot('free-ride-jump',{x:p.x,y:p.y-18,zoom:2.6});
  for(let i=0;i<45;i++)tick({});
  check('mounted landing',!p.jumpHeight&&p.mapleHorseId===h.id);
  tick({interact:true});check('mounted interact dismount',!p.mapleHorseId);
 }
`;
const generated=source.slice(0,start)+body+source.slice(end);
const file=path.join(__dirname,'.maple-horse-harness.cjs');
fs.writeFileSync(file,generated.replace("'maple-heritage'","'maple-horses'"));
const result=cp.spawnSync(process.execPath,[file],{stdio:'inherit'});
fs.unlinkSync(file);
process.exit(result.status??1);
