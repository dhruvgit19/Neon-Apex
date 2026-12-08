'use strict';
const Estate=(()=>{
 const home={id:'estate',name:'Vesper Crest Palace',area:'Vesper Ridge',keywords:'mansion estate home residence',x:-180,z:298,mark:'H',color:'#ffd18f'};
 const grounds={x:-216,z:424,width:72,depth:136};
 const suite={name:'Owner’s suite',x:-198,z:335},garage={name:'Private garage',x:-153,z:325};
 const pads=[{x:-202,z:310},{x:-157,z:303}];
 const bays=Array.from({length:12},(_,i)=>({x:-155+(i%2)*7,z:322+Math.floor(i/2)*8,yaw:0}));
 function build({R,C,q,box,solid,light,tree}){
  const m=new R.Mesh(),stone=C('#ded3bd'),ink=C('#26343e'),wood=C('#9c674a'),brass=C('#e8b566'),glass=C('#42697b');
  const wall=(x,z,w,d,h=4.6,col=stone)=>{box(m,x,.05,z,w,h,d,col);solid(x,z,w,d,h)};
  const furniture=(x,y,z,w,h,d,col)=>{box(m,x,y,z,w,h,d,col);solid(x,z,w,d,y+h)};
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
  wall(-191,334,.6,4);wall(-191,344,.6,6);
  wall(-201,330,12,.55);wall(-176,338,9,.6);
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
  // Banquet hall, cinema and spa open directly onto the central gallery.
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
  tree(m,-212,361,.85);light(m,-212,358);
  return {x:-180,z:356,r:84,h:15,mesh:m.bake()};
 }
 return {home,grounds,suite,garage,pads,bays,build};
})();
