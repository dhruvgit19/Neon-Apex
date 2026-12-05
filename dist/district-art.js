'use strict';

// Blocks use their own local coordinates so streets and pedestrian loops remain continuous.
function districtArchitecture(area, mesh, bx, bz, kit) {
 const handled = ['Garden Loop', 'Vesper Ridge', 'Solstice Flats', 'Halo Park', 'Southline'];
 if (!handled.includes(area)) return false;
 const {box, q, solid, ringMesh, tree, bench, C} = kit;
 const i = Math.round(bx / 72), j = Math.round(bz / 72);
 const variant = ((i * 17 + j * 13) % 5 + 5) % 5;
 const paint = code => C(code);
 function block(x,y,z,w,h,d,col,mat=0) {box(mesh,bx+x,y,bz+z,w,h,d,paint(col),mat)}
 // Cut overlays out of the ground mesh so paths and lawns never share pixels.
 const surfaces=[];
 function pad(x,z,w,d,col,y=.204){
  const next={l:x-w/2,r:x+w/2,t:z-d/2,b:z+d/2,col,y};
  for(let n=surfaces.length-1;n>=0;n--){
   const old=surfaces[n];
   if(old.y>y)continue;
   const l=Math.max(old.l,next.l),r=Math.min(old.r,next.r);
   const t=Math.max(old.t,next.t),b=Math.min(old.b,next.b);
   if(l>=r||t>=b)continue;
   surfaces.splice(n,1);
   for(const bounds of [[old.l,l,old.t,old.b],[r,old.r,old.t,old.b],[l,r,old.t,t],[l,r,b,old.b]]){
    const [left,right,top,bottom]=bounds;
    if(right>left&&bottom>top)surfaces.push({...old,l:left,r:right,t:top,b:bottom});
   }
  }
  surfaces.push(next);
 }
 function finishPads(){
  for(const s of surfaces)q(mesh,bx+(s.l+s.r)/2,bz+(s.t+s.b)/2,s.r-s.l,s.b-s.t,s.y,paint(s.col));
  return true;
 }
 function footprint(x,z,w,d,h) {solid(bx+x,bz+z,w,d,h)}
 function drum(x,y,z,rx,rz,tx,tz,h,col,n=12) {ringMesh(mesh,bx+x,y,bz+z,rx,rz,tx,tz,h,paint(col),n,Math.PI/n)}
 function face(points,col){mesh.quad(...points.map(([x,y,z])=>[bx+x,y,bz+z]),paint(col))}
 function gable(x,y,z,w,d,rise,col) {
  const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2;
  face([[a,y,l],[a,y,r],[x,y+rise,r],[x,y+rise,l]],col);
  face([[x,y+rise,l],[x,y+rise,r],[b,y,r],[b,y,l]],col);
  for(const side of [l,r])mesh.tri([bx+a,y,bz+side],[bx+b,y,bz+side],[bx+x,y+rise,bz+side],paint(col));
 }
 const green=['#647b61','#627767','#758069'],gardenGrass=green[variant%3],trim='#ceba95';
 const mullion='#576366',glass='#708f94';
 function windowRow(x,y,z,w,count,lights) {
  block(x,y-.08,z,w+.22,1.62,.12,mullion);
  for(let k=0;k<count;k++)block(x-w/2+(k+.5)*w/count,y,z-.08,w/count-.16,1.4,.06,lights&&k%3===0?'#ebc98a':glass);
 }
 function villa(x,z,w,d,floors,swatch,flat) {
  const h=3.45*floors+.28,front=z-d/2,roof=flat?'#4b6165':['#9b6556','#60777b','#a7785e'][variant%3];
  block(x,.23,z,w+.55,.32,d+.65,'#999785');block(x,.55,z,w,h-.55,d,swatch);footprint(x,z,w+.4,d+.5,h+1.7);
  if(flat){block(x,h,z,w+.85,.4,d+.85,roof);block(x+w*.18,h+.4,z+1,w*.38,.85,d*.38,swatch)}
  else gable(x,h,z,w+1.1,d+1.0,2.3,roof);
  for(let f=0;f<floors;f++)windowRow(x+w*.17,1.32+f*3.25,front-.08,w*.47,3,f===0);
  block(x-w*.31,.57,front-.08,1.24,2.48,.12,'#644f46');
  block(x-w*.31,.22,front-.85,2.7,.25,1.68,'#a59783');
  block(x-w*.31,3.11,front-.8,3.55,.14,1.69,trim);
  block(x+w/2+.06,1.35,z,.1,1.3,d*.58,glass);
  if(!flat)block(x+w*.25,h+.7,z+d*.22,.9,2.3,1.2,'#98776b');
  pad(x-w*.31,front-2.4,1.45,4.3,'#b4a78f');
 }
 if(area==='Garden Loop'){
  pad(36,36,52,51,gardenGrass);pad(36,35,50,2,'#b8ab93');
  const stucco=['#c8ac90','#b79c91','#c7b797','#a3b7a0','#c6b5a1'];
  villa(23,24,14,10,1,stucco[variant],variant===2);
  villa(49,23,15,11,variant%2+1,stucco[(variant+2)%5],variant%2===1);
  villa(24,49,15,12,variant%2+1,stucco[(variant+3)%5],variant===4);
  if(variant%2===0)villa(50,48,14,12,1,stucco[(variant+1)%5],true);
  else{pad(49,49,13,8,'#e5d1b1');pad(49,49,11.6,6.6,'#53a8a9',.22);bench(mesh,bx+49,bz+54)}
  for(let k=0;k<3;k++){block(16+k*18,.21,59,8,.78,.68,'#476b52');footprint(16+k*18,59,8,.68,.99)}
  tree(mesh,bx+36,bz+44,.82);return finishPads();
 }
 if(area==='Vesper Ridge'){
  const y=2+variant*.57;
  // Sloping faces are confined to planted islands. Rock ledges double as retaining walls.
  pad(36,37,51,49,'#777c70');
  for(let t=0;t<3;t++){
   const w=44-t*6,d=29-t*3.4,h=(y+1)/3;
   block(36,.22+t*h,42,w,h,d,t%2?'#a59584':'#918574');
   pad(36,42,w,d,'#788263',.23+(t+1)*h);
  }
  footprint(36,42,44,29,y+1.3);
  if(i===-5&&j===4){
   drum(36,y+1.24,43,10,10,10,10,5,'#84969a',18);
   drum(36,y+6.24,43,10.3,10.3,9.1,9.1,3,'#b9c5bf',18);
   drum(36,y+9.24,43,9.1,9.1,5.5,5.5,3.5,'#cfcdc1',18);
   drum(36,y+12.74,43,5.5,5.5,.45,.45,1.5,'#aab9ba',18);
   block(36,y+8.3,43,1.05,.5,18,'#65777d');
   footprint(36,43,19,19,y+14.4);
  }else{
   block(36,y+1.24,42,23,4.0,12,'#c9bda2');
   block(36,y+3,35.93,18.4,1.66,.12,glass);
   block(36,y+5.24,42,25.5,.51,14.2,'#596969');
   block(36,y+1.84,35.3,24,.27,2.8,'#a8a29a');footprint(36,42,23,12,y+5.75);
  }
  villa(26,19,14,8,1,'#af9b84',variant%2===0);
  for(let t=0;t<3;t++)tree(mesh,bx+49+t*3,bz+18+t*2,.62+t*.14);
  return finishPads();
 }
 function panel(x,z,w,d){
  block(x,.25,z,.48,1.65,.65,'#939589');
  face([[x-w/2,1.38,z-d/2],[x+w/2,1.38,z-d/2],[x+w/2,3.0,z+d/2],[x-w/2,3.0,z+d/2]],'#384f70');
  for(let k=0;k<5;k++){const xx=x-w/2+w*k/4;
   face([[xx-.055,1.40,z-d/2],[xx+.055,1.40,z-d/2],[xx+.055,3.02,z+d/2],[xx-.055,3.02,z+d/2]],'#90aec0')}
  block(x,2.2,z,w,.09,.14,'#8fa6a8');footprint(x,z,w,d,3);
 }
 if(area==='Solstice Flats'){
  pad(36,36,53,52,'#b59973');
  if(variant<3||i===-6&&j===-5){
   for(let row=0;row<3;row++)for(let col=0;col<3;col++)panel(20+col*15,20+row*12,11,6.6);
   block(43,.23,56,17,2.9,5,'#b9a994');block(43,3.13,56,17.4,.21,5.4,'#8e8775');footprint(43,56,17,5,3.4);
  }else{
   for(let row=0;row<2;row++)for(let col=0;col<2;col++)panel(22+col*16,20+row*12,12,7.5);
   drum(48,.23,49,11,8,8,6,3.3,'#ac805e',8);drum(48,3.53,49,8,6,4,3,2.6,'#bf9670',8);
   footprint(48,49,17,12,6.1);villa(22,50,15,10,1,'#c6a285',true);
  }
  for(let k=0;k<5;k++)drum(14+k*8,.22,59,1.0+k*.1,.9,.4,.4,.8,'#948c74',7);
  return finishPads();
 }
 function court(x,z) {
  pad(x,z,31,17,'#557a75');pad(x,z,15,.14,'#e3d7b1',.225);
  for(let n of [-1,1]){pad(x+n*14,z,.12,14.5,'#e3d7b1',.225);pad(x,z+n*7.25,28,.12,'#e3d7b1',.225)}
  pad(x,z,.12,14.5,'#e3d7b1',.225);
  for(let n of [-1,1]){block(x+n*14.2,.22,z,.16,3,.16,'#778a86');block(x+n*13.8,2.87,z,.11,1.05,1.8,'#c9c6aa');drum(x+n*13.1,2.94,z,.42,.42,.42,.42,.07,'#d58963',9)}
 }
 if(area==='Halo Park'){
  pad(36,36,52,51,'#68826b');
  if(i===-6&&j===2){
   drum(36,.22,38,23,18,25,20,5.4,'#a0a8a6',24);
   drum(36,5.62,38,25,20,25,20,.6,'#f6adad',24);
   drum(36,6.22,38,25,20,15,12,4.5,'#aab8bc',24);
   drum(36,10.72,38,15,12,11,9,1.6,'#6d838d',24);footprint(36,38,44,34,12.4);
  }else if(variant%2===0){
   court(33,24);court(36,46);bench(mesh,bx+51,bz+35);
  }else{
   for(let k=0;k<4;k++)tree(mesh,bx+17+11*k,bz+46+(k%2)*6,.94);
   for(let k of [-1,1]){footprint(36+k*10,24,.38,.4,4.22);footprint(36+k*10,34,.38,.4,4.22);block(36+k*10,.22,24,.38,4,.4,'#936e50');block(36+k*10,.22,34,.38,4,.4,'#936e50')}
   for(let k=0;k<9;k++)block(25.6+2.6*k,4.22,29,.65,.3,12,'#a38964');
   bench(mesh,bx+32,bz+30);bench(mesh,bx+40,bz+30);
  }
  pad(36,59,48,2.1,'#c5b096');tree(mesh,bx+57,bz+16,.94);return finishPads();
 }
 // Brick maintenance sheds and sawtooth roofs mark the southern rail corridor.
 pad(36,36,51,50,'#82867d');
 const brick=['#a17769','#97746e','#b08672','#9d7760','#977e6d'][variant];
 block(36,.22,40,39,7.6,27,brick);footprint(36,40,39,27,10.7);
 for(let k=0;k<4;k++){
  const z=26.5+k*6.75;
  face([[16.3,7.82,z],[55.7,7.82,z],[55.7,10.3,z+6.75],[16.3,10.3,z+6.75]],'#718085');
  block(36,7.82,z+6.65,39.2,2.43,.16,'#8aa8b0');
 }
 for(let k=0;k<3;k++){const x=23+k*13;block(x,.24,26.37,7,4.3,.15,'#58666a');for(let n=0;n<5;n++)block(x,.6+n*.71,26.27,6.9,.065,.09,'#899591');windowRow(x,5.2,26.37,8,5,true)}
 block(36,4.68,25.5,40,.21,2.3,'#697872');
 if(variant%2===0){
  drum(52,.23,57,2,2,1.1,1.1,17,'#a28372',12);drum(52,15.5,57,1.25,1.25,1.18,1.18,1.3,'#c8b79a',12);footprint(52,57,3.6,3.6,17.23);
 }else{
  for(let n=0;n<3;n++)drum(20+n*6,.23,57,2.3,2.3,2.3,2.3,4.3,'#9ca7a4',12);
  footprint(26,57,16.6,4.6,4.53);
 }
 return finishPads();
}
