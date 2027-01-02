// Bounded identity memo for stable authored/streamed prop rasters. No changes
// to key format, LOD thresholds, phase, texture selection or invalidation.
const LIMIT=1024;
const primitive=v=>v===null||(typeof v!=='object'&&typeof v!=='function');
export function createNativeRasterKey(isTree,settings){
 const memo=new Map();
 const keyFor=(o,biome,sprite,scale)=>{
  const tree=isTree(o.kind),revision=sprite?.revision||0,e=memo.get(o);
  const x=tree?(o.artSourceX??o.x):0,y=tree?(o.artSourceY??o.y):0,root=tree?(o.rootY??o.y)-o.y:0;
  if(e&&e.tree===tree&&e.biome===biome&&e.revision===revision&&e.scale===scale&&e.id===o.id&&e.kind===o.kind&&e.size===o.size&&e.width===o.width&&e.height===o.height&&(!tree||
   e.x===x&&e.y===y&&e.root===root&&e.seed===o.seed&&e.coconuts===o.coconuts&&e.treeType===o.treeType&&e.treeVariant===o.treeVariant&&e.variant===o.variant&&e.season===o.season&&e.leafHabit===o.leafHabit&&e.autumnAccent===o.autumnAccent&&e.realmPalette===o.realmPalette&&e.hangingMoss===o.hangingMoss&&
   e.f0===settings.season&&e.f1===settings.trunkHeight&&e.f2===settings.canopyWidth&&e.f3===settings.branchSpread&&e.f4===settings.oak&&e.f5===settings.birch&&e.f6===settings.pine&&e.f7===settings.wind&&e.f8===settings.canopySway&&e.f9===settings.leafFlutter))return e.key;
  const parts=[o.id,o.kind,o.size,o.width,o.height,biome,revision,scale];
  if(tree)parts.push(x,y,root,o.seed,o.coconuts,o.treeType,o.treeVariant,o.variant,o.season,o.leafHabit,o.autumnAccent,o.realmPalette,o.hangingMoss,settings.season,settings.trunkHeight,settings.canopyWidth,settings.branchSpread,settings.oak,settings.birch,settings.pine,settings.wind,settings.canopySway,settings.leafFlutter);
  const key=parts.join(':');
  // Unexpected mutable values may change stringification without changing
  // object identity. Preserve old behavior rather than caching those values.
  if(!parts.every(primitive)){memo.delete(o);return key;}
  if(!e&&memo.size>=LIMIT)memo.delete(memo.keys().next().value);
  memo.set(o,{key,tree,biome,revision,scale,id:o.id,kind:o.kind,size:o.size,width:o.width,height:o.height,x,y,root,
   seed:o.seed,coconuts:o.coconuts,treeType:o.treeType,treeVariant:o.treeVariant,variant:o.variant,season:o.season,leafHabit:o.leafHabit,autumnAccent:o.autumnAccent,realmPalette:o.realmPalette,hangingMoss:o.hangingMoss,
   f0:settings.season,f1:settings.trunkHeight,f2:settings.canopyWidth,f3:settings.branchSpread,f4:settings.oak,f5:settings.birch,f6:settings.pine,f7:settings.wind,f8:settings.canopySway,f9:settings.leafFlutter});
  return key;
 };
 keyFor.cacheSize=()=>memo.size;
 return keyFor;
}
