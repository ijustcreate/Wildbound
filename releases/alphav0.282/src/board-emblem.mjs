import {encounterRole} from './expedition-trials.mjs';

const emblems={
 danger:{color:'#fc7751',rows:['....g....','...ghg...','..g###g..','..#hkh#..','.#khkhk#.','.#kkkkk#.','##kkhkk##','g#######g','..ggggg..']},
 discovery:{color:'#73e2c1',rows:['....h....','..gg#gg..','.g.h##.g.','.ghh###g.','h###k###h','.g###hhg.','.g.##h.g.','..gg#gg..','....h....']},
 ordinary:{color:'#f7b650',rows:['....h....','..g.#.g..','.g.h##.g.','..hh###..','h###h###h','..###g#..','.g.##g.g.','..g.#.g..','....g....']},
 portal:{color:'#68e8da',rows:['...hhh...','..h###g..','.h#kkk#g.','.h#k##kg.','g#k#khk#g','g#k##kk#g','.g#kkk#g.','..g###g..','.ggghggg.']},
};

export function boardEmblem(event){
 if(Object.hasOwn(emblems,event.emblem))return event.emblem;
 const role=encounterRole(event);
 if(role==='boss'||event.type==='boss')return 'danger';
 if(role==='discovery'||['travel','puzzle'].includes(event.type))return 'discovery';
 return 'ordinary';
}

export function drawBoardEmblem(ctx,type,x,y,pixel){
 const {color,rows}=emblems[type];
 const palette={'#':color,h:'#fff7cb',g:'#d69b49',k:'#142532'};
 const unit=pixel*5/9;
 for(const [j,line] of rows.entries())for(let i=0;i<line.length;i++){
  if(line[i]==='.')continue;
  ctx.fillStyle=palette[line[i]];
  ctx.fillRect(x+pixel/2+(i-4.5)*unit,y+pixel/2+(j-4.5)*unit,unit,unit);
 }
}
