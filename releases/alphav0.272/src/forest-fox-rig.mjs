import data from './forest-fox-data.mjs';
import {ensureFoxSwipe} from './fox-attack-motion.mjs';
export function defaultForestFoxMotion(){
 const model=structuredClone(data);
 return ensureFoxSwipe({version:1,type:'forest_fox',name:'Forest fox / NPC 36512',...model,
  palette:{outline:'#3c302a',shade:'#9d522f',body:'#c66e35',light:'#d88747',cream:'#ecdfc2',creamShade:'#bcb198',creamLight:'#ecdfc2',boots:'#3c302a',bootLight:'#615044',eye:'#b4c977',nose:'#302a26'},
  shape:{bodyWidth:6.3,headRadius:6.2,limbWidth:3.5,tailWidth:5.4},
  visibility:Object.fromEntries(Object.keys(model.joints).map(n=>[n,Array(8).fill(true)]))});
}
