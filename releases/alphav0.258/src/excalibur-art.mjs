export const swordPalette={
 k:'#30352f',c:'#75613f',a:'#c78a39',y:'#ffce63',
 w:'#fff5bc',b:'#704231',t:'#b5cfd0',i:'#edffff'
};
export const sword=[
 '.....kkk.....',
 '....kywak....',
 '.....kak.....',
 '.....kbk.....',
 '.....kck.....',
 '.....kbk.....',
 '.....kak.....',
 '.kk.kkkkk.kk.',
 'kykkaywyakkyk',
 '.kyaakakaayk.',
 '..kkkwytkkk..',
 '....ctiwc....',
 '....ctiyc....',
 '....ctiyc....',
 '....ctiyc....',
 '....ctiyc....',
 '....ctiyc....',
 '....ctiyc....',
 '....ctiyc....',
 '.....tyw.....'
];
export const drawnSword=[...sword,'.....ttt.....','......i......'];

// Keep the gold visible without the stone's ambient glow at player scale.
const guardPalette={...swordPalette,k:'#895523',a:'#ffbc39',y:'#ffe683'};

// Sample the stone sprite around the leather grip, on the player's pixel grid.
export function drawHeldExcalibur(c,hand,tip,rigScale=1){
 const dx=tip.x-hand.x,dy=tip.y-hand.y,length=Math.hypot(dx,dy);
 if(!length||!(rigScale>0))return;
 const ux=dx/length*rigScale,uy=dy/length*rigScale;
 const radius=Math.ceil(18/rigScale);
 const hx=Math.round(hand.x),hy=Math.round(hand.y);
 for(let y=-radius;y<=radius;y++)for(let x=-radius;x<=radius;x++){
  const row=Math.round(4+x*ux+y*uy);
  const col=Math.round(6+x*uy-y*ux);
  if(row<0||row>=drawnSword.length||col<0||col>=13)continue;
  const colors=row>=7&&row<=10?guardPalette:swordPalette;
  const color=colors[drawnSword[row][col]];
  if(color){c.fillStyle=color;c.fillRect(hx+x,hy+y,1,1);}
 }
}
