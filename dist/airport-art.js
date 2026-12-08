'use strict';
const AirportArt=(()=>{
 const glyphs={
 A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'101111111111101',O:'010101101101010',P:'110101110100100',Q:'010101101111011',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',Z:'111001010100111','0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110','4':'101101111001001','5':'111100110001110','6':'011100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001110','-':'000000111000000'};
 function sign(m,x,y,z,label,size,ink,reverse=false){
  const dx=reverse?size:-size,start=x-dx*(label.length*4-1)/2;
  m.mat=3;
  for(let i=0;i<label.length;i++){let g=glyphs[label[i]];if(!g)continue;
   for(let row=0;row<5;row++)for(let col=0;col<3;col++){
    if(g[row*3+col]!=='1')continue;const sx=start+(i*4+col)*dx,sy=y+(4-row)*size;
    let end=col;while(end<2&&g[row*3+end+1]==='1')end++;
    const right=sx+(end-col+1)*dx*.96;m.quad([sx,sy,z],[right,sy,z],[right,sy+size*.96,z],[sx,sy+size*.96,z],ink);col=end;
   }
  }m.mat=0;
 }
 const stations=[
  {name:'Airport Express',x:-365,z:-282},{name:'Halo Paddock',x:-314,z:219},
  {name:'Yoru Market',x:-10,z:8},{name:'Orbital Central',x:57,z:207},
  {name:'Azure Quay',x:276,z:74}
 ];
 function build({R,C,box,q,solid,ringMesh,tree,light}){
 const chunks=[],concrete=C('#a8b3b1'),shell=C('#b7c5c6'),ink=C('#182a3a'),glass=C('#385b6c'),teal=C('#34cbb8'),gold=C('#ffca6e'),white=C('#eef4dc'),steel=C('#667d84');
 function bake(m,x,z,r,h){chunks.push({x,z,r,h,mesh:m.bake(true)})}
 // Keep individual pavement patches small enough for the software renderer.
 for(let i=0;i<3;i++)for(let j=0;j<2;j++){
  const m=new R.Mesh(),bx=-504+i*72,bz=-432+j*72;
  for(let k=0;k<6;k++)for(let l=0;l<6;l++)
   q(m,bx+k*12+6,bz+l*12+6,12.02,12.02,-.018,((k+l)%4===0)?C('#687a76'):C('#71817b'));
  bake(m,bx+36,bz+36,54,1);
 }
 for(let i=0;i<6;i++){const m=new R.Mesh(),x=-486+i*36;
  for(let j=0;j<4;j++)q(m,x+(j-1.5)*9,-404,9.02,24,.015,C('#3e4b53'),4);
  for(let k of [-1,1]){q(m,x,-404+k*11.65,36,.24,.032,white);for(let j=0;j<3;j++)box(m,x-12+j*12,.08,-404+k*12.4,.34,.18,.34,C('#95deff'),3)}
  q(m,x,-404,12,.38,.038,white);
  if(i===0||i===5){for(let k=-3;k<=3;k++)if(k)q(m,x+(i?7:-7),-404+k*2,8.3,1.1,.046,white)}
  bake(m,x,-404,27,1);
 }
 const apron=new R.Mesh();
 for(let i=0;i<12;i++)for(let j=0;j<3;j++)q(apron,-486+i*16,-379+j*13,16.02,13.05,.006,i%3===j?C('#84928e'):C('#899691'));
 q(apron,-385,-368,.26,26,.045,gold);q(apron,-379,-380,12.25,.26,.047,gold);q(apron,-373,-387,.26,14.3,.047,gold);
 q(apron,-397,-361,26,.22,.043,gold);for(let side of [-1,1])q(apron,-385+side*4,-361,1.4,.56,.048,white);
 const hx=-335,hz=-362;
 for(let j=0;j<40;j++){const a=j*Math.PI/20,b=(j+1)*Math.PI/20,p=(a,r)=>[hx+r*Math.cos(a),.052,hz+r*Math.sin(a)];apron.quad(p(a,8),p(a,7.6),p(b,7.6),p(b,8),gold)}
 for(let s of [-1,1])q(apron,hx+s*1.3,hz,.68,4.8,.054,white);q(apron,hx,hz,2.6,.59,.055,white);
 bake(apron,-399,-369,111,1);
 const m=new R.Mesh();
 function piece(x,y,z,w,h,d,col,mat=0){box(m,x,y,z,w,h,d,col,mat)}
 function wall(x,z,w,d,height,col){piece(x,.08,z,w,height,d,col);solid(x,z,w,d,height)}
 function board(x,y,z,label,size,reverse=false){const w=(label.length*4+3)*size;piece(x,y-.3,z,w,5*size+.60,.15,ink);sign(m,x,y,z+(reverse?-.09:.09),label,size,gold,reverse)}
 // Landside forecourt. Keep the terminal entrance and metro approach open.
 const plaza=new R.Mesh();
 for(let i=0;i<12;i++)for(let j=0;j<5;j++)q(plaza,-497+i*12,-280+j*10,11.98,9.98,.095,C((i+j)%3?'#a5adb5':'#8796a2'),5);
 for(const side of [-1,1]){
  const x=-365+side*24;
  box(plaza,x,.10,-269,11,.29,16,steel);solid(x,-269,11,16,.39);
  for(let k=0;k<3;k++)ringMesh(plaza,x,.38,-274+k*5,1.5,1.5,1.22,1.22,.5,teal,10);
  for(const z of [-280,-260,-242])light(plaza,-365+side*12,z);
  for(let k=0;k<4;k++){const a=-365+side*(7+k*4);
   box(plaza,a,0,-296,.72,8,.86,shell);solid(a,-296,.72,.86,8);
   box(plaza,a,7.1,-295.5,.09,.70,.11,gold,3)}
 }
 box(plaza,-365,7.86,-297,49,.78,8.6,shell);
 box(plaza,-365,7.66,-292.66,48,.15,.1,teal,3);
 box(plaza,-365,8.64,-295,42,2.35,1.1,ink);
 sign(plaza,-365,9.1,-294.42,'KURO BAY INTERNATIONAL',.34,white);
 bake(plaza,-431,-263,83,13);
 // Street frontage and gates each have a broad central clear span.
 for(let s of [-1,1]){
  for(let z of [-302,-343]){
   const x=-365+s*22;wall(x,z,34,.45,4.9,glass);
   for(let j=-2;j<=2;j++)piece(x+j*6.5,.1,z,.16,5,.58,shell);
   piece(x,.7,z,34,.18,.60,teal);piece(x,3.7,z,34,.13,.60,shell);
  }
  wall(-365+s*39,-322.5,.55,41,7.1,glass);
  for(let j=0;j<5;j++)piece(-365+s*39,.1,-304-j*8,.72,7.1,.23,shell);
 }
 for(let i=0;i<8;i++)for(let j=0;j<5;j++)q(m,-399.1+i*9.75,-339+j*8.25,9.76,8.27,.074,(i+j)%2?C('#ccd1c3'):C('#bbc6be'));
 // Twin roof wings and skylight ribs admit daylight into the concourse.
 for(let s of [-1,1]){
  piece(-365+s*24,7.05,-322,35,1.1,45,shell);
  piece(-365+s*24,7.02,-299.55,35,.21,.25,teal,3);
  for(let n=0;n<6;n++)piece(-365+s*21,7.0,-342+n*7.6,37,.24,.28,steel);
 }
 for(let j=0;j<7;j++)piece(-365,7.50,-342+j*6.5,18,.30,.30,shell);
 piece(-365,5.1,-302,81,1.55,.75,ink);sign(m,-365,5.42,-301.58,'KURO BAY AIRPORT',.19,white);
 piece(-365,5.02,-298.5,52,.32,7.4,shell);piece(-365,5.19,-294.78,52,1.18,.18,ink);sign(m,-365,5.37,-294.675,'KURO BAY AIRPORT',.153,white);for(let s of [-1,1])wall(-365+s*22,-296,.42,.42,5.12,steel);
 for(let j=0;j<8;j++)q(m,-369+j*1.13,-291,.54,4,.04,white);
 for(let s of [-1,1]){q(m,-365+s*1.67,-321,.10,34,.090,teal);for(let j=0;j<3;j++)q(m,-365+s*1.95,-313-j*10,.58,.12,.092,teal)}
 // Desks, self-serve check-in, luggage belt, departure board and gate lounges.
 for(let j=0;j<3;j++){const x=-399+j*5.0,z=-315;
  wall(x,z,4.6,1.55,1.14,steel);piece(x,1.18,z,4.72,.14,1.68,concrete);piece(x,1.33,z,.12,.26,.28,ink);piece(x,1.59,z,1.06,.65,.12,glass);piece(x,1.66,z+.07,.82,.40,.018,teal,3);
  board(x,3.23,z-.5,'0'+(j+1),.14);
 }
 board(-393.8,4.35,-316,'CHECK IN',.15);
 for(let j=0;j<3;j++){const x=-399.5+j*2.4;wall(x,-310,.76,.75,1.22,shell);piece(x,1.12,-310.05,.75,.65,.40,ink);piece(x,1.26,-309.83,.52,.40,.035,teal,3)}
 const bx=-339,bz=-314;
 for(let j=0;j<22;j++){let a=j*Math.PI/11,b=(j+1)*Math.PI/11;
  const p=(t,rx,rz,h)=>[bx+Math.cos(t)*rx,h,bz+Math.sin(t)*rz];
  m.quad(p(a,6,2.4,.16),p(b,6,2.4,.16),p(b,6,2.4,.77),p(a,6,2.4,.77),steel);
  m.quad(p(a,6,2.4,.77),p(b,6,2.4,.77),p(b,4.2,1.05,.77),p(a,4.2,1.05,.77),j%2?ink:glass)
 }
 solid(bx,bz,11.5,4.2,.81);piece(bx+1,.78,bz+1.85,.88,.48,.46,gold);piece(bx-3,.78,bz-1.45,.76,.39,.51,teal);
 board(bx,3.33,bz,'BAGGAGE',.14);
 for(let s of [-1,1])for(let j=0;j<2;j++){const x=-365+s*(13+j*11),z=-335;
  for(let k=-1;k<=1;k++){piece(x+k*.98,.48,z,.84,.16,.70,glass);piece(x+k*.98,.62,z-.32,.84,.57,.12,glass);piece(x+k*.98,.12,z,.13,.38,.43,steel)}
  solid(x,z,2.95,.85,1.2)
 }
 board(-365,3.84,-336,'GATES A1 A2',.15);
 piece(-347,3.15,-330,8.9,3.4,.28,ink);sign(m,-347,5.58,-329.83,'DEPARTURES',.13,white);
 for(let j=0;j<3;j++){sign(m,-349,4.88-j*.52,-329.83,['ORBIT','AZURE','HALO'][j],.078,teal);sign(m,-344.7,4.88-j*.52,-329.83,'A'+(j+1),.078,gold)}
 for(let z of [-339,-329,-319,-309])for(let s of [-1,1])piece(-365+s*12.5,6.89,z,8,.09,.23,C('#fff1ce'),3);
 for(let z of [-305,-337])for(let s of [-1,1]){const x=-365+s*33;ringMesh(m,x,.10,z,.78,.78,.63,.63,.72,steel,8);ringMesh(m,x,.70,z,.6,.58,.26,.3,1.26,C('#528c71'),7)}
 bake(m,-365,-321,51,9);
 // Airfield skyline is legible from both street level and above.
 const tower=new R.Mesh(),tx=-433,tz=-329;
 ringMesh(tower,tx,.1,tz,4,4,2.6,2.6,20,concrete,8,.39);solid(tx,tz,7,7,28);
 ringMesh(tower,tx,20.1,tz,2.6,2.6,6,6,2.6,shell,8,.39);
 ringMesh(tower,tx,22.7,tz,6,6,6.6,6.6,3.15,glass,8,.39);
 ringMesh(tower,tx,25.8,tz,6.8,6.8,5.7,5.7,.8,shell,8,.39);box(tower,tx,26.5,tz,.20,4,.20,steel);box(tower,tx,30.45,tz,.32,.30,.32,gold,3);
 for(let j=0;j<8;j++){let a=(j+.5)*Math.PI/4;box(tower,tx+6*Math.cos(a),22.65,tz+6*Math.sin(a),.19,3.4,.19,shell)}
 bake(tower,tx,tz,12,32);
 const hang=new R.Mesh(),xx=-473,zz=-329;
 for(let s of [-1,1]){box(hang,xx+s*16,.03,zz,.60,9.3,28,steel);solid(xx+s*16,zz,.60,28,10)}
 box(hang,xx,.03,zz+14,32,9.3,.66,concrete);solid(xx,zz+14,32,.66,10);
 for(let j=0;j<4;j++){const x=xx-12+j*8,h=9.4+1.45*(j===1||j===2);box(hang,x,h,zz,8.08,.6,28.7,shell);box(hang,x,h-.46,zz-14.37,8.06,.62,.25,steel)}
 box(hang,xx,8.25,zz-14.36,32,.88,.32,ink);sign(hang,xx,8.43,zz-14.55,'HANGAR 02',.105,white,true);
 for(let j=0;j<3;j++){box(hang,xx-10+j*3,.03,zz+9,2.5,1.5,2,steel);solid(xx-10+j*3,zz+9,2.5,2,1.53)}
 bake(hang,xx,zz,27,12);
 const west=new R.Mesh();
 q(west,-612,-360,216,144,-.02,concrete);
 q(west,-610,-395,212,28,.09,ink);
 for(let xx=-707;xx<-506;xx+=12){q(west,xx,-395,6,.45,.13,white);for(const zz of [-408,-382])box(west,xx,.14,zz,.38,.24,.38,gold,3)}
 for(let xx=-680;xx<=-530;xx+=50){
  q(west,xx,-338,36,43,.07,C('#73858c'));q(west,xx,-342,.45,30,.12,gold);
  box(west,xx,0,-298,39,6,12,glass);solid(xx,-298,39,12,6);
  box(west,xx,6,-298,41,.55,14,shell);sign(west,xx,4,-304.1,'GATE '+(1+(xx+680)/50),.22,white,true);
 }
 bake(west,-611,-360,132,8);
 const fence=new R.Mesh();
 function perimeter(xx,zz,w,d){box(fence,xx,0,zz,w,2.6,d,concrete);solid(xx,zz,w,d,2.6);box(fence,xx,2.6,zz,w,.18,d,steel)}
 perimeter(-503,-428,428,1);perimeter(-717,-358,1,140);perimeter(-289,-358,1,140);
 perimeter(-547,-289,340,1);perimeter(-320,-289,62,1);
 bake(fence,-503,-359,233,4);
 for(const st of stations){
  const m=new R.Mesh();for(const side of [-1,1]){const xx=st.x+side*2.9;box(m,xx,0,st.z,.22,3.7,.25,steel);solid(xx,st.z,.22,.25,3.7)}
  box(m,st.x,3.65,st.z,6.7,.3,3.4,teal);box(m,st.x,2.75,st.z+1.65,6.7,.95,.16,ink);
  sign(m,st.x,3,st.z+1.75,'METRO',.11,white);
  bake(m,st.x,st.z,7,5)
 }
 return chunks;
 }
 function aircraft({R,C,box},kind){
  const m=new R.Mesh(),rotor=new R.Mesh(),pearl=C('#d0dada'),navy=C('#25415b'),glass=C('#527b90'),gold=C('#eba75f'),rubber=C('#28313a');
  function hull(rows){let last=null;for(const [z,w,base,height] of rows){const ring=Array.from({length:10},(_,i)=>{const a=i*Math.PI/5;return [w*Math.cos(a),base+height*(1+Math.sin(a))/2,z]});
   if(last)for(let k=0;k<10;k++){const n=(k+1)%10;m.quad(last[k],last[n],ring[n],ring[k],k<5&&z>1?glass:k<5?pearl:navy)}last=ring}}
  if(kind!=='heli'){hull([[-6.8,.1,1.45,.4],[-4,.8,1,1.75],[1.8,1.12,.92,2.15],[3.8,.91,1.05,1.63],[6.6,.05,1.42,.18]]);
   for(const s of [-1,1]){m.quad([s*.65,1.6,2],[s*6.9,1.65,-2],[s*6.85,1.58,-3.15],[s*.7,1.43,-1.5],pearl);m.quad([s*.34,1.72,-4.1],[s*2.84,2,-5.9],[s*2.65,1.93,-6.4],[s*.32,1.6,-5.7],navy);box(m,s*2.2,.89,-.23,.86,.72,2.35,navy);box(m,s*6.78,1.64,-2.61,.18,.13,.65,s<0?C('#ff655f'):C('#76f9ab'),3);for(let n=0;n<6;n++)box(m,s*.97,2.12,-3+n*.67,.075,.32,.36,glass)}
   if(kind==='super'){for(const side of [-1,1]){box(m,side*4,.91,-1.36,.78,.68,2,navy);for(let n=0;n<8;n++)box(m,side*.93,2.52,-3+n*.62,.12,.16,.24,glass)}}
   m.quad([0,1.9,-5.9],[0,4.12,-6.42],[0,4.16,-5.75],[0,2.1,-3.55],gold);
   for(let [x,z] of [[0,3.5],[-.78,-1.8],[.78,-1.8]]){box(m,x,.15,z,.12,.95,.15,navy);box(m,x,.04,z,.32,.48,.59,rubber)}
  }else{hull([[-2.8,.32,1,.8],[-1.3,1.09,.6,1.85],[1.05,1.16,.58,2.18],[2.9,.69,.89,1.3],[3.45,.12,1.23,.4]]);
   m.quad([-.4,1.15,-2],[-.12,1.85,-7.1],[.12,2.3,-7.1],[.45,2,-2],navy);m.quad([0,1.85,-7],[0,3.4,-7.5],[0,3.4,-6.95],[0,2,-6.1],gold);
   box(m,0,2.68,0,.24,.75,.24,rubber);for(const s of [-1,1]){box(m,s*1.28,.12,.1,.16,.16,4.25,navy);for(const z of [-1,1])box(m,s*1.05,.22,z,.51,.48,.13,navy);box(rotor,0,3.46,s*2.7,.28,.055,5.3,rubber);box(rotor,s*2.7,3.46,0,5.3,.055,.28,rubber);box(rotor,0,3.48,s*5,.29,.042,.55,gold)}
  }
  return {body:m.bake(),rotor:kind==='heli'?rotor.bake():null}
 }
 return {build,aircraft,stations}
})();
