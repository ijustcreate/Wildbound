// Two world units per pixel. Bottom center is the interaction point.
// Warm upper-left light, cool contact shadows.
const ink={k:'#241e2b',b:'#71412e',w:'#b56d38',g:'#f0b84f',h:'#fff2b4',
 r:'#ae3942',p:'#f57852',s:'#48516a',m:'#9196a5',i:'#e1dfce',
 d:'#196456',l:'#79bc4d',a:'#7debe3',t:'#2aa2b2',v:'#9459bd'};
const designs={
 crate:'kkkkkkkkk/kggggggwk/kgwbbbwwk/kgwgbwbwk/kgbwgwbbk/kgwbgwwbk/kgwbbgwwk/kwwwwwwwk/kkkkkkkkk',
 lantern:'...kkk.../..kg.bk../.kkkkkkk./kgwwwwwbk/.kghhhwk./.khhhhgk./.khhggwk./.kggwpwk./kgwwwwwbk/.kkkkkkk.',
 rod:'....khk../...khgk../..khgk.../.kgggggk./..kkhgk../...kgk.../..kkgkk../.kmkgksk./ksssssssk',
 vine:'lk...kl./dll.klld/.dkpkd../.kphpk../klkpkllk/dld.kld./..klk.../.kldklk./.dk..dd.',
 pod:'..ll..../...dlld./..kkkk../.klghlk./kllgpldk/klgpgldk/kllglddk/.kdddk..',
 flower:'..p.p../.prprp./.rghgr./.prgrp./..rdr../l..d..l/dlldlld/.ddddd./...d...',
 hive:'...kkk.../..khggk../.kggwwbk./.khggggk./kwwwwwwbk/khgggkkwk/kwwwwkkbk/.kggggwk./..kkkkk..',
 sheep:'.kkk.kkk../kiihiiiik./khiiiikkkk/kiimimksmk/.kmmmkshkk/..kkkkskk./..kb.kb...',
 shop:'.kkkkkkkkk./kphpripirpk/kriiriiirrk/.kwwbbbbbk./.kg..gg.bk./.kw.rhl.bk./khgggggggwk/.kwwbwbbbk./.kkkkkkkkk.',
 stone:'...kkkk.../..kiimmk../.kmmmsmmk./kimmkssssk/kmmsskmssk/.kssssssk.',
 crown:'h...h...h/gk.kgk.kg/kgkghgkgk/kgggrggwk/.khgrgwk./.kwwwwwk./..kkkkk..',
 ward:'...ka.../..khak../.katttk./..ktdk../...kk.../..kggk../..kssk../.kmaskk./kmmssssk',
 mirror:'..kkkkk../.kghggwk./kgahaatwk/khhaattwk/kgaattdwk/.kgwwwbk./...kwk.../..kgwwk../.kwwwwbk.',
 bell:'...kkk.../...kgk.../..kggwk../.khgggwk./.khggwwk./.kggwwwk./kgwwwwwbk/khgggggwk/..kkgkk..',
 feather:'.....kkk/....khik/...khiik/..khiik./.khiik../.kiik.../.kmk..../kgk.....',
 bone:'.....kk./....khik/....kmik/...kikk./..khk.../kkik..../khik..../.kmk....',
 crystal:'...k..../..khk.../.khatk../.kaatk.k/.katdkak/khatkatk/katdktdk/.ktdddk.',
 pack:'..kkkk../.kwbbwk./kgwwwwwk/kgggggwk/kwbhkbwk/kbkkkkbk/kwgggwwk/kwbbbbwk/.kkkkkk.',
 seal:'..kkkk../.khggwk./khgwwgwk/kggahgwk/kgwttgwk/kwggggbk/.kwwwbk./..kkkk..',
 winch:'..kkkkk.../.kgwwwbk../kgk...kbk./kbkkkkkbkk/kgwiiiwbgk/kbkkkkkbkk/kb..g..kb./kb..g..kb./kkkkkkkkk.',
 sled:'....kk...kk/...kgk..kgk/..kggggggk./.kwwwwwwk../kggggggk..k/kkkkkkkkkk./.ks....ks..',
 bridge:'kk.......kk/kgkkkkkkkgk/kwgggggggwk/kbwwwwwwwbk/kbkkkkkkkbk/ks.......sk',
 gate:'kk.......kk/kgkkkkkkkgk/kwwwgggwwwk/kb..kwk..bk/kb.kw..k.bk/kbwwwwwwwbk/kb.......bk',
 mireheart:'....l..../..dlld.../..kkkkk../.klhhllk./klllglllk/klkgggklk/kldlglddk/.kdddddk.',
 stairs:'....kkkkkk/....kimmms/..kkkkkkkk/..kimmmssk/kkkkkkkkkk/kimmmmmssk/kssssssssk',
 low:'......../......../...k..../..khk.../.khatk.k/.katdkak/katdktdk/.ktdddk.',
 high:'...k..../..khk.../.khatk../.khatk../.kaatk../.kaatk.k/.katdkak/khatkatk/katdktdk/.ktdddk.',
 tracks:'....b.b.b/.....bbb./.....kkk./........./b.b.b..../.bbb...../.kkk.....',
 drum:'.kkkkkkk./khhhhhhgk/kggggggwk/kbrwrrwbk/kwrrwwrrk/kbwwrrwbk/kggggggwk/.kkkkkkk.',
 eye:'...kkk.../..kimsk../.kmmsssk./khhhaahhk/kiaaktaik/.kmmtssk./kmmsssssk',
 flag:'.h......./.krrrrr../.kpprrrrk/.krrrrrk./.k...rrrk/.k......./.w......./.b......./.k.......',
 throne:'g..h..g/kggrggk/kgrprwk/kgrrrwk/kgrrrwk/gkkkkkg/kggggwk/kwwwwwk/kb...bk',
 crypt:'...kkk.../..kimsk../.kmmsssk./kmmggmssk/kmskkkssk/kmskkkssk/kmskkkssk/ksssssssk',
 rope:'..kkkkk../.kggggwk./kgk...kwk/kgkwgwkwk/.kgwwgwk./..kkkkwgk',
 trap:'k..k..k/ik.i.ki/sikkkis/.sgggs./.kkkkk.',
 fruit:'...lld./..bd.../.kkkkk./khgggwk/kggggwk/kgwwwbk/.kbbbk.',
 banana:'......gk/.....kgk/k...kgwk/kgkggwk./.kwwwk../..kkk...',
 pumpkin:'...dl.../...b..../.kkkkkk./kgpgpppk/kpwpwpwk/krwrwrwk/.krrrbk.',
};
const sprites=new Map();
export function drawObjectiveSprite(c,prop,x,y){
 const key=Object.hasOwn(designs,prop)?prop:'tracks';
 if(!sprites.has(key)){
  const rows=designs[key].split('/'),pixels=[];
  rows.forEach((line,j)=>[...line].forEach((ch,i)=>{
   if(ink[ch])pixels.push([ink[ch],i*2-rows[0].length,(j-rows.length)*2]);
  }));
  sprites.set(key,pixels);
 }
 c.save();c.translate(Math.round(x),Math.round(y));
 c.fillStyle='#19201e70';c.beginPath();c.ellipse(0,0,11,3,0,0,Math.PI*2);c.fill();
 for(const [color,dx,dy] of sprites.get(key)){c.fillStyle=color;c.fillRect(dx,dy,2,2);}
 c.restore();
}
