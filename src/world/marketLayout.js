// Pure world coordinates shared by rendering and traversal. The entire
// market is one authored park block; sidewalks remain where they were.
export const MARKET_BLOCK = Object.freeze({ i: 3, j: 4 });
export const MARKET_HEIGHT = .78;
export const MARKET_VENUES = Object.freeze([
  {name:'NORI ROOM',sub:'NOODLES / STEAM',color:0xdd6c54,kind:'food'},
  {name:'CITRUS SOCIAL',sub:'FRUIT / FRESH JUICE',color:0xf0b347,kind:'produce'},
  {name:'VINYL HOURS',sub:'RECORDS / MIXTAPES',color:0x8d75c7,kind:'records'},
  {name:'SILK SIGNAL',sub:'STREETWEAR / PATCHES',color:0x65b9b0,kind:'clothes'},
  {name:'MOCHI CLUB',sub:'SWEETS / TEA',color:0xf19ab5,kind:'food'},
  {name:'BUN LAB',sub:'BAO / HANDMADE',color:0xdead74,kind:'food'},
  {name:'TIDE HARVEST',sub:'LOCAL / SEASONAL',color:0x83ae67,kind:'produce'},
  {name:'PIXEL REPAIR',sub:'CAMERAS / GADGETS',color:0x7b93e4,kind:'tech'},
  {name:'LOOM 04',sub:'ART / ACCESSORIES',color:0xc57173,kind:'clothes'},
  {name:'BLUE LANTERN',sub:'MATCHA / COLD BREW',color:0x6a94ba,kind:'food'},
]);
function box(x,z,w,d,height) {
  return {minX:x-w/2,minZ:z-d/2,maxX:x+w/2,maxZ:z+d/2,height};
}
export function createMarketLayout(blocks) {
  const block=blocks.find(b=>b.i===MARKET_BLOCK.i && b.j===MARKET_BLOCK.j);
  if (!block) return {center:null,steps:[],solids:[],stalls:[],entrances:[],benches:[],people:[]};
  const center={x:(block.minX+block.maxX)/2,z:(block.minZ+block.maxZ)/2};
  const {x,z}=center;
  // Nested footprints deliberately overlap: select the tallest step
  // below a point. Equal .21m risers approach from all four sides.
  const steps=[
    box(x,z,38,38,.36),
    box(x,z,36,36,.57),
    box(x,z,34,34,MARKET_HEIGHT),
  ];
  const solids=[],stalls=[],entrances=[],benches=[],people=[];
  for (const [row,side] of [-1,1].entries()) {
    for (let n=0;n<5;n++) {
      const offset=(n-2)*6.05;
      const s={
        ...MARKET_VENUES[row*5+n],id:row*5+n,side,
        x:x+side*12.6,z:z+offset,w:5.1,d:5.2,
        counterX:x+side*10.15,backX:x+side*15.00,
      };
      stalls.push(s);
      // Counters and opaque rear support walls are the only large
      // obstacles; shoppers can circle around the sides.
      solids.push(box(s.counterX,s.z,.90,4.65,MARKET_HEIGHT+1.12));
      solids.push(box(s.backX,s.z,.18,4.80,MARKET_HEIGHT+2.60));
      for (const dx of [-2.4,2.4]) for(const dz of [-2.45,2.45])
        solids.push(box(s.x+dx,s.z+dz,.18,.18,MARKET_HEIGHT+2.8));
      people.push({role:'vendor',x:x+side*12.2,z:s.z+.36,y:MARKET_HEIGHT,
        yaw:-side*Math.PI/2,kind:[0,1,3][(n+row)%3],size:.96+(n%3)*.05,waiting:true,phase:0});
      if(n!==2) people.push({role:'customer',x:x+side*8.60,z:s.z+.66,y:MARKET_HEIGHT,
        yaw:side*Math.PI/2,kind:[3,0,1][(n+row+1)%3],size:.92+((n+1)%3)*.06,waiting:true,phase:0});
    }
  }
  for(const side of [-1,1]) {
    const entry={x,z:z+side*16.2,side}; entrances.push(entry);
    for(const dx of [-4.5,4.5]) solids.push(box(x+dx,entry.z,.30,.30,MARKET_HEIGHT+3.9));
  }
  for(const side of [-1,1]) {
    for (const dz of [-5,5]) {
      const bench={x:x+side*5.3,z:z+dz,side};
      benches.push(bench);
      solids.push(box(bench.x,bench.z,.55,2.2,MARKET_HEIGHT+.53));
    }
  }
  // Shoppers move around a private central path. Positions are converted
  // to real walking directions by the renderer, independently of game NPCs.
  for(let n=0;n<4;n++) people.push({role:'walker',x:x,z:z,y:MARKET_HEIGHT,yaw:0,kind:[3,0,1,3][n%4],size:.93+(n%3)*.05,
    phase:n*.8,offset:n/4,waiting:false});
  const cart={x:x+5.8,z:z-14.8,y:MARKET_HEIGHT};
  solids.push(box(cart.x,cart.z,3.0,1.5,MARKET_HEIGHT+1.3));
  return {center,steps,solids,stalls,entrances,benches,people,cart,block};
}
