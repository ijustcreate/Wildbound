// Build a terrain worker without modifying the reference modules.
// Equivalent URL rewriting to bundle-web, targeting packaged Chromium.
const path=require('node:path'),fs=require('node:fs/promises');
const {build,transform}=require('esbuild');
async function bundleTerrain(root,outfile,split=false){
 const entry=path.resolve(root,'src/railway-stream-worker.mjs');
 const result=await build({
   absWorkingDir:root,entryPoints:[entry],bundle:true,format:'esm',
   ...(split?{outdir:path.dirname(outfile),splitting:true,entryNames:path.basename(outfile,'.mjs'),
     chunkNames:'terrain-[hash]',outExtension:{'.js':'.mjs'}}:{outfile}),
   platform:'browser',target:'chrome140',minify:true,keepNames:true,metafile:true,
   plugins:[{name:'terrain-module-urls',setup(builder){
     builder.onLoad({filter:/\.mjs$/},async ({path:file})=>{
       let source=await fs.readFile(file,'utf8');
       if(source.includes('WILDBOUND_WEB_BUNDLE')){
         source=(await transform(source,{format:'esm',minifySyntax:true,define:{WILDBOUND_WEB_BUNDLE:'true'}})).code;
       }
       const rel='./'+path.relative(path.dirname(outfile),file).split(path.sep).join('/');
       const contents=source.replaceAll('import.meta.url','new URL('+JSON.stringify(rel)+',import.meta.url).href');
       return {contents,resolveDir:path.dirname(file)};
     });
   }}]
 });
 const outputs=Object.values(result.metafile.outputs);
 console.log(Object.keys(result.metafile.inputs).length,'inputs',outputs.length,'files',outputs.reduce((n,o)=>n+o.bytes,0),'bytes',
  outputs.map(o=>o.bytes).sort((a,b)=>b-a).slice(0,4));
}
module.exports=bundleTerrain;
if(require.main===module){
 const root=path.resolve(__dirname,'../..');
 const version=process.argv[2];
 if(!/^alphav\d+\.\d+$/.test(version))throw Error('Expected numbered desktop reference');
 bundleTerrain(path.join(root,'dist',version,'Wildbound-win32-x64/resources/app'),
   path.join(root,'test-output',process.argv.includes('--split')?'terrain-split':'','terrain-'+version+'.mjs'),
   process.argv.includes('--split')).catch(e=>{console.error(e);process.exitCode=1});
}
