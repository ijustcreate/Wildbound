// Small face plates use the live head pivot. The outer contour stays on the
// skull, while the eyes and mouth travel toward the near cheek in a turn.
const plates={
 skull:[
 '......ooooooo......',
 '....oobbbbbbboo....',
 '...obbhhhhhhhbbo...',
 '..obhhhhhhhhhhbbo..',
 '.obhhhhhhhhhhhhbbo.',
 '.obhhhhhhhhhhhhbbo.',
 'obbhhhhhhhhhhhhhbbo',
 'obhhooohhhhhooohhbo',
 'obhooooohhhooooohbo',
 'obhooooohhhooooohbo',
 'obhooooohhhooooohbo',
 '.obbooohhohhooobbo.',
 '.obhhhhhohohhhhbbo.',
 '..obohhhhhhhhhobo..',
 '...oboohohohooobo..',
 '....obbooooobbbo...',
 '.....obbobobbo.....',
 '......ooooooo......'],
 sack:[
 '......ooooooo......',
 '....oobbbbbbboo....',
 '...obhbbbhbbbbbbo..',
 '..obbhbbbbbhbbbbo..',
 '..obhbbbbbbbbbbbbo.',
 '.obbbhbbbbbbbbbbo..',
 '.obobbbbbbbbbboobo.',
 '.obooobbbbbbooobbo.',
 '.obooooobbooooobbo.',
 '.obboooobbbooobbbo.',
 'obbbsbbbbsbbbbbbbbo',
 'ohbbbbbbbbbbbbobbbo',
 'obboobbbbbbbooobbso',
 'obbooooooooooobbso.',
 '.obboooooooobbbsso.',
 '..obbsbsbsbsbbsso..',
 '...oobbbbbbbbsso...',
 '.....oooooooooo....'],
 mask:[
 '......ooooooo......',
 '....oobbbbbbboo....',
 '...obhbhbhbhbhbo...',
 '..obhhbhbhbhbhhbo..',
 '..ohhhhhhhhhhhhbo..',
 '.obhhhhhhhhhhhhbbo.',
 '.oboooohhhhoooobbo.',
 '.ohoohoohhoohhoobo.',
 '.ohooooohhooooohbo.',
 '.oboooohhhhoooobbo.',
 '..obbhhhhohhhbbbo..',
 '..obhhhhhohhhhbbo..',
 '..ohooooooooooobo..',
 '..ohohohohohohobo..',
 '..obooooooooooobo..',
 '...obbbsbsbsbbbo...',
 '....ooooooooooo....'],
};
const palettes={
 skull:{h:'#fff5d7',b:'#d8ceb9',o:'#221b2c',s:'#98859b'},
 sack:{h:'#ffcf78',b:'#c68f4d',o:'#2a1b26',s:'#7a4735'},
 mask:{h:'#f6dfb4',b:'#c29a84',o:'#352537',s:'#786171'},
};
export function festivalMask(c,x,y,hat,side,behind){
 const rows=plates[hat],palette=palettes[hat];
 const shift=side;
 for(let j=0;j<rows.length;j++){
  const row=rows[j],first=row.indexOf('o'),last=row.lastIndexOf('o');
  for(let i=first;i<=last;i++){
   let code=row[i];
   if(j>=6&&i>first&&i<last){
    const sample=i-shift;
    code=behind||sample<=first||sample>=last||((i===first+1||i===last-1)&&j<12)?'b':row[sample];
   }
   if(!palette[code])continue;
   c.fillStyle=palette[code];c.fillRect(Math.round(x)+i-9,Math.round(y)+j-11,1,1);
  }
 }
}

