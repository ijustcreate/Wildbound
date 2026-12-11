import {encounterRole} from './expedition-trials.mjs';

const emblems={
 danger:{color:'#ff836c',rows:['#...#','#.#.#','#####','.###.']},
 discovery:{color:'#8fe2cf',rows:['.###.','#....','#.##.','#..#.','.###.']},
 ordinary:{color:'#ffdc83',rows:['..#..','.###.','#####','.###.','..#..']},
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
 ctx.fillStyle=color;
 for(let row=0;row<rows.length;row++)for(let col=0;col<5;col++){
  if(rows[row][col]==='#')ctx.fillRect(x+(col-2)*pixel,y+(row-2)*pixel,pixel,pixel);
 }
}
