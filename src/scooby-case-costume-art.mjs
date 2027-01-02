export function drawScoobyDivingHelmet(c,head,direction){
 const profile=direction===2||direction===6,back=direction>=3&&direction<=5;
 const sign=direction<4?-1:1;
 const x=Math.round(head.x),y=Math.round(head.y),w=profile?15:17;
 const px=(dx,dy,width,height,ink)=>{c.fillStyle=ink;c.fillRect(Math.round(x+dx),y+dy,width,height);};
 const left=-Math.floor(w/2);
 px(left+3,-9,w-6,18,'#382c2c');px(left+1,-7,w-2,14,'#382c2c');px(left,-4,w,8,'#382c2c');
 px(left+3,-7,w-6,14,'#95623f');px(left+2,-5,w-4,10,'#bd8955');
 px(left+4,-7,w-8,2,'#edc984');px(left+6,-5,6,2,'#d5ab6e');px(left+5,6,w-10,2,'#4b3931');
 px(-7,8,14,2,'#76533c');px(-6,8,10,1,'#d3aa71');
 if(back){
  px(-3,-4,6,9,'#765137');px(-2,-4,2,8,'#c08a58');px(-2,3,7,3,'#604638');
 }else{
  const glassX=profile?sign*5-3:-5;
  px(glassX,-3,profile?7:11,7,'#4a3a2d');px(glassX+1,-2,profile?5:9,5,'#315c62');
  px(glassX+2,-2,profile?3:6,1,'#c7ebc3');px(glassX+2,0,2,2,'#84b4a2');
  px(profile?-sign*4-1:6,-1,2,2,'#e0b670');
 }
 px(left+1,3,2,2,'#caa470');px(left+w-3,3,2,2,'#69503d');
}

export function drawScoobyKnightHelmet(c,head,direction){
 const rear=direction>=3&&direction<=5,side=direction===2||direction===6;
 const profileX=direction===2?-2:direction===6?2:0;
 const x=Math.round(head.x),y=Math.round(head.y);
 const px=(dx,dy,w,h,ink)=>{c.fillStyle=ink;c.fillRect(x+dx,y+dy,w,h);};
 px(-6,-9,12,17,'#261f2a');px(-8,-6,16,11,'#261f2a');px(-5,7,10,3,'#2c2836');
 px(-6,-7,12,13,'#3d4553');px(-5,-8,9,2,'#66767e');px(-6,-5,2,10,'#536370');
 px(4,-7,2,12,'#303746');px(-4,5,8,2,'#5c626b');px(-4,8,8,1,'#687881');
 px(-1,-11,6,2,'#804654');px(3,-13,6,2,'#a26570');px(7,-14,4,1,'#86515f');
 if(rear){px(-1,-6,2,11,'#536571');px(-2,-1,4,2,'#353a47');}
 else{
  const w=side?7:10,left=-Math.floor(w/2)+profileX;
  px(left,-3,w,3,'#20222e');px(left,0,w,1,'#69757b');
  px(left-1,-2,1,1,'#9b958b');px(left+w,-2,1,1,'#9b958b');
  px(profileX-2,3,1,1,'#252735');px(profileX+1,3,1,1,'#252735');
 }
}
