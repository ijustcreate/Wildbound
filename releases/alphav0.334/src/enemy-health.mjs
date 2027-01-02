export function drawEnemyHealth(c,e,size){
 // The rare Tiki Witch Doctor is an ordinary enemy display, not a named boss.
 const boss=e.zombieVariant==='gravebell'||e.vixenPresto;
 if(!(e.hp>0&&(boss||e.hp<e.maxHp))||e.hunterPet||e.pet||e.controlledBy||e.faction==='ally'||e.faction==='neutral')return;
 const w=Math.round(Math.max(30,Math.min(60,size*.72))),x=Math.round(e.x-w/2);
 const y=Math.round(e.y-size-6-(e.jumpHeight||e.groundHeight||0)-(e.impFlightHeight||e.succubusFlightHeight||0));
 const filled=Math.max(1,Math.round(w*e.hp/e.maxHp));
 c.fillStyle='#19151b';c.fillRect(x-1,y-1,w+2,6);
 c.fillStyle='#50252a';c.fillRect(x,y,w,4);
 c.fillStyle='#d24639';c.fillRect(x,y,filled,4);
 c.fillStyle='#ffad73';c.fillRect(x,y,filled,1);
 if(boss){
  c.fillStyle='#edc477';c.fillRect(x-2,y,2,4);c.fillRect(x+w,y,2,4);c.fillRect(x+(w>>1),y-1,1,2);
  c.save();c.font=e.vixenPresto?'bold 8px monospace':'bold 10px monospace';c.textAlign='center';c.textBaseline='bottom';
  const labelWidth=e.vixenPresto?116:92;
  c.fillStyle='#1e1b25';c.fillRect(x+w/2-labelWidth/2,y-14,labelWidth,13);
  c.fillStyle=e.hp<=e.maxHp/2?'#ffad73':'#ffe099';c.fillText(e.vixenPresto?'Vixen Queen':'The Bellkeeper',x+w/2,y-2);c.restore();
 }
}
