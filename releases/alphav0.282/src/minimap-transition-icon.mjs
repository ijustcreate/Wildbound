const icons={
 door:{color:'#e8c384',rows:['.......','..###..','..#:#..','..#:#..','..#.#..','..#:#..','.#####.']},
 up:{color:'#a6ddaf',rows:['...#...','..###..','.#.#.#.','...#...','...#...','.......','.#####.']},
 down:{color:'#f2bc82',rows:['...#...','...#...','...#...','.#.#.#.','..###..','...#...','.#####.']},
 portal:{color:'#c6acfb',rows:['..###..','.#...#.','#..:..#','#.:#:.#','#..:..#','.#...#.','..###..']},
};

const twilightIcons={door:'#eec3ff',up:'#9be8ff',down:'#f0aada',portal:'#c398ff'};

function drawTransitionIcon(ctx,x,y,kind,scale,twilight){
 const {color,rows}=icons[kind]||icons.door;
 const left=x-3.5*scale,top=y-3.5*scale;
 ctx.save();
 ctx.fillStyle=twilight?'#22183d':'#1c2228';
 ctx.fillRect(left-scale,top-scale,9*scale,9*scale);
 for(let row=0;row<rows.length;row++)for(let col=0;col<rows[row].length;col++){
  const pixel=rows[row][col];
  if(pixel==='.')continue;
  ctx.fillStyle=pixel==='#'?(twilight?twilightIcons[kind]||twilightIcons.door:color):twilight?'#f6e2ff':'#f0e8d8';
  ctx.fillRect(left+col*scale,top+row*scale,scale,scale);
 }
 ctx.restore();
}

export function drawMinimapTransitionIcon(ctx,x,y,kind='door',scale=1,twilight=false){
 if(ctx.radarCapture){ctx.radarMarks?.push({x,y,kind});return;}
 drawTransitionIcon(ctx,x,y,kind,kind==='door'?scale*.8:scale,twilight);
}

export function drawTransitionPromptIcon(ctx,x,y,kind,scale){
 drawTransitionIcon(ctx,x,y,kind,scale,false);
}

export function minimapTransitionKind(port){
 const label=String(port.label||port.name||'').toLowerCase(),id=String(port.id||'').toLowerCase();
 if(/\b(descend|climb down|go down|stairs? down)\b/.test(label)||/(^|-)down$/.test(id))return 'down';
 if(/\b(ascend|climb|go up|stairs? up)\b/.test(label)||/(^|-)up$/.test(id))return 'up';
 if(/floo|portal|teleport|rift|mirror/.test(`${id} ${label}`))return 'portal';
 return 'door';
}
