import {ellipse,limb} from './player-motion.mjs';

const ink='#20182b', gold='#ffca55', brass='#b4702c', ivory='#fff4d5', red='#ee3447';
const at=(a,x,y)=>({x:a.x+x,y:a.y+y});
const arms=['L','R'];

// All positions, including the tip of the barrel, are in the projected chess
// rig's native pixels. The field, portrait and gallery supply their own scale.
export function drawHolidayGuard(c,unit,[dark,dye,light],{points:p,direction}) {
  const angle=direction*Math.PI/4, dx=-Math.sin(angle), front=Math.cos(angle);
  const side=Math.abs(dx)<.3?0:Math.sign(dx), back=front<-.3, profile=Math.abs(front)<.3;
  const dot=(a,w,h,color)=>ellipse(c,Math.round(a.x),Math.round(a.y),w,h,color);
  const box=(a,x,y,w,h,color)=>{
    c.fillStyle=color;
    c.fillRect(Math.round(a.x)+x,Math.round(a.y)+y,w,h);
  };
  const bar=(a,b,w,color)=>{
    limb(c,a,b,w+2,ink);
    limb(c,a,b,w,color);
  };
  const {head,chest,pelvis}=p;
  const wave=Math.sin((unit.idle??unit.phase??0)*2*Math.PI);
  if(unit.piece.toLowerCase()==='r'){
    // The lowest ball rolls on the board while the two others lean with
    // the charge. Carry the scarf knot on the same shoulder in every view.
    const fallen=unit.clip==='death'?unit.phase:0;
    const base=at(pelvis,0,8-fallen*12);
    const body=at(chest,0,5-fallen*9);
    const snowball=(center,w,h)=>{
      dot(center,w,h,ink);
      dot(center,w-1,h-1,'#6592d0');
      dot(at(center,-1,-1),w-2,h-2,'#c4e8fc');
      dot(at(center,-2,-2),w-3,h-3,'#fffdf4');
    };
    const twig=id=>{
      const hand=p['hand'+id],sign=id==='R'?1:-1;
      const branch=at(hand,sign*front*2+dx*4,profile&&hand.depth<chest.depth?1:-7);
      const tip=at(branch,sign*front*2+dx*3,-5);
      const fork=at(branch,sign*front*4+dx*5,0);
      bar(at(body,sign*front*6,0),branch,2,'#945034');
      bar(branch,tip,1,'#d69354');
      bar(branch,fork,1,'#d69354');
    };
    for(const id of arms)if(p['hand'+id].depth<chest.depth)twig(id);
    snowball(base,12,9);
    snowball(body,10,9);
    // Wide crystal-blue facet planes distinguish the snowman's rolling armor.
    box(body,-6,-5,10,3,'#a6d9f8');
    box(body,-5,-5,8,2,'#e5f8ff');
    box(body,3,-1,5,4,'#9bc6eb');
    box(base,-7,0,12,2,'#b9e5fa');
    box(base,-6,-1,9,1,'#f2fcfe');
    // Ice-lamella edge follows the snowman's armored middle ball.
    for(const dx of [-1,1]){box(body,dx*6-2,-4,4,2,'#a7c9dd');box(body,dx*6-1,-4,2,1,'#eef7f9');}
    if(!back)for(const y of [-1,4,10])dot(at(body,8*dx,y),1.6,1.6,ink);
    for(const id of arms)if(p['hand'+id].depth>=chest.depth)twig(id);
    const collar=at(head,0,7-fallen*9),knot=at(collar,5*front+4*dx,1);
    if(front+dx>-.2){
      const tail=at(knot,3*front+wave*2+fallen*9,12*(1-fallen));
      bar(knot,tail,5,dark);
      limb(c,knot,at(tail,0,-1),4,dye);
      box(tail,-2,-3,5,2,ivory);
    }
    dot(collar,10,4,ink);
    dot(collar,9,3,dark);
    dot(at(collar,-1,0),8,2,dye);
    box(collar,-6,0,5,1,light);
    snowball(head,8,7);
    if(!back){
      const face=at(head,dx*4,1);
      for(const s of [-1,1])if(!profile||s===side) {
        box(face,s*(profile?1:3)-1,-2,2,2,ink);
        box(face,s*(profile?1:3),2,2,1,ink);
      }
      box(face,-1,3,3,1,ink);
      const tip=at(face,side?side*8:2,side?1:2);
      dot(face,2,2,'#ac4220');
      limb(c,face,tip,2,'#f68322');
      box(face,-1,-1,3,1,'#ffbe40');
    }
    const hat=at(head,0,-5);
    dot(hat,11,2.5,ink);
    box(hat,-7,-10,15,10,ink);
    box(hat,-6,-9,11,6,'#294b70');
    box(hat,-5,-9,3,6,'#71a7d8');
    box(hat,-6,-3,13,3,dye);
    box(hat,-6,-3,5,1,light);
    dot(at(hat,0,-10),7.5,2.5,ink);
    dot(at(hat,-1,-10),5.5,1.5,'#5b5876');
    box(hat,-4,-10,5,1,'#a6a1ba');
    if(!back){
      box(hat,dx*5-2,-4,5,4,brass);
      box(hat,dx*5-1,-4,3,3,gold);
    }
    return;
  }

  // The toy soldier carries the musket upright on his right. While firing,
  // line up the left glove and muzzle on the same axis as the shoulder stock.
  const aiming=unit.clip==='attack';
  const grip=aiming?at(p.handR,dx*3,2):at(p.handR,front*(dx*front<-.3 ? 8 : 3),0);
  const axis=aiming?{x:dx,y:front*.5}:{x:profile?dx*.5:front*(side ? .5 : .2),y:-1};
  const shaft=t=>at(grip,axis.x*t,axis.y*t);
  const muzzle=shaft(23);
  const rifle=()=>{
    bar(shaft(-8),shaft(5),4,'#8d442b');
    bar(shaft(3),muzzle,2,'#5f6f8a');
    limb(c,at(shaft(5),-1,-1),at(muzzle,-1,-1),1.4,'#d3e2eb');
    limb(c,shaft(3),shaft(11),2,'#a3542d');
    dot(shaft(12),2,2,gold);
    dot(shaft(21),2,2,ink);
    dot(shaft(21),1,1,gold);
    if(unit.spell?.charge===1&&unit.spell.flight<.22){
      dot(muzzle,5,2,gold);dot(muzzle,2,5,gold);dot(muzzle,2,2,ivory);
    }
  };
  for(const id of [...arms].sort((a,b)=>p['hip'+a].depth-p['hip'+b].depth)){
    const hip=p['hip'+id],knee=p['knee'+id],foot=p['foot'+id];
    bar(hip,knee,4,ivory);
    bar(knee,foot,4,'#342c43');
    box(knee,-2,-1,5,2,gold);
    bar(foot,at(foot,side*3,0),3,'#423952');
  }
  const near=id=>p['shoulder'+id].depth>=chest.depth-.1;
  const arm=id=>{
    const shoulder=p['shoulder'+id],elbow=p['elbow'+id];
    const hand=id==='R'?grip:aiming?shaft(9):p.handL;
    bar(shoulder,elbow,4,red);
    bar(elbow,hand,4,dye);
    dot(shoulder,4,3,brass);
    dot(at(shoulder,0,-1),4,1.8,gold);
    dot(at(shoulder,-1,-2),2,1,ivory);
    dot(hand,3,3,ink);
    dot(hand,2,2,ivory);
  };
  const rifleInFront=aiming?!back:near('R')&&!back;
  if(!rifleInFront)rifle();
  for(const id of arms)if(!near(id))arm(id);
  bar(at(chest,0,-1),at(pelvis,0,1),12,dark);
  limb(c,at(chest,-1,-1),at(pelvis,-1,1),9,dye);
  // Broad lacquered ceremonial cuirass, polished brass edging.
  box(chest,-6,-2,13,9,ink);box(chest,-5,-1,11,8,brass);
  box(chest,-4,-1,9,7,gold);box(chest,-3,0,7,6,'#277c70');
  box(chest,-3,0,2,5,'#8be5bf');box(chest,2,0,2,5,dye); 
  // Brass centerline and two enamel plates on the nutcracker coat.
  box(chest,dx*2-1,0,3,7,brass);box(chest,dx*2-1,0,2,6,gold);
  box(chest,dx*2,1,1,4,light);

  if(!back&&!profile){
    for(const y of [2,5])box(chest,dx*3-3,y,7,1,gold);
  }else if(back){
    limb(c,at(chest,4,0),at(pelvis,-4,1),2,ivory);
  }
  box(pelvis,-6,0,13,3,ink);
  box(pelvis,dx*4-1,0,3,3,gold);
  if(rifleInFront)rifle();
  for(const id of arms)if(near(id))arm(id);

  // Square wooden jaw, painted cheeks and curled moustache below the visor.
  box(head,-7,-6,15,15,ink);
  box(head,-6,-5,13,13,'#9b6549');
  box(head,-6,-3,13,9,'#d0b8a6');
  box(head,-5,-2,11,7,ivory);
  for(const s of [-1,1])if(!profile||s!==side){
    for(const y of [4,0]){
      const curl=at(head,s*7-dx*2,y);
      dot(curl,3,3,ink);
      dot(curl,2,2,'#c7b5b2');
      dot(at(curl,-1,-1),1.4,1.4,ivory);
    }
  }
  if(!back){
    const face=at(head,dx*3,0);
    const half=profile?4:5;
    box(face,-half,-5,2*half+1,12,'#f3b575');
    box(face,-half,-4,2*half,7,'#ffdaa0');
    for(const s of [-1,1])if(!profile||s===side){
      const eye=at(face,s*(profile?2:3),0);
      box(eye,-1,-2,2,3,ink);
      box(eye,s-1,1,2,2,red);
    }
    const jaw=at(face,side*2,3);
    box(jaw,-3,0,7,5,ink);
    box(jaw,-2,2,5,2,ivory);
    box(jaw,0,2,1,2,'#8b503e');
    box(jaw,-5,-1,11,2,ink);
    for(const s of [-1,1])box(jaw,s*5-1,-2,2,2,ink);
    box(jaw,-1,-3,3,3,'#d67941');
  }else{
    const bow=at(head,-dx*5,4);
    box(bow,-2,-6,5,8,'#c7b5b2');
    box(bow,-1,-5,2,8,ivory);
    box(bow,-4,-1,9,4,'#7c223e');
    box(bow,-3,-1,7,2,red);
    dot(bow,1.5,1.5,gold);
  }
  const cap=at(head,0,-5);
  box(cap,-8,-10,17,12,ink);
  box(cap,-7,-10,15,8,'#224f58');
  box(cap,-6,-10,10,8,'#268d75');
  box(cap,-6,-9,2,7,'#9ceec8');
  box(cap,3,-9,3,6,dye);
  box(cap,-7,-2,15,1,gold);
  dot(at(cap,0,-10),9,2.5,ink);
  dot(at(cap,0,-10),8,1.6,gold);
  box(cap,-5,-11,9,1,ivory);
  if(!back){
    const star=at(cap,dx*6,-5);
    dot(star,3,3,brass);
    dot(star,2,2,gold);
    box(star,-1,-1,2,2,ivory);
  }
  const plume=at(cap,-4*front,-13);
  dot(plume,3,4,ink);
  dot(plume,2,3,red);
  box(plume,-1,-2,2,2,'#ff9489');
  return muzzle;
}
