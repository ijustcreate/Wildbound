import {witnessReactions} from './wildbound-chess-crowd.mjs';
import {persona} from './wildbound-chess-roster.mjs';
import {unitCard} from './wildbound-chess-card.mjs';
import {chessTile,chessOutlines,kingBadge,pixelEdge} from './wildbound-chess-highlights.mjs';
import {chessScreenStep,CHESS_VIEW_STEP} from './wildbound-chess-view.mjs';
import {EndlessChess,cellKey,noise} from './wildbound-chess-endless.mjs';
import {kingRimPoint,drawKingBeacon} from './wildbound-chess-beacons.mjs';
import {drawMeadowPatch} from './meadow-art.mjs';
import {paintPineTier} from './forest-pine-art.mjs';
import {drawSoldier,wizardFrame,chessTiming,drawDefeat,drawReaction} from './wildbound-chess-armies.mjs';
import {ellipse} from './player-motion.mjs';
import {tickChessAudio} from './wildbound-chess-audio.mjs';

const W=40,H=28,cols=15,rows=14;
const clampZoom=value=>Math.min(2.5,Math.max(.55,value));
const names={p:'Pawn',n:'Knight',b:'Bishop',r:'Rook',q:'Queen',k:'King'};
const tiles=new Map();
function sprite(w,h,paint){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  paint(canvas.getContext('2d'));
  return canvas;
}
// The tabletop stays fixed. Only the meadow travels through its opening.
const cx=W*cols/2,cy=H*rows/2,rxTable=280,ryTable=160;
const taper=y=>1+.095*y/ryTable;
const rimDistance=(x,y)=>Math.hypot(x/rxTable,y/ryTable);
function tabletop(){
  return sprite(cx*2,cy*2,c=>{
    function disc(dx,dy,drop,paint){
      const rx=rxTable+dx,ry=ryTable+dy;
      for(let y=-ry;y<=ry;y++){
        const span=Math.round(rx*Math.sqrt(1-(y/ry)**2));
        c.fillStyle=paint;c.fillRect(cx-span,cy+y+drop,span*2,1);
      }
    }
    disc(17,10,15,'#30221e');
    disc(16,9,13,'#614032');
    disc(16,9,10,'#8c593b');
    disc(16,9,8,'#50362b');
    disc(16,9,6,'#9f6743');
    disc(17,10,1,'#402d24');
    disc(15,8,0,'#b3794d');
    disc(13,7,0,'#ebc68a');
    disc(11,6,0,'#c69867');
    disc(4,3,0,'#754732');
    disc(2,1,0,'#3e3523');
    for(let i=0;i<32;i++){
      const t=i*Math.PI/16,x=Math.round(cx+289*Math.cos(t)),y=Math.round(cy+165*Math.sin(t));
      // Inlaid compass points and short facets on the front bevel.
      if(i>0&&i<16){
        const lip=Math.round(cy+169*Math.sin(t))+9;
        const edge=Math.round(cx+296*Math.cos(t));
        c.fillStyle='#4b3026';c.fillRect(edge-1,lip-5,2,10);
        c.fillStyle='#cd945e';c.fillRect(edge+1,lip-4,1,7);
      }
      if(i%4===0){
        for(const [r,paint] of [[6,'#553123'],[5,'#ecc180'],[3,'#226251'],[2,'#73cbaa']]){
          c.fillStyle=paint;
          for(let j=-r;j<=r;j++){
            const half=r-Math.abs(j);
            c.fillRect(x-half,y+j,2*half+1,1);
          }
        }
        c.fillStyle='#fff4bd';c.fillRect(x-1,y-2,2,2);
        continue;
      }
      c.fillStyle='#6a4430';c.fillRect(x-2,y-1,5,4);
      c.fillStyle='#f4cf8e';c.fillRect(x-1,y-1,3,3);
      c.fillStyle='#fff2bc';c.fillRect(x-1,y-1,2,1);
    }
  });
}
function grass(x,y,seed){
  const tone=(x+y)&1,variant=noise(seed,x,y)%12,key=variant*2+tone;
  if(!tiles.has(key)){
    const patch=sprite(80,56,c=>drawMeadowPatch(c,0,0,80,56,variant+17));
    tiles.set(key,sprite(20,14,c=>{
      c.drawImage(patch,0,0,20,14);
      c.fillStyle=tone?'#19463080':'#e3ee888c';
      c.fillRect(0,0,20,14);
    }));
  }
  return tiles.get(key);
}
const pines=['#162d27','#1c3e30','#1d4b33','#245d3c','#377747','#57944a','#86b557','#c4d868'];
function obstacle(kind,v){
  const id=kind+v;
  const tree=kind==='tree';
  if(!tiles.has(id))tiles.set(id,sprite(tree?76:40,tree?82:42,c=>{
    if(tree){
      c.fillStyle='#302720';c.fillRect(33,42,10,36);c.fillRect(30,75,16,3);
      c.fillStyle='#965533';c.fillRect(34,49,6,27);c.fillRect(32,75,4,2);
      c.fillStyle='#df9752';c.fillRect(35,56,2,16);
      for(let j=0;j<5;j++)paintPineTier(c,38,54-j*10,30-j*5,11,pines,v+j,{top:j===4});
    }else{
      const shades=['#263835','#48575a','#78817e','#a6a99a','#ded9b0'];
      const poly=(i,coords)=>{
        c.fillStyle=shades[i];c.beginPath();
        for(const [x,y] of coords)c.lineTo(x,y);
        c.fill();
      };
      poly(0,[[4,34],[7,24],[15,17],[24,16],[33,23],[35,34],[27,39],[10,38]]);
      poly(1,[[6,33],[12,23],[24,18],[31,24],[33,33],[25,37],[11,36]]);
      poly(2,[[6,32],[8,25],[16,18],[24,18],[19,33],[11,36]]);
      poly(3,[[8,25],[16,18],[24,18],[28,23],[17,28]]);
      poly(4,[[9,25],[16,18],[23,18],[15,21]]);
      ellipse(c,29,35,5,3,shades[2]);ellipse(c,28,33,3,1,shades[4]);
      c.fillStyle='#83ad4d';c.fillRect(12+v,23,5,2);c.fillRect(11+v,25,3,3);
    }
  }));
  return tiles.get(id);
}
const element=(tag,cls,label)=>{
  const node=document.createElement(tag);
  node.className=cls;
  if(label)node.textContent=label;
  return node;
};

export function openEndless(state,leave){
  const root=element('section','wb-endless');
  const stage=element('div','wb-endless-table');
  const overhead=204; // Headroom for the tallest pine at 250% zoom.
  const canvas=element('canvas','wb-chess-canvas');
  canvas.width=W*cols*2;canvas.height=(H*rows+overhead)*2;canvas.tabIndex=0;
  canvas.setAttribute('aria-label','Endless chess field. Rim crowns point to offscreen kings: blue is yours, red is the enemy.');
  canvas.title='Rim crowns: blue = your king · red = enemy king';
  const surface=canvas.getContext('2d');
  const ground=document.createElement('canvas');
  ground.width=canvas.width;ground.height=H*rows*2;
  const c=ground.getContext('2d'),table=tabletop();
  const inset=sprite(2*cx,2*cy,ctx=>{
    ctx.translate(cx,cy);ctx.scale(rxTable,ryTable);
    const shade=ctx.createRadialGradient(0,0,.8,0,0,1);
    shade.addColorStop(0,'#17291500');shade.addColorStop(.85,'#17291542');shade.addColorStop(1,'#17291599');
    ctx.fillStyle=shade;ctx.beginPath();ctx.arc(0,0,1,0,2*Math.PI);ctx.fill();
  });
  // Reuse a native-size sprite buffer for soft, local cutaways around figures.
  const cutout=sprite(76,82,()=>{}),brush=cutout.getContext('2d');
  c.imageSmoothingEnabled=surface.imageSmoothingEnabled=false;
  const shadows=document.createElement('canvas');
  shadows.width=canvas.width;shadows.height=ground.height;
  const mask=shadows.getContext('2d');
  mask.imageSmoothingEnabled=false;
  const dock=element('div','wb-chess-dock'), info=element('div','wb-endless-info');
  const title=element('strong','','Wizard Chess Endless'),status=element('span',''),score=element('b','');
  info.append(title,score);
  status.setAttribute('role','status');
  const actions=element('div','wb-chess-actions'),help=element('p','wb-chess-help');
  const reward=element('div','wb-chess-actions');
  dock.append(info,status,reward,actions,help);
  stage.append(canvas);root.append(stage);
  const card=unitCard(root,true);
  root.append(dock);
  state.dialog.append(root);
  let hover,game,focus,selected,moves,origin,action,frame,deadline=0,threats,last;
  let angle=0,stop=0,spin,saveTimer,confirmTimer,zoom=1;
  const saved=state.hero?.field?.endlessChess;
  const position=pos=>pos&&Number.isFinite(pos.x)&&Number.isFinite(pos.y)?{x:pos.x,y:pos.y}:null;
  function save(){
    clearTimeout(saveTimer);
    if(!state.hero)return;
    state.hero.field??={};
    state.hero.field.endlessChess={...game.save(),view:{origin:position(origin),focus:position(focus),
      selected:position(selected),last:last&&{...position(last),from:position(last.from)},stop,zoom}};
    state.world?.persist?.();
  }
  function button(parent,text,fn){
    const b=element('button','',text);b.type='button';b.addEventListener('click',fn);
    parent.append(b);return b;
  }
  function center(pos){
    focus={x:pos.x,y:pos.y};
    origin={x:focus.x+.5,y:focus.y+.5};
    refresh();
  }
  function reset(){
    game=state.endlessWorld=new EndlessChess();
    zoom=1;origin={x:4,y:4};focus={x:4,y:6};action=selected=last=null;
    reward.replaceChildren();
    canvas.focus({preventScroll:true});refresh();save();
  }
  button(actions,'My king',()=>{if(game.king('w'))center(game.king('w'));canvas.focus({preventScroll:true});});
  button(actions,'Enemy king',()=>{if(game.king('b'))center(game.king('b'));canvas.focus({preventScroll:true});});
  function rotate(delta){
    stop=(stop+delta+8)%8;
    spin={start:performance.now(),from:angle,to:(spin?.to??angle)+delta*CHESS_VIEW_STEP};
    drag=null;
    canvas.focus({preventScroll:true});refresh();
  }
  button(actions,'↶',()=>rotate(-1)).setAttribute('aria-label','Rotate left (Q)');
  button(actions,'↷',()=>rotate(1)).setAttribute('aria-label','Rotate right (E)');
  const restart=button(actions,'New world',()=>{
    if(confirmTimer){
      clearTimeout(confirmTimer);confirmTimer=null;restart.textContent='New world';reset();
    }else{
      restart.textContent='Reset game?';
      confirmTimer=setTimeout(()=>{restart.textContent='New world';confirmTimer=null;},3500);
    }
  });
  button(actions,'Back to chess',leave);
  let hintSource;
  const checkers=new Set();
  function refresh(){
    if(!moves||hintSource!==selected){
      hintSource=selected;
      moves=new Map((selected?game.moveHints(selected):[]).map(m=>[cellKey(m.x,m.y),m]));
    }
    checkers.clear();
    threats=game.threats('w',checkers);
    if(!game.over)game.threats('b',checkers);
    const king=game.king('w'),u=selected||game.at(focus.x,focus.y);
    const danger=king && threats.has(cellKey(king.x,king.y));
    let label=u?(u.side==='w'?'Your ':'Enemy ')+names[u.role]:game.terrain(focus.x,focus.y)||'Meadow';
    if(selected&&'qrb'.includes(selected.role))label+=' · Range '+(selected.role==='q'?10:7);
    if(u?.role==='p')label+=game.cooldown(u)?' · Sprint in '+game.cooldown(u):' · Sprint ready';
    status.textContent=action?(action.u.side==='w'?'Your move':'Enemy move')+' · '+names[action.u.role]:
      game.over?'Defeat · Your king was captured':game.recover?'Enemy king captured! Choose a fallen unit to return':
      (danger?'King in danger!   ':'')+label+'   ('+focus.x+', '+focus.y+')';
    status.dataset.warning=String(!!danger||game.over);
    help.textContent=game.recover&&!action?'Reinforcement appears beside your king':selected?.role==='p'?
      'Move straight in any direction · Capture diagonally · Sprint rests for 3 turns':
      state.controller?'D-pad move · Right stick pan · LT / RT rotate · LB / RB controls · Back cancel':
      'Wheel zoom · Drag to explore · Q / E rotate · Enter select · Esc back';
    reward.hidden=!game.recover||!!action;
    if(!reward.hidden && !reward.children.length){
      let index=0;
      const choose=delta=>{
        index=(index+delta+game.lost.length)%game.lost.length;
        const {role,slot}=game.lost[index];
        revive.textContent='Return '+persona('w',slot).name+' · '+names[role];
      };
      const revive=button(reward,'',()=>{
        if(game.restore(game.lost[index].slot)){
          reward.replaceChildren();canvas.focus({preventScroll:true});center(game.king('w'));save();
        }
      });
      if(game.lost.length>1){
        button(reward,'Previous',()=>choose(-1));
        button(reward,'Next',()=>choose(1));
      }
      choose(0);revive.focus();
    }
    updateScore();
    cameraChanged();
  }
  function updateScore(){
    score.textContent='Turn '+game.round+'   •   Crowns '+game.crowns+'   •   Fallen '+game.lost.length+'   •   '+Math.round(zoom*100)+'%';
  }
  function cameraChanged(){
    hover=null;
    clearTimeout(saveTimer);saveTimer=setTimeout(save,400);
    deadline=0;
  }
  // Project grid coordinates first. Figures stay upright in screen space.
  function project(x,y){
    const dx=x-origin.x,dy=y-origin.y,cs=Math.cos(angle),sn=Math.sin(angle);
    return [cols/2+dx*cs-dy*sn,rows/2+dx*sn+dy*cs];
  }
  function inverse(dx,dy){
    return [dx*Math.cos(angle)+dy*Math.sin(angle),dy*Math.cos(angle)-dx*Math.sin(angle)];
  }
  function follow(x,y){
    const [a,b]=project(x+.5,y+.5);
    const u=a-cols/2,v=b-rows/2;
    const distance=rimDistance(u*W*zoom,v*H*zoom);
    if(distance<=.74)return;
    const shift=1-.74/distance;
    const [dx,dy]=inverse(u*shift,v*shift);
    origin.x+=dx;origin.y+=dy;
  }
  function navigate(across,down){
    const [dx,dy]=chessScreenStep(stop*CHESS_VIEW_STEP,across,down);
    focus.x+=dx;focus.y+=dy;
    follow(focus.x,focus.y);
    refresh();
  }
  function start(move){
    if(!move){refresh();save();return;}
    const {u,from,x,y,target}=move;
    const timing=chessTiming({piece:u.piece,capture:target?.piece},true,Math.hypot(x-from.x,y-from.y));
    const witnesses=target?witnessReactions([...game.units.values()].filter(other=>
      other.side===target.side&&Math.max(Math.abs(other.x-x),Math.abs(other.y-y))===1
    ),Math.floor(Math.random()*0x7fffffff)):[];
    action={...move,timing,witnesses,start:performance.now(),duration:Math.min(1800,timing.duration)};
    const rate=action.duration/timing.duration;
    action.chessAudio={wizard:true,capture:!!target,cast:timing.cast,charge:timing.charge,started:action.start,
      duration:action.duration,hit:timing.hit*rate,occupy:timing.occupy*rate};
    last=move;
    follow(x,y);
    refresh();save();
  }
  function select(){
    if(game.over||game.recover||action||game.turn!=='w')return;
    const own=game.at(focus.x,focus.y);
    if(own?.side==='w')selected=selected===own?null:own;
    else if(selected&&moves.has(cellKey(focus.x,focus.y))){
      const u=selected;selected=null;
      return start(game.play(u,focus.x,focus.y));
    }else selected=null;
    refresh();
  }
  const point=({x,y})=>{
    const [a,b]=project(x+.5,y+.5);
    return [a*W,b*H+9];
  };

  function render(now){
    const inspect=hover??focus;
    const unit=!action&&game.at(inspect.x,inspect.y);
    const danger=unit?.side==='w'&&(state.showThreats||unit.role==='k')&&threats.has(cellKey(unit.x,unit.y));
    card.show(unit?.piece,unit&&state.teams[unit.side],inspect.y,unit?game.cooldown(unit):0,
      Math.round(angle/CHESS_VIEW_STEP),now,danger,unit?.slot,unit?.side==='b'?game.crowns:0);
    const objects=[],cells=[];
    const cs=Math.cos(angle),sn=Math.sin(angle);
    // Apply the same camera to terrain, upright figures, effects and shadow silhouettes.
    for(const layer of [c,mask]){
      layer.setTransform(1,0,0,1,0,0);
      layer.clearRect(0,0,canvas.width,canvas.height);
      layer.setTransform(2*zoom,0,0,2*zoom,W*cols*(1-zoom),H*rows*(1-zoom));
    }
    const rx=cols/2/zoom,ry=rows/2/zoom,radius=Math.ceil(Math.hypot(rx+1.5,ry+3)+1);
    c.save();
    c.translate(W*cols/2,H*rows/2);
    c.transform(cs,sn*H/W,-sn*W/H,cs,0,0);
    for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){
      const x=Math.floor(origin.x)+i,y=Math.floor(origin.y)+j;
      const [a,b]=project(x+.5,y+.5);
      if(Math.abs(a-cols/2)>rx+1.5||b<rows/2-ry-1||b>rows/2+ry+3)continue;
      const px=(x-origin.x)*W,py=(y-origin.y)*H;
      c.drawImage(grass(x,y,game.seed),px-.4,py-.4,W+.8,H+.8);
      cells.push({x,y,px,py,a,b});
    }
    // Scatter small clumps across the meadow seams, below all move cues.
    for(const {x,y,px,py} of cells){
      const h=noise(game.seed+13,x,y);
      const light=(x+y)%2===0;
      for(let i=0;i<4;i++){
        const bits=h>>>(i*6);
        if(bits%4===0)continue;
        const tx=px+(i<2?3+i*18+bits%16:bits%3-1),ty=py+(i<2?bits%3-1:4+(i-2)*13+bits%10);
        c.fillStyle=light?'#99bd58':'#407847';
        c.fillRect(tx-2,ty-1,5,2);c.fillRect(tx-3,ty-2,2,2);c.fillRect(tx+2,ty-2-bits%2,1,3);
        c.fillStyle=light?'#cae276':'#74a34d';c.fillRect(tx,ty-2-(bits%3),1,3);
      }
    }
    c.restore();
    let selectedOutline,cursorOutline;
    const tile=(x,y)=>{
      const [u,v]=project(x,y);
      return [u*W,v*H];
    };
    for(const {x,y,a,b} of cells){
      const key=cellKey(x,y),terrain=game.terrain(x,y),hint=moves.get(key),unit=game.at(x,y);
      const chosen=!!unit&&unit===selected,cursor=focus.x===x&&focus.y===y&&document.activeElement===canvas;
      const threatened=unit?.side==='w'&&state.showThreats&&threats.has(key);
      const checking=!action&&checkers.has(unit);
      const recent=last&&(last.x===x&&last.y===y||last.from.x===x&&last.from.y===y);
      if(chosen||cursor||threatened||checking||recent||hint){
        const points=[tile(x,y),tile(x+1,y),tile(x+1,y+1),tile(x,y+1)];
        chessTile(c,points,[a*W,b*H],{checking,threatened,selected:chosen,hint,capture:hint?.target,recent,grass:true});
        if(chosen)selectedOutline=points;
        if(cursor)cursorOutline=points;
      }
      const at={x:a*W,y:b*H+9};
      if(terrain){
        const h=noise(game.seed+73,x,y),tree=terrain==='tree';
        const size=(tree ? .8 : .69)+(h%7)*.065;
        objects.push({...at,key,tree,size,sprite:obstacle(terrain,(h>>>5)%4)});
      }
      if(unit&&unit!==action?.u)objects.push({...at,u:unit,direction:((unit.side==='w'?4:0)+Math.round(angle/CHESS_VIEW_STEP)+8)%8,idle:Math.floor((now/2600+noise(1,x,y)%11/11)%1*16)/16});
    }
    chessOutlines(c,selectedOutline,cursorOutline);
    let impact;
    if(action){
      const {u,target,from,timing,start,duration}=action;
      const age=Math.max(0,now-start)*timing.duration/duration;
      const to=point(action);
      const {actor,victim}=wizardFrame(point(from),to,to,age,timing);
      objects.push({u,...actor});
      if(victim)objects.push({u:target,x:to[0],y:to[1],...victim});
      if(target&&age>=timing.hit)impact=()=>drawDefeat(surface,to,age-timing.hit,state.teams[target.side]);
    }
    objects.sort((a,b)=>a.y-b.y||Number(!!b.sprite)-Number(!!a.sprite));
    function visibility(x,y){
      const depth=(y-9-cy)*zoom,across=(x-cx)*zoom*taper(depth);
      return rimDistance(across,depth)<=1 ? 1 : 0;
    }
    const units=objects.filter(o=>o.u&&visibility(o.x,o.y));
    function terrainSprite(o){
      let masked=false;
      for(const u of units){
        const depth=o.y-u.y;
        if(depth<=.01||depth>o.height)continue;
        const dx=(u.x-cx)*taper((u.y-9-cy)*zoom)-(o.x-cx)*taper((o.y-9-cy)*zoom);
        if(Math.abs(dx)>o.width/2+14)continue;
        if(!masked){
          brush.clearRect(0,0,cutout.width,cutout.height);
          brush.drawImage(o.sprite,0,0);
          masked=true;
        }
        // Only transparent where the canopy actually crosses the figure.
        brush.save();
        brush.globalCompositeOperation='destination-out';
        brush.globalAlpha=Math.min(1,depth/9);
        brush.scale(o.sprite.width/o.width,o.sprite.height/o.height);
        brush.translate(o.width/2+dx,-o.top-depth-13);
        brush.scale(u.u.role==='n'?21:17,22);
        const halo=brush.createRadialGradient(0,0,.48,0,0,1.15);
        halo.addColorStop(0,'#000e');halo.addColorStop(1,'#0000');
        brush.fillStyle=halo;brush.fillRect(-1.2,-1.2,2.4,2.4);
        brush.restore();
      }
      return masked?cutout:o.sprite;
    }
    for(const o of objects)if(o.sprite){
      o.width=Math.round(o.size*o.sprite.width);
      o.height=Math.round(o.size*o.sprite.height);
      o.top=Math.round((5-o.sprite.height)*o.size);
    }
    for(const o of objects){
      const alpha=visibility(o.x,o.y);
      if(!alpha)continue;
      mask.save();mask.globalAlpha=alpha;mask.translate(o.x,o.y);
      mask.transform(1,0,-.45*cs-.4*sn,.28*cs-.315*sn,0,0);
      if(o.sprite)mask.drawImage(o.sprite,-o.width/2,o.top,o.width,o.height);
      else if(state.dynamicShadows)drawSoldier(mask,{...o,x:0,y:0,piece:o.u.piece,spell:null},state.teams[o.u.side],true);
      mask.restore();
    }
    mask.setTransform(1,0,0,1,0,0);
    mask.globalCompositeOperation='source-in';
    mask.fillStyle='#16213573';
    mask.fillRect(0,0,canvas.width,canvas.height);
    mask.globalCompositeOperation='source-over';
    c.save();
    c.setTransform(1,0,0,1,0,0);
    c.drawImage(shadows,0,0);
    c.restore();
    surface.setTransform(2,0,0,2,0,2*overhead);
    surface.clearRect(0,-overhead,2*cx,2*cy+overhead);
    surface.drawImage(table,0,0);
    // Narrow distant rows of the ground and its shadows together. Never
    // stretch figures with the texture, just project their contact points.
    for(let y=-ryTable;y<=ryTable;y++){
      const half=Math.round(rxTable*Math.sqrt(1-(y/ryTable)**2));
      if(!half)continue;
      const source=half/taper(y);
      surface.drawImage(ground,2*(cx-source),2*(cy+y),4*source,2,cx-half,cy+y,2*half,1);
    }
    surface.drawImage(inset,0,0);
    function atFoot(x,y){
      const depth=(y-cy)*zoom,across=(x-cx)*zoom*taper(depth-9*zoom);
      const alpha=visibility(x,y);
      if(!alpha)return false;
      surface.setTransform(2*zoom,0,0,2*zoom,2*(cx+across-x*zoom),2*(overhead+cy+depth-y*zoom));
      surface.globalAlpha=alpha;
      return true;
    }
    for(const o of objects){
      if(!atFoot(o.x,o.y))continue;
      if(o.sprite){
        surface.drawImage(terrainSprite(o),0,0,o.sprite.width,o.sprite.height,
          Math.round(o.x-o.width/2),Math.round(o.y+o.top),o.width,o.height);
      }
      else drawSoldier(surface,{...o,piece:o.u.piece},state.teams[o.u.side]);
    }
    if(impact){
      if(atFoot(...point(action)))impact();
      const elapsed=(now-action.start)*action.timing.duration/action.duration-action.timing.hit;
      for(const {unit,roll} of action.witnesses){
        const pos=point(unit);
        if(atFoot(...pos))drawReaction(surface,pos,elapsed,roll,pos[0]<cx?0:7);
      }
    }
    if(!action&&checkers.size){
      for(const side of ['w','b']){
        const king=game.king(side);
        if(!king||![...checkers].some(u=>u.side!==side))continue;
        const [x,y]=point(king);
        if(!atFoot(x,y))continue;
        const top=Math.max(y-47,cy-(cy-5)/zoom);
        const clear=bx=>!units.some(o=>o.u!==king&&Math.abs(o.x-bx)<16&&o.y>top&&o.y<top+43);
        const bx=[x,x+17,x-17].find(clear)??x;
        if(bx!==x)pixelEdge(surface,[x,top+13],[bx,top+9],'#842438',2);
        kingBadge(surface,bx,top);
      }
    }
    surface.globalAlpha=1;
    surface.setTransform(2,0,0,2,0,2*overhead);
    const beacons=[];
    for(const side of ['w','b']){
      const king=game.king(side);
      if(!king)continue;
      const actor=objects.find(o=>o.u===king);
      const [x,y]=actor?[actor.x,actor.y-9]:point(king).map((v,i)=>v-(i?9:0));
      const rim=kingRimPoint((x-cx)*zoom,(y-cy)*zoom);
      if(rim)beacons.push({...rim,side});
    }
    // Keep both crowns readable when both kings lie along the same bearing.
    if(beacons.length===2&&Math.hypot(beacons[0].x-beacons[1].x,beacons[0].y-beacons[1].y)<23){
      const mid=Math.atan2(beacons[0].y/164,beacons[0].x/287);
      beacons.forEach((b,i)=>{
        b.bearing={x:b.x,y:b.y};
        const t=mid+(i?1:-1)*.075;
        b.x=287*Math.cos(t);b.y=164*Math.sin(t);
      });
    }
    for(const beacon of beacons)drawKingBeacon(surface,cx+beacon.x,cy+beacon.y,beacon.side,beacon.bearing??beacon);
  }
  function step(now){
    if(action)tickChessAudio(state.world?.trainAudio,action.chessAudio,null,now);
    if(action&&now-action.start>=action.duration){
      const won=action.target?.role==='k'&&action.u.side==='w';
      action=null;
      if(won&&!game.recover)center(game.king('b'));
      if(game.turn==='b'&&!game.over)start(game.reply());
      else refresh();
    }
    if(spin){
      const t=Math.max(0,Math.min(1,(now-spin.start)/300));
      angle=spin.from+(spin.to-spin.from)*t*t*(3-2*t);
      if(t===1){spin=null;angle=stop*CHESS_VIEW_STEP;}
      deadline=0;
    }
    if(action||now>=deadline){render(now);deadline=now+120;}
    frame=requestAnimationFrame(step);
  }
  const back=()=>{
    if(selected){selected=null;refresh();}
    else if(document.activeElement!==canvas&&!game.recover)canvas.focus({preventScroll:true});
    else leave();
  };
  const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  root.addEventListener('keydown',e=>{
    if(!e.repeat&&['KeyQ','KeyE'].includes(e.code)){e.preventDefault();rotate(e.code==='KeyQ'?-1:1);}
  });
  canvas.addEventListener('keydown',e=>{
    if(arrows[e.key]){e.preventDefault();navigate(...arrows[e.key]);}
    if(e.key==='Enter'||e.key===' '){e.preventDefault();select();}
  });
  let drag;
  const screen=e=>{
    const r=stage.getBoundingClientRect(),scale=zoom*Math.min(r.width/(W*cols),r.height/(H*rows));
    const x=(e.clientX-r.left-r.width/2)/scale,y=(e.clientY-r.top-r.height/2)/scale;
    return {inside:rimDistance(x*zoom,y*zoom)<=1,offset:inverse(x/W/taper(y*zoom),y/H)};
  };
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    e.stopPropagation();
    if(drag||!e.deltaY)return;
    const pixels=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?canvas.clientHeight:1);
    const nextZoom=clampZoom(zoom*Math.pow(1.16,-Math.max(-3,Math.min(3,pixels/100))));
    if(nextZoom===zoom)return;
    // The point beneath the mouse remains stationary, including at diagonal stops.
    const {offset:[a,b],inside}=screen(e);
    if(!inside)return;
    const shift=1-zoom/nextZoom;
    origin.x+=a*shift;origin.y+=b*shift;
    zoom=nextZoom;updateScore();
    cameraChanged();
  },{passive:false});
  canvas.onpointerdown=e=>{
    const {offset:[a,b],inside}=screen(e);
    if(!inside||spin||e.button!==0)return;
    canvas.focus({preventScroll:true});
    if(e.isTrusted)canvas.setPointerCapture(e.pointerId);
    drag={a,b,...origin};
  };
  canvas.onpointerleave=()=>{hover=null;};
  canvas.onpointermove=e=>{
    if(!drag){
      if(!spin&&e.pointerType!=='touch'){
        const {inside,offset:[a,b]}=screen(e);
        hover=inside?{x:Math.floor(origin.x+a),y:Math.floor(origin.y+b)}:null;
      }
      return;
    }
    hover=null;
    const [a,b]=screen(e).offset,dx=drag.a-a,dy=drag.b-b;
    if(!drag.moved&&Math.hypot(dx,dy)*zoom<.13)return;
    drag.moved=true;
    origin={x:drag.x+dx,y:drag.y+dy};deadline=0;
  };
  canvas.onpointercancel=()=>{if(drag){origin={x:drag.x,y:drag.y};drag=null;refresh();}};
  canvas.onpointerup=()=>{
    if(drag&&!drag.moved){
      focus={x:Math.floor(origin.x+drag.a),y:Math.floor(origin.y+drag.b)};
      select();
    }else if(drag){
      focus={x:Math.floor(origin.x),y:Math.floor(origin.y)};
      refresh();
    }
    drag=null;
  };
  let held,next=0,lastPoll=0;
  function controller(pad,previous,mapping){
    const now=performance.now(),dt=Math.min(50,now-lastPoll)/1000;
    lastPoll=now;
    const edge=i=>pad.buttons[i]?.pressed&&!previous[i];
    if(edge(6)||edge(7))return rotate(edge(6)?-1:1);
    if(edge(mapping.back))return back();
    const list=[canvas,...reward.querySelectorAll('button'),...actions.querySelectorAll('button')];
    const index=Math.max(0,list.indexOf(document.activeElement));
    const cycle=d=>list[(index+d+list.length)%list.length].focus();
    if(edge(4)||edge(5))return cycle(edge(4)?-1:1);
    if(edge(mapping.confirm)){
      if(index)return list[index].click();
      // After scouting, reveal an off-screen cursor before committing a move.
      const [a,b]=project(focus.x+.5,focus.y+.5);
      if(rimDistance((a-cols/2)*W*zoom,(b-rows/2)*H*zoom)>.9)return center(focus);
      return select();
    }
    const [x,y,rx=0,ry=0]=pad.axes;
    const magnitude=Math.hypot(rx,ry);
    if(!index&&!drag&&magnitude>.2){
      const speed=10*dt*((Math.min(1,magnitude)-.2)/.8)**1.5/(zoom*magnitude);
      const [across,down]=inverse(rx*speed,ry*speed);
      origin.x+=across;origin.y+=down;
      cameraChanged();
    }
    const dx=pad.buttons[14]?.pressed?-1:pad.buttons[15]?.pressed?1:Math.abs(x)>.55?Math.sign(x):0;
    const dy=pad.buttons[12]?.pressed?-1:pad.buttons[13]?.pressed?1:Math.abs(y)>.55?Math.sign(y):0;
    if(!dx&&!dy){held=null;return;}
    const dir=dx+3*dy;
    if(held===dir&&now<next)return;
    next=now+(held===dir?110:280);held=dir;
    if(index)cycle(dx||dy);else navigate(dx,dy);
  }
  game=state.endlessWorld??EndlessChess.load(saved);
  if(game){
    state.endlessWorld=game;
    const view=saved?.view;
    canvas.focus({preventScroll:true});
    if(position(view?.origin)&&position(view.focus)){
      origin=position(view.origin);focus=position(view.focus);
      if(Number.isFinite(view.zoom))zoom=clampZoom(view.zoom);
      if(Number.isInteger(view.stop)&&view.stop>=0&&view.stop<8)stop=view.stop;
      angle=stop*CHESS_VIEW_STEP;
      if(position(view.last)&&position(view.last.from))last=view.last;
      if(position(view.selected)&&game.turn==='w')selected=game.at(view.selected.x,view.selected.y);
      refresh();
    }else center(game.king('w')||game.king('b'));
    if(!game.over&&game.turn==='b')start(game.reply());
  }else reset();
  step(performance.now());
  return {controller,back,destroy(){save();clearTimeout(confirmTimer);cancelAnimationFrame(frame);root.remove();}};
}
