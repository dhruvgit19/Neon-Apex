'use strict';
const Estate=(()=>{
 const home={id:'estate',name:'Vesper Crest Palace',area:'Vesper Ridge',keywords:'mansion estate home residence',x:-180,z:298,mark:'H',color:'#ffd18f'};
 const grounds={x:-216,z:424,width:72,depth:136};
 const suite={name:'Owner’s suite',x:-198,z:335},garage={name:'Private garage',x:-153,z:325};
 const pads=[{x:-202,z:310},{x:-157,z:303}];
 const doors=[
  {name:'Owner’s suite door',x:-191,z:338.5,side:true,open:0},
  {name:'Banquet hall door',x:-189,z:377,side:true,open:0},
  {name:'Cinema door',x:-171,z:377,side:true,open:0},
  {name:'Spa door',x:-181,z:402,side:false,open:0}
 ];
 const gate={x:-180,z:290,open:0};
 let doorMesh,gateMesh;
 const doorWidth=2.6;
 const nearbyDoor=p=>doors.find(d=>Math.hypot(p.x-d.x,p.z-d.z)<2.65);
 function toggleDoor(d,p){
  if(d.target&&Math.abs(d.side?p.x-d.x:p.z-d.z)<.85)return false;
  d.target=d.target?0:1;
  return true;
 }
 function updateDoors(dt,p){
  const approaching=Math.abs(p.x-gate.x)<10.5&&Math.abs(p.z-gate.z)<13&&p.lift<4;
  const target=approaching?1:0;
  gate.open+=Math.sign(target-gate.open)*Math.min(dt*.85,Math.abs(target-gate.open));
  for(const d of doors){
   if(!d.target&&Math.abs(d.side?p.x-d.x:p.z-d.z)<.72&&Math.abs(d.side?p.z-d.z:p.x-d.x)<1.75&&p.lift<3.4&&d.open>.05)d.target=1;
   d.open+=Math.sign((d.target||0)-d.open)*Math.min(dt*2.7,Math.abs((d.target||0)-d.open));
  }
 }
 function panelPose(d){
  return {x:d.x+(d.side?0:d.open*doorWidth),z:d.z+(d.side?d.open*doorWidth:0)};
 }
 function doorObstacles(x,z,r){
  if(Math.abs(x-gate.x)<r+15&&Math.abs(z-gate.z)<r+2){
   return [-1,1].map(side=>({x:gateLeafX(side),z:gate.z,w:3.5,d:.22,h:6.1,c:1,s:0,r:3.51}));
  }
  return doors.filter(d=>Math.abs(d.x-x)<r+5&&Math.abs(d.z-z)<r+5).map(d=>({
   ...panelPose(d),w:d.side?.13:doorWidth/2,d:d.side?doorWidth/2:.13,h:3.5,c:1,s:0,r:1.32
  }));
 }
 const gateLeafX=side=>gate.x+side*(3.5+gate.open*7.1);
 function drawDoors(draw,visible){
  if(visible(gate.x,gate.z,16,4))for(const side of [-1,1])draw(gateMesh,gateLeafX(side),.12,gate.z,side>0?0:Math.PI);
  for(const d of doors)if(visible(d.x,d.z,4,1.8)){
   const pose=panelPose(d);
   draw(doorMesh,pose.x,.12,pose.z,d.side?Math.PI/2:0);
  }
 }
 const bays=Array.from({length:12},(_,i)=>({x:-155+(i%2)*7,z:322+Math.floor(i/2)*8,yaw:0}));
 function build({R,C,q,box,solid,light,tree}){
  const m=new R.Mesh(),stone=C('#ded3bd'),ink=C('#26343e'),wood=C('#9c674a'),brass=C('#e8b566'),glass=C('#42697b');
  const wall=(x,z,w,d,h=4.6,col=stone)=>{box(m,x,.05,z,w,h,d,col);solid(x,z,w,d,h)};
  const furniture=(x,y,z,w,h,d,col)=>{box(m,x,y,z,w,h,d,col);solid(x,z,w,d,y+h)};
  const panelling=C('#6c4640'),plaster=C('#c5b6a2');
  function partition(fixed,min,max,side,door,height=8.1){
   const segment=(a,b)=>{
    if(b<=a)return;
    const center=(a+b)/2,span=b-a,x=side?fixed:center,z=side?center:fixed;
    wall(x,z,side?.42:span,side?span:.42,height,plaster);
    for(const face of [-1,1]){
     const px=x+(side?face*.235:0),pz=z+(side?0:face*.235);
     box(m,px,.16,pz,side?.05:span,1.04,side?span:.05,panelling);
     box(m,px,1.21,pz,side?.08:span,.11,side?span:.08,brass);
     box(m,px,height-.37,pz,side?.09:span,.16,side?span:.09,stone);
    }
   };
   if(!door){segment(min,max);return}
   const center=side?door.z:door.x,half=doorWidth/2;
   segment(min,center-half);segment(center+half,max);
   box(m,door.x,3.52,door.z,side?.44:doorWidth,height-3.52,side?doorWidth:.44,plaster);
   box(m,door.x,3.48,door.z,side?.66:doorWidth+.25,.22,side?doorWidth+.25:.66,brass);
   for(const a of [-1,1]){
    box(m,door.x+(side?0:a*(half+.08)),.09,door.z+(side?a*(half+.08):0),side?.66:.16,3.46,side?.16:.66,wood);
    box(m,door.x+(side?a*.32:0),3.19,door.z+(side?0:a*.32),side?.08:.72,.12,side?.72:.08,brass,3);
   }
   q(m,door.x,door.z,side?1.12:doorWidth,side?doorWidth:1.12,.115,brass);
  }
  const leaf=new R.Mesh();
  box(leaf,0,0,0,doorWidth,3.38,.22,wood);
  for(const face of [-1,1]){
   for(const x of [-.68,.68])for(const y of [.31,1.61]){
    box(leaf,x,y,face*.125,1.04,1.06,.045,brass);
    box(leaf,x,y+.06,face*.154,.92,.94,.052,panelling);
   }
   box(leaf,-1.08,1.25,face*.18,.11,.6,.12,brass);
  }
  doorMesh=leaf.bake();
  // The leaves retract behind the fenced frontage as the player approaches.
  const iron=C('#26313a'),cap=C('#f1e3cb'),gateLeaf=new R.Mesh();
  box(gateLeaf,0,0,0,7,.55,.34,iron);
  box(gateLeaf,0,1.25,0,7,.16,.33,brass);
  for(let i=0;i<14;i++){
   const x=-3.25+i*.5,height=4.2+1.5*(i/13)**1.6;
   box(gateLeaf,x,.38,0,.13,height,.16,iron);
   box(gateLeaf,x,.38+height,0,.22,.22,.23,brass);
   box(gateLeaf,x,2.63,0,.18,.18,.27,brass);
  }
  box(gateLeaf,0,3.4,0,7,.15,.35,brass);
  gateMesh=gateLeaf.bake();
  const fence=(x,z,length,alongX)=>{
   wall(x,z,alongX?length:.85,alongX?.85:length,2.0);
   box(m,x,2.04,z,alongX?length:1.18,.27,alongX?1.18:length,cap);
   box(m,x,3.65,z,alongX?length:.18,.16,alongX?.18:length,brass);
   const count=Math.ceil(length/1.35);
   for(let i=0;i<count;i++){
    const offset=((i+.5)/count-.5)*length;
    box(m,x+(alongX?offset:0),2.3,z+(alongX?0:offset),.13,1.42,.13,iron);
   }
   solid(x,z,alongX?length:.85,alongX?.85:length,3.84);
  };
  fence(-180,424,70,true);
  for(const side of [-1,1]){
   const edge=gate.x+side*35;
   fence(edge,357,134,false);
   fence(gate.x+side*22.15,gate.z,25.7,true);
   for(const z of [291,315,339,363,387,411,424]){
    wall(edge,z,1.65,1.65,4.05);
    box(m,edge,4.1,z,2.04,.31,2.04,cap);
   }
   const x=gate.x+side*8.25;
   wall(x,gate.z,2.5,3.3,11.3,stone);
   for(const y of [.42,1.0,7.38,10.7,11.35])box(m,x,y,gate.z,3.0,.24,3.75,cap);
   box(m,x,11.6,gate.z,2.4,.65,2.75,ink);
   box(m,x,12.25,gate.z,1.95,.4,2.25,brass);
   box(m,x,4.8,gate.z-1.81,.55,1.18,.35,brass,3);
   box(m,x,1.1,gate.z-1.78,1.6,2.7,.12,ink);
  }
  // A curved stone arch leaves an unobstructed 14-metre driveway below.
  for(let i=0;i<24;i++){
   const a=i*Math.PI/24,b=(i+1)*Math.PI/24;
   const point=(t,r,z)=>[gate.x+Math.cos(t)*r,5.85+Math.sin(t)*r,z];
   const front=gate.z-1.35,back=gate.z+1.35;
   const col=i%2?stone:cap;
   for(const z of [front,back])m.quad(point(a,7,z),point(b,7,z),point(b,8.15,z),point(a,8.15,z),col);
   for(const r of [7,8.15])m.quad(point(a,r,front),point(b,r,front),point(b,r,back),point(a,r,back),col);
  }
  box(m,gate.x,12.6,gate.z-1.39,1.18,1.43,.28,brass);
  box(m,gate.x,13.14,gate.z-1.57,.66,.39,.22,ink);
  q(m,gate.x,294,14,11,.051,C('#8c8275'),5);
  q(m,-180,324,72,72,.018,C('#52665e'));
  q(m,-180,306,62,29,.048,C('#869391'),5);
  q(m,-180,336,60,25,.055,stone);
  for(const x of [-208,-187,-173,-145]){tree(m,x,293,.9);light(m,x,296)}
  for(const side of [-1,1]){
   const x=-180+side*5.8;wall(x,316,1.25,1.35,7.8,ink);
   box(m,x,6.2,315.3,.24,1.3,.13,brass,3);
  }
  box(m,-180,7.3,316,13.3,.55,3.2,stone);
  box(m,-180,7.21,314.38,12.8,.12,.10,brass,3);
  for(const {x,z} of pads){
   q(m,x,z,19,18,.067,ink);
   for(const side of [-1,1]){
    q(m,x+side*1.8,z,.77,5.9,.09,stone);
    for(const end of [-1,1])box(m,x+side*8.2,.09,z+end*7.7,.46,.15,.46,brass,3);
   }
   q(m,x,z,4.4,.73,.093,stone);
  }
  // The floor plan has open doorways connecting the rooms and south terrace.
  wall(-209,335,1,24);wall(-169,337,1,20);wall(-199,347,20,1);wall(-173,347,18,1);
  wall(-201,323,15,1,5.4,glass);wall(-167,323,3.2,1,5.4,glass);
  partition(-191,330,347,true,doors[0],5.08);
  partition(330,-209,-191,false,null,5.08);wall(-176,338,9,.6);
  q(m,-200,338,15,16,.08,C('#725458'));
  furniture(-201,.1,342,5.3,.55,5.3,wood);
  box(m,-201,.65,342,5.1,.33,5,stone);
  box(m,-201,.99,343.6,4.7,.20,1.1,C('#fff1d6'));
  for(const x of [-204.8,-197.2])furniture(x,.12,343,1.3,.8,1.35,brass);
  q(m,-181,332,13,13,.08,C('#636d7a'));
  furniture(-182,.12,336,8,.53,2,wood);box(m,-182,.60,336.8,8,.75,.37,ink);
  furniture(-181,.12,330,4.6,.72,1.75,stone);
  for(const x of [-184,-178])box(m,x,.85,330,.35,.36,.35,brass,3);
  furniture(-173,.1,344,6.5,1.15,1.4,wood);
  box(m,-173,1.25,344,6.7,.13,1.56,stone);
  for(const x of [-176,-173,-170])furniture(x,.12,342,.8,.59,.8,ink);
  wall(-165,335,.6,26,4.8,ink);wall(-144.5,335,.6,26,4.8,ink);
  wall(-165,357,.6,22,4.8,ink);wall(-144.5,357,.6,22,4.8,ink);
  wall(-154.5,368,20,.6,4.8,ink);
  q(m,-154.8,355,19.6,26,.075,C('#37444d'));
  box(m,-154.8,5.12,355,20.4,.48,26,ink);
  for(const x of [-164,-146])box(m,x,4.7,355,.25,.12,26,brass,3);
  q(m,-154.8,334,19.6,26,.075,C('#37444d'));
  for(const {x,z} of bays)for(const side of [-1,1])q(m,x+side*2.55,z,.13,6.1,.098,brass);
  for(const x of [-164,-146])box(m,x,4.7,334,.25,.12,24,brass,3);
  // Layered roof wings, with a raised clerestory above the entry gallery.
  for(const [x,w] of [[-200,19],[-180,20],[-154.8,20.4]]){
   box(m,x,5.12,335,w,.48,26,ink);
   box(m,x,5.63,335,w-1,.35,24,stone);
   box(m,x,5.0,322.01,w-.8,.105,.14,brass,3);
  }
  box(m,-180,6.0,329,14,1.85,10,glass);
  box(m,-180,7.86,329,16,.45,12,ink);
  for(let k=-3;k<=3;k++)box(m,-180+2*k,6,323.97,.10,1.85,.13,stone);
  for(const x of [-208.4,-192.3,-168.35]){
   for(let k=0;k<5;k++)box(m,x,.2,331+k*2.85,.12,3.6,.31,wood);
  }
  wall(-182.3,338.45,12,.55,4.75,wood);
  for(let k=0;k<3;k++){
   const x=-186.3+k*4.0;
   box(m,x,2.2,337.65,2.55,1.7,.13,ink);
   box(m,x,2.33,337.56,2.28,1.42,.03,C(['#bb7f5a','#628590','#a48191'][k]));
   box(m,x+.3,2.48,337.53,.9,.84,.035,brass);
  }
  for(const x of [-203,-198,-183,-177]){
   box(m,x,4.9,329,.13,.32,.13,ink);
   box(m,x,4.48,329,1.4,.34,.67,brass,3);
  }
  for(const x of [-205,-174]){
   furniture(x,.08,326,1.05,.66,1.05,ink);
   box(m,x,.74,326,.82,.82,.82,C('#407968'));
  }
  // Infinity pool, sun deck and a raised planted edge.
  q(m,-184,354,47,12,.066,C('#9b8c80'));
  q(m,-184,355,26,6.8,.095,C('#377b8b'),7);
  for(const z of [351.4,358.6])wall(-184,z,26.6,.52,.37,stone);
  for(const x of [-197.3,-170.7])wall(x,355,.52,7.3,.37,stone);
  for(const x of [-207,-204,-201]){furniture(x,.06,354,1.7,.45,3.2,wood);box(m,x,.49,354,1.52,.11,3,stone)}
  // The rear court links the pool promenade to three furnished palace salons.
  q(m,-180,396,72,72,.016,C('#4f695b'));
  q(m,-201,365,10,29,.063,stone);
  q(m,-180,391,62,53,.072,stone);
  for(let i=-2;i<=2;i++)q(m,-180+i*9,393,.14,46,.084,brass);
  wall(-211,391,1,53,8.1);wall(-149,391,1,53,8.1);
  wall(-180,418,63,1,8.1);
  for(const [x,w] of [[-208,5],[-185,32],[-153,8]])wall(x,365,w,1,8.1,glass);
  for(const x of [-202,-165])wall(x,365,1,1.5,8.6,stone);
  box(m,-180,8.2,391,63,1.0,55,ink);
  box(m,-180,9.15,390,27,2.65,37,glass);
  box(m,-180,11.77,390,30,.65,39,stone);
  for(const x of [-208,-152])for(let z=371;z<=411;z+=8){
   wall(x,z,.75,.85,8,stone);
   box(m,x,6.4,z,.96,.18,1.07,brass,3);
  }
  for(const z of [374,387,401]){
   box(m,-180,6.1,z,.19,2.2,.19,brass);
   for(const [w,y] of [[5.5,7.1],[3.9,6.68],[2.4,6.25]]){
    box(m,-180,y,z,w,.15,w*.63,brass,3);
    for(const s of [-1,1])box(m,-180+s*(w/2-.12),y-.3,z,.19,.34,.19,C('#ffedbd'),3);
   }
  }
  // Full-height suites flank the gallery. Their pocket doors clear the walking routes.
  partition(-189,373,400,true,doors[1]);
  partition(-171,373,400,true,doors[2]);
  for(const [x1,x2] of [[-211,-189],[-171,-149]]){
   partition(373,x1,x2,false);partition(400,x1,x2,false);
  }
  partition(402,-211,-149,false,doors[3]);
  q(m,-199,386,14,18,.092,C('#77525a'));
  furniture(-199,.17,386,3.3,1.02,12,wood);
  for(const side of [-1,1])for(let i=0;i<5;i++){
   furniture(-199+side*2.55,.13,382+i*2,.86,.55,.96,ink);
   box(m,-199+side*3,.63,382+i*2,.14,.62,.94,brass);
   box(m,-199+side*1.1,1.19,382+i*2,.5,.08,.54,stone);
  }
  q(m,-160,386,14,19,.093,C('#4d445b'));
  wall(-160,395,13,.55,4.7,ink);
  box(m,-160,1.58,394.69,10.6,2.75,.06,C('#709bb0'),3);
  for(const z of [381,384.5,388])for(const x of [-164,-160,-156]){
   furniture(x,.14,z,2.5,.66,1.35,C('#815466'));
   box(m,x,.7,z-.54,2.49,.73,.23,ink);
  }
  q(m,-181,410,15,8,.105,C('#416d79'),7);
  for(const z of [405.75,414.25])wall(-181,z,15.8,.55,.34,stone);
  for(const x of [-188.85,-173.15])wall(x,410,.55,8.5,.34,stone);
  for(const x of [-200,-196,-166,-162])furniture(x,.13,409,2.1,.56,3.6,wood);
  for(const x of [-202,-196,-165,-155]){
   box(m,x,5.6,385,.13,2.5,.13,brass);
   box(m,x,5.46,385,1.48,.20,1.48,C('#f3d6a3'),3);
  }
  for(const x of [-204,-195,-164,-155]){
   box(m,x,3.1,417.43,3.4,2.6,.16,brass);
   box(m,x,3.24,417.30,3.12,2.32,.19,glass);
  }
  for(const x of [-191.8,-170.1])for(const z of [381,391,399]){
   furniture(x,.1,z,1.26,.65,1.26,stone);
   box(m,x,.75,z,.91,1.04,.91,C('#44796a'));
  }
  tree(m,-212,361,.85);light(m,-212,358);
  return {x:-180,z:356,r:84,h:16,mesh:m.bake()};
 }
 return {home,grounds,gate,suite,garage,pads,bays,build,doors,nearbyDoor,toggleDoor,updateDoors,doorObstacles,drawDoors};
})();
