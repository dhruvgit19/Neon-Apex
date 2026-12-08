'use strict';
const KuroMap=(()=>{
 const block=72;
 const places=[
  {id:'market',name:'Yoru Night Market',area:'Lantern Ward',x:-13,z:26,mark:'Y',color:'#ff946c'},
  {id:'spire',name:'Prism Spire',area:'Prism Heights',x:-83,z:150,mark:'P',color:'#8cf0ff'},
  {id:'arcade',name:'Lumen Arcade',area:'Lantern Ward',x:78,z:-83,mark:'L',color:'#e2a1ff'},
  {id:'gardens',name:'Hikari Gardens',area:'Garden Loop',x:-151,z:-113,mark:'G',color:'#baf77b'},
  {id:'quay',name:'East Quay',area:'Azure Docks',x:297,z:81,mark:'Q',color:'#74cfff'},
  {id:'metro',name:'Orbital Station',area:'Prism Heights',x:57,z:207,mark:'O',color:'#ffdc78'}];
 places.push(
 {id:'array',name:'Helio Array',area:'Solstice Flats',x:-222,z:-346,mark:'H',color:'#ffc980'},
 {id:'arena',name:'Halo Arena',area:'Halo Park',x:-427,z:225,mark:'A',color:'#f596ce'},
 {id:'observatory',name:'Vesper Observatory',area:'Vesper Ridge',x:-356,z:349,mark:'V',color:'#b1b2ff'},
 {id:'exchange',name:'Southline Terminal',area:'Southline',x:7,z:-351,mark:'T',color:'#6de2d0'});
 places.push({id:'airport',name:'Kuro Bay Airport',area:'Airport District',x:-365,z:-286,mark:'✈',color:'#8cf1d8'});
 places.push({id:'meridian',name:'Fort Meridian',area:'Meridian Point',x:144,z:278,mark:'M',color:'#f5bf84'});
 places.push(
 {id:'medical',name:'Tidecross Medical Center',area:'Tidecross',x:-544,z:6,mark:'+',color:'#86eadb'},
 {id:'college',name:'Copperbell School of Design',area:'Copperbell',x:-612,z:78,mark:'C',color:'#deb486'},
 {id:'circuit',name:'Halo Grand Prix',area:'Halo Park',x:Circuit.x,z:Circuit.z+122,mark:'R',color:'#ff9960'},
 {id:'glasswater',name:'Glasswater Conservatory',area:'Glasswater',x:-684,z:-138,mark:'G',color:'#93cf9b'},
 {id:'beacon',name:'Beacon Steps Lookout',area:'Beacon Steps',x:-612,z:294,mark:'B',color:'#c5b8ec'});
 places.push(Estate.home,Estate.airfield,Estate.marina);
 places.push({id:'commons',name:'Skyline Commons',area:'Halo Park',x:-396,z:-156,mark:'P',color:'#a5e694'});
 places.push({id:'marina',name:'Riverglass Marina',area:'Riverwalk',x:-52,z:89,mark:'≈',color:'#5ce4cf'});
 const area=(x,z)=>x>=-72&&x<303&&z>=75&&z<=139?"Riverglass":x< -504?(z>220?'Beacon Steps':z<0?'Glasswater':x> -576?'Tidecross':'Copperbell'):x>=72&&z>=276?'Meridian Point':x<-288&&z<-282?'Airport District':z>288?'Vesper Ridge':z< -288?(x< -215?'Solstice Flats':'Southline'):x< -288?'Halo Park':x>150?'Azure Docks':z>75?'Prism Heights':x< -88&&z<35?'Garden Loop':'Lantern Ward';
 for(const station of AirportArt.stations){
  if(station.x===57 && station.z===207) continue;
  places.push({id:'metro-'+(station.name==='Azure Quay'?286:station.x),name:station.name+' Station',area:area(station.x,station.z),x:station.x,z:station.z,mark:'M',color:'#56dace'});
 }
 for(const v of [Lantern.contact,Lantern.shop,Lantern.garage,Lantern.home,Lantern.drop])places.push(Object.assign(v,{area:area(v.x,v.z),mark:v===Lantern.contact?'!':v===Lantern.home?'A':v===Lantern.garage?'W':v===Lantern.shop?'S':'D',color:'#ffd184'}));
 return {block,places,area}
})();
const CityModel=(()=>{
 const R=Renderer, C=R.hex, palette={road:C('#22323c'),pave:C('#697275'),curb:C('#8b999a'),dark:C('#202c39'),steel:C('#516572'),blue:C('#57d6ef'),pink:C('#f184bc'),gold:C('#ffad68'),white:C('#d8e8df'),plant:C('#34685e'),wood:C('#8e6654')};
 const aircraftMeshes={},crowdMeshes=[];
 const obstacles=[],chunks=[],lamps=[],signs=[],parked=[],people=[],traffic=[];let canopy;let proxyCars=[],radarMesh,coastMesh,ready=false,emitter,vehicles=[],gpMeshes=[],bodies=[],train,rideShadow;let seed=888017;
 const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647},choice=a=>a[Math.floor(rand()*a.length)],mult=(v,s)=>v.map(n=>n*s);
 const q=(m,x,z,w,d,y,c,mat=0)=>{m.mat=mat;m.quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],c);m.mat=0};
 function box(m,x,y,z,w,h,d,c,mat=0){m.mat=mat;m.box(x,y,z,w,h,d,c);m.mat=0}
 // Eight metres covers the full diagonal of every ground vehicle and its clearance.
 const obstacleCells=new Map(),emptyCell=[];
 function nearbyObstacles(x,z,r=0){
  if(r>8)return obstacles;
  const cell=obstacleCells.get(Math.floor(x/24)*1024+Math.floor(z/24))||emptyCell;
  if(x>-220&&x<-140&&z>281&&z<425)return cell.concat(Estate.doorObstacles(x,z,r));
  return cell;
 }
 function solid(x,z,w,d,h){
  const obstacle={x,z,w:w/2,d:d/2,h,c:1,s:0,r:Math.hypot(w/2,d/2)};obstacles.push(obstacle);
  for(let i=Math.floor((x-w/2-8)/24);i<=Math.floor((x+w/2+8)/24);i++){
   for(let j=Math.floor((z-d/2-8)/24);j<=Math.floor((z+d/2+8)/24);j++){
    const key=i*1024+j;
    if(!obstacleCells.has(key))obstacleCells.set(key,[]);
    obstacleCells.get(key).push(obstacle);
   }
  }
 }
 function ringMesh(m,x,y,z,rx,rz,topX,topZ,h,c,n=8,twist=0){const lower=[],upper=[];for(let i=0;i<n;i++){let a=i*Math.PI*2/n+twist;lower.push([x+rx*Math.cos(a),y,z+rz*Math.sin(a)]);upper.push([x+topX*Math.cos(a),y+h,z+topZ*Math.sin(a)])}for(let i=0;i<n;i++){const j=(i+1)%n;m.quad(lower[i],lower[j],upper[j],upper[i],mult(c,.78+.19*Math.cos(i*2*Math.PI/n-.6)));m.tri([x,y+h,z],upper[i],upper[j],c)}}
 function poster(m,x,y,z,w,h,id,side=0){m.mat=10+id;const p=(u,v)=>[x+Math.cos(side)*u,y+v,z-Math.sin(side)*u];m.quad(p(-w/2,0),p(w/2,0),p(w/2,h),p(-w/2,h),C(CityMaterials.signs[id][3]));m.mat=0;signs.push({x,y:y+h*.51,z,id,w,h,side})}
 function tower(m,x,z,w,d,h,style,sign){const colors=[C('#324855'),C('#434957'),C('#3a5058'),C('#484959')],c=choice(colors),accent=[palette.blue,palette.pink,palette.gold,C('#a8e397')][style];
  box(m,x,.20,z,w,4.85,d,C('#53646b'),6);box(m,x,4.84,z,w+.65,.52,d+.65,palette.dark);box(m,x,5.35,z,w*.94,h-5.4,d*.94,c,1+style%2);solid(x,z,w,d,h);
  if(!R.accelerated){for(let y=8;y<h-1;y+=4.6){const cc=mult(accent,.59+.11*Math.sin(y+x));m.quad([x-w*.40,y,z-d*.471],[x+w*.4,y,z-d*.471],[x+w*.4,y+.52,z-d*.471],[x-w*.4,y+.52,z-d*.471],cc);m.quad([x+w*.471,y,z-d*.40],[x+w*.471,y,z+d*.40],[x+w*.471,y+.52,z+d*.40],[x+w*.471,y+.52,z-d*.40],cc)}}
  if(style===0||style===3){for(let k of [-1,1])box(m,x+k*w*.46,5.3,z-d*.469,.19,h-5.3,.15,mult(accent,.78),3)}
  if(style===1){for(let y=11;y<h-3;y+=9.4)box(m,x,y,z,w*.95,.38,d*.95,C('#8299a1'))}
  box(m,x,h,z,w*.97,.65,d*.97,mult(c,1.4));const cap=4+rand()*6;box(m,x,h+.65,z,w*.68,cap,d*.63,c,1);
  const roof=h+.65+cap;
  solid(x,z,w*.68,d*.63,roof);
  const pad=(x===-35&&z===50)||(w===43&&Math.round(z)%144===45);
  if(pad){
   const deck=roof+1;
   box(m,x,roof,z,15,1,15,palette.dark);solid(x,z,15,15,deck);
   for(const side of [-1,1]){
    box(m,x+side*6.7,deck,z,.25,.06,13.6,palette.gold);
    box(m,x,deck,z+side*6.7,13.6,.06,.25,palette.gold);
    box(m,x+side*1.8,deck,z,.75,.08,6,palette.white);
   }
   box(m,x,deck,z,3.6,.08,.75,palette.white);
  } else
  if(style===0){for(let i=0;i<3;i++){const xx=x+(i-1)*w*.17;box(m,xx,roof,z,2.1,.7,3.2,palette.steel);for(let k=0;k<3;k++)box(m,xx,roof+.71,z+(k-1)*.75,1.65,.045,.32,palette.dark)}}
  else if(style===1){ringMesh(m,x,roof,z,w*.21,d*.20,w*.19,d*.18,1.5,c,12);ringMesh(m,x,roof+1.52,z,w*.18,d*.17,w*.17,d*.16,.16,palette.gold,12)}
  else if(style===2){for(let j=0;j<3;j++)box(m,x,roof+.08,z+(j-1)*d*.145,w*.45,.15,d*.11,C('#456078'))}
  else{box(m,x,roof,z,w*.41,1.2,d*.31,palette.steel);box(m,x,roof+1.21,z,w*.29,.09,d*.23,palette.dark)}

  if(!pad&&h>59){box(m,x,h+4,z,.36,10,.36,palette.steel);box(m,x,h+14,z,.42,.52,.42,palette.gold,3)}
  if(sign!==null){
   // Shop thresholds, display shelves and recessed double doors give street-level scale.
   const front=z-d/2-.045,entry=x-w*.23;
   box(m,entry,.21,front,2.3,2.67,.10,C('#233d49'));box(m,entry,1.15,front-.061,.07,1.73,.06,palette.steel);
   for(let k of [-1,1]){box(m,entry+k*1.14,.21,front-.07,.09,2.67,.11,palette.steel);box(m,entry+k*.15,1.1,front-.1,.045,.39,.09,palette.white)}
   box(m,x+w*.22,.29,front-.18,w*.32,.27,.44,palette.dark);box(m,x+w*.22,2.54,front-.07,w*.32,.09,.21,mult(accent,.85),3);
   for(let n=0;n<4;n++){let xx=x+w*(.09+n*.075);box(m,xx,.59,front-.11,w*.044,.32+.23*(n%3),.07,mult(accent,.65+n*.07))}
   const wi=Math.min(13,w*.89);poster(m,x,3.05,z-d/2-.08,wi,2.45,sign);poster(m,x+w/2+.08,3.02,z,Math.min(11,d*.80),2.34,sign,-Math.PI/2);box(m,x,2.87,z-d/2-.45,wi,.10,.9,accent,3)}
 }
 function tree(m,x,z,s=1){box(m,x,.21,z,3.3*s,.4,3.3*s,C('#59666d'));ringMesh(m,x,.6,z,.26*s,.25*s,.17*s,.18*s,3.8*s,C('#685247'),7);ringMesh(m,x,2.5*s,z,1.1*s,1.2*s,2.30*s,2.0*s,1.3*s,C('#285b54'),8,.2);ringMesh(m,x,3.8*s,z,2.30*s,2*s,.68*s,.78*s,1.9*s,C('#53816b'),8,.2);solid(x,z,3.3*s,3.3*s,.61);solid(x,z,1.1*s,1.1*s,3.6*s)}
 function light(m,x,z,sign=1){solid(x,z,.22,.22,5.4);box(m,x,.08,z,.18,5.3,.18,palette.steel);box(m,x+sign*.62,5.27,z,1.44,.15,.25,palette.dark);box(m,x+sign*1.10,5.22,z,.76,.08,.32,C('#e1f7f2'),3);lamps.push({x:x+sign*1.10,y:5.2,z})}
 function palm(m,x,z,scale=1){
  const trunk=C('#77624e');ringMesh(m,x,.22,z,.28*scale,.27*scale,.15*scale,.15*scale,5.8*scale,trunk,9);solid(x,z,.9,.9,5.8*scale);
  for(let i=0;i<10;i++){let a=i*2.399,c=Math.cos(a),v=Math.sin(a),h=6*scale,l=(2.7+.53*Math.sin(i))*scale;
   let base=[x,h,z],mid=[x+c*l*.55,h+.68*scale,z+v*l*.55],tip=[x+c*l,h-.48*scale,z+v*l];
   let left=[mid[0]+v*.36*scale,mid[1]-.20*scale,mid[2]-c*.36*scale],right=[mid[0]-v*.36*scale,mid[1]-.20*scale,mid[2]+c*.36*scale];
   m.quad(base,left,tip,mid,C('#487a64'));m.quad(base,mid,tip,right,C('#345e55'));
  }
 }
 function furniture(m,x,z,id){const c=id%2?palette.blue:palette.pink;box(m,x,.19,z,1.44,2.1,.86,palette.dark);box(m,x,.56,z-.445,1.15,1.47,.05,C('#425563'));box(m,x+.47,1.08,z-.49,.10,.32,.035,c,3);box(m,x,2.1,z-.48,1.3,.12,.09,c,3);
  for(let j=0;j<3;j++)for(let i=0;i<4;i++)box(m,x-.45+i*.21,.86+j*.32,z-.491,.11,.23,.04,[palette.gold,palette.blue,palette.pink][(i+j)%3]);
  box(m,x,.32,z-.46,.79,.16,.06,C('#101a25'));solid(x,z,1.45,.89,2.3)}
 function bench(m,x,z){solid(x,z+.04,2.4,.80,1.2);for(let k of [-1,1])box(m,x+k*.85,.2,z,.17,.42,.56,palette.dark);box(m,x,.58,z,2.4,.14,.65,palette.wood);box(m,x,.75,z+.35,2.4,.44,.10,palette.wood)}
 function stalls(m,bx,bz){for(let i=0;i<4;i++){let x=bx+18+i*10,z=bz+26;const ac=i%2?palette.pink:palette.gold;box(m,x,0,z,5.8,.8,3.8,palette.wood);solid(x,z,5.8,3.8,3.2);for(let dx of [-2.7,2.7])for(let dz of [-1.5,1.5])box(m,x+dx,.8,z+dz,.11,2.1,.11,palette.steel);box(m,x,2.75,z,6.4,.34,4.15,ac);poster(m,x,2.05,z-1.95,5.45,.7,i%2?4:0);for(let j=0;j<4;j++)ringMesh(m,x-1.8+j*1.1,.82,z-.6,.3,.32,.27,.28,.32,[.75,.4+j*.08,.16],6)}
 // Food counters, stacked dishes and a light over the order window.
 for(let i=0;i<4;i++){let x=bx+18+i*10,z=bz+26;box(m,x,.85,z+.84,5.3,1.2,.09,C('#544457'));box(m,x,2.68,z-1.67,5.1,.087,.10,C('#ffe1a1'),3);box(m,x-1.56,.8,z-.84,1.16,.60,.75,C('#83979b'));for(let k=0;k<4;k++)ringMesh(m,x+.66,.83+k*.08,z-.96,.37,.28,.39,.31,.07,C('#dfd2b2'),10)}
 for(let j=0;j<3;j++){let z=bz+18+j*9;box(m,bx+38,5.3,z,45,.045,.06,palette.dark);for(let i=0;i<10;i++){let x=bx+17+i*4.5,y=4.12+.30*Math.abs(i-5)/5;box(m,x,y+.69,z,.043,5.32-y-.69,.043,palette.steel);ringMesh(m,x,y,z,.35,.35,.36,.36,.62,i%2?palette.gold:palette.pink,8);box(m,x,y+.61,z,.48,.12,.48,palette.dark)}}}
 function prism(m,x,z){const c=C('#406878');ringMesh(m,x,.3,z,10,10,8,8,60,c,8,.2);ringMesh(m,x,60,z,8,8,4.3,4.3,44,C('#527484'),8,.2);ringMesh(m,x,104,z,4.3,4.3,.34,.34,37,palette.blue,8,.2);for(let y=7;y<=86;y+=7){let a=10-y*.05;ringMesh(m,x,y,z,a,a,a,a,.29,palette.blue,8,.2)}solid(x,z,20,20,110)}
 // The marquee spans the existing entrance. Shop fittings follow the stall counters.
 function marketFront(m){
  const rose=C('#ff348b'),ice=C('#33edff'),amber=C('#ffbd58'),metal=C('#231d37');
  for(const x of [-38,-26]){
   box(m,x,0.2,9.66,.14,4.3,.12,ice,3);
   for(let k=0;k<4;k++)box(m,x,4.55+k*.45,10,1.6-k*.28,.22,.96,rose,3);
  }
  for(const y of [4.42,6.75])box(m,-32,y,9.55,12.8,.09,.12,rose,3);
  for(let i=0;i<4;i++){
   const x=-54+i*10,c=[ice,rose,amber,ice][i];
   box(m,x,3.03,26,6.7,.13,4.5,c,3);
   box(m,x,1.1,27.6,5.35,1.5,.15,metal);
   for(let j=0;j<8;j++)box(m,x-2.25+j*.64,1.3,27.45,.4,.88,.09,j%3?amber:c,3);
   for(let j=0;j<7;j++)box(m,x-2.6+j*.85,2.71,23.88,.78,.35,.1,j%2?metal:c);
  }
  // Stepped roofline and illuminated bays on the existing market tower.
  for(let i=0;i<3;i++){const x=-48+i*13,h=[8,12,6][i],c=[rose,ice,amber][i];
   box(m,x,0.22,41.4,12,h,2,metal);
   for(let floor=0;floor<Math.floor(h/2);floor++)for(let bay=0;bay<6;bay++)
    box(m,x-4.8+bay*1.9,1+floor*1.9,40.32,1.38,.9,.08,(floor+bay)%3?amber:c,3);
   box(m,x,h+.2,41,12.5,.18,2,c,3);
   poster(m,x,h+.45,41,10,2.5,[4,5,1][i]);
  }
 }
 const commonsBlock=(i,j)=>i>=-7&&i<=-5&&j>=-3&&j<=-2;
 function commons(m,i,j,x,z){
  const lawn=C((i+j)%2?'#547960':'#638363'),path=C('#b0a18b'),aqua=C('#419ca7');
  q(m,x,z,72,72,.005,palette.road,4);
  q(m,x,z,57,57,.04,lawn);
  q(m,x,z,57,4,.065,path);
  q(m,x,z,4,57,.068,path);
  for(const a of [-1,1])for(const b of [-1,1]){
   tree(m,x+a*21,z+b*21,.88);
   bench(m,x+a*15,z+b*3.8,b);
  }
  for(const a of [-1,1])light(m,x+a*25,z+6,a);
  if(i===-6&&j===-3){
   const px=x+12,pz=z-12;
   ringMesh(m,px,.05,pz,6,6,6,6,.55,palette.steel,18);
   ringMesh(m,px,.59,pz,5.6,5.6,5.6,5.6,.03,aqua,18);
   ringMesh(m,px,.60,pz,.38,.38,.13,.13,2.9,C('#a9eff1'),8);
   solid(px,pz,9,9,.61);
  }else if(i===-6){
   const px=x+12,pz=z-12;
   q(m,px,pz,16,15,.073,C('#c08a67'));
   for(const side of [-1,1]){
    box(m,px+side*3,.08,pz,.20,3.25,.20,palette.blue);
    solid(px+side*3,pz,.3,.3,3.3);
   }
   box(m,px,3.25,pz,6.3,.20,.20,palette.gold);
   for(const seat of [-1.5,1.5]){
    for(const side of [-1,1])box(m,px+seat+side*.34,.66,pz,.045,2.65,.045,palette.steel);
    box(m,px+seat,.59,pz,.83,.12,.44,palette.pink);
    solid(px+seat,pz,.85,.48,.75);
   }
  }else{
   for(const side of [-1,1]){
    box(m,x+side*11,.05,z-12,2.8,.75,1.55,palette.wood);
    solid(x+side*11,z-12,2.8,1.55,.8);
   }
  }
 }
 function makeBlock(i,j){const m=new R.Mesh(),bx=i*72,bz=j*72,cx=bx+36,cz=bz+36,area=KuroMap.area(cx,cz),market=i===-1&&j===0,garden=i===-3&&j===-2,spire=i===-2&&j===2;
 if(i===-3&&(j===4||j===5))return;
 if(Estate.annexBlock(i,j))return;
 if(j===1&&i>=-1){
 for(const bank of [bz+9,bz+63]){q(m,cx,bank,72,18,.02,palette.pave,5);for(const k of [-18,18]){bench(m,cx+k,bank,1);light(m,cx+k+4,bank,1)}}
 for(const z of [90,126])m.quad([bx,.025,z],[bx+72,.025,z],[bx+72,-1.3,z],[bx,-1.3,z],C('#465761'));
 const axis=bx+72,bridge=new R.Mesh();
 for(const [a,b] of Waterfront.spans){
 const y=Waterfront.deck(axis,a)+.045,h=Waterfront.deck(axis,b)+.045;
 const strip=(l,r,offset,col)=>bridge.quad([axis+l,y+offset,a],[axis+r,y+offset,a],[axis+r,h+offset,b],[axis+l,h+offset,b],C(col));
 strip(-5.5,5.5,0,'#37444f');strip(-.08,.08,.023,'#d6b868');
 for(const side of [-1,1]){strip(side*5.5,side*7,.09,'#92a0a4');bridge.quad([axis+side*7,y-.3,a],[axis+side*7,h-.3,b],[axis+side*7,h+.66,b],[axis+side*7,y+.66,a],C('#6e8793'));}}
 chunks.push({x:axis,z:108,r:38,h:11,mesh:bridge.bake()});
 q(m,cx,108,72,36,-1,C('#22566b'),7);chunks.push({x:cx,z:cz,r:55,h:6,mesh:m.bake(true)});return}
 if(Circuit.inside(cx,cz))return;
 if(commonsBlock(i,j)){
  commons(m,i,j,cx,cz);
  chunks.push({x:cx,z:cz,r:55,h:9,mesh:m.bake(true)});
  return;
 }
 if(j===-4&&i>=-7&&i<=-5){
 q(m,cx,cz,72,72,.01,C('#657f70'));
 q(m,cx,bz+45,72,12,.02,palette.pave,5);
 if(i===-6)q(m,-365,cz,15,72,.026,palette.road,4);
 for(const side of [-1,1]){tree(m,cx+side*20,bz+57,1.35);light(m,cx+side*19,bz+44)}
 chunks.push({x:cx,z:cz,r:56,h:13,mesh:m.bake(true)});return}

 // Divide ground into patches so the canvas renderer can see the near street too.
 for(let a=0;a<4;a++)for(let b=0;b<4;b++)q(m,bx+9+a*18,bz+9+b*18,18.02,18.02,0,palette.road,4);
 box(m,cx,.012,cz,57.8,.16,57.8,palette.curb);q(m,cx,cz,57.68,57.68,.18,palette.pave,5);
 for(let n=0;n<5;n++){let t=13+n*10.8;q(m,bx,bz+t,.12,4.9,.027,C('#b59b65'));q(m,bx+t,bz,4.9,.12,.027,C('#b59b65'))}
 for(let k=-3;k<=3;k++){q(m,bx+k*1.56,bz+8.55,.66,2.7,.034,C('#a3b8b7'));q(m,bx+8.55,bz+k*1.56,2.7,.66,.036,C('#a3b8b7'))}
 light(m,bx+8.1,bz+16,-1);light(m,bx+63.7,bz+50,1);bench(m,bx+25,bz+9.1);tree(m,bx+10,bz+48,.86);
 if((i+j)%2===0){palm(m,bx+61,bz+12,1.05);furniture(m,bx+19,bz+11,i-j)}
 if(market){marketFront(m);for(let k of [-1,1])box(m,bx+40+k*6,.18,bz+10,.48,4.35,.5,palette.wood);box(m,bx+40,4.45,bz+10,13.6,.29,.75,palette.dark);poster(m,bx+40,4.69,bz+9.68,8.4,1.96,0);palm(m,bx+60,bz+17,1.24);palm(m,bx+12,bz+36,1.06);furniture(m,bx+56,bz+17,2);stalls(m,bx,bz);tower(m,bx+37,bz+50,42,19,24,1,0);tree(m,bx+15,bz+13,.85)}
 else if(garden){q(m,cx,cz,48,48,.21,C('#36584b'));for(let k=0;k<11;k++)tree(m,bx+14+(k%4)*13,bz+15+Math.floor(k/4)*15,.85+rand()*.45);ringMesh(m,cx,.24,cz,6,6,6,6,.58,C('#778b8b'),16);ringMesh(m,cx,.82,cz,5.5,5.5,5.5,5.5,.03,C('#53aaba'),18);ringMesh(m,cx,.9,cz,1.2,1.2,.35,.35,5,C('#9cd0b6'),6)}
 else if(spire){prism(m,cx,cz);for(let k of [-1,1]){tree(m,cx+k*19,cz-17);bench(m,cx+k*14,cz-13)}}
 else if(area==='Azure Docks'){tower(m,cx,cz+9,43,24,14+rand()*16,2,2);for(let a=0;a<3;a++){let x=bx+18+a*12,z=bz+19;box(m,x,.2,z,9.6,3.5,6.8,a%2?C('#9e5e4c'):C('#3d7784'));for(let k=0;k<8;k++)box(m,x-4+k*1.1,.25,z-3.41,.12,3.35,.06,palette.steel);solid(x,z,9.6,6.8,3.7)}}
 else if(districtArchitecture(area,m,bx,bz,{box,q,tree,palm,solid,ringMesh,poster,bench,C,tower})){}
 else{const dense=area==='Prism Heights',n=(i+j)%3===0?3:4;for(let k=0;k<n;k++){let x=bx+22+(k%2)*28,z=bz+21+Math.floor(k/2)*29,w=16+rand()*7,d=16+rand()*7,h=(dense?44:17)+rand()**1.4*(dense?88:50),style=Math.floor(rand()*4),id=i===1&&j===-2?5:choice([0,1,3,4,5,6]);tower(m,x,z,w,d,h,style,id)} }
 if(i===0&&j===1){box(m,bx+2,11,bz+29,25,2.45,4.65,C('#3e6576'),1);box(m,bx+2,10.85,bz+29,26,.34,4.98,palette.steel);box(m,bx+2,11.02,bz+26.5,25,.12,.13,palette.blue,3)}
 if(j===2){for(let k of [-1,1])box(m,bx+36,.2,bz+4.5+k*2,.65,9.2,.78,palette.steel);box(m,cx,9.1,bz+4.5,72.03,.75,4.6,C('#5c6773'));box(m,cx,9.84,bz+2.35,72,.16,.12,palette.blue,3);if(i===0){box(m,bx+44,9.85,bz+6.7,30,.54,6.1,palette.curb);poster(m,bx+43,12,bz+3.2,15,3.6,6)}}
 chunks.push({x:cx,z:cz,r:57,h:100,mesh:m.bake(true)})}
 function harbor(){for(let j=-6;j<6;j++){let m=new R.Mesh(),z=j*72+36;if(j===1){q(m,339,108,102,36,-1,C("#22566b"),7);for(const bank of [81,135])q(m,295.5,bank,15,18,.02,palette.pave,5);for(const bank of [81,135])q(m,346.5,bank,87,18,-1,C("#22566b"),7);chunks.push({x:339,z,r:78,h:2,mesh:m.bake()});continue}for(let b=0;b<6;b++){q(m,291,z-30+b*12,23,12.05,.02,palette.pave,5);q(m,346,z-30+b*12,88,12.06,-1,C('#214e66'),7)}box(m,303,.05,z,.29,.62,72,palette.steel);for(let n=0;n<3;n++){bench(m,298,z-20+n*19);light(m,300,z-24+n*24,1)}
 if(j===1||j===-2){const c=palette.gold;for(let k of [-1,1])box(m,298+k*2,.2,z,1.2,23,1.2,c);box(m,311,22,z,32,1.2,1.4,c);box(m,322,15,z,.12,7,.12,palette.steel);box(m,322,13,z,4,2,3.4,C('#a25154'));box(m,348,-.66,z-2,13,3.8,45,C('#354b61'));box(m,348,3,z+10,9,6,9,C('#859597'));for(let k=0;k<3;k++)box(m,349,3,z-15+k*7.5,9,3.6,6.3,k%2?C('#9e604b'):C('#59838e'))}
 chunks.push({x:320,z,r:70,h:30,mesh:m.bake()})}}
 // Human silhouettes use tapered cross-sections, a facial profile and articulated limbs.
 function figure(jacket,skin,player){const m=new R.Mesh(),fabric=C(jacket),face=C(skin),pants=C('#26303c'),boot=C('#1b252e'),trim=player?C('#cdff44'):mult(fabric,1.65),hair=C('#302a2c');
 const torso=(y,rx,rz,tx,tz,h,col)=>ringMesh(m,0,y,0,rx,rz,tx,tz,h,col,10,Math.PI/10);
 torso(.76,.18,.135,.208,.14,.20,pants);torso(.93,.19,.14,.255,.165,.39,fabric);torso(1.32,.255,.165,.193,.135,.15,fabric);torso(1.46,.084,.080,.084,.08,.11,face);
 torso(1.54,.112,.108,.149,.137,.125,face);torso(1.66,.149,.137,.137,.126,.15,face);torso(1.745,.147,.137,.145,.136,.083,hair);torso(1.828,.145,.134,.087,.085,.040,hair);
 box(m,0,1.68,-.105,.235,.13,.074,hair);box(m,0,1.63,.13,.048,.065,.045,face);
 box(m,0,1.69,.129,.21,.022,.023,boot);box(m,-.058,1.686,.141,.054,.034,.01,boot);box(m,.058,1.686,.141,.054,.034,.01,boot);
 if(player){torso(1.365,.202,.144,.122,.11,.135,mult(fabric,1.32));box(m,0,1.29,-.158,.36,.059,.10,C('#759098'));for(let k of [-1,1]){box(m,k*.177,1.04,-.147,.047,.29,.044,C('#596a72'));box(m,k*.217,1.29,-.075,.034,.074,.116,trim)}box(m,0,1.02,-.162,.31,.32,.114,C('#384653'));box(m,0,1.29,-.227,.28,.032,.022,trim);for(let s of [-1,1])box(m,s*.101,1.05,-.227,.025,.18,.02,trim);box(m,.16,1.15,.139,.022,.23,.015,trim)}
 const limb=(length,r0,r1,col)=>{let mesh=new R.Mesh();ringMesh(mesh,0,-length,0,r1,r1*.9,r0,r0*.94,length,col,7,.21);return mesh.bake()};
 const hand=new R.Mesh();ringMesh(hand,0,-.072,.002,.049,.034,.055,.043,.102,face,7);const shoe=new R.Mesh();box(shoe,0,-.016,.043,.139,.104,.255,boot);box(shoe,0,-.024,.042,.15,.026,.263,C('#738189'));
 return {torso:m.bake(),arm:limb(.29,.087,.066,fabric),fore:limb(.265,.065,.043,face),thigh:limb(.399,.111,.080,pants),shin:limb(.367,.078,.051,mult(pants,1.13)),hand:hand.bake(),shoe:shoe.bake()}}
 function specialVehicle(kind,color,design=0){
 const m=new R.Mesh(),paint=C(color),rubber=C('#19232c'),glass=C('#344f64');
 function wheel(x,z,r){const sides=12;for(let n=0;n<sides;n++){let a=n*2*Math.PI/sides,b=(n+1)*2*Math.PI/sides;const pt=(w,t,rad)=>[x+w,r+.06+rad*Math.sin(t),z+rad*Math.cos(t)];m.quad(pt(-.155,a,r),pt(.155,a,r),pt(.155,b,r),pt(-.155,b,r),rubber);for(let k of [-1,1])m.tri([x+k*.158,r+.06,z],pt(k*.158,a,r),pt(k*.158,b,r),n%3===0?palette.steel:rubber)}}
 if(kind===7){for(let side of [-1,1]){for(let end of [-1,1])wheel(side*.96,end*1.51,.38);box(m,side*.59,.22,-.27,.55,.36,1.65,paint);box(m,side*.68,.38,-1.97,.12,.52,.26,rubber)}
 box(m,0,.18,0,.86,.35,3.7,paint);box(m,0,.38,1.3,.39,.22,1.63,paint);box(m,0,.21,2.14,2.07,.11,.42,palette.white);box(m,0,.88,-1.99,2.1,.14,.5,paint);box(m,0,.53,-.47,.65,.42,1,paint);box(m,0,.55,.18,.52,.29,.54,rubber);box(m,0,.81,.14,.32,.26,.36,palette.gold);
  for(const side of [-1,1]){
   m.quad([side*.18,.58,1.98],[side*.44,.68,.48],[side*.42,.36,.42],[side*.17,.35,2.08],paint);
   m.quad([side*.84,.35,-1.02],[side*.84,.60,.48],[side*.39,.73,.65],[side*.32,.54,-1.5],paint);
   box(m,side*.35,.87,.08,.06,.07,.75,rubber);box(m,side*.35,.56,-.23,.07,.34,.08,rubber);
   for(const end of [-1,1])box(m,side*.65,.37,end*1.5,.63,.08,.11,rubber);
   box(m,side*1.02,.18,2.08,.07,.32,.55,paint);box(m,side*1.03,.77,-2,.08,.4,.54,rubber);
  }
  box(m,0,.87,.46,.73,.07,.08,rubber);box(m,0,.62,.46,.06,.25,.08,rubber);
  box(m,0,.38,2.0,1.91,.07,.23,paint);box(m,0,.77,-2.08,1.98,.06,.28,rubber);
  if(design===1){
   for(const side of [-1,1]){
    m.quad([side*.42,.72,.52],[side*.94,.53,.26],[side*.69,.43,-1.37],[side*.33,.61,-.9],C('#174969'));
    box(m,side*.76,1.02,-2,.48,.07,.36,palette.white);
   }
   box(m,0,.64,1.5,.15,.04,1.03,palette.white);
  }else if(design===2){
   for(const side of [-1,1]){
    m.tri([side*.26,.65,.91],[side*.95,.63,.48],[side*.82,.4,-.58],rubber);
    box(m,side*.78,.45,1.98,.55,.08,.35,rubber);
   }
   box(m,0,.98,-1.08,.18,.46,1.0,rubber);
  }
  m.tri([0,1.17,-.62],[0,.61,-1.78],[0,.62,-.54],paint)}
 else if(kind===4){wheel(0,-.91,.39);wheel(0,.91,.39);box(m,0,.54,0,.53,.39,1.38,paint);box(m,0,.92,-.23,.40,.11,.74,rubber);box(m,0,.90,.45,.39,.28,.55,paint);box(m,0,1.15,.67,.79,.07,.10,palette.steel);box(m,0,1.04,.78,.33,.18,.13,palette.blue,3);box(m,0,.77,-.86,.26,.1,.18,palette.pink,3)}
 else if(kind===3){box(m,0,.37,0,2.55,2.48,8.45,paint);box(m,0,1.44,0,2.58,1.18,8.25,glass);for(let k=-3;k<=3;k++)box(m,0,1.44,k*1.01,2.61,1.22,.13,paint);box(m,0,2.8,0,2.58,.17,8.47,palette.steel);box(m,0,2.38,4.23,1.84,.35,.08,palette.gold,3);for(let k of [-1,1]){box(m,k*1.28,.82,0,.09,.21,8.42,palette.gold);box(m,k*.9,.89,4.24,.45,.15,.06,palette.white,3);for(let j of [-1,1])wheel(k*1.21,j*2.78,.51)}}
 else{box(m,0,.35,0,2.04,.64,4.54,palette.white);box(m,0,.98,-.14,1.78,.64,2.24,glass);box(m,0,1.61,-.14,1.72,.10,2.15,rubber);for(let k of [-1,1]){box(m,k*.43,1.74,-.12,.64,.16,.34,k<0?C('#ff3c57'):C('#367dff'),3);box(m,k*1.03,.72,0,.04,.21,4.15,rubber);for(let j of [-1,1])wheel(k*1.01,j*1.45,.35)}}
 return m.bake()}
 function vehicle(kind,color){if(kind>=3)return specialVehicle(kind,color);if(kind===0)return R.car(['Kestrel',color,'#e5fc91']);const m=new R.Mesh(),paint=C(color),glass=C('#31566a'),tire=C('#18232e');let w=kind===1?2.05:2.22,d=kind===1?4.95:5.7,h=kind===1?1.67:2.48;
 box(m,0,.28,0,w,.61,d,paint);box(m,0,.85,-.12,w*.91,h-.75,d*(kind===1?.59:.82),paint);box(m,0,.96,d*(kind===1?.266:.374),w*.83,h-.99,.055,glass);for(let s of [-1,1]){box(m,s*w*.461,.99,-.05,.026,h-.98,d*(kind===1?.48:.63),glass);for(let k of [-1,1])box(m,s*w*.47,.14,k*d*.31,.22,.55,.70,tire);box(m,s*w*.34,.55,d*.506,w*.21,.11,.055,C('#b4f6ff'),3);box(m,s*w*.36,.55,-d*.504,w*.20,.13,.05,C('#ff4c53'),3)}
 if(kind===1){box(m,0,h+.095,-.13,.82,.22,.55,C('#ffe393'),3);for(let s of [-1,1])box(m,s*w*.503,.77,0,.024,.11,3.8,tire)}else{box(m,0,h+.09,-.25,1.6,.16,3.6,C('#4d6775'));box(m,0,1.06,-d*.427,1.5,.74,.06,glass)}return m.bake()}
 function futureVehicle(kind){
 const m=new R.Mesh(),high=kind===9,wide=kind===10,w=wide?2.44:high?2.19:1.87,l=wide?6.35:high?4.87:4.28;
 const paint=C(high?'#b46383':wide?'#d5a56c':'#8aaeca'),dark=C('#192b39'),glass=C('#30546d'),white=C('#a5fff2');
 const hull=(rows,col)=>{let last;for(const [z,a,b,t] of rows){const ring=[[-a,b,z],[-a,t,z],[a,t,z],[a,b,z]];if(last){for(let i=0;i<3;i++)m.quad(last[i],last[i+1],ring[i+1],ring[i],col)}else m.quad(...ring,col);last=ring}m.quad(...last,col)};
 hull([[-l/2,w*.42,.36,.77],[-l*.34,w*.50,.29,.87],[l*.30,w*.50,.29,.84],[l/2,w*.41,.42,high?.76:.57]],paint);
 hull([[-l*.31,w*.44,.80,.92],[-l*.22,w*.41,.82,wide?2.36:high?1.77:1.27],[l*.15,w*.38,.81,wide?2.36:high?1.70:1.23],[l*.29,w*.43,.78,.90]],glass);
 for(const side of [-1,1]){for(const end of [-1,1]){
 const z=end*l*.32;box(m,side*w*.45,.07,z,.29,.56,.72,dark);box(m,side*w*.504,.23,z,.05,.25,.27,paint)}
 box(m,side*w*.27,.52,l*.501,w*.23,.085,.05,white,3);
 box(m,side*w*.27,.57,-l*.501,w*.23,.085,.05,C('#ff4d77'),3);
 box(m,side*w*.50,.65,0,.06,.07,l*.49,dark)}
 if(wide){box(m,0,2.36,-.32,w*.79,.18,l*.50,paint);for(let z=-1.5;z<1.6;z+=.75)for(const side of [-1,1])box(m,side*w*.415,1.13,z,.08,.77,.08,paint)}
 return m.bake()}
 const types=[{name:'Kestrel GT',max:43,acc:14,brake:4.3,turn:1.65,drag:.56,scale:.73},{name:'Yoru Cab',max:33,acc:10,brake:4.1,turn:1.35,drag:.73,scale:1},{name:'Azure Cargo',max:25,acc:7,brake:2.9,turn:1.14,drag:.89,scale:1},{name:'Meridian Bus',max:21,acc:6,brake:2.5,turn:.91,drag:.98,scale:1},{name:'Voltline Bike',max:50,acc:19,brake:5.2,turn:2.1,drag:.54,scale:1},{name:'Bureau Interceptor',max:40,acc:13,brake:4.6,turn:1.65,drag:.63,scale:1},{name:'Bastion T-4',max:16,acc:4,brake:2.4,turn:.92,drag:.98,scale:1},{name:"Vortex GP",max:64,acc:24,brake:6,turn:2.12,drag:.48,scale:1},{name:"Iona Slipstream",max:47,acc:16,brake:5.1,turn:1.65,drag:.55,scale:1},{name:"Aster Cross",max:37,acc:12,brake:4.3,turn:1.29,drag:.74,scale:1},{name:"Helio Shuttle",max:29,acc:8,brake:3.4,turn:1.04,drag:.88,scale:1}];
 function coastline({R,C,q,ringMesh}){
  const m=new R.Mesh();
  const water=C('#285464');
  for(const [xmin,xmax,zmin,zmax] of [[-1550,-720,-1500,1500],[390,1550,-1500,1500],[-720,390,432,1500],[-720,390,-1500,-432]]){
   for(let x=xmin;x<xmax;x+=128)for(let z=zmin;z<zmax;z+=128){const w=Math.min(128,xmax-x),d=Math.min(128,zmax-z);q(m,x+w/2,z+d/2,w+.02,d+.02,-1.2,water,7)}}

  for(let i=0;i<31;i++){const a=(i+1)*2.399,x=-135+Math.cos(a)*(730+45*Math.sin(i)),z=Math.sin(a)*690;
   if(x>320&&Math.abs(z)<420)continue;
   ringMesh(m,x,-4,z,135+i%5*15,88+i%4*16,21,14,22+(i*19)%61,C(i%2?'#516b67':'#566e70'),9,a)}
  return m.bake()
 }
 function build(){if(ready)return;R.init();for(let i=-7;i<4;i++)for(let j=-6;j<6;j++)if((i>=-4||j>=-4)&&!(i>=1&&j>=4))makeBlock(i,j);harbor();const kit={R,C,box,q,solid,ringMesh,poster,bench,tree,palm,light};for(let i=-10;i<-7;i++)for(let j=-6;j<6;j++)if(j>=-4)chunks.push(Civic.block(i,j,kit));chunks.push(...AirportArt.build(kit),...GarrisonArt.build(kit));chunks.push(Circuit.build(kit),Estate.build(kit),...Estate.buildAnnex(kit));radarMesh=GarrisonArt.radar(kit);coastMesh=coastline(kit);canopy=Waterfront.build(kit);for(const k of ['fighter','heavyheli'])aircraftMeshes[k]=ServiceFleet.aircraft(kit,k);for(const k of ['jet','heli','regional','liner','super'])aircraftMeshes[k]=AirportArt.aircraft(kit,k);
 const barrel=new R.Mesh();box(barrel,0,0,0,.11,.12,.34,palette.dark);box(barrel,0,.03,.17,.076,.06,.04,palette.blue,3);emitter=barrel.bake();
 bodies=[figure('#365467','#be8969',true),figure('#bc735a','#a56d50',false),figure('#7d7291','#cc9f81',false),figure('#487568','#8c5e49',false),figure('#c4aa6d','#d8aa89',false),figure('#567785','#c48e76',false)];
 for(const shirt of ['#365467','#bc735a','#7d7291','#487568','#c4aa6d','#567785']){
  const mesh=new R.Mesh();
  box(mesh,0,.9,0,.49,.65,.28,C(shirt));box(mesh,0,1.55,0,.27,.32,.25,C('#bb886c'));
  for(const side of [-1,1]){box(mesh,side*.135,.18,side*.04,.19,.72,.23,palette.dark);box(mesh,side*.295,.98,0,.12,.49,.14,C(shirt))}
  crowdMeshes.push(mesh.bake());
 }
 vehicles=[vehicle(0,'#799f91'),vehicle(1,'#d7a337'),vehicle(2,'#75909e'),vehicle(3,'#418d90'),vehicle(4,'#a06b59'),vehicle(5,'#91a5b0'),ServiceFleet.tank(kit),vehicle(7,"#ff493b"),futureVehicle(8),futureVehicle(9),futureVehicle(10)];
 gpMeshes=Circuit.paddock.map((car,i)=>i?specialVehicle(7,car.color,i):vehicles[7]);
 for(let i=0;i<7;i++){const m=new R.Mesh(),w=[2.4,2.05,2.2,2.55,.6,2.05,3.2][i],d=[4.1,4.9,5.7,8.45,2.1,4.5,6.6][i],h=[1,1.5,2,2.6,1,1.4,2][i];
  box(m,0,.18,0,w,h*.69,d,C(['#799f91','#d7a337','#75909e','#418d90','#a06b59','#91a5b0','#576c5a'][i]));
  box(m,0,h*.69,0,w*.83,h*.37,d*.62,palette.dark);proxyCars.push(m.bake())}
 const t=new R.Mesh();for(let i=0;i<3;i++){let x=i*10;box(t,x,0,0,9.6,2.25,3,C('#a9bec2'));box(t,x,1.2,-1.52,8.6,.64,.04,C('#39718a'));box(t,x,1.2,1.52,8.6,.64,.04,C('#39718a'));box(t,x,.56,0,9.62,.15,3.05,palette.blue,3)}train=t.bake();
 const stations=[[-5.5,1.8,0,0],[6,-16,1,Math.PI],[-7,-30,2,0],[-78,101,0,0],[142,-8,1,Math.PI*.5],[275,85,2,0],[-150,-96,1,0],[63,196,0,0],[80,-145,2,Math.PI/2]];
 stations.forEach(([x,z,kind,yaw])=>parked.push({x,z,yaw,kind,v:0}));const paints=[1,2,3,4,5];
 for(let i=0;i<64;i++){for(let j=0;j<(i===28?4:2);j++){const gx=i%8-4,gz=Math.floor(i/8)-4;people.push({cx:gx*72+36,cz:gz*72+36,t:rand()*203,speed:1+rand()*.60,body:choice(paints),stride:rand()*6,rad:25.5+rand()*2.5,dir:rand()>.45?1:-1})}}
 for(let i=0;i<48;i++){let gx=i%8-4,gz=Math.floor(i/8)-3;traffic.push({cx:gx*72+36,cz:gz*72+36,t:rand()*245,v:5+rand()*5,kind:[0,1,2,3,4,8,9,10][i%8],rad:32.1,dir:1})}
 // Market regulars follow short paths through the plaza, away from the counters.
 for(let i=0;i<10;i++)people.push({cx:-31,cz:25,t:8+i*6.8,rad:13.4,dir:i%3===0?-1:1,speed:.65+i*.054,body:1+i%5,stride:i*.87});
 for(let i=0;i<4;i++)people.push({cx:-35,cz:35,t:60+i*6,rad:26,dir:1,speed:.9,body:1+i,stride:i*.7});
 traffic.push({cx:36,cz:36,t:10,v:6,kind:1,rad:32.1,dir:1},{cx:-36,cz:36,t:88,v:5.6,kind:2,rad:32.1,dir:1});
 parked.push({x:-10,z:5,yaw:.3,kind:4,v:0},{x:5,z:24,yaw:0,kind:3,v:0});
 for(let i=-7;i<4;i++)for(let j=-6;j<6;j++){if(i>=-4&&j>=-3&&j<3)continue;traffic.push({cx:i*72+36,cz:j*72+36,t:rand()*246,v:5+rand()*5,kind:Math.floor(rand()*5),rad:32.1,dir:1});people.push({cx:i*72+36,cz:j*72+36,t:rand()*209,speed:1.25,body:1+Math.floor(rand()*5),stride:0,rad:26,dir:1})}
 people.push({cx:-20,cz:2,t:4.8,speed:.48,body:2,stride:0,rad:6,dir:1});
 // Cross-town services share the road grid with local traffic.
 for(let i=0;i<6;i++)traffic.push({kind:i%2?3:4,long:true,cx:-108,cz:-288+i*72,radius:248.5,t:i*43,v:i%2?8:12,dir:1});
 for(let i=0;i<traffic.length;i++)traffic[i].trafficId=i;
 for(let i=0;i<people.length;i++)people[i].id=i;
 for(let i=traffic.length-1;i>=0;i--){const a=traffic[i];if((a.cx< -288&&a.cz< -288)||(a.cx>72&&a.cz>288))traffic.splice(i,1)}
 for(let i=people.length-1;i>=0;i--){const a=people[i];if((a.cx< -288&&a.cz< -288)||(a.cx>72&&a.cz>288))people.splice(i,1)}
 for(let i=0;i<6;i++)people.push({cx:-365,cz:-323,t:i*8,rad:7,dir:i%2?-1:1,speed:.53,body:1+i%5,stride:i,id:500+i});
 for(let i=0;i<4;i++)people.push({cx:163,cz:331,rad:6,dir:i%2?1:-1,t:5+i*11,speed:.63,body:i%2?3:5,stride:i,id:600+i});
 for(let i=-10;i<-7;i++)for(let j=-6;j<6;j++){const n=(i+10)*12+j+6,cx=i*72+36,cz=j*72+36;
  traffic.push({cx,cz,t:rand()*245,v:5+rand()*4,kind:n%5,rad:32.1,dir:1,trafficId:2000+n});
  for(let k=0;k<4;k++)people.push({cx,cz,t:k*48+n*11,speed:.74+rand()*.72,body:1+(n+k)%5,stride:rand()*5,rad:27,dir:k%2?1:-1,id:3000+n*4+k})}
 for(const list of [traffic,people])for(let i=list.length-1;i>=0;i--)if(Circuit.inside(list[i].cx,list[i].cz))list.splice(i,1);
 for(const list of [traffic,people])for(let i=list.length-1;i>=0;i--){
  const {cx,cz}=list[i];
  if(Estate.annexBlock(Math.floor(cx/72),Math.floor(cz/72)))list.splice(i,1);
 }
 for(const list of [traffic,people])for(let i=list.length-1;i>=0;i--)if(list[i].cx< -504&&list[i].cz< -288)list.splice(i,1);
 Circuit.paddock.forEach((car,design)=>parked.push({...car,design,kind:7,v:0,yaw:0}));
 for(let i=-7;i<=-5;i++)for(let j=-3;j<=-2;j++)for(let k=0;k<3;k++){
  const cx=i*72+36,cz=j*72+36;
  people.push({cx,cz,t:k*35+7,rad:17,dir:1,speed:k===2?1.4:.8,body:1+(k+6-i)%5,stride:k,scale:k===2?.69:1,id:7200+(i+7)*6+(j+3)*3+k});
 }
 people.push({anchor:{...Lantern.contact,z:Lantern.contact.z+2,yaw:Math.PI*.75},cx:Lantern.contact.x,cz:Lantern.contact.z,t:0,dir:1,speed:0,body:2,stride:0,id:7000});
 StreetPhysics.seed({parked,traffic,route});R.heightfield(obstacles);ready=true}
 // Constant-speed rounded rectangles keep traffic and walkers inside their respective lanes.
 function route(a,offset=0){if(a.anchor)return a.anchor;const position=a.t+offset;if(a.long){const length=2*a.radius,width=72,per=2*(length+width),t=(position%per+per)%per,x0=a.cx-a.radius,z0=a.cz+3.5;
  if(t<length)return {x:x0+t,z:z0,yaw:Math.PI/2};
  if(t<length+width)return {x:x0+length,z:z0+t-length,yaw:0};
  if(t<2*length+width)return {x:x0+2*length+width-t,z:z0+width,yaw:-Math.PI/2};
  return {x:x0,z:z0+per-t,yaw:Math.PI}}
 const d=a.rad,rr=a.rad>30?4.5:2.8,side=2*(d-rr),arc=rr*Math.PI/2,len=side+arc,per=len*4;
 const s=(position%per+per)%per,k=Math.floor(s/len),u=s-k*len;let x,z,yaw;if(u<side){x=-d+rr+u;z=-d;yaw=Math.PI/2}else{const ang=(u-side)/rr-Math.PI/2;x=d-rr+rr*Math.cos(ang);z=-d+rr+rr*Math.sin(ang);yaw=-ang}
 const rot=k*Math.PI/2,cs=k===0?1:k===2?-1:0,sn=k===1?1:k===3?-1:0;return {x:a.cx+x*cs-z*sn,z:a.cz+x*sn+z*cs,yaw:yaw-rot+(a.dir<0?Math.PI:0)}}
 let wardClock=0; function update(dt,player,state){wardClock+=dt;for(const a of people){if(a.stun>0){a.stun-=dt;if(a.stun<=0&&a.hp===0)a.hp=65;continue}if(a.anchor)continue;if(a.chat>0){a.chat-=dt;continue}const local=a.cx>-74&&a.cx<73&&a.cz>-73&&a.cz<73;
 if(local){
  const pos=route(a),dx=pos.x-player.x,dz=pos.z-player.z;
  if(state&&(Math.abs(state.driven?.v||0)>12||state.crashUntil>state.time)&&dx*dx+dz*dz<160){
   if(!(a.panic>0)&&Math.sin(pos.yaw)*dx+Math.cos(pos.yaw)*dz<0)a.dir*=-1;
   a.panic=2.5;
  }else if(state?.units?.some(u=>(pos.x-u.x)**2+(pos.z-u.z)**2<90))a.panic=1.8;
  // Residents pause at different corners as the district's work, shopping and rest periods rotate.
  const stop=(Math.floor(wardClock/35)+(a.id||0))%4,leg=(2*(a.rad-2.8)+2.8*Math.PI/2);
  const loop=leg*4,at=((a.t%loop)+loop)%loop;
  a.waiting=!(a.panic>0)&&Math.abs(at-stop*leg)<2;
  if(a.waiting)continue;
 }
 const pace=a.panic>0?2.8:1;a.panic=Math.max(0,(a.panic||0)-dt);const last=a.t;a.t+=dt*a.speed*a.dir*pace;if(Math.abs(player.x-a.cx)<45&&Math.abs(player.z-a.cz)<45){const v=route(a);if(Math.hypot(v.x-player.x,v.z-player.z)<.85)a.t=last;}a.stride+=dt*a.speed*4.5*pace}StreetPhysics.advance(dt,CityModel,state&&state.crashUntil>state.time?state.crash:null)}
 function object(mesh,x,y,z,yaw,s=1,pitch=0){let cs=Math.cos(yaw),sn=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);R.draw(mesh,[x,y,z],[cs*s,0,-sn*s],[-sn*sp*s,cp*s,-cs*sp*s],[sn*cp*s,sp*s,cs*cp*s])}
 function person(x,y,z,yaw,body,phase,pace,jump=0,scale=1){let a=bodies[body],cs=Math.cos(yaw),sn=Math.sin(yaw),bob=.032*Math.abs(Math.sin(phase))*pace+Math.sin(phase*.5)*.01,base=y+.19+bob*scale;const pos=(xx,yy,zz)=>[x+(cs*xx+sn*zz)*scale,base+yy*scale,z+(-sn*xx+cs*zz)*scale];
 object(a.torso,x,base,z,yaw,scale);for(let side of [-1,1]){let swing=Math.sin(phase)*side*pace;let hip=swing*.62+jump*.18,knee=hip-Math.max(0,-swing)*.81-jump*.39,sh=.65*-swing-.10,el=sh+.22+.30*pace;
 const limb=(mesh,pp,pitch)=>object(mesh,...pp,yaw,scale,pitch);let h=pos(.105*side,.85,0);limb(a.thigh,h,hip);let kneeP=pos(.105*side,.85-.399*Math.cos(hip),.399*Math.sin(hip));limb(a.shin,kneeP,knee);let foot=pos(.105*side,.85-.399*Math.cos(hip)-.367*Math.cos(knee),.399*Math.sin(hip)+.367*Math.sin(knee));limb(a.shoe,foot,knee*.30);
 let shoulder=pos(.234*side,1.383,0);limb(a.arm,shoulder,sh);limb(a.fore,pos(.234*side,1.383-.29*Math.cos(sh),.29*Math.sin(sh)),el);limb(a.hand,pos(.234*side,1.383-.29*Math.cos(sh)-.265*Math.cos(el),.29*Math.sin(sh)+.265*Math.sin(el)),el)}}
 // Aim the tapered limb meshes along a two-bone chain in character space.
 function poseAt(x,y,z,yaw){
  const cs=Math.cos(yaw),sn=Math.sin(yaw);
  const vector=([a,b,c])=>[cs*a+sn*c,b,cs*c-sn*a];
  const point=v=>{const a=vector(v);return [a[0]+x,a[1]+y,a[2]+z]};
  const unit=v=>{const d=Math.hypot(...v)||1;return v.map(a=>a/d)};
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const dot=(a,b)=>a.reduce((t,v,i)=>t+v*b[i],0);
  function bone(mesh,a,b,length){
   const up=unit(sub(a,b)),right=unit(Math.abs(up[2])>.999?[1,0,0]:[up[1],-up[0],0]);
   const front=[right[1]*up[2],-right[0]*up[2],right[0]*up[1]-right[1]*up[0]];
   R.draw(mesh,point(a),vector(right),vector(up.map(v=>v*Math.hypot(...sub(a,b))/length)),vector(front));
  }
  function chain(upper,lower,a,b,bend,u,l){
   const delta=sub(b,a),d=Math.hypot(...delta),axis=unit(delta),projection=dot(axis,bend);
   const pole=unit(bend.map((v,i)=>v-axis[i]*projection));
   const reach=Math.max(.001,Math.min(d,u+l-.001)),along=(reach*reach+u*u-l*l)/(2*reach);
   const height=Math.sqrt(Math.max(0,u*u-along*along));
   const joint=a.map((v,i)=>v+axis[i]*along+pole[i]*height);
   bone(upper,a,joint,u);bone(lower,joint,b,l);
   return joint;
  }
  return {point,chain,bone};
 }
 function playerWalk(p,time,sidewalk){
  const body=bodies[0],pace=p.anim,jump=Math.min(1,p.lift*2.7),phase=p.stride;
  const hipY=.80-.035*pace+.022*pace*Math.abs(Math.sin(phase))+.009*Math.sin(time*3.1);
  const lean=-.09*pace+.04*jump,base=(sidewalk&&Waterfront.deck(p.x,p.z)===0?.18:.04)+p.lift+(p.lift>4?0:Waterfront.deck(p.x,p.z));
  const pose=poseAt(p.x,base,p.z,p.yaw);
  object(body.torso,...pose.point([0,hipY-.85*Math.cos(lean),.85*Math.sin(lean)]),p.yaw,1,lean);
  for(const side of [-1,1]){
   const swing=Math.sin(phase)*side,lift=Math.max(0,-Math.cos(phase)*side);
   const boot=[side*.115,.047+lift*.13*pace+jump*(side>0?.26:.14),swing*.30*pace+jump*side*.17];
   pose.chain(body.thigh,body.shin,[side*.105,hipY,0],boot,[0,0,1],.399,.367);
   object(body.shoe,...pose.point(boot),p.yaw,1,-lift*.20*pace);
   const shoulder=[side*.238,hipY+.53*Math.cos(lean),-.53*Math.sin(lean)];
   const hand=[side*(.25+.03*pace),shoulder[1]-.52+.08*pace*Math.abs(swing),shoulder[2]-swing*.22*pace+.06*pace];
   pose.chain(body.arm,body.fore,shoulder,hand,[side*.32,0,-1],.29,.265);
   object(body.hand,...pose.point(hand),p.yaw,1,-swing*.30*pace);
  }
 }
 function bikeRider(c,bodyIndex){
  const body=bodies[bodyIndex],pose=poseAt(c.x,c.length?-1.34:.04+Waterfront.deck(c.x,c.z),c.z,c.yaw);
  const lean=-.47-.15*Math.min(1,Math.abs(c.v||0)/38),hip=[0,1.05,-.24];
  object(body.torso,...pose.point([0,hip[1]-.85*Math.cos(lean),hip[2]+.85*Math.sin(lean)]),c.yaw,1,lean);
  for(const side of [-1,1]){
   const shoulder=[side*.234,hip[1]+.533*Math.cos(lean),hip[2]-.533*Math.sin(lean)];
   const grip=[side*.345,1.21,.65],peg=[side*.255,.40,-.24];
   const elbow=pose.chain(body.arm,body.fore,shoulder,grip,[side*.85,-1,0],.29,.265);
   pose.bone(body.hand,grip,grip.map((v,i)=>v+(v-elbow[i])*.20),.053);
   pose.chain(body.thigh,body.shin,[side*.11,hip[1],hip[2]],peg,[side*.62,0,1],.399,.367);
   object(body.shoe,...pose.point(peg),c.yaw,1,.08);
  }
 }
 function free(x,z,r=.36){if(x< -718+r||x>302-r||z< -430+r||z>430-r)return false;return !nearbyObstacles(x,z,r).some(o=>Math.abs(x-o.x)<o.w+r&&Math.abs(z-o.z)<o.d+r)}
 function sight(x,z,y){if(y>=6.95&&y<=8.24&&z>=-344&&z<=-299&&Math.abs(x+365)>6.5&&Math.abs(x+365)<41.5)return true;return nearbyObstacles(x,z,.22).some(o=>y<o.h+.25&&Math.abs(x-o.x)<o.w+.22&&Math.abs(z-o.z)<o.d+.22)}
 function render(state){const p=state.player,air=state.aircraft,car=state.driven||air,dist=air?(air.size?14*air.size+6:air.kind==='heavyheli'?26:21):state.boat?Math.max(6,state.boat.length*.9):car?8.5:4.2,focus=[p.x,(state.boat?-.35:car?1.4:1.49)+p.lift+(!air&&!state.boat&&!state.swim&&!state.chute&&!state.roof?Waterfront.deck(p.x,p.z):0),p.z],sy=Math.sin(state.look),cy=Math.cos(state.look);let eye=focus.slice();
 const high=air?Math.min(1,air.y/75):0;const steep=air?(state.viewBlend||0):0;
 for(let j=1;j<=16;j++){const t=j/16,xx=focus[0]-sy*dist*t,zz=focus[2]-cy*dist*t,yy=focus[1]+(air?7+high*11+steep*37:state.boat?dist*.35:car?2.35:1.04)*t+state.pitch*t*3;if(sight(xx,zz,yy))break;eye=[xx,yy,zz]}
 eye[0]+=cy*.22;eye[2]-=sy*.22;let target=[focus[0]+sy*2.8,focus[1]+state.pitch*.26-(air?2.8+high*4+steep*4:0),focus[2]+cy*2.8];
 if(state.weapon&&!car){eye[0]+=cy*.65;eye[2]-=sy*.65;eye[1]=p.lift+1.95+state.pitch*.65;target=[p.x+sy*24,p.lift+1.35+state.pitch*.3,p.z+cy*24]}
 if(state.seated&&!state.down){eye=[Circuit.x+21,9,Circuit.z+133];target=[Circuit.x+40,1,Circuit.z+105]}
 R.begin(eye,target,car?.96:1.04,state.time,state.scale);const cam=R.camera,limit=air?(R.accelerated?1100:570):(R.accelerated?350:115);
 const visible=(x,z,r,y=0)=>{const dx=x-cam.eye[0],dy=y-cam.eye[1],dz=z-cam.eye[2];
  const depth=dx*cam.fwd[0]+dy*cam.fwd[1]+dz*cam.fwd[2],side=Math.abs(dx*cam.rgt[0]+dz*cam.rgt[2]),vertical=Math.abs(dx*cam.up[0]+dy*cam.up[1]+dz*cam.up[2]);
  return depth+r>0&&depth-r<limit&&side<Math.max(0,depth)*cam.w/(cam.h*cam.lens)+r*1.7&&vertical<Math.max(0,depth)/cam.lens+r*1.6};

 if(state.raceGate){for(const lane of [-8.6,8.6]){const g=Circuit.pos(state.raceGate*Math.PI/8,lane);R.halo([g.x,3,g.z],2,"188,255,82",.95,1)}}
 if(air||state.boat||state.swim||p.x>230||p.z>320)R.draw(coastMesh);if(visible(Circuit.x,Circuit.z,184)){const rival=Circuit.pos(state.raceAngle??state.time*.35,3);object(vehicles[7],rival.x,.04,rival.z,rival.yaw)}
 for(const c of chunks){const radius=Math.hypot(c.r,c.h*.5);if(!visible(c.x,c.z,radius,c.h*.5))continue;
  const range=Math.hypot(c.x-p.x,c.z-p.z,(air?.y||0)*.78);const far=c.far=range>(R.accelerated?155:90)+(c.far?-12:12);
  R.draw(far&&c.mesh.distant?c.mesh.distant:c.mesh)}
 Estate.drawDoors(object,visible);
 const radar=GarrisonArt.radarPose;if(visible(radar.x,radar.z,10,radar.y))object(radarMesh,radar.x,radar.y,radar.z,state.time*.55);

 for(const a of Aviation.fleet)if(visible(a.x,a.z,13*(a.size||1),a.y+2)){
  const v=aircraftMeshes[a.kind],cs=Math.cos(a.yaw),sn=Math.sin(a.yaw),cb=Math.cos(a.bank),sb=Math.sin(a.bank),cp=Math.cos(a.pitch),sp=Math.sin(a.pitch);
  const right=[cs*cb-sn*sp*sb,cp*sb,-sn*cb-cs*sp*sb],up=[-cs*sb-sn*sp*cb,cp*cb,sn*sb-cs*sp*cb],front=[sn*cp,sp,cs*cp],org=[a.x,a.y+.08,a.z];
  const scale=a.size||1;R.draw(v.body,org,right.map(n=>n*scale),up.map(n=>n*scale),front.map(n=>n*scale));
  for(const [i,hub] of (v.rotors||[]).entries()){
   const phase=a.spin*(i?-1:1),cs=Math.cos(phase),sn=Math.sin(phase),anchor=org.map((n,j)=>n+hub.x*right[j]+hub.y*up[j]+hub.z*front[j]);R.draw(hub.mesh,anchor,right.map((n,j)=>n*cs+front[j]*sn),up,front.map((n,j)=>n*cs-right[j]*sn))}
  if(v.rotor){const c=Math.cos(a.spin),s=Math.sin(a.spin);R.draw(v.rotor,org,right.map((n,i)=>n*c+front[i]*s),up,front.map((n,i)=>n*c-right[i]*s))}
 }
 for(const c of parked)if(visible(c.x,c.z,5))drawVehicle(c);for(const a of traffic){const t=route(a);if(visible(t.x,t.z,5))drawVehicle({...t,kind:a.kind})}
 let walked=0;if(!air||air.y<48)for(const a of people){if(Math.hypot(p.x-a.cx,p.z-a.cz)>95)continue;const t=route(a);if(!visible(t.x,t.z,2)||Math.hypot(t.x-p.x,t.z-p.z)>(R.accelerated?75:40)||walked++>25)continue;if(!a.stun&&Math.hypot(t.x-p.x,t.z-p.z)>32){object(crowdMeshes[a.body],t.x,.02+Waterfront.deck(t.x,t.z),t.z,t.yaw,a.scale||1);continue}R.draw(R.shadow,[t.x,.195,t.z],[.14,0,0],[0,1,0],[.07,0,.11]);person(t.x,Waterfront.deck(t.x,t.z)+(a.stun>0?-.64:0),t.z,t.yaw,a.body,a.stride,a.stun>0||a.waiting||a.anchor?0:a.panic>0?1.3:.64,a.stun>0?1:0,a.scale||1)}
 for(const u of state.units||[]){if(visible(u.x,u.z,6))drawVehicle(u);
  const o=u.officer;if(o&&visible(o.x,o.z,2))person(o.x,o.down>0?-.7:0,o.z,o.yaw,5,o.stride,o.down>0?0:o.moving?.92:.04,o.down>0?1:0)}

 object(train,(state.time*11+70)%640-320,10.01,148.5,0);if(!car&&!state.boat&&!state.swim){const sidewalk=Math.abs(((p.x+3600+36)%72)-36)>7.1&&Math.abs(((p.z+3600+36)%72)-36)>7.1;R.draw(R.shadow,[p.x,Waterfront.deck(p.x,p.z)+(sidewalk?.197:.023),p.z],[.17,0,0],[0,1,0],[.07,0,.13]);if(state.down){const body=bodies[0];object(body.torso,p.x,.21,p.z,p.yaw,1,-1.52);for(const k of [-1,1]){object(body.thigh,p.x+k*.14,.20,p.z,p.yaw,1,1.45);object(body.shin,p.x+k*.14,.17,p.z+.39*Math.cos(p.yaw),p.yaw,1,1.48)}}else if(state.chute?.open){const body=bodies[0],pose=poseAt(p.x,p.lift,p.z,p.yaw);
 object(body.torso,p.x,p.lift,p.z,p.yaw);for(const side of [-1,1]){const hand=[side*.38,1.81,.09],foot=[side*.15,.16,.23];pose.chain(body.arm,body.fore,[side*.23,1.38,0],hand,[side,-.2,0],.29,.265);object(body.hand,...pose.point(hand),p.yaw);pose.chain(body.thigh,body.shin,[side*.11,.85,0],foot,[0,0,1],.399,.367);object(body.shoe,...pose.point(foot),p.yaw)}}
 else playerWalk(p,state.time,sidewalk)}
 if(car&&car.kind===4)bikeRider(car,0);
 if(state.weapon&&!car){const a=state.look,cs=Math.cos(a),sn=Math.sin(a);object(emitter,p.x+cs*.26+sn*.28,p.lift+1.32,p.z-sn*.26+cs*.28,a)}
 for(const b of Waterfront.fleet)if(visible(b.x,b.z,b.length))object(b.mesh,b.x,-.84+.045*Math.sin(state.time*2+b.length),b.z,b.yaw);
 if(state.swim&&!car&&!state.boat){
 const body=bodies[0],pose=poseAt(p.x,-1.06+.035*Math.sin(state.time*3),p.z,p.yaw);
 object(body.torso,...pose.point([0,-.61,-.91]),p.yaw,1,-.85);
 for(const side of [-1,1]){const t=state.time*3.8+(side>0?Math.PI:0),hand=[side*(.36+.16*Math.sin(t)),.03+.14*Math.cos(t),.28+.43*Math.cos(t)];
 pose.chain(body.arm,body.fore,[side*.23,.30,.13],hand,[side,-.2,-.4],.29,.265);object(body.hand,...pose.point(hand),p.yaw);
 const foot=[side*.13,-.42+.12*Math.sin(t),-1.07];pose.chain(body.thigh,body.shin,[side*.12,-.05,-.30],foot,[0,-1,0],.399,.367);object(body.shoe,...pose.point(foot),p.yaw)}
 }
 if(state.boat&&state.boat.length<=7)bikeRider({...state.boat,z:p.z,yaw:p.yaw},0);
 if(state.chute?.open)object(canopy,p.x,p.lift,p.z,p.yaw);
 R.end();R.effectFrame();const wet=Math.max(0,1-Math.hypot((p.x+32)/60,(p.z-15)/54,p.lift/32));
 if(wet>0){
  for(const x of [-38,-26]){R.halo([x,4.55,9.5],1.55,'255,39,134',wet*.85);R.halo([x,.24,9.2],4,'34,225,255',wet*.65,.24)}
  const fx=document.querySelector('#effects'),g=fx.getContext('2d');g.save();g.strokeStyle='rgba(184,213,255,'+(.24*wet)+')';g.lineWidth=1;g.beginPath();
  for(let i=0;i<95;i++){const x=((i*.618034+state.time*.036)%1)*fx.width,y=((i*.754878+state.time*(.64+i%4*.055))%1)*fx.height;g.moveTo(x,y);g.lineTo(x-2,y+7+i%7)}g.stroke();g.restore();
 }
 for(const u of state.units||[])if(visible(u.x,u.z,6))R.halo([u.x,1.87,u.z],1.25,Math.sin(state.time*12)>0?'255,38,75':'55,120,255',.88);
 if(state.shot&&state.shot.until>state.time){const v=R.project(state.shot.from),w=R.project(state.shot.to);if(v&&w){const g=document.querySelector('#effects').getContext('2d');g.strokeStyle=state.shot.color;g.lineWidth=3;g.beginPath();g.moveTo(v[0],v[1]);g.lineTo(w[0],w[1]);g.stroke();R.halo(state.shot.to,.62,'117,229,255',.85)}}for(let l of lamps){if(Math.hypot(l.x-p.x,l.z-p.z)<45&&visible(l.x,l.z,1)){R.halo([l.x,l.y,l.z],.47,'139,229,255',.58);R.halo([l.x,.1,l.z],1.84,'110,208,222',.14,.22)}}
 const carsNear=air?[]:car?[car]:parked.filter(v=>Math.hypot(v.x-p.x,v.z-p.z)<14);for(let c of carsNear){let y=c.kind===0?.72:.65,cs=Math.cos(c.yaw),sn=Math.sin(c.yaw);for(let k of [-1,1]){let len=c.kind===0?2.05:types[c.kind].scale*(c.kind===1?2.53:2.86);R.halo([c.x+cs*k*.69-sn*len,y,c.z-sn*k*.69-cs*len],.38,'255,44,63',.6,.55)}}
 if(!R.accelerated){const overlay=document.querySelector('#effects'),g=overlay.getContext('2d');for(const s of signs){if(Math.hypot(s.x-p.x,s.z-p.z)>32)continue;const dx=cam.eye[0]-s.x,dz=cam.eye[2]-s.z;if(dx*(-Math.sin(s.side))+dz*(-Math.cos(s.side))<0)continue;const v=R.project([s.x,s.y,s.z]);if(!v||v[2]*s.h<7)continue;const size=Math.min(55,v[2]*s.h*.45);g.font='bold '+size+'px Arial';g.fillStyle='#ffefe1';g.textAlign='center';g.fillText(CityMaterials.signs[s.id][0],v[0],v[1]+size*.3,Math.min(v[2]*s.w,320))}}
 }
 function drawVehicle(c){const deck=Waterfront.deck(c.x,c.z),mesh=c.kind===7?gpMeshes[c.design||0]:vehicles[c.kind];const cam=R.camera,dist=Math.hypot(cam.eye[0]-c.x,cam.eye[1],cam.eye[2]-c.z);if(dist>(R.accelerated?90:50)){object(proxyCars[c.kind]||mesh,c.x,deck,c.z,c.yaw);return}let scale=types[c.kind].scale;object(R.shadow,c.x,deck+.045,c.z,c.yaw,scale*.92);object(mesh,c.x,deck+(c.kind===0?.26:.04),c.z,c.yaw,scale);if(c.kind===4&&!parked.includes(c))bikeRider(c,4)}
 return {build,render,update,free,sight,route,parked,people,traffic,obstacles,nearbyObstacles,types}
})();
