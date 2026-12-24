const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
// Rebuild from Felix's local, bundled Pixel Book source only.
// No localStorage, private drafts, downloaded fonts, sound, or extra editions.
const input = path.resolve(process.argv[2] || path.join(require('node:os').homedir(),'Desktop','BOok'));
const sourceAssets=path.join(input,'assets');
const root=path.resolve(__dirname,'..');
const output=path.join(root,'assets','portable-library');
const catalogFile=path.join(root,'src','portable-library-catalog.mjs');
const load = name=>JSON.parse(fs.readFileSync(path.join(sourceAssets,name),'utf8'));
const designs=load('book-designs.json'), treatments=load('book-illustration-treatments.json'), composition=load('book-composition.json');
const editions=['starter-novels.json','classic-library.json','inferno-dore.json'].flatMap(load);
const details={
  'dracula':['gothic','bat','A strange count, a distant castle and the terror that follows a traveller home.'],
  'frankenstein':['gothic','lightning','A scientist creates life, and must face what his creation teaches him about humanity.'],
  'dorian-gray':['gothic','mirror','A beautiful young man hides the cost of his choices in a mysterious portrait.'],
  'peter-pan':['wonder','star','Fly to Neverland with Wendy, Peter and a company of extraordinary children.'],
  'divine-comedy':['poetry','laurel','A journey through Inferno, Purgatory and Paradise in Longfellow’s English translation.'],
  'time-machine':['wonder','hourglass','An inventor journeys across the centuries to see what becomes of humankind.'],
  'common-sense':['letters','quill','Thomas Paine’s argument for independence, first published in 1776.'],
  'secret-garden':['wonder','flower','A neglected garden and a lonely young girl bring new life to one another.'],
  'romeo-juliet':['letters','rose','Two young lovers risk everything in a city divided by an ancient feud.'],
  'inferno-dore':['poetry','flame','Dante’s descent into the underworld, translated by H. F. Cary and illustrated by Gustave Doré.']
};
fs.mkdirSync(path.join(output,'illustrations'),{recursive:true});
const catalog=[];
const illustrations=[];
for(const n of editions){
  const spec=details[n.id];if(!spec)throw Error('Unknown edition '+n.id);
  const d=n.design||designs[n.id];
  if(n.sourcePages!==n.textPages.length)throw Error('Page count mismatch '+n.id);
  const pages=n.textPages.map((text,i)=>{
    const design=d.pages[i]||{};
    const {sourceFigures,...fields}=design;
    const page={text,...fields};
    if(n.preserveLines)page.preserveLines=true;
    if(composition[n.id]?.pages?.[i]?.paragraphStarts)page.paragraphStarts=composition[n.id].pages[i].paragraphStarts;
    if(sourceFigures?.length)page.sourceFigures=sourceFigures.map((f,j)=>{
      const treatment=treatments[f.originalSrc||f.src];
      const src=treatment?.processedSrc||f.processedSrc||f.src;
      if(!src.startsWith('assets/book-illustrations/'))throw Error('Unexpected art '+src);
      const from=path.resolve(input,src);
      if(!from.startsWith(path.join(sourceAssets,'book-illustrations')+path.sep))throw Error('Invalid art path');
      const ext=path.extname(from), name=n.id+'-'+(i+1)+'-'+(j+1)+ext;
      fs.copyFileSync(from,path.join(output,'illustrations',name));
      const hash=crypto.createHash('sha256').update(fs.readFileSync(from)).digest('hex');
      illustrations.push({file:'illustrations/'+name,original:src,sha256:hash});
      return {src:'illustrations/'+name,width:treatment?.width||f.width,height:treatment?.height||f.height,alt:f.alt||n.name+' illustration',...(f.source?{source:f.source}:{})};
    });
    return page;
  });
  const contents=(d.contents?.length?d.contents:(n.chapters||[])).map(x=>({page:x.page,label:x.label||x.title}));
  if(!contents.every(x=>Number.isInteger(x.page)&&x.page>=0&&x.page<pages.length))throw Error('Invalid contents '+n.id);
  const record={id:n.id,title:n.name,author:n.author,itemId:'library-book-'+n.id,shelf:spec[0],motif:spec[1],coverColor:n.outside,pageCount:pages.length,description:spec[2]};
  catalog.push(record);
  fs.writeFileSync(path.join(output,n.id+'.json'),JSON.stringify({...record,format:d.format,source:n.source,sourceSha256:n.sourceSha256,translator:n.translator,provenance:n.provenance,contents,pages})+'\n');
}
if(catalog.length!==Object.keys(details).length)throw Error('Missing bundled edition');
fs.writeFileSync(catalogFile,'// Generated from the bundled Pixel Book library. See scripts/import-portable-library.cjs.\nexport const PORTABLE_LIBRARY_BOOKS = Object.freeze('+JSON.stringify(catalog,null,2)+'.map(Object.freeze));\nexport function portableLibraryBook(id){return PORTABLE_LIBRARY_BOOKS.find(b=>b.id===id||b.itemId===id)||null;}\n');
for(const asset of ['page-a-v2.png','page-b-v2.png'])fs.copyFileSync(path.join(sourceAssets,asset),path.join(output,asset));
fs.writeFileSync(path.join(output,'illustration-provenance.json'),JSON.stringify(illustrations,null,2)+'\n');
fs.writeFileSync(path.join(output,'CREDITS.md'),`# Portable Library (from Pixel Book)
These ten editions are the read-only bundled starter library of Felix's Pixel Book. Exact imported text, source pagination, semantic designs and treated page artwork are retained. The open reader uses the Pixel Book parchment textures. No private shelf/save files, local user edits, third-party fonts, existing or generated audio, or full source PDFs are copied.
Sources and available SHA-256 values appear in the corresponding title JSON. The seven Global Grey/SDSU imports bundle public-domain texts rather than publisher PDFs or branding; see Pixel Book README source provenance. Dracula and Frankenstein are the existing source PDF editions (Bram Stoker and Mary Shelley); the former includes 28 page-bound artwork files from the authorized local collection. Illustrated Inferno uses the H. F. Cary translation and Gustave Doré illustrations from Gutenberg ebook 8800, with the existing 75 source plates. Original treated illustration SHA-256 values are in illustration-provenance.json. All title text and artwork remain individually attributed where known. Nothing authored privately by the player is included.
`);
const sizes=fs.readdirSync(output,{recursive:true}).map(f=>path.join(output,f)).filter(f=>fs.statSync(f).isFile()).map(f=>fs.statSync(f).size);
console.log(JSON.stringify({titles:catalog.length,pages:catalog.reduce((sum,b)=>sum+b.pageCount,0),illustrations:illustrations.length,bytes:sizes.reduce((a,b)=>a+b,0)},null,2));
