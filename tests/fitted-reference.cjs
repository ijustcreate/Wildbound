// In a disposable Electron session only, give .80 its intended palette.
// Keep all of its original drawing code. Strip the prefix on intermediate
// swatches independently from the new runtime's change to the tint parser.
const {session,net}=require('electron');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
module.exports=function reference(){
  if(!process.argv.includes('--fix-reference-tint'))return ()=>{};
  if(!process.argv.includes('alphav0.80'))throw Error('Expected the alphav0.80 reference');
  const file=path.resolve(__dirname,'../dist/alphav0.80/Wildbound-win32-x64/resources/app/src/explorer-kit-art.mjs');
  const url=pathToFileURL(file).href;
  const source=fs.readFileSync(file,'utf8');
  const fixed=source.replace('map(hex=>tint(hex,amount))','map(hex=>tint(hex.slice(-6),amount))');
  if(fixed===source)throw Error('Unexpected reference palette');
  let loaded=false;
  session.defaultSession.protocol.handle('file',req=>{
    if(req.url!==url)return net.fetch(req,{bypassCustomProtocolHandlers:true});
    loaded=true;
    return new Response(fixed,{headers:{'Content-Type':'text/javascript'}});
  });
  return ()=>{
    if(!loaded)throw Error('Reference palette never loaded');
    console.log('Reference .80 with the three nested leg tints corrected in memory');
  };
};
