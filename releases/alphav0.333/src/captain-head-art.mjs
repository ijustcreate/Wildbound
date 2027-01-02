// Original eight-direction pixel portraits for the Oathless Captain. One
// indexed compound image prevents separate eyelid/hair/head z-fighting.
// Strong tapered face, swept gold hair and short tied nape; no pasted eyes.
const F=[
'.....kkkk.....',
'...kkhllhkk...',
'..khlllllhhk..',
'.khllhhhhhhlk.',
'.khhsssshhhlk.',
'.khsssssshhhk.',
'..ksbsssbshk..',
'.ksse-sse-shk.',
'.kssssnsssshk.',
'..kssnnsssk...',
'..ksssmmssk...',
'...kssssd k...'.replace(' ',''),
'....kdddk.....',
'.....kkk......'];
const D=[
'.....kkkk.....',
'...kkhllhkk...',
'..khlllllhhk..',
'.khllhhhhhlhk.',
'.khhsssshhhlk.',
'.khsssssshhhk.',
'..kssbssshhk..',
'.ksssse--hhk..',
'.kssnssssshk..',
'..knnsssssk...',
'..kmssssddk...',
'...kssdddk....',
'....kddk......',
'.....kk.......'];
const S=[
'......kkk.....',
'....kkhllkk...',
'...khllllhhk..',
'..khllhhhhhhk.',
'..khhshhhhhhk.',
'..ksssshhhhhk.',
'.kssbsshhhhk..',
'.kse--sshhhk..',
'kssssnsshhhk..',
'.ksnsssshhk...',
'.kmsssddhhk...',
'..kssddhhkk...',
'...kddkhh k...'.replace(' ',''),
'....kkkkkk....'];
const R=[
'.....kkkk.....',
'...kkhllhkk...',
'..khlllllhhk..',
'.khllhhhhhhlk.',
'.khhlhhhhhhhk.',
'.khhhhhlhhhkh.',
'..khhhhhhhshk.',
'..khhhhhhhshk.',
'..khhhhhhss k.'.replace(' ',''),
'...khhhhhssk..',
'...khhhdss k..'.replace(' ',''),
'....kddkkhkk..',
'.....kkhhlhk..',
'.......kkkk...'];
const B=[
'.....kkkk.....',
'...kkhllhkk...',
'..khlllllhhk..',
'.khllhhlllhlk.',
'.khhlhhhlhhhk.',
'.khhhhhlhhhhk.',
'..khhhhhhhhk..',
'..khhhhlhhhk..',
'..khhhhhhhhk..',
'...khhhlhhk...',
'...khhhhhhk...',
'....khddhk....',
'.....kddk.....',
'.....khhk.....',
'.....kkkk.....'];
const fit=rows=>rows.map(r=>r.padEnd(14,'.').slice(0,14)),flip=rows=>fit(rows).map(r=>[...r].reverse().join(''));
const views=[fit(F),fit(D),fit(S),fit(R),fit(B),flip(R),flip(S),flip(D)];
export function drawCaptainHead(c,h,d,pal={},action='idle'){
 const colors={k:pal.outline||'#332d35',h:pal.hairShade||'#755333',l:pal.hairLight||'#e6c579',s:pal.skin||'#e2b58a',b:'#79533f',e:action==='death'?'#8c5947':'#275452','-':action==='death'?'#8c5947':'#e9dfca',n:pal.skinLight||'#f1ceb0',m:'#9b6258',d:pal.skinShade||'#b37d62'};
 const rows=views[d&7],ox=Math.round(h.x)-7,oy=Math.round(h.y)-7;
 for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++){const ink=colors[rows[y][x]];if(ink){c.fillStyle=ink;c.fillRect(ox+x,oy+y,1,1);}}
}
