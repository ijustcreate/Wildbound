export function drawEnemyHealth(c,e,size){
 if(!(e.hp>0&&e.hp<e.maxHp)||e.hunterPet||e.pet||e.controlledBy||e.faction==='ally'||e.faction==='neutral')return;
 const w=Math.round(Math.max(30,Math.min(60,size*.72))),x=Math.round(e.x-w/2);
 const y=Math.round(e.y-size-6-(e.jumpHeight||e.groundHeight||0)-(e.impFlightHeight||e.succubusFlightHeight||0));
 const filled=Math.max(1,Math.round(w*e.hp/e.maxHp));
 c.fillStyle='#19151b';c.fillRect(x-1,y-1,w+2,6);
 c.fillStyle='#50252a';c.fillRect(x,y,w,4);
 c.fillStyle='#d24639';c.fillRect(x,y,filled,4);
 c.fillStyle='#ffad73';c.fillRect(x,y,filled,1);
}
