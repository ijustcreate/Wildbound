import {winterHead} from './christmas-resident-art.mjs';
import {box,oval,poly} from './holiday-pixel-art.mjs';
import {limb} from './player-motion.mjs';

const ink='#20182b', ruby='#98243b', red='#d32e40', rose='#ff7760', fir='#126044', leaf='#27a259';
const gold='#ffca55', cream='#fff4d5', ice='#b3c4dd', skin='#ffc28d';
const at=(p,x,y)=>({x:p.x+x,y:p.y+y});
const bar=(c,a,b,w,color)=>{
  limb(c,a,b,w+2,ink);
  limb(c,a,b,w,color);
};

function holidayHead(c,head,direction,queen,side,back,[dark,dye,light],wave) {
  const profile=direction===2||direction===6;
  c.save();
  c.translate(Math.round(head.x),Math.round(head.y));
  if(queen){
    // Pearl hair bun with a holly comb, visible above both rows of pawns.
    const bx=-side*4;
    oval(c,bx,-10,6,6,ink);
    oval(c,bx,-10,5,5,ice);
    oval(c,bx-1,-12,3,2,cream);
    box(c,bx-4,-9,9,3,ruby);
    box(c,bx-4,-9,8,1,rose);
  }else{
    for(const sign of [-1,1]){
      if(profile&&sign===side)continue;
      poly(c,[[sign*4,0],[sign*12,-4],[sign*10,2],[sign*5,5]],ink);
      poly(c,[[sign*6,0],[sign*11,-3],[sign*9,2],[sign*6,3]],skin);
      box(c,sign*9-1,1,2,2,gold);
    }
  }
  const hair=queen?ice:'#853a27';
  oval(c,0,-1,8,8,ink);
  oval(c,0,-1,7,7,hair);
  if(!back){
    const shift=side*(profile?4:2);
    oval(c,shift,0,profile?4:6,6,'#c86951');
    oval(c,shift,-1,profile?4:6,6,skin);
    if(queen)box(c,shift-4,0,9,1,ink);
    for(const sign of [-1,1]){
      if(profile&&sign!==side)continue;
      const x=shift+sign*(profile?1:3);
      if(queen){
        oval(c,x,0,3,3,'#622939');
        oval(c,x,0,2,2,'#ffde9e');
        box(c,x-2,-2,2,1,cream);
      }
      box(c,x-1,-1,2,3,ink);
      box(c,x+sign-1,2,2,1,'#ef725e');
    }
    box(c,shift-1+side,3,3,1,ruby);
  }
  if(queen){
    for(const sign of [-1,1]){
      if(side===sign&&!back)continue;
      const x=sign*7-side;
      oval(c,x,-5,4,4,ink);
      oval(c,x,-5,3,3,ice);
      oval(c,x-1,-6,2,2,cream);
      if(!profile||side!==sign){
        oval(c,x,0,2,4,ink);
        oval(c,x,0,1,3,ice);
        box(c,x-1,2,2,2,gold);
      }
    }
    if(back){
      oval(c,0,1,5,4,'#899bc1');
      oval(c,-1,0,5,3,ice);
    }
    const x=side===1?-5:5;
    poly(c,[[x-4,-6],[x-6,-11],[x,-9],[x+4,-12],[x+3,-6]],fir);
    oval(c,x,-8,2,2,red);
    box(c,x-1,-9,1,1,cream);
  }else{
    // The point trails the head through a turn. The contrasting band carries the team color.
    const s=side||1;
    const tip=Math.round(-s*(8+wave));
    poly(c,[[-9*s,-3],[-5*s,-13],[tip,-16],[s,-15],[7*s,-9],[9*s,-3]],ink);
    poly(c,[[-8*s,-4],[-4*s,-13],[tip,-15],[s,-14],[6*s,-9],[8*s,-4]],fir);
    poly(c,[[-6*s,-6],[-4*s,-12],[tip,-15],[0,-13],[3*s,-7]],leaf);
    oval(c,tip,-15,3,3,ink);
    oval(c,tip,-15,2,2,gold);
    box(c,tip-1,-16,2,1,cream);
    box(c,-8,-7,17,5,ink);
    box(c,-7,-7,15,4,dark);
    box(c,-7,-7,13,3,dye);
    box(c,-6,-7,7,1,light);
  }
  c.restore();
}

function peppermint(c,hand,sign,strike){
  const top=at(hand,sign*(3+strike*9),-16+strike*8);
  const bottom=at(hand,-sign,4);
  bar(c,bottom,top,3,cream);
  for(let i=1;i<=4;i++){
    const x=bottom.x+(top.x-bottom.x)*i/5,y=bottom.y+(top.y-bottom.y)*i/5;
    limb(c,{x:x-1,y:y+1},{x:x+1,y:y-1},1.7,red);
  }
  const hook=at(top,sign*4,-2);
  limb(c,top,hook,5,ink);
  limb(c,hook,at(hook,2*sign,4),5,ink);
  limb(c,top,hook,3,cream);
  limb(c,hook,at(hook,2*sign,4),3,red);
  oval(c,hook.x,hook.y,1,1,cream);
}

// Joint coordinates are in the same 80 × 96 cache as the other chess armies.
export function drawChristmasCourt(c,unit,colors,{points:p,direction}){
  const [dark,dye,light]=colors;
  const role=unit.piece.toLowerCase(), santa=role==='k', queen=role==='q', elf=!santa&&!queen;
  const back=direction>=3&&direction<=5, side=direction===0||direction===4?0:direction>4?1:-1;
  const wave=Math.sin((unit.idle??unit.phase??0)*2*Math.PI);
  const {chest,pelvis,head}=p;
  const order=['L','R'].sort((a,b)=>p['hand'+a].depth-p['hand'+b].depth);
  const near=id=>p['hand'+id].depth>=chest.depth;
  function arm(id){
    const shoulder=p['shoulder'+id], elbow=p['elbow'+id], hand=p['hand'+id];
    bar(c,shoulder,elbow,elf?4:6,elf?fir:ruby);
    bar(c,elbow,hand,elf?4:5,elf?leaf:red);
    const cuff=at(hand,(elbow.x-hand.x)*.4,(elbow.y-hand.y)*.4);
    oval(c,cuff.x,cuff.y,elf?2:3,2,elf?gold:cream);
    if(id==='R'&&(queen||unit.mounted))peppermint(c,hand,Math.sign(hand.x-chest.x)||1,unit.strike??0);
    if(id==='R'&&santa){
      // A brass bell, with its clapper below the lip.
      const x=hand.x+(Math.sign(hand.x-chest.x)||1)*3,y=hand.y+2;
      oval(c,x,y+5,2,2,ink);
      oval(c,x,y+2,4,4,ink);
      oval(c,x,y+2,3,3,'#dd811c');
      box(c,x-2,y,3,4,gold);
      box(c,x-4,y+4,9,2,gold);
      box(c,x-1,y+6,2,1,cream);
    }
    oval(c,hand.x,hand.y,3,3,ink);
    oval(c,hand.x,hand.y,2,2,elf?red:dye);
    box(c,hand.x-1,hand.y-1,2,1,elf?rose:light);
  }
  for(const id of order){
    const knee=p['knee'+id],foot=p['foot'+id];
    bar(c,p['hip'+id],knee,5,elf?fir:ruby);
    bar(c,knee,foot,4,elf?cream:ink);
    if(elf)for(const t of [.25,.7])oval(c,knee.x+(foot.x-knee.x)*t,knee.y+(foot.y-knee.y)*t,2,1,red);
    bar(c,foot,at(foot,side*3,-1),4,'#592f36');
    box(c,foot.x-2,foot.y-2,3,1,elf?gold:'#b66c4f');
  }
  for(const id of order)if(!near(id))arm(id);
  const w=santa?9:queen?6:5;
  const h=queen?11:santa?6:3;
  const hem=at(pelvis,-side*(queen?2:0),h*(1-(unit.fall||0)));
  const flare=w+(queen?4:1);
  bar(c,chest,pelvis,w*2,elf?fir:ruby);
  const coat=(pad,color)=>poly(c,[
    [chest.x-w-pad,chest.y-1],[chest.x+w+pad,chest.y-1],
    [hem.x+flare+pad,hem.y+pad],[hem.x-flare-pad,hem.y+pad]
  ],color);
  coat(1,ink);
  coat(0,elf?fir:ruby);
  limb(c,at(chest,-1,0),at(hem,-2,-2),w+1,elf?leaf:red);
  box(c,hem.x-flare+1,hem.y-2,flare*2-1,3,elf?gold:ice);
  if(!elf)box(c,hem.x-flare+1,hem.y-2,flare*2-4,2,cream);
  const x=pelvis.x+side*(w-2);
  if(queen&&!back){
    poly(c,[[x-3,pelvis.y],[x+3,pelvis.y],[x+5,hem.y-3],[x-5,hem.y-3]],cream);
    box(c,x-3,hem.y-5,7,1,red);
  }
  box(c,pelvis.x-w,pelvis.y-1,2*w+1,3,ink);
  if(!back){
    box(c,x-2,pelvis.y-2,5,4,gold);
    box(c,x-1,pelvis.y-1,3,2,ink);
  }
  // Team scarf and gift pack are visible even when the army faces away.
  bar(c,at(chest,-w,0),at(chest,w,0),4,dye);
  if(back&&!unit.mounted){
    const bx=chest.x-side*2,by=chest.y+3;
    box(c,bx-6,by-2,13,11,ink);
    box(c,bx-5,by-1,11,9,dark);
    box(c,bx-5,by-1,9,8,dye);
    box(c,bx-5,by,10,1,light);
    box(c,bx-1,by-1,2,9,gold);
    box(c,bx-5,by+2,11,2,gold);
  }
  for(const id of order)if(near(id))arm(id);
  if(santa){
    const h=at(head,0,-2);
    winterHead(c,h,direction,'santa',wave*.5,false,skin,ice,red,false);
    // Strong eyes and a long cap fold survive the small board projection.
    c.save();
    c.translate(Math.round(h.x),Math.round(h.y));
    poly(c,[[-8,-10],[-6,-16],[0,-19],[6,-17],[11,-10],[4,-11]],ink);
    poly(c,[[-7,-10],[-5,-15],[0,-18],[5,-16],[10,-10],[4,-11]],red);
    poly(c,[[2,-15],[5,-15],[10,-10],[6,-11]],ruby);
    box(c,-4,-15,4,2,rose);
    if(!back){
      const profile=direction===2||direction===6;
      for(const sign of [-1,1]){
        if(profile&&sign!==side)continue;
        const x=profile?5*side:side+3*sign;
        box(c,x-1,-4,2,3,ink);
      }
      oval(c,profile?7*side:side,0,2,1,'#e35a42');
    }
    c.restore();
  }else holidayHead(c,head,direction,queen,side,back,colors,wave);
}
