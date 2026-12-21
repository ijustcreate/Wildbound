const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const source=fs.readFileSync(path.join(__dirname,'verify-maple-heritage.cjs'),'utf8');
const start=source.indexOf(' p.mapleWest=true;t.finalGame.western=true;');
const end=source.indexOf(' return {images,checks,failure:',start);
if(start<0||end<0)throw Error('Heritage harness changed');
const body=`
 p.mapleWest=true;t.finalGame.western=true;
 const cast=residents(g,true);
 const sheriff=cast.find(a=>a.job==='sheriff');
 overhead('sheriff-study',0,0,180,66,6,c=>{
  c.fillStyle='#70543a';c.fillRect(0,0,180,66);
  for(let i=0;i<3;i++){
   const angle=[0,Math.PI/2,Math.PI][i];
   const pose={...sheriff,id:'sheriff-study-'+i,x:30+i*60,y:58,faceX:Math.sin(angle),faceY:Math.cos(angle),moving:false,walking:false};
   renderer.animator.draw(c,pose,g.time,pose.size);
  }
 });
 overhead('outfits',0,0,260,264,4,c=>{
  c.fillStyle='#70543a';c.fillRect(0,0,260,264);
  cast.forEach((a,i)=>{
   const pose={...a,x:32+i%4*65,y:60+Math.floor(i/4)*66,faceX:0,faceY:1,walking:false,moving:false};
   renderer.animator.draw(c,pose,g.time,a.size);
  });
 });
 check('fourteen outfits',cast.length===14);
 view('stable-detail',X(117),Y(280));
`;
const file=path.join(__dirname,'.maple-outfits-harness.cjs');
fs.writeFileSync(file,(source.slice(0,start)+body+source.slice(end)).replace("'maple-heritage'","'maple-outfits'"));
const result=cp.spawnSync(process.execPath,[file],{stdio:'inherit'});
fs.unlinkSync(file);process.exit(result.status??1);
