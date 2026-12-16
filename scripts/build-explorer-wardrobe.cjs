const fs=require('node:fs');
const esbuild=require('esbuild');
esbuild.build({
 entryPoints:['scripts/explorer-wardrobe.mjs'],bundle:true,minify:true,format:'esm',target:'es2022',
 outfile:'test-output/scale-site/dist/wardrobe.js',logLevel:'error',
 plugins:[{name:'comparison-art',setup(build){
   build.onLoad({filter:/humanoid-hd\.mjs$/},({path})=>({contents:fs.readFileSync(path,'utf8').replaceAll('../assets/humanoid-hd/','./assets/humanoid-hd/'),loader:'js'}));
 }}]
}).catch(err=>{console.error(err);process.exitCode=1});