import {damageDebug,traceCircle,traceDiskIntersection} from './damage-range-debug.mjs';
const chargedAt=.62;
// A standing explorer takes about 35 by 35 world pixels with room
// to swing. Radius 64 fits roughly ten such footprints by area.
const radius=64;
const volleys=new WeakMap();

function roomKey(game){
  return game.trainTest?.design.activeRoom||'outdoors';
}

function impacts(game,create=false){
  let rooms=volleys.get(game);
  if(!rooms&&create){rooms=new Map();volleys.set(game,rooms);}
  const key=roomKey(game);
  let events=rooms?.get(key);
  if(!events&&create){events=[];rooms.set(key,events);}
  return events||[];
}

export function starfallCircle(player){
  const magnitude=Math.hypot(player.faceX||0,player.faceY||0);
  const forwardX=magnitude?player.faceX/magnitude:0,forwardY=magnitude?player.faceY/magnitude:1;
  return {x:player.x+forwardX*110,y:player.y+forwardY*110,radius};
}

export function launchStarfall(game,player,charge,aim,damage,targets,clearShot){
  const events=impacts(game,true),site=starfallCircle(player),time=game.time;
  const armed=charge>=chargedAt;
  const forwardTarget=armed?null:targets.filter(actor=>{
    if(actor.hp<=0||actor.room||actor.faction==='ally'||actor.unattackable)return false;
    const x=actor.x-player.x,y=actor.y-player.y,distance=Math.hypot(x,y);
    return distance<=285&&x*aim.x+y*aim.y>distance*.86&&clearShot(game,player,actor,3);
  }).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0];
  const start=events.length;
  if(!armed){
    const x=forwardTarget?.x??player.x+aim.x*130,y=forwardTarget?.y??player.y+aim.y*130;
    events.push({x,y,owner:player.id,starts:time,lands:time+.27,radius:29,damage,seed:player.id});
  }else{
    const locked=targets.filter(actor=>actor.hp>0&&!actor.room&&actor.faction!=='ally'&&!actor.unattackable&&
      Math.hypot(actor.x-site.x,actor.y-site.y)<=radius).slice(0,3);
    // Cover the centre and two staggered rings even when targets cluster.
    const count=19+locked.length;
    const zone={...site,until:time+(count-1)*.041+.34};
    for(let i=0;i<count;i++){
      const inner=i>0&&i<=6;
      const angle=(inner?(i-1)*2:(i-7)*5+.5)*Math.PI/6+(player.id||0)*.71;
      const gap=i===0?0:inner?28:53;
      const target=locked[i-19];
      const x=target?.x??site.x+Math.cos(angle)*gap,y=target?.y??site.y+Math.sin(angle)*gap;
      const starts=time+i*.041;
      events.push({x,y,zone,owner:player.id,starts,lands:starts+.34,radius:23,
        damage:Math.max(1,Math.round(damage*.8)),seed:i+(player.id||0)*17,sound:i%3===0});
    }
  }
  return events.slice(start);
}

export function tickStarfall(game,getTargets,hit){
  const time=game.time,events=impacts(game);
  for(let index=events.length-1;index>=0;index--){
    const event=events[index];
    if(event.lands+.54<time){events.splice(index,1);continue;}
    if(event.landed||time<event.lands)continue;
    event.landed=true;
    const caster=game.players.find(player=>player.id===event.owner);
    if(!caster||caster.hp<=0||caster.room)continue;
    if(damageDebug.player){if(event.zone)traceDiskIntersection(game,'player',event.x,event.y,event.radius,event.zone.x,event.zone.y,event.zone.radius,'Starfall impact • zone intersection',caster);else traceCircle(game,'player',event.x,event.y,event.radius,'Starfall impact • center radius',caster);}
    for(const actor of getTargets(game,caster)){
      if(actor.hp>0&&!actor.room&&actor.faction!=='ally'&&!actor.unattackable&&
        (!event.zone||Math.hypot(actor.x-event.zone.x,actor.y-event.zone.y)<=event.zone.radius)&&
        !(actor.jumpHeight>30)&&Math.hypot(actor.x-event.x,actor.y-event.y)<=event.radius){
        hit(actor,event,caster);
      }
    }
    if(event.sound!==false)game.onSound?.('magic',event);
  }
}

function star(context,x,y,color){
  context.fillStyle=color;
  context.fillRect(Math.round(x)-2,Math.round(y),5,1);
  context.fillRect(Math.round(x),Math.round(y)-2,1,5);
}

function glow(c,x,y,r,color){
  const light=c.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,'#fff6cfbd');light.addColorStop(.33,color+'80');light.addColorStop(1,color+'00');
  c.fillStyle=light;c.fillRect(x-r,y-r,r*2,r*2);
}

export function drawStarfall(context,game,visible,foreground=false){
  const time=game.time;
  const players=foreground?[]:game.players.filter(player=>player.hp>0&&player.charge>.12&&!player.room&&!player.ui&&
    (player.bowAiming||player.holdingPosition)&&Object.values(player.equipment||{}).includes('redwood_starfall_staff'));
  const events=impacts(game);
  if(!events.length&&!players.length)return;
  context.save();
  const alpha=context.globalAlpha;
  for(const player of players){
    const target=starfallCircle(player);
    if(!visible(target,radius+14))continue;
    const {x,y}=target;
    const ready=player.charge>=chargedAt;
    context.globalAlpha=alpha*(ready?.84:.38);
    context.strokeStyle=ready?'#ddc9ff':'#a9a8ec';
    context.lineWidth=1.4;
    context.beginPath();
    context.arc(x,y,radius,0,Math.PI*2);
    context.stroke();
    context.globalAlpha=alpha*(ready?.16:.08);
    context.fillStyle='#9e8ce5';context.fill();
    context.globalAlpha=alpha*.65;
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4+time*.23;
      star(context,x+Math.cos(angle)*radius,y+Math.sin(angle)*radius,'#ebddff');
    }
  }
  if(!foreground){
    const zones=new Set(events.map(event=>event.zone));
    for(const zone of zones){
      if(!zone||time>zone.until+.24||!visible(zone,radius+10))continue;
      const {x,y}=zone;
      context.globalAlpha=alpha*Math.min(1,(zone.until+.24-time)/.24);
      context.beginPath();context.arc(x,y,radius,0,Math.PI*2);
      context.fillStyle='#7859e22d';context.fill();
      context.lineWidth=5;context.strokeStyle='#936eff51';context.stroke();
      context.lineWidth=1.4;context.strokeStyle='#e0ceff';context.stroke();
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6+time*.45;
        star(context,x+Math.cos(a)*radius,y+Math.sin(a)*radius,'#fff3c5');
      }
    }
    context.restore();return;
  }
  for(const impact of events){
    const {x,y,starts,lands,seed}=impact;
    if(time<starts||time>lands+.54||!visible(impact,195))continue;
    if(time<lands){
      const phase=(time-starts)/(lands-starts);
      const remaining=1-phase*(.5+.5*phase);
      const px=x+remaining*46,py=y-remaining*155;
      context.globalAlpha=alpha*.8;
      star(context,x,y,'#b4a4eb');
      for(let i=8;i>0;i--){
        context.globalAlpha=alpha*(1-i/9)*.77;
        const width=1+Math.floor((8-i)/4);
        context.fillStyle=i>3?'#a682dc':'#c7b8ff';
        context.fillRect(Math.round(px+i*1.15)-width/2,Math.round(py-i*3),width,5);
      }
      context.globalAlpha=alpha;
      glow(context,px,py,15,'#9277ff');
      context.fillStyle='#ffd97c';context.fillRect(Math.round(px)-2,Math.round(py)-2,5,5);
      star(context,px,py,'#ffffff');
      for(let n=1;n<=4;n++){
        const u=px+n*2+Math.sin(seed+n*7)*4;
        context.fillStyle=n%2?'#e6baff':'#fff2bc';
        context.fillRect(Math.round(u),Math.round(py-n*6),1,2);
      }
    }else{
      const phase=(time-lands)/.54;
      context.globalAlpha=alpha*(1-phase);
      const visualRadius=impact.radius*(impact.visualScale||1);
      glow(context,x,y,visualRadius*(1.4-phase*.55),'#ac85ff');
      context.strokeStyle='#ffdc92';context.lineWidth=2-phase;
      context.beginPath();context.ellipse(x,y,visualRadius*Math.sqrt(phase),visualRadius*.62*Math.sqrt(phase),0,0,Math.PI*2);context.stroke();
      for(let i=0;i<14;i++){
        const angle=i*2.39996+seed*.76,spread=phase*(15+i*2);
        const px=x+Math.cos(angle)*spread,py=y+Math.sin(angle)*spread*.7-Math.sin(phase*Math.PI)*(5+i);
        if(i%3===0)star(context,px,py,'#fff1cd');
        else{
          context.fillStyle=i%2?'#c4aeff':'#e2c8ff';
          context.fillRect(Math.round(px),Math.round(py),2,2);
        }
      }
    }
  }
  context.restore();
}
