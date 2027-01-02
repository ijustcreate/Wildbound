export const BURIED_TREASURE_ITEMS = {
  buried_pirates_purse:{name:"Pirate’s Purse",stack:1,supplyOnly:true,rarity:'uncommon',sellPrice:24,color:'#aa7548',description:"A weathered leather purse still heavy with a pirate’s forgotten coins. Valuable to merchants."},
  buried_royal_signet:{name:'Royal Signet',stack:1,supplyOnly:true,rarity:'rare',sellPrice:48,color:'#e5b759',description:'An ornate gold signet stamped with a tiny royal crown. Valuable to merchants.'},
  buried_mermaids_pearl:{name:"Mermaid’s Pearl",stack:1,supplyOnly:true,rarity:'rare',sellPrice:36,color:'#c3e6e2',description:'A lustrous pearl tucked inside a sea-worn pink shell. Valuable to merchants.'},
  buried_jeweled_scarab:{name:'Jeweled Scarab',stack:1,supplyOnly:true,rarity:'rare',sellPrice:64,color:'#55b2a0',description:'An ancient golden beetle with a polished turquoise body. Valuable to merchants.'},
  buried_wedding_ring:{name:'Lost Wedding Ring',stack:1,supplyOnly:true,rarity:'uncommon',sellPrice:18,color:'#dca854',description:'A simple gold band engraved with a pair of tiny hearts. Someone once treasured it.'},
  buried_wishing_penny:{name:'Wishing Penny',stack:1,supplyOnly:true,rarity:'uncommon',sellPrice:0,color:'#c48355',description:'A little copper penny worn smooth by years of pocket wishes. A lovely keepsake to carry to a fountain.'},
};

// Each silhouette is authored on the inventory's actual 48px grid. The
// ground-loot renderer uses the same stepped shapes on its 24px grid.
export function paintBuriedTreasure(c,id,size=48){
  if(!Object.hasOwn(BURIED_TREASURE_ITEMS,id))return false;
  const s=size/48;
  const rect=(x,y,w,h,color)=>{
    const a=Math.round(x*s),b=Math.round(y*s),W=Math.round((x+w)*s)-a,H=Math.round((y+h)*s)-b;
    if(W<=0||H<=0)return;
    if(color===null)c.clearRect(a,b,W,H);
    else{c.fillStyle=color;c.fillRect(a,b,W,H);}
  };
  const paint=(rows)=>rows.forEach(row=>rect(...row));
  const ink='#302633',goldDark='#8b5636',gold='#d59a4d',goldLight='#ffce72',shine='#fff0ad';
  switch(id){
    case 'buried_pirates_purse':
      paint([[12,5,24,8,ink],[16,13,16,6,ink],[10,19,28,20,ink],[6,24,36,12,ink],[10,39,28,4,ink],
        [14,7,20,4,'#c3965a'],[17,10,5,8,'#8d593b'],[25,10,6,8,'#694533'],
        [13,20,22,18,'#ad7448'],[9,26,30,10,'#ad7448'],[15,38,18,3,'#805038'],[32,25,7,11,'#805038'],
        [11,26,3,8,'#dba46c'],[15,22,4,3,'#dba46c'],[19,21,11,3,'#cf9359'],
        [15,16,18,4,'#dca65b'],[21,15,6,7,ink],[22,16,4,5,goldLight],
        [20,20,3,11,'#704536'],[28,20,3,7,'#704536'],
        [14,31,1,6,'#f1c28a'],[16,36,5,1,'#f1c28a'],[31,37,4,1,'#c9905d']]);
      break;
    case 'buried_royal_signet':
      paint([[14,4,20,2,ink],[10,6,28,4,ink],[8,10,32,16,ink],[12,26,24,4,ink],[10,29,28,9,ink],[15,38,18,4,ink],[20,42,8,2,ink],
        [15,6,18,3,goldLight],[12,9,24,15,gold],[10,13,28,10,gold],[14,25,20,3,goldDark],
        [13,29,22,7,gold],[16,36,16,4,goldDark],[20,40,8,2,goldDark],[17,30,14,5,null],[20,35,8,3,null],
        [17,10,14,12,'#4e3848'],[14,13,20,6,'#4e3848'],[18,12,3,4,goldLight],[23,10,3,6,goldLight],[28,12,3,4,goldLight],[18,16,13,2,goldLight],[20,19,9,1,gold],
        [12,10,2,4,shine],[15,8,6,1,shine],[32,22,4,2,goldDark],[13,29,3,5,goldLight]]);
      break;
    case 'buried_mermaids_pearl':
      paint([[10,7,28,3,ink],[6,10,36,5,ink],[4,15,40,20,ink],[8,35,32,5,ink],[13,40,22,3,ink],
        [12,9,24,4,'#e69eb4'],[8,13,32,6,'#bb718a'],[6,19,36,14,'#a66586'],[11,29,26,10,'#e9a3b0'],[15,38,18,3,'#b86d88'],
        [9,14,4,13,'#f3bbc5'],[15,11,3,8,'#f3bbc5'],[33,11,3,8,'#d88da1'],[37,15,3,12,'#d88da1'],
        [9,32,30,3,'#f2becb'],[13,35,22,3,'#ffd5d6'],[21,38,6,1,'#fff0df'],
        [18,14,12,2,'#385969'],[15,16,18,4,'#385969'],[13,20,22,10,'#385969'],[16,30,16,3,'#385969'],
        [18,17,12,2,'#c9edeb'],[16,19,16,9,'#e2eee8'],[15,22,18,5,'#c4e4e2'],[18,28,12,3,'#80b8b5'],[27,24,5,5,'#a6cfd0'],
        [18,19,6,3,'#fff8e8'],[18,22,3,3,'#fff8e8'],[19,18,3,1,'#ffffff']]);
      break;
    case 'buried_jeweled_scarab':
      paint([[20,3,8,5,ink],[12,9,24,5,ink],[7,14,34,6,ink],[4,20,40,11,ink],[8,31,32,5,ink],[12,36,24,5,ink],[20,41,8,4,ink],
        [21,5,6,6,goldLight],[15,11,18,8,goldDark],[9,16,30,3,goldLight],[7,22,34,7,gold],[10,32,28,2,goldDark],
        [13,15,22,20,ink],[16,12,16,26,ink],[19,38,10,3,ink],
        [18,14,12,23,'#286c71'],[15,18,18,15,'#328e83'],[20,37,8,3,'#286c71'],
        [18,16,5,13,'#73c7ad'],[16,20,3,10,'#55b2a0'],[19,16,4,2,'#c0eee1'],
        [24,15,2,23,goldDark],[25,17,1,16,goldLight],[28,20,4,10,'#276773'],
        [12,18,3,3,goldLight],[34,23,5,2,goldLight],[12,29,3,3,goldLight],
        [16,34,4,4,gold],[28,34,4,4,gold],[20,40,8,3,goldLight]]);
      break;
    case 'buried_wedding_ring':
      paint([[13,8,20,3,ink],[8,11,30,5,ink],[5,16,36,14,ink],[8,30,30,6,ink],[13,36,20,4,ink],
        [13,10,20,3,goldLight],[9,13,28,5,gold],[7,18,32,12,gold],[10,30,26,4,goldDark],[15,34,16,4,goldDark],
        [12,14,8,3,shine],[10,17,4,7,goldLight],[33,28,4,5,goldLight],[15,34,5,2,gold],
        [17,16,14,2,ink],[14,18,20,8,ink],[17,26,14,4,ink],
        [17,18,14,8,null],[19,17,10,1,null],[19,26,10,2,null],
        [17,30,3,2,'#985b44'],[21,30,3,2,'#985b44'],[19,32,3,2,'#985b44'],
        [25,30,3,2,'#985b44'],[29,30,3,2,'#985b44'],[27,32,3,2,'#985b44']]);
      break;
    case 'buried_wishing_penny':
      paint([[15,6,18,3,ink],[9,9,30,6,ink],[6,15,36,18,ink],[9,33,30,6,ink],[15,39,18,3,ink],
        [15,8,18,3,'#e9a26c'],[11,11,26,5,'#bc7350'],[8,16,32,16,'#a66748'],[11,32,26,5,'#8d503b'],[15,37,18,3,'#8d503b'],
        [15,12,18,2,'#693e37'],[12,14,24,3,'#693e37'],[11,17,26,14,'#693e37'],[14,31,20,3,'#693e37'],
        [16,14,16,3,'#ce8859'],[14,17,20,14,'#ce8859'],[17,31,14,1,'#ce8859'],
        [22,16,4,16,'#f6bd79'],[16,22,16,4,'#f6bd79'],[20,20,8,8,'#f6bd79'],[23,22,2,3,'#fff0ad'],
        [13,10,5,1,'#ffd19b'],[10,13,2,3,'#ffd19b'],[36,34,2,2,'#c58457']]);
      break;
  }
  return true;
}