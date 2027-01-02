// Native 12x13 CRT shell, differentiated front/side/rear and an antenna.
export function drawScrapHead(c,h,d,time=0,online=true){
 const x=Math.round(h.x),y=Math.round(h.y);
 const rect=(a,b,w,v,k)=>{c.fillStyle=k;c.fillRect(x+a,y+b,w,v);};
 const front=d===0||d===1||d===7, side=d===2||d===6, rear=!front&&!side, mirror=d===5||d===6||d===7;
 const dark='#2b424c', shadow=online?'#4d6875':'#414f51', mid=online?'#849da8':'#677b7b',top=online?'#becbd0':'#859493',light=online?'#d1e1df':'#a1a7a1';
 const sx=mirror?-1:1;
 rect(-2,-12,4,2,'#735d3d');rect(-1,-13,3,2,'#d7bb78');rect(0,-11,1,4,'#b18c4d');
 rect(-5,-7,10,1,dark);rect(-6,-6,12,10,dark);rect(-5,4,10,1,dark);
 rect(-5,-6,10,2,top);rect(-5,-4,10,7,mid);rect(-5,3,10,1,shadow);
 rect(-5,-5,1,8,light);rect(4,-5,1,8,shadow);
 if(d===0||d===4){
  rect(-4,-4,8,6,dark);rect(-3,-3,6,4,front?(online?'#173e45':'#293b3d'):shadow);
  if(front&&online){const blink=Math.floor(time*3)%27===26;rect(-2,-2,1,blink?1:2,'#c2fff0');rect(1,-2,1,blink?1:2,'#c2fff0');rect(-1,0,2,1,'#74d9c5');}
  else if(rear){rect(-2,-2,4,1,mid);rect(-2,0,4,1,mid);}
 }else{
  // Offset face panel and narrow return plane keep the monitor from looking flat.
  const fx=mirror?-2:-5,px=mirror?-5:3;
  rect(px,-4,2,7,shadow);rect(px,-2,1,1,top);rect(px,0,1,2,dark);
  if(front){rect(fx,-4,6,6,dark);rect(fx+1,-3,4,4,online?'#193e46':'#2a3b3d');
   if(online){rect(fx+1,-2,1,2,'#baffea');rect(fx+3,-2,1,2,'#baffea');rect(fx+2,0,2,1,'#6dbab3');}}
  else if(side){rect(mirror?3:-5,-4,2,6,dark);rect(mirror?3:-4,-3,1,3,online?'#79dbce':'#46565b');rect(-2,-1,4,1,shadow);rect(-2,1,4,1,shadow);}
  else{rect(fx,-4,6,6,shadow);rect(fx+1,-2,4,1,mid);rect(fx+1,0,4,1,mid);}
 }
 rect(-3,3,6,1,'#526a74');rect(2,3,1,1,online?'#efc578':'#6e5d47');
}
