import {ranks} from './wildbound-chess-roster.mjs';
const straight=[[0,1],[0,-1],[1,0],[-1,0]];
const diagonals=[[1,1],[1,-1],[-1,1],[-1,-1]];
const around=[...straight,...diagonals];
const jumps=[[1,2],[1,-2],[-1,2],[-1,-2],[2,1],[2,-1],[-2,1],[-2,-1]];
const limits={q:10,b:7,r:7,k:1,n:1};
const value={p:1,n:3,b:3,r:5,q:9,k:1000};
export const cellKey=(x,y)=>x+','+y;
export const distance=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));

export function noise(seed,x,y){
  let h=seed^Math.imul(x,0x9e3779b1)^Math.imul(y,0x85ebca6b);
  h=Math.imul(h^(h>>>16),0x7feb352d);
  h=Math.imul(h^(h>>>15),0x846ca68b);
  return (h^(h>>>16))>>>0;
}

// Each eight-square chunk can be reconstructed independently, even west of zero.
export class EndlessChess {
  constructor(seed=Math.floor(Math.random()*0xffffffff)){
    this.seed=seed;
    this.chunks=new Map();
    this.units=new Map();
    this.cleared=new Set();
    this.lost=[];
    this.turn='w';
    this.round=1;
    this.crowns=0;
    this.over=false;
    this.recover=false;
    for(let y=-8;y<16;y+=8)for(let x=-8;x<16;x+=8)this.terrain(x,y);
    this.army('w',0,7,-1);
    this.army('b',0,0,1);
  }
  save(){
    const {seed,round,crowns,turn,over,recover}=this;
    // Preserve move iteration order for the AI. Terrain chunks are disposable.
    return {version:2,seed,round,crowns,turn,over,recover,lost:this.lost.map(({role,slot})=>({role,slot})),
      cleared:[...this.cleared],units:Array.from(this.units.values(),({side,role,x,y,ready,slot})=>({side,role,x,y,ready,slot}))};
  }
  static load(data){
    const count=n=>Number.isSafeInteger(n)&&n>=0;
    if(![1,2].includes(data?.version)||!count(data.seed)||data.seed>0xffffffff||!count(data.round)||!data.round||
      !count(data.crowns)||!['w','b'].includes(data.turn)||typeof data.over!=='boolean'||typeof data.recover!=='boolean'||
      !Array.isArray(data.lost)||data.lost.length>15||
      !Array.isArray(data.units)||data.units.length>32||!Array.isArray(data.cleared)||
      !data.cleared.every(k=>typeof k==='string'&&/^-?\d+,-?\d+$/.test(k)))return null;
    const g=new EndlessChess(data.seed);
    g.units.clear();
    g.cleared=new Set(data.cleared);
    // Version 1 only kept roles. Allocate the closest unclaimed opening
    // slots once, preserving the original AI iteration order.
    const used={w:new Set(),b:new Set()};
    function claim(side,role,slot,file){
      if(data.version===1){
        const preferred=role==='p'?8+file:file;
        slot=file>=0&&file<8&&ranks[preferred]===role&&!used[side].has(preferred)?preferred:
          [...ranks].findIndex((r,i)=>r===role&&!used[side].has(i));
      }
      if(!Number.isInteger(slot)||ranks[slot]!==role||used[side].has(slot))return null;
      used[side].add(slot);
      return slot;
    }
    for(const u of data.units){
      if(!u||!['w','b'].includes(u.side)||!Object.hasOwn(limits,u.role)&&u.role!=='p'||
        !Number.isSafeInteger(u.x)||!Number.isSafeInteger(u.y)||!count(u.ready)||g.at(u.x,u.y)||
        u.role==='k'&&g.king(u.side))return null;
      const slot=claim(u.side,u.role,u.slot,u.x);
      if(slot===null)return null;
      g.put(u.side,u.role,u.x,u.y,slot).ready=u.ready;
    }
    for(const entry of data.lost){
      const role=data.version===1?entry:entry?.role;
      if(!['p','n','b','r','q'].includes(role))return null;
      const slot=claim('w',role,entry?.slot);
      if(slot===null)return null;
      g.lost.push({role,slot});
    }
    if(data.over===!!g.king('w')||data.recover===!!g.king('b')||
      data.recover&&(!data.lost.length||data.over||data.turn!=='w'))return null;
    const {round,crowns,turn,over,recover}=data;
    return Object.assign(g,{round,crowns,turn,over,recover});
  }
  terrain(x,y){
    if(this.cleared.has(cellKey(x,y)))return '';
    const cx=Math.floor(x/8),cy=Math.floor(y/8),key=cellKey(cx,cy);
    let chunk=this.chunks.get(key);
    if(!chunk){
      if(this.chunks.size>=64)this.chunks.delete(this.chunks.keys().next().value);
      chunk=Array.from({length:64},(_,i)=>{
        const u=cx*8+i%8,v=cy*8+(i>>3);
        if(u>=0&&u<8&&v>=0&&v<8)return '';
        const grove=noise(this.seed,Math.floor(u/4),Math.floor(v/4))%5===0;
        const roll=noise(this.seed+43,u,v)%100;
        return roll<5?'rock':roll<(grove?26:12)?'tree':'';
      });
      this.chunks.set(key,chunk);
    }
    return chunk[(y-cy*8)*8+x-cx*8];
  }
  put(side,role,x,y,slot){
    if(slot===undefined){
      const occupied=new Set([...this.units.values()].filter(u=>u.side===side).map(u=>u.slot));
      slot=[...ranks].findIndex((r,i)=>r===role&&!occupied.has(i));
    }
    const unit={side,role,x,y,slot,ready:0,piece:side==='w'?role.toUpperCase():role};
    this.units.set(cellKey(x,y),unit);
    return unit;
  }
  army(side,x,y,step){
    for(const [i,role] of [...'rnbqkbnr'].entries()){
      this.put(side,role,x+i,y,i);
      this.put(side,'p',x+i,y+step,8+i);
    }
  }
  at(x,y){return this.units.get(cellKey(x,y));}
  king(side){return [...this.units.values()].find(u=>u.side===side&&u.role==='k');}
  cooldown(u){return Math.max(0,u.ready-this.round);}
  moves(u){
    const out=[];
    const add=(dx,dy,mode='any')=>{
      const x=u.x+dx,y=u.y+dy,target=this.at(x,y);
      if(this.terrain(x,y)||target?.side===u.side)return false;
      if(mode==='walk'&&target || mode==='take'&&!target)return false;
      out.push({u,x,y,target});
      return !target;
    };
    if(u.role==='p'){
      for(const [x,y] of straight)if(add(x,y,'walk')&&!this.cooldown(u))add(2*x,2*y,'walk');
      for(const [x,y] of diagonals)add(x,y,'take');
    }else{
      const dirs={b:diagonals,r:straight,n:jumps}[u.role]??around;
      for(const [dx,dy] of dirs)for(let n=1;n<=limits[u.role];n++)if(!add(dx*n,dy*n))break;
    }
    return out;
  }
  // King capture ends a wave. Threats are warnings instead of checkmate stops.
  play(u,x,y){
    if(this.over||this.recover||!u||u.side!==this.turn||this.at(u.x,u.y)!==u)return null;
    const move=this.moves(u).find(m=>m.x===x&&m.y===y);
    if(!move)return null;
    const {target}=move;
    const from={x:u.x,y:u.y};
    if(u.role==='p'&&distance(from,move)===2)u.ready=this.round+4;
    this.units.delete(cellKey(u.x,u.y));
    Object.assign(u,{x,y});
    this.units.set(cellKey(x,y),u);
    if(target?.role==='k'){
      if(target.side==='w')this.over=true;
      else{
        this.crowns++;
        for(const [key,other] of this.units)if(other.side==='b')this.units.delete(key);
        this.recover=this.lost.length>0;
        if(!this.recover)this.nextWave();
      }
    }else{
      if(target?.side==='w')this.lost.push({role:target.role,slot:target.slot});
      if(u.side==='b')this.round++;
      this.turn=u.side==='w'?'b':'w';
    }
    return {...move,from};
  }
  restore(slot){
    const index=this.lost.findIndex(u=>u.slot===slot);
    if(!this.recover||index<0)return false;
    const king=this.king('w');
    for(let r=1;;r++)for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
      if(Math.max(Math.abs(x),Math.abs(y))!==r)continue;
      const a=king.x+x,b=king.y+y;
      if(this.at(a,b)||this.terrain(a,b))continue;
      this.put('w',this.lost[index].role,a,b,slot);
      this.lost.splice(index,1);
      this.recover=false;
      this.nextWave();
      return true;
    }
  }
  nextWave(){
    const king=this.king('w');
    // Seeded ordering keeps a pending reward identical across save/reload.
    const candidates=[];
    for(let dy=-18;dy<=18;dy++)for(let dx=-18;dx<=18;dx++){
      const radius=Math.max(Math.abs(dx),Math.abs(dy));
      if(radius<12)continue;
      candidates.push({dx,dy,rank:noise(this.seed+this.crowns*7919,dx,dy)});
    }
    candidates.sort((a,b)=>a.rank-b.rank);
    for(const {dx,dy} of candidates){
      const forward=Math.abs(dx)>Math.abs(dy)?[-Math.sign(dx),0]:[0,-Math.sign(dy)];
      const across=[forward[1],-forward[0]],cells=[];
      for(let row=0;row<3;row++)for(let file=0;file<8;file++)cells.push({
        x:king.x+dx+(file-4)*across[0]+row*forward[0],
        y:king.y+dy+(file-4)*across[1]+row*forward[1],row,file});
      if(cells.some(p=>this.at(p.x,p.y)))continue;
      for(const {x,y,row,file} of cells){
        this.cleared.add(cellKey(x,y));
        if(row<2)this.put('b',row?'p':ranks[file],x,y,row*8+file);
      }
      break;
    }
    this.round++;
    this.turn='w';
  }
  moveHints(unit){
    // Evaluate replies with the source vacated and any captured defender removed.
    const preview=Object.create(this);
    preview.units=new Map(this.units);
    preview.units.delete(cellKey(unit.x,unit.y));
    return this.moves(unit).map(move=>{
      const key=cellKey(move.x,move.y);
      preview.units.set(key,{...unit,x:move.x,y:move.y});
      const threatened=move.target?.role!=='k'&&preview.threats(unit.side).has(key);
      if(move.target)preview.units.set(key,move.target);
      else preview.units.delete(key);
      return {...move,threatened};
    });
  }
  threats(side,checkers){
    const cells=new Set();
    for(const unit of this.units.values())if(unit.side!==side){
      const mark=(x,y)=>{
        cells.add(cellKey(x,y));
        if(checkers&&this.at(x,y)?.role==='k'&&this.at(x,y).side===side)checkers.add(unit);
      };
      if(unit.role==='p'){
        for(const [dx,dy] of diagonals)mark(unit.x+dx,unit.y+dy);
      }else for(const m of this.moves(unit))mark(m.x,m.y);
    }
    return cells;
  }
  reply(){
    if(this.turn!=='b'||this.over||this.recover)return null;
    const king=this.king('w'),unsafe=this.threats('b');
    let best,high=-Infinity;
    for(const u of this.units.values())if(u.side==='b'){
      for(const m of this.moves(u)){
        const danger=unsafe.has(cellKey(m.x,m.y));
        const escape=unsafe.has(cellKey(u.x,u.y))?value[u.role]:0;
        const score=(m.target?value[m.target.role]*12:0)+escape*4-(danger?value[u.role]*6:0)
          +distance(u,king)-distance(m,king)+noise(this.seed+this.round,m.x,m.y)%100/100;
        if(score>high){best=m;high=score;}
      }
    }
    if(best)return this.play(best.u,best.x,best.y);
    this.turn='w';this.round++;
    return null;
  }
}
