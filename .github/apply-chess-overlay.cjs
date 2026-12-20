// Materialize a release's verified chess overlay in the disposable Pages checkout.
const fs=require('node:fs'),path=require('node:path');
const hash=text=>require('node:crypto').createHash('sha256').update(text).digest('hex');
const files=['app.mjs','src/wildbound.css','src/wildbound-chess.css','src/wildbound-chess-ui.mjs','src/wildbound-chess-view.mjs'];
function applyChessOverlay(dir, manifestFile){
 const manifest=JSON.parse(fs.readFileSync(manifestFile,'utf8'));
 for(const file of files){
  const entry=manifest[file],target=path.join(dir,file);
  let body=fs.readFileSync(target,'utf8');
  if(hash(body)!==entry.before)throw Error('Unexpected chess overlay base: '+target);
  for(const [before,after] of entry.changes){
   const at=body.indexOf(before);
   if(at<0||body.indexOf(before,at+before.length)!==-1)throw Error('Chess overlay mismatch: '+target);
   body=body.slice(0,at)+after+body.slice(at+before.length);
  }
  if(hash(body)!==entry.after)throw Error('Unexpected chess overlay output: '+target);
  fs.writeFileSync(target,body);
 }
}
module.exports=applyChessOverlay;
