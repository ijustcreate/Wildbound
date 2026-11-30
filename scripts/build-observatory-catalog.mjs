// The Hipparcos input is the CDS I/239/hip_main VizieR TSV described in assets/astronomy/README.md.
// node scripts/build-observatory-catalog.mjs path/to/d3-celestial-package path/to/hipparcos.tsv
import {readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';

const [source,measurements]=process.argv.slice(2);
if(!source||!measurements)throw Error('Pass the unpacked D3-Celestial package and the VizieR Hipparcos TSV.');
const manifest=JSON.parse(readFileSync(join(source,'package.json'),'utf8'));
if(manifest.name!=='d3-celestial'||manifest.version!=='0.7.35')throw Error('Expected d3-celestial 0.7.35.');
const from=name=>JSON.parse(readFileSync(join(source,'data',name+'.json'),'utf8'));
const deep=from('stars.8').features;
const starNames=from('starnames');
const byCoordinates=new Map();
const key=point=>point.join(',');
for(const star of deep) {
  const pos=key(star.geometry.coordinates);
  const previous=byCoordinates.get(pos);
  if(!previous||star.properties.mag<previous.properties.mag)byCoordinates.set(pos,star);
}

const constellationNames=new Map(from('constellations').features.map(({id,properties})=>[id,properties]));
const anchors=new Map();
const constellations=new Map();
for(const {id,geometry} of from('constellations.lines').features){
  const paths=geometry.coordinates.map(path=>path.map(coordinates=>{
    const star=byCoordinates.get(key(coordinates));
    if(!star)throw Error(`No HIP catalog entry for ${id} ${coordinates}.`);
    anchors.set(star.id,star);
    return star.id;
  }));
  const {name,en}=constellationNames.get(id);
  // Serpens is one region whose two figures are separated by Ophiuchus.
  if(constellations.has(id))constellations.get(id)[3].push(...paths);
  else constellations.set(id,[id,id==='Ser'?'Serpens':name,en.replaceAll('\u2005',' '),paths]);
}

const lines=readFileSync(measurements,'utf8').split(/\r?\n/);
const header=lines.findIndex(line=>line==='HIP\tVmag\tRAICRS\tDEICRS\tpmRA\tpmDE\tB-V');
if(header<0)throw Error('Missing HIP, Vmag, RAICRS, DEICRS, pmRA, pmDE, B-V in the Hipparcos TSV.');
const number=value=>String(value??'').trim()!==''&&Number.isFinite(Number(value))?Number(value):null;
const nameFor=id=>starNames[id]?.name?.replaceAll('\u2009',' ')||'';
const rows=new Map();
for(const line of lines.slice(header+3)){
  const [id,mag,ra,dec,pmRA,pmDec,bv]=line.split('\t').map(number);
  if(!Number.isInteger(id)||mag===null||ra===null||dec===null||mag>8.2)continue;
  rows.set(id,[id,ra,dec,mag,bv,nameFor(id),pmRA,pmDec]);
}
if(rows.size<48000)throw Error(`Only ${rows.size} astrometric measurements. Export the entire V ≤ 8.2 catalog.`);
for(const [id,anchor] of anchors)if(!rows.has(id)){
  // D3-Celestial carries the published J2000 position for Alula Australis,
  // a multiple system without a single-star astrometric solution in I/239.
  if(id!==55203)throw Error(`No Hipparcos measurements for figure anchor HIP ${id}.`);
  const [ra,dec]=anchor.geometry.coordinates;
  rows.set(id,[id,ra,dec,anchor.properties.mag,number(anchor.properties.bv),nameFor(id),null,null,2000]);
}
const stars=[...rows.values()].sort((left,right)=>left[3]-right[3]||left[0]-right[0]);

const serializeRows=rows=>rows.map(row=>'    '+JSON.stringify(row)).join(',\n');
const output=new URL('../assets/astronomy/',import.meta.url);
mkdirSync(output,{recursive:true});
writeFileSync(new URL('sky-catalog.json',output),`{\n  "epoch": 1991.25,\n  "stars": [\n${serializeRows(stars)}\n  ],\n  "constellations": [\n${serializeRows([...constellations.values()])}\n  ]\n}\n`);
copyFileSync(join(source,'LICENSE'),new URL('D3-Celestial-LICENSE.txt',output));
console.log(`Wrote ${stars.length} HIP stars and ${constellations.size} constellations.`);
