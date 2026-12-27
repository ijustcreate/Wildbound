// Original pixel-art cabinet splash, using the exact native car atlas.
// A single 384x216 native composition; no external artwork or audio.
export function drawRallyOpening(c,{atlas,drawCar,text,stage='intro',circuit=false,time=0}){
 const rect=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
 const poly=(pts,k)=>{c.fillStyle=k;c.beginPath();for(let i=0;i<pts.length;i++){const [x,y]=pts[i];i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y));}c.closePath();c.fill();};
 const txt=(s,x,y,k='#ffe8b4',z=1,align='center')=>text(c,s,x,y,k,z,align);
 const W=384,H=216;
 rect(0,0,W,H,'#274447');rect(0,54,W,58,'#52706b');rect(0,88,W,31,'#ad9b70');
 // A stepped sunset over an original layered mountain skyline.
 for(let yy=-23;yy<=23;yy++){const hw=Math.floor(Math.sqrt(23*23-yy*yy));rect(304-hw,73+yy,hw*2+1,1,yy<8?'#f5d49a':'#dca86f');}
 poly([[0,105],[22,89],[44,97],[73,72],[89,78],[117,62],[140,89],[160,82],[188,103],[219,75],[235,88],[267,91],[298,110],[348,80],[384,95],[384,142],[0,142]],'#58716b');
 poly([[0,115],[40,102],[64,110],[96,91],[126,105],[145,101],[166,120],[201,104],[229,115],[271,100],[306,112],[351,100],[384,117],[384,173],[0,173]],'#3b5750');
 rect(0,129,W,87,'#738563');
 // Forest verge and sunlit road shoulder converge into the distant bend.
 poly([[0,152],[102,123],[158,117],[214,119],[252,128],[384,173],[384,216],[0,216]],'#ad9870');
 poly([[0,169],[109,130],[160,121],[211,122],[247,132],[384,191],[384,216],[0,216]],'#525d5b');
 poly([[0,176],[114,135],[164,123],[172,124],[16,193],[0,195]],'#bda57c');
 poly([[207,124],[212,124],[247,136],[384,198],[384,204],[245,140]],'#c8b081');
 for(let i=0;i<6;i++){const yy=131+i*i*2,dx=i*i*1.6;rect(183-dx/2,yy,4+i*2,1+i*.63,'#d8c9a6');}
 // Pixel clusters suggest tire wear and dusty shoulders without soft gradients.
 for(let i=0;i<70;i++){const x=(i*53+17)%384,y=132+(i*29)%84;if((x<101-y*.15||x>260+y*.31)&&i%2===0){rect(x,y,3+i%4,1,'#a5a17b');rect(x+1,y+1,2,1,'#4f7354');}else if(y>154)rect(x,y,2+i%3,1,i%3?'#5d6763':'#6b7168');}
 for(let i=0;i<10;i++){const x=3+i*13,y=153-i*2.4;rect(x,y-7,3,10,'#594b38');rect(x+1,y-7,1,9,'#c4a77b');rect(x,y-5,14,2,'#ad9a72');}
 for(let i=0;i<10;i++){const x=381-i*13,y=170-i*4;rect(x,y-7,3,10,'#594b38');rect(x+1,y-7,1,9,'#c4a77b');rect(x-13,y-5,14,2,'#ad9a72');}
 for(let i=0;i<5;i++){rect(286+i*6,94+i%2,3,1,'#e1bf86');rect(50+i*14,112+i%3,8,1,'#93a17a');}
 // Near hills carry tiny silhouettes and car-size contact shadows.
 function pine(x,y,h){rect(x-1,y-h*.42,3,h*.43,'#4c4239');for(let i=0;i<3;i++){const top=y-h+i*h*.19,half=3+i*h*.22;poly([[x,top],[x-half,top+h*.45],[x+half,top+h*.45]],i%2?'#32594b':'#244a41');rect(x-half*.4,top+h*.39,half*.7,1,'#8b9d72');}}
 for(const [x,y,h] of [[4,149,42],[28,150,29],[52,138,24],[67,132,17],[333,150,22],[355,163,37],[379,167,47]])pine(x,y,h);
 for(const [id,bx,y,heading,scale] of [['court-car-2',267,142,-.66,1.42],['pickup-red',112,142,.68,1.53],['court-car-0',191,138,.45,2.24]]){const x=bx+Math.round(Math.sin(time*1.65+bx)*3);for(let i=0;i<5;i++){const age=(time*17+i*7)%26;rect(x-10-age,y+3+(i%3)*2,3+i%3,2,'#c7b48c82');}rect(x-16*scale,y-1,34*scale,4*scale,'#3d4946');drawCar(c,atlas,{id,x,y,heading,scale});}
 // Letterboxed masthead, copper pixel bevel and checker flags.
 rect(0,0,W,53,'#1b3536');rect(0,51,W,2,'#bd9a69');rect(0,54,W,1,'#263c3d');
 for(let i=0;i<5;i++)for(let j=0;j<3;j++)if((i+j)%2===0){rect(10+i*5,13+j*5,5,5,'#c7d4ba');rect(350+i*5,13+j*5,5,5,'#c7d4ba');}
 txt('WILDBOUND',193,9,'#17292b',3);txt('WILDBOUND',192,8,'#f9d990',3);
 txt('RALLY',193,34,'#e9ac61',2);txt('RALLY',192,33,'#fff0b8',2);
 function card(x,y,w,h,label,sub,active){rect(x,y,w,h,'#1b2b2b');rect(x+1,y+1,w-2,h-2,active?'#f8daa0':'#947e5b');rect(x+2,y+2,w-4,h-4,active?'#3a6251':'#263e3a');rect(x+4,y+3,w-8,1,active?'#b1d29b':'#536857');txt(label,x+w/2,y+6,active?'#ffe7af':'#d1d8bb',1);if(sub)txt(sub,x+w/2,y+16,active?'#d8edc0':'#adbda9',1);}
 if(stage==='intro'){rect(0,203,W,13,'#172e2d');txt('FOREST / BEACH / DESERT',192,206,'#eee4bc');}
 else{rect(0,68,W,84,'#253d38');rect(6,72,W-12,1,'#b69f75');txt('CHOOSE YOUR RACE FORMAT',192,82,'#ffe1a1',2);card(26,108,156,33,'SINGLE RACE','CHOOSE ANY COURSE',!circuit);card(202,108,156,33,'3-RACE CIRCUIT','COMBINED POINTS',circuit);card(129,161,126,26,'CONTINUE',null,true);rect(0,203,W,13,'#172e2d');txt('LEFT / RIGHT FORMAT   A CONTINUE',192,206,'#eee4bc');}
}
