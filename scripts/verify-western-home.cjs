const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const src=fs.readFileSync(path.join(__dirname,'verify-maple-heritage.cjs'),'utf8');
const start=src.indexOf(' p.mapleWest=true;t.finalGame.western=true;');
const end=src.indexOf(' return {images,checks,failure:',start);
const body=`
 const {withFrontierHome,frontierHome,wildHomesteadPoolAt,wildHomesteadBoardTable}=await import('./src/wild-homestead-layout.mjs');
 const pool=house.pools[0],board=house.board;
 renderer.cameraFollowSpeed=1000;
 const focus={x:floor.x+floor.w/2,y:floor.y+floor.h/2+45,zoom:.42};
 place(floor.x+floor.w/2,floor.y+floor.h+105);
 p.mapleWest=false;t.finalGame.western=false;shot('modern',focus);
 p.mapleWest=true;t.finalGame.western=true;shot('western',focus);
 withFrontierHome(t,true,()=>{
  check('western skin active',frontierHome(t.design));
  check('dry yard',!wildHomesteadPoolAt(t.design,pool.x+20,pool.y+20));
  check('same board',wildHomesteadBoardTable(t.design)===board);
 });
 p.mapleWest=false;t.finalGame.western=false;
 check('modern pool restored',wildHomesteadPoolAt(t.design,pool.x+20,pool.y+20));
 p.mapleWest=true;t.finalGame.western=true;
 place(board.x+board.w/2,board.y+board.h+25);
 shot('board',{x:board.x+board.w/2,y:board.y+board.h/2,zoom:1.15});
`;
const file=path.join(__dirname,'.western-home-harness.cjs');
fs.writeFileSync(file,(src.slice(0,start)+body+src.slice(end)).replaceAll('maple-heritage','western-home'));
const r=cp.spawnSync(process.execPath,[file],{stdio:'inherit'});fs.unlinkSync(file);process.exit(r.status??1);
