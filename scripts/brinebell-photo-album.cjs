// Offline contact sheets for the actual Electron captures. No game art is baked from these.
const fs=require('node:fs'),path=require('node:path');
const directory=path.resolve(process.argv[2]||'test-output/brinebell/packaged');
const houses=[
 ['orchard','Orchard farmhouse','Fenna Rusk','Bee skep, drying pears, and the chest for Pip’s scarf.'],
 ['bakery','Emberloaf Bakery','Pell Crumb','A stone flour mill, biscuit scales, and a rack of braided loaves.'],
 ['herbs','Sedge & Salve','Iri Sedge','Copper still, moon dial, and birch broom. The Floo hearth opens into the main aisle.'],
 ['hall','Town hall','Orra Venn','Soundings map, petition chest, and a harbor pilot’s clock.'],
 ['inn','The Copper Gull','Jory Gull','Fiddle case, stacked ale casks, and a chalkboard by the guest rooms.'],
 ['cooper','Cooperage','Dessa Hoop','A stave-soaking vat, hoop gauge, and adze.'],
 ['nets','Net loft','Nella Kett','Net loom, cork floats in crew colors, and a woven lobster pot.'],
 ['forge','Harbor forge','Bram Tern','Quench tub, coal wagon, and the salvaged pier-chain winch.'],
 ['boats','Skell Boatworks','Ada Skell','A model schooner, keel compass, and rolls of sailcloth.'],
 ['fish','Fish smokehouse','Veska Reed','Salt pan, catch board, and jars of pickled fish.'],
 ['chapel','Tide chapel','Brother Tavin','Book of names, scallop-shell font, and a fan of votives.'],
 ['beacon','Beacon tower','Ena Wick','A brass telescope, oil cans, and signal flags.'],
 ['croft','Upland croft','Pip Rill','Spinning wheel, mixed fleece basket, and a lamb sampler opposite the pasture gate.'],
 ['marsh','Marsh hut','Siv Vale','Reed creel, field press, and a chart of the shrinking reed beds.'],
 ['ferry','Arlo cottage','Tam Arlo','Crossed oars, a tide glass, and the brass-trimmed fare box.']
];
const shots=[
 ['02-brinebell-town','Bell Square','Market and inn','Follow the orchard road past the pear cart to the bell.'],
 ['30-witch-garden','Iri’s garden','Apothecary','Walk between separate beds of tide lavender, shell poppies, and amber bellflowers.'],
 ['31-boat-repair','The repair slip','Working waterfront','The two pieces of the schooner sit off the street in Ada’s yard.'],
 ['32-lanterns','Lantern walk','After dark','Six tide lamps mark the town’s paths.'],
 ['33-floo-night','Inside the Floo arch','After dark','The explorer is visible in the open firebox.'],
 ...houses.map(([key,...rest])=>['home-'+key,...rest])
];
for(const [file] of shots)if(!fs.existsSync(path.join(directory,file+'.png')))throw Error('Missing screenshot '+file);
const cards=shots.map(([file,title,who,details],i)=>'<article tabindex="0" id="'+file+'"><a href="'+file+'.png"><img '+(i?'loading="lazy"':'')+' src="'+file+'.png" alt="'+title+' in the game"></a><div><small>'+String(i+1).padStart(2,'0')+' / '+who+'</small><h2>'+title+'</h2><p>'+details+'</p></div></article>').join('');
fs.writeFileSync(path.join(directory,'brinebell.html'),'<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Brinebell · Field notebook</title><style>*{box-sizing:border-box}body{margin:0;background:#f3ecdb;color:#253c36;font:16px/1.5 system-ui}header,main{max-width:1450px;margin:auto;padding:2rem 4vw}header{border-bottom:1px solid #bcb39a}header b,small{font:bold 12px/1.6 system-ui;letter-spacing:.1em;text-transform:uppercase;color:#805833}h1,h2{font:normal 2rem/1.1 Georgia,serif;margin:.35em 0}h1{font-size:clamp(3rem,7vw,6rem)}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:1.6rem}article{background:#fffbef;border:1px solid #c6b998}article div{padding:.8rem 1rem 1.2rem}img{display:block;width:100%;height:auto;image-rendering:pixelated}a:focus-visible{outline:4px solid #a47227}p{margin:.4em 0}a{color:#215249}</style><header><b>Wildbound · Field notebook</b><h1>Brinebell</h1><p>The harbor, gardens, and fifteen homes. Select a screenshot to see it at full size.</p><p><a href="#home-orchard">Jump to the interiors</a></p></header><main>'+cards+'</main></html>');
