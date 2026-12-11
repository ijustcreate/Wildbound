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
    const inCircle=targets.filter(actor=>actor.hp>0&&!actor.room&&actor.faction!=='ally'&&!actor.unattackable&&
      Math.hypot(actor.x-site.x,actor.y-site.y)<radius-9).slice(0,4);
    for(let i=0;i<10;i++){
      const angle=i*2.39996+(player.id||0)*.71;
      const gap=i?Math.sqrt((i-.3)/10)*(radius-14):0;
      // The first stars track visible enemies in the circle at release.
      // The rest fill the circle and can be led onto moving targets.
      const x=inCircle[i]?.x??site.x+Math.cos(angle)*gap,y=inCircle[i]?.y??site.y+Math.sin(angle)*gap;
      const starts=time+i*.062;
      events.push({x,y,owner:player.id,starts,lands:starts+.34,radius:21,
        damage:Math.max(1,Math.round(damage*.56)),seed:i+(player.id||0)*17});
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
    for(const actor of getTargets(game,caster)){
      if(actor.hp>0&&!actor.room&&actor.faction!=='ally'&&!actor.unattackable&&
        !(actor.jumpHeight>30)&&Math.hypot(actor.x-event.x,actor.y-event.y)<=event.radius){
        hit(actor,event,caster);
      }
    }
    game.onSound?.('magic',event);
  }
}

function star(context,x,y,color){
  context.fillStyle=color;
  context.fillRect(Math.round(x)-2,Math.round(y),5,1);
  context.fillRect(Math.round(x),Math.round(y)-2,1,5);
}

export function drawStarfall(context,game,visible){
  const time=game.time;
  const players=game.players.filter(player=>player.hp>0&&player.charge>.12&&!player.room&&!player.ui&&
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
  for(const impact of events){
    const {x,y,starts,lands,seed}=impact;
    if(time<starts||time>lands+.54||!visible(impact,115))continue;
    if(time<lands){
      const phase=(time-starts)/(lands-starts);
      const px=x+(1-phase)*24,py=y-(1-phase)*96;
      context.globalAlpha=alpha*.8;
      star(context,x,y,'#b4a4eb');
      for(let i=8;i>0;i--){
        context.globalAlpha=alpha*(1-i/9)*.77;
        const width=1+Math.floor((8-i)/4);
        context.fillStyle=i>3?'#a682dc':'#c7b8ff';
        context.fillRect(Math.round(px+i*1.15)-width/2,Math.round(py-i*3),width,5);
      }
      context.globalAlpha=alpha;
      star(context,px,py,'#fff2c9');
    }else{
      const phase=(time-lands)/.54;
      context.globalAlpha=alpha*(1-phase);
      for(let i=0;i<9;i++){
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
