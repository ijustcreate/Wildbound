// Jungle Jump uses a 256 x 144 backing store. Snap parallax layers independently.
function brush(g){
  return (color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h);};
}
export function drawValley(g,camera,time,cave){
  const box=brush(g);
  const sky=cave?['#12142e','#1a2042','#222d52','#293c5b']:['#62abc8','#83cfda','#b5e5d7','#fff0bd'];
  const gradient=g.createLinearGradient(0,15,0,106);
  sky.forEach((color,i)=>gradient.addColorStop(i/3,color));
  box(gradient,0,0,256,144);
  if(!cave){
    const x=203-camera*.015;
    for(const [width,height,color] of [[26,14,'#ffefb4'],[20,22,'#ffefb4'],[16,18,'#fffbd9'],[20,12,'#fffbd9']])
      box(color,x-width/2,41-height/2,width,height);
    for(const [start,y,w] of [[35,45,37],[142,29,62],[225,48,29],[322,34,58],[405,40,45]]){
      const px=(start+460-(camera*.1+time*3)%460)%460-65;
      box('#fff6d9',px,y,w,3);box('#fff6d9',px+8,y-4,w-16,5);
      if(w>35)box('#fff6d9',px+14,y-7,12,4);
    }
  }
  // Sample continuous ridgelines in world space. Continue them below the
  // play floor so an opening reveals the same valley as the sky above it.
  for(let layer=0;layer<3;layer++){
    const offset=Math.floor(camera*[.10,.23,.43][layer]);
    const fill=(cave?['#253557','#182443','#0e1832']:['#82bfb4','#438f88','#276465'])[layer];
    const rim=(cave?['#334568','#254068','#1b3051']:['#9bd2bc','#61a488','#387b6e'])[layer];
    for(let u=offset-offset%3;u<offset+256;u+=3){
      const n=u+layer*417;
      const ridge=13*Math.sin(n*.031)+7*Math.sin(n*.074)+3*Math.sin(n*.19);
      const y=Math.round(75+layer*22+ridge);
      box(fill,u-offset,y,3,144-y);
      box(rim,u-offset,y,3,2);
    }
    // Place landmarks along the middle ridge without repeating a strip.
    if(layer===1)for(const [u,y,w] of [[62,82,8],[275,72,14],[419,85,6],[646,68,11]]){
      const x=u-offset;
      if(x<-24||x>265)continue;
      if(cave){
        box('#213758',x-4,y-30,w+8,92);box('#142541',x,y-35,w,96);
        for(let j=0;j<3;j++)box('#437696',x+2+j*3,y-20+j*9,2,5);
      }else{
        box('#438f88',x-4,y-2,w+8,67);
        box('#7bcaca',x,y,w,64);box('#aae1d4',x+1,y,2,64);
        for(let j=0;j<3;j++)box('#c3ede0',x+w-3,y+(time*21+j*15)%45,2,5);
      }
    }
    for(let i=Math.floor(offset/47)-1;i*47<offset+270;i++){
      const r=Math.abs(Math.sin(i*157+layer*37+1)*217)|0;
      const u=i*47+r%27,n=u+layer*417,x=u-offset;
      const y=Math.round(75+layer*22+13*Math.sin(n*.031)+7*Math.sin(n*.074)+3*Math.sin(n*.19));
      if(cave){
        const h=6+r%24;
        for(let j=0;j<5;j++){
          const w=2+j*2;
          box(fill,x-j,y-h+Math.floor(j*h/5),w,Math.ceil(h/5)+4);
          box(rim,x-j,y-h+Math.floor(j*h/5),1,Math.ceil(h/5));
          const length=9+r%27+layer*3;
          box(fill,x+14+j,15,12-j*2,Math.floor(length*(.35+.16*j)));
        }
      }else if(r%4){
        const h=6+r%19;
        box(fill,x,y-h,3,h+4);
        for(const [dx,dy,w] of [[-8,0,18],[-4,-4,12],[4,3,11]]){
          box(fill,x+dx,y-h+dy,w,6);box(rim,x+dx,y-h+dy,w-2,2);
        }
        if(r%2)box(fill,x+9,y-h+7,1,6+r%7);
      }
    }
  }
  const depth=g.createLinearGradient(0,113,0,144);
  depth.addColorStop(0,'#09133100');depth.addColorStop(1,'#091331d9');
  box(depth,0,113,256,31);
  for(let i=0;i<21;i++){
    const x=(i*79+268-(camera*.48)%268)%268,y=42+i*37%74+Math.sin(time*1.6+i)*3;
    box(cave?'#60a6bf':'#ffefac',x,y,1,1);
  }
}
export function drawTurf(g,x,y,i){
  const box=brush(g);
  box('#452e3b',x,y,16,24);box('#935044',x,y+5,16,10);
  box('#683c40',x,y+14,16,6);
  for(let j=0;j<3;j++){
    const u=x+(i*7+j*5)%13;
    box('#bd7050',u,y+8+j*3,3,2);box('#472e39',u,y+15+j*3,3,2);
  }
  box('#184f49',x,y,16,7);box('#49a34f',x,y+1,16,4);box('#c4ee66',x,y+1,16,2);
  box('#49a34f',x+3,y+4,3,3);box('#287647',x+9,y+4,4,5);
  if(i%5===0){box('#287647',x+6,y-4,2,5);box('#ffbe56',x+5,y-5,4,3);box('#fff5ae',x+6,y-6,2,2);}
}
export function drawCoin(g,x,y,time){
  const box=brush(g),r=[3,2,1,2][Math.floor(time*9)%4];
  box('#763d26',x+2-r,y+1,2*r+3,9);box('#ffb12e',x+3-r,y,2*r+1,9);
  box('#fff69c',x+3-r,y+1,2*r,2);box('#fff69c',x+3-r,y+2,1,5);
}
export function drawGem(g,x,y,time){
  const box=brush(g);
  y+=Math.round(Math.sin(time*5)*2);
  for(let i=0;i<6;i++){
    const r=Math.min(4,i);
    for(const v of [i,11-i]){
      box('#17314b',x+4-r,y+v,2*r+2,1);
      box(v<6?'#8bfff2':'#23cdda',x+5-r,y+v,r*2,1);
      box(v<6?'#27dacf':'#168db4',x+5,y+v,r,1);
    }
  }
  box('#fff',x+3,y+3,2,4);
  const u=Math.sin(time*5)>0?x+11:x-3;
  box('#fffed5',u,y,1,5);box('#fffed5',u-2,y+2,5,1);
}
export function drawRunner(g,p,camera,time){
  const x=Math.round(p.x-camera),y=Math.round(p.y+p.h),ink='#251f39';
  const box=brush(g),coat=p.slot?'#50da85':'#ff5445';
  const stride=p.grounded?(p.vx?[0,2,0,-2][Math.floor(time*14)%4]:0):2;
  g.save();g.translate(x+Math.floor(p.w/2),y);g.scale(p.face||1,1);
  if(p.dashTime>0)for(let i=0;i<3;i++)box(i===1?coat:'#fff9cf',-19+i*3,-12+i*4,13-i*2,2);
  if(p.invulnerable>0){
    for(let i=0;i<4;i++)box('#caffff',Math.cos(time*6+i*1.57)*10,-9+Math.sin(time*6+i*1.57)*11,2,2);
  }
  const h=p.crouching?12:p.h;
  box(ink,-4-stride,-4,4,4);box(ink,1+stride,-4,4,4);
  box(ink,-5,1-h,11,h-3);box(ink,-3,-h,7,1);
  box(coat,-4,2-h,9,h-5);box(coat,-3,1-h,7,1);
  box(ink,-1,4-h,7,5);box('#fff9d4',1,5-h,1,3);box('#fff9d4',4,5-h,1,3);
  if(p.fire){box('#fff8be',-5,9-h,10,2);box('#ffac31',-7,9-h,4,2);}
  g.restore();
}
export function drawStatus(g,tv,count,cooldown){
  const box=brush(g);
  box('#14233c',0,0,256,15);
  g.font='bold 10px monospace';g.fillStyle='#fff7df';
  g.fillText(String(tv.score).padStart(6,'0'),5,11);
  drawCoin(g,51,2,0);g.fillStyle='#ffdc73';g.fillText(tv.coins,63,11);
  for(let i=0;i<count;i++){
    const color=tv.collected.has('gem:'+i)?'#68fff0':'#526886';
    box(color,98+i*11,5,5,5);box(color,97+i*11,7,7,1);box(color,100+i*11,3,1,9);
  }
  g.fillStyle='#fff7df';g.fillText(tv.area==='underground'?'BONUS':'1-'+tv.level,164,11);
  for(const p of tv.players.values()){
    const x=202+p.slot*27;
    box('#394661',x,5,22,5);box(p.slot?'#5bf593':'#ff7666',x,5,Math.round(22*(1-p.dashCooldown/cooldown)),5);
  }
  if(tv.notice?.life>0&&!tv.finishTimer){
    box('#14233ce8',42,126,172,15);g.fillStyle='#9affec';g.textAlign='center';
    g.fillText(tv.notice.text,128,137);g.textAlign='left';
  }
}
export function drawKeep(g,cx,cave,time){
  const b=brush(g);
  const [ink,shade,stone,edge,roof,light]=cave
    ?['#11132f','#343a68','#586896','#98bce1','#23668b','#50e6ed']
    :['#382733','#754754','#b5745c','#edb883','#943946','#f06a42'];
  function tower(x,y,w){
    b(ink,x-w,y,w*2+1,120-y);b(stone,x-w+1,y+1,w*2-2,118-y);
    b(edge,x-w+1,y+1,2,118-y);b(shade,x+w-4,y+1,4,119-y);
    for(let j=0;j<w+3;j++){
      b(ink,x-j,y-w-2+j,2*j+1,2);
      if(j>1){b(roof,x-j+1,y-w-2+j,2*j-1,1);b(light,x-j+1,y-w-2+j,j,1);}
    }
    b(ink,x-w-2,y+1,2*w+5,3);b(edge,x-w,y+1,2*w,1);
    b(ink,x-3,y+9,7,10);b(ink,x-2,y+7,5,2);
    b('#ffad54',x-2,y+10,5,8);b('#fff7ae',x-1,y+9,3,6);b(shade,x,y+10,1,8);
    b(edge,x-4,y+19,9,1);
  }
  b(ink,cx,34,1,14);
  for(let i=0;i<13;i++)b(light,cx+1+i,34+Math.sin(time*5-i*.4),1,7-Math.floor(i/2));
  tower(cx,56,12);
  for(const side of [-1,1])tower(cx+side*24,cave?62:72,9);
  b(ink,cx-19,83,39,37);b(stone,cx-18,85,37,34);
  for(let j=-18;j<=14;j+=8){
    b(ink,cx+j,78,6,7);b(edge,cx+j+1,79,4,2);b(stone,cx+j+1,81,4,4);
  }
  b(shade,cx-18,87,37,3);b(edge,cx-18,86,37,1);
  for(const side of [-1,1]){
    for(let j=0;j<5;j++)b(shade,cx+side*(13+j%2*2)-2,92+j*6,4,2);
    b(ink,cx+side*25-2,101,4,10);b(light,cx+side*25-1,102,2,7);
  }
  for(const [r,y,color] of [[10,98,edge],[7,94,edge],[8,100,ink],[5,96,ink],[5,104,shade]]){
    b(color,cx-r,y,r*2+1,120-y);
  }
  for(const side of [-1,1]){
    const x=cx+side*13;
    b(ink,x-1,104,3,6);b('#ff8936',x-2,100,5,5);
    b('#ffe38a',x-1,99+Math.floor(time*9)%2,3,5);b('#fffeda',x,101,1,3);
  }
  b('#ffb956',cx-4,116,9,4);b('#fff4a6',cx-8,119,17,1);
}

export function drawShellback(g,x,y,e,time){
  const b=brush(g),shell=e.kind==='shell',sliding=shell&&e.vx;
  const step=Math.floor(time*8)%2;
  const shake=shell&&!sliding&&e.wake<1?Math.floor(time*20)%3-1:0;
  g.save();g.translate(x+7+shake,y+e.h);g.scale((e.vx||e.face||1)<0?-1:1,1);
  const ink='#1c2036';
  if(!shell){
    b(ink,-6-step,-4,5,4);b(ink,1+step,-4,5,4);
    b('#ffbb55',-5-step,-3,3,2);b('#ffbb55',2+step,-3,3,2);
  }
  const u=shell?-6:-7,v=shell?-9:-12;
  b(ink,u,v+3,12,6);b(ink,u+2,v+1,8,3);b(ink,u+4,v,4,2);
  b('#14665e',u+1,v+3,10,4);b('#28b68a',u+3,v+2,6,4);
  const offset=sliding?Math.floor(time*26)%7:2;
  b('#a3ed87',u+2+offset,v+3,3,2);b('#ecffbb',u+4,v+1,4,1);
  b('#ffcd74',u+1,v+6,10,1);
  if(!shell){
    b(ink,1,-11+step,6,8);b(ink,5,-8+step,3,5);
    b('#ffc35d',2,-10+step,4,6);b('#f59245',4,-7+step,3,3);
    b('#fffbe2',3,-10+step,3,4);b(ink,5,-9+step,1,3);
    b(ink,6,-5+step,2,1);
  }
  if(sliding){b('#ffedac',-10,-4,4,1);b('#fff',-12,-2,5,1);}
  if(shell&&!sliding&&e.wake<1){b('#ffeb85',-1,-15,2,3);b('#fff',-1,-11,2,1);}
  g.restore();
}
