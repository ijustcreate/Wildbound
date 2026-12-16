import {drawForestTree,drawBush} from './forest.mjs';
import {drawPlayer} from './player-motion.mjs';
import {drawVillager} from './villager-motion.mjs';
import {drawSpriteStackProp} from './sprite-stack-props.mjs';
import {stationLanternGlass} from './station-lantern-style.mjs';
import {COLORS,SPAWN,distance,blocked} from './studio-project.mjs';

function landscape(){
  const layer=document.createElement('canvas');
  layer.width=640;layer.height=360;
  const c=layer.getContext('2d');
  c.fillStyle='#274538';c.fillRect(0,0,640,360);
  let seed=312;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let y=0;y<360;y+=4)for(let x=0;x<640;x+=4){
    const r=Math.hypot((x-320)/248,(y-175)/104);
    const path=Math.abs(r-.8)<.13+rand()*.09 || y>230&&Math.abs(x-320)<29+rand()*8;
    c.fillStyle=(path?['#736343','#695b40','#726346']:['#39573a','#395438','#375239'])[Math.floor(rand()*3)];
    c.fillRect(x,y,4,4);
    if(rand()<.055){c.fillStyle=path?'#9b8457':'#71844c';c.fillRect(x,y,3,1);}
  }
  for(let i=0;i<25;i++){
    const x=i<15?i*46:i%2?6:634,y=i<15?46+rand()*16:80+(i-15)*31;
    drawForestTree(c,{kind:'tree',treeType:i%2?'oak':'pine',x,y,size:78,rootY:y,seed:117+i,procedural:true},1,{});
  }
  for(let i=0;i<24;i++)if(i<10||i>13)drawBush(c,{kind:'bush',x:15+i*27,y:360,size:32,seed:47+i},0,{});
  return layer;
}

export function nearest(scene,hero){
  return scene.objects.filter(o=>distance(o,hero)<=58).sort((a,b)=>distance(a,hero)-distance(b,hero))[0];
}

export function walk(scene,h,keys,dt){
  const dx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
  const dy=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
  h.walking=!!(dx||dy);
  if(!h.walking)return;
  h.faceX=dx;h.faceY=dy;
  const step=125*Math.min(dt,.05)/Math.hypot(dx,dy);
  for(const [axis,dir] of [['x',dx],['y',dy]]){
    const value=Math.round(h[axis]+dir*step);
    if(!blocked(scene,{...h,[axis]:value}))h[axis]=value;
  }
}

export function paintClearing(canvas,s,selection,run,time){
  const c=canvas.getContext('2d');
  c.imageSmoothingEnabled=false;
  canvas.backdrop??=landscape();
  c.drawImage(canvas.backdrop,0,0);
  c.fillStyle='#08163655';c.fillRect(0,0,640,360);
  const focus=run?nearest(s,run.hero)?.id:selection;
  const label=(x,y,text)=>{
    c.font='bold 11px system-ui';c.textAlign='center';
    const w=Math.min(154,c.measureText(text).width+12);
    x=Math.max(w/2,Math.min(640-w/2,x));
    c.fillStyle='#101c20ed';c.fillRect(x-w/2,y-12,w,17);
    c.fillStyle='#ffedba';c.fillText(text,x,y,w-8);
  };
  if(!run){
    c.strokeStyle='#efdfb04a';c.setLineDash([4,5]);c.strokeRect(48,72,544,250);c.setLineDash([]);
    label(SPAWN.x,SPAWN.y,'◇ Start');
  }
  const actors=[...s.objects];
  if(run)actors.push(run.hero);
  for(const o of actors.sort((a,b)=>a.y-b.y)){
    const {x,y}=o,chosen=focus===o.id&&o.kind!=='player';
    const color=o.color||s.color,lit=run?run.state.lit.includes(o.id):true;
    if(o.kind==='lantern'&&lit){
      const g=c.createRadialGradient(x,y-15,0,x,y-15,61);
      g.addColorStop(0,COLORS[color]+'99');g.addColorStop(1,COLORS[color]+'00');
      c.fillStyle=g;c.fillRect(x-61,y-76,122,122);
    }
    c.beginPath();c.ellipse(x,y,16,7,0,0,Math.PI*2);c.fillStyle='#09151d90';c.fill();
    if(chosen){c.strokeStyle='#ffe680';c.lineWidth=2;c.stroke();}
    c.save();c.translate(x,y);
    if(o.kind==='lantern'){
      const style={color,heading:.48};
      if(!lit)c.globalAlpha=.6;
      drawSpriteStackProp(c,'lantern',0,0,time,style);
      if(lit){
        const a=stationLanternGlass(style);c.fillStyle=COLORS[color];c.fillRect(a.x-2,a.y-3,5,7);
      }
    }else if(o.kind==='keeper')drawVillager(c,{villagerId:'april',faceX:0,faceY:1},time);
    else drawPlayer(c,{...o,animationAction:o.walking?'walk':'idle',playerFrame:time*(o.walking?10:3),equipment:{}},time);
    c.restore();
    if(chosen||(!run&&o.kind!=='player'))label(x,y+20,(run?'E · ':'')+o.name);
  }
}
