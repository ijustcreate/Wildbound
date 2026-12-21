import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CHESS_VIEW_STEP,CHESS_PHONE_RIM,chessView,landscapeChessView,phoneChessScale,portraitChessScale,chessSpectatorBounds,safeChessSpectatorAnchor} from '../src/wildbound-chess-view.mjs';
import {armyDirection,boardUnitScale,soldierScale} from '../src/wildbound-chess-armies.mjs';

test('portrait fields fit the 392 by 350 slot even between the reference views',()=>{
  for(const meadow of [true,false]){
    const rim=meadow?0:CHESS_PHONE_RIM;
    for(let i=0;i<256;i++){
      const angle=i*CHESS_VIEW_STEP/32,view=chessView(angle,true),fit=phoneChessScale(angle,meadow);
      for(const col of [-rim,8+rim])for(const row of [-rim,8+rim]){
        const [x,y]=view.point(col,row);
        assert.ok(Math.abs((x-196)*fit)<196);
        assert.ok((y-135)*fit>=-175&&(y-135+(meadow?5:3))*fit<175);
      }
      if(i%32===0){
        const xs=[[0,0],[0,8],[8,0],[8,8]].map(p=>view.point(...p)[0]);
        const fraction=(Math.max(...xs)-Math.min(...xs))*fit/392;
        assert.ok(Math.abs(fraction-(i%64 ? .877 : meadow ? .988 : .955))<.004);
        assert.equal((armyDirection(view,'w')+4)%8,armyDirection(view,'b'));
      }
    }
  }
});

test('landscape phones fit the rim and every piece at stops and between turns',()=>{
  for(const [width,height] of [[314,304],[413,359],[566,374],[632,414]]){
    for(let i=0;i<256;i++){
      const view=landscapeChessView(i*CHESS_VIEW_STEP/32,width,height);
      const {scale,offsetY}=view;
      const fits=(col,row,radius,top,bottom)=>{
        const [x,y]=view.point(col,row);
        assert.ok((Math.abs(x-196)+radius)*scale<=width/2+.01);
        assert.ok((y-135-top)*scale+offsetY>=-height/2-.01);
        assert.ok((y-135+bottom)*scale+offsetY<=height/2+.01);
      };
      for(const col of [-CHESS_PHONE_RIM,8+CHESS_PHONE_RIM])for(const row of [-CHESS_PHONE_RIM,8+CHESS_PHONE_RIM])fits(col,row,2,2,6);
      for(let col=0;col<8;col++)for(let row=0;row<8;row++){
        fits(col+.5,row+.5,20,40,6);
        const [x,y]=view.cell(...view.point(col+.5,row+.5));
        assert.equal(Math.floor(x),col);
        assert.equal(Math.floor(y),row);
      }
    }
  }
});

test('only humanoid board poses gain 30 percent over their card and spectator sizes',()=>{
  const original=soldierScale({});
  for(const piece of 'pnbrqkPNBRQK'){
    for(const team of [{},{undead:true},{coven:true},{monster:true},{court:true},{regular:true},{christmas:true}]){
      const boardScale=boardUnitScale(piece,team);
      const animal=team.court||(team.monster&&piece.toLowerCase()==='n');
      assert.equal(soldierScale({piece,boardScale}),original*(animal||team.regular?1:1.3));
      assert.equal(soldierScale({piece,spectator:true}),original);
    }
  }
});

test('spectator anchors keep full footprints within the clipped foreground on every phone rotation',()=>{
  for(let turn=0;turn<8;turn++){
    const view=chessView(turn*CHESS_VIEW_STEP);
    const width=386*536/392*portraitChessScale(view), height=width*358/536;
    const canvas={left:195-width/2,top:200-height/2,width,height};
    const bounds=chessSpectatorBounds(canvas,{left:4,right:386,top:41,bottom:359});
    for(const col of [-1.73,-1.08,9.08,9.73]){
      for(const row of [1,2.4,4,5.6,7]){
        const [x,y]=safeChessSpectatorAnchor(...view.point(col,row),bounds);
        assert.ok(x>=bounds.left+26 && x<=bounds.right-26);
        assert.ok(y>=bounds.top+53 && y<=bounds.bottom-14);
      }
    }
  }
});

test('safe coordinates stay unchanged; custom effects can request extra margin',()=>{
  const canvas={left:20,top:20,width:1072,height:716};
  const bounds=chessSpectatorBounds(canvas,{left:20,right:1092,top:20,bottom:736});
  assert.deepEqual(bounds,{left:-72,right:464,top:-44,bottom:314});
  assert.deepEqual(safeChessSpectatorAnchor(30,65,bounds),[30,65]);
  assert.deepEqual(safeChessSpectatorAnchor(-100,400,bounds,{radius:40,above:80,below:20}),[-32,294]);
  assert.equal(chessSpectatorBounds({...canvas,width:0},canvas),null);
});
