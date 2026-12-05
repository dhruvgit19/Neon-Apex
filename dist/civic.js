'use strict';
// The western borough shares the city's 72 m boulevard grid. Landmark entrances face south.
const Civic=(()=>{
 function block(i,j,{R,C,q,box,solid,ringMesh,tree,palm,bench,light}){
  const m=new R.Mesh(),bx=i*72,bz=j*72;
  const paint=(x,z,w,d,col,y=.21,mat=0)=>q(m,bx+x,bz+z,w,d,y,C(col),mat);
  const piece=(x,y,z,w,h,d,col,mat=0)=>box(m,bx+x,y,bz+z,w,h,d,C(col),mat);
  const collision=(x,z,w,d,h)=>solid(bx+x,bz+z,w,d,h);
  const mass=(x,z,w,d,h,col,mat=0)=>{piece(x,.20,z,w,h,d,col,mat);collision(x,z,w,d,h+.2)};
  const drum=(x,y,z,rx,rz,tx,tz,h,col,n=12)=>ringMesh(m,bx+x,y,bz+z,rx,rz,tx,tz,h,C(col),n,.08);
  const wood='#936f56',stone='#b7bbae',glass='#497789',blue='#427782',ivory='#e0dec9',lightgold='#f9d992',slate='#374b58';
  function plant(x,z,pal=false,s=1){(pal?palm:tree)(m,bx+x,bz+z,s)}
  function seat(x,z){bench(m,bx+x,bz+z)}
  function ribbon(x,z,y,w){
   piece(x,y,z,w,1.45,.16,glass);
   for(let k=-1;k<=1;k++)piece(x+k*w*.31,y,z-.1,.13,1.46,.14,stone);
  }
  function courtyard(){paint(36,36,51,51,'#698470');paint(36,32,5,49,'#bfb49b')}
  function museumDome(x,z,r,h){
   // Curved greenhouses have individually shaded glass panes and raised structural seams.
   drum(x,.20,z,r,r, r,r,1.35,stone,16);collision(x,z,r*1.7,r*1.7,h+1.6);
   const rings=6,n=16,point=(a,b,raise=0)=>[bx+x+(r+raise)*Math.cos(b)*Math.cos(a),1.55+(h+raise)*Math.sin(b),bz+z+(r+raise)*Math.cos(b)*Math.sin(a)];
   for(let a=0;a<n;a++)for(let b=0;b<rings;b++){
    const u=2*Math.PI*a/n,v=2*Math.PI*(a+1)/n,k=Math.PI*b/(rings*2),l=Math.PI*(b+1)/(rings*2);
    const p=point(u,k),t=point(v,k),s=point(u,l),e=point(v,l);
    m.tri(p,t,e,C(['#519197','#649c9c','#7caaa8'][(a+b)%3]));m.tri(p,e,s,C(['#608f96','#7aa5a2','#539198'][(a+b)%3]));
    m.quad(point(u,k,.035),point(u+.018,k,.035),point(u+.018,l,.035),point(u,l,.035),C('#cecfb7'));
    if(b>0)m.quad(point(u,k,.042),point(v,k,.042),point(v,k+.014,.042),point(u,k+.014,.042),C('#c5cab2'));
   }
  }
  function hospital(){
   // Walkable arrival lobby under the overhanging ward block.
   mass(36,47,48,21,14.6,'#a7b8b6');mass(17,32,8,14,7.9,'#93a7a6');mass(55,32,8,14,7.9,'#93a7a6');
   piece(36,8.10,35,46,13,17,'#6c8c99',1);
   for(let y of [8.2,12.45,16.7,20.95])piece(36,y,35,46.8,.42,17.9,ivory);
   for(let x of [19,51])piece(x,.20,26,1.35,8,1.35,stone);
   for(let x of [19,51])collision(x,26,1.35,1.35,8.2);
   piece(32,4.65,21,24,.65,12,'#9aa8a2');piece(32,4.69,14.94,24,.26,.09,'#85dfcc',3);
   for(let x of [21,43]){piece(x,.20,16,.6,4.45,.6,ivory);collision(x,16,.6,.6,4.65)}
   paint(32,20,8,23,'#b5c8b8');for(let x of [27.3,36.7])paint(x,15,.18,14,'#f2e2a6',.224);
   piece(36,.22,36.4,12,3.3,.22,glass);piece(36,.26,36.22,.14,3.3,.15,ivory);
   piece(45,.2,31.6,5.3,1.35,1.1,wood);collision(45,31.6,5.3,1.1,1.55);seat(23.5,32);
   for(let x of [20,32,44])ribbon(x,36.36,5.3,9);
   for(let z of [29,47,55]){piece(11.2,.23,z,2.5,.45,6,stone);plant(11.2,z,false,.58)}
   const plus=(x,y,z,s)=>{piece(x,y+s*.30,z,s,s*.40,.13,'#80efd4',3);piece(x,y,z,.40*s,s,.15,'#80efd4',3)};
   piece(36,14.6,26.38,7.5,6.4,.24,slate);plus(36,15.75,26.16,4.3);
   piece(15,.21,12,3.2,4.1,.55,slate);plus(15,1.3,11.64,1.7);collision(15,12,3.2,.55,4.3);
   drum(36,21.2,35,7,7,7,7,.17,'#637e7b',24);
   for(let x of [34.5,37.5])paint(x,35,.65,4,'#edd49c',21.39);
   paint(36,35,3.5,.6,'#edd49c',21.40);
  }
  function school(){
   courtyard();const brick='#ae7966';
   for(let x of [18,54]){mass(x,43,11,29,8.7,brick);for(let y of [2,5.8]){ribbon(x,28.45,y,8.2);for(let k of [-1,1])piece(x+k*5.55,y,43,.15,1.4,23,glass)}piece(x,8.9,43,12,.42,29.8,ivory)}
   mass(36,54,24,9,11.5,brick);ribbon(36,49.45,5.2,17);
   for(let x=25;x<49;x+=4)piece(x,.21,46.8,.53,3.65,.53,ivory);
   piece(36,3.84,48.2,26,.52,4.3,ivory);
   mass(50,24,6.7,6.7,18,brick);piece(50,17.6,24,7.4,.65,7.4,stone);
   drum(50,18.25,24,5,5,.5,.5,4.4,'#54837d',4);
   piece(50,13.5,20.59,3.25,3.25,.14,ivory);piece(50,15.15,20.47,.15,1.04,.08,slate);piece(50.42,15.18,20.45,.95,.15,.08,slate);
   paint(36,33,16,18,'#b99e82');for(let x of [29,43]){plant(x,22,false,.75);seat(x,33);plant(x,41,false,.69)}
   for(let x of [15,57]){piece(x,.20,16,.2,6,.2,stone);piece(x+1.1,4.95,16,2,1.21,.11,'#e8aa5f')}
  }
  function gardens(){
   courtyard();paint(35,17,37,5,'#c4b092');paint(36,38,5.8,45,'#d6bc95');
   museumDome(22,39,9.6,12);museumDome(49,47,11.6,16.8);
   for(let x of [15,54]){plant(x,18,true,1.14);plant(x+1,61,true,.94);seat(x+3,20)}
   paint(45,25,12,5,'#82a6a0');paint(45,25,11,4,'#478b98',.225);
   for(let z of [25,33,57]){piece(37,.2,z,.2,3,.2,'#638384');piece(37,3.2,z,.51,.20,.51,lightgold,3)}
  }
  function belvedere(){
   courtyard();for(let n=0;n<3;n++){const w=39-n*8,d=21-n*4;piece(37,.2+n*1.9,44,w,1.9,d,['#9e8d78','#b19d83','#bdb094'][n])}
   collision(37,44,39,21,6);
   for(let z of [25,53]){plant(16,z,false,.95);plant(57,z,true,1.12)}
   drum(37,5.88,44,7.5,7.5,6,6,1.8,'#b4a99a',12);
   drum(37,7.68,44,3.1,3.1,2.0,2,19,ivory,12);
   drum(37,26.68,44,2,2,5.2,5.2,2.2,stone,12);
   drum(37,28.88,44,5,5,5,5,3.4,glass,12);
   drum(37,32.28,44,5.6,5.6,.85,.85,3.4,'#b3735d',12);
   piece(37,35.68,44,.23,3,.23,'#72797a');collision(37,44,6,6,38.7);
   for(let x of [22,50]){seat(x,20);piece(x,.24,26,4,1.05,.85,stone)}
   paint(36,20,43,3,'#baa98c');
  }
  function streets(){
   for(let a=0;a<4;a++)for(let b=0;b<4;b++)paint(9+a*18,9+b*18,18.02,18.02,'#263943',0,4);
   piece(36,.012,36,57.8,.16,57.8,'#9aa9a8');paint(36,36,57.68,57.68,'#78827e',.181,5);
   for(let n=0;n<5;n++){paint(0,13+n*10.8,.12,4.9,'#bbab83',.027);paint(13+n*10.8,0,4.9,.12,'#bbab83',.027)}
   for(let k=-3;k<=3;k++){paint(k*1.56,8.55,.66,2.7,'#b0bab3',.034);paint(8.55,k*1.56,2.7,.66,'#b0bab3',.036)}
   light(m,bx+8.15,bz+16,-1);light(m,bx+63.7,bz+52,1);
  }
  function common(){
   const v=((i*7+j*5)%6+6)%6;
   if(i===-10){
    courtyard();paint(34,28,48,5,'#c3b295');paint(23,40,5,45,'#c3b295');
    if(v%2===0){paint(45,43,19,18,'#a9aca0');paint(45,43,17,16,'#488295',.225);for(let n=0;n<4;n++)piece(45,.27,37+n*4,13,.09,.14,'#a6dad3')}
    else{for(let x of [36,52])for(let z of [35,51])piece(x,.22,z,.44,3.7,.45,wood);for(let n=0;n<8;n++)piece(35.5+n*2.5,3.92,43,1.1,.33,18.7,'#b89c75')}
    for(let x of [14,33,55]){plant(x,18,true,.9+.09*(v%3));plant(x,58,false,.75);seat(x,22)}
   }else{
    const frontage=['#b98876','#a3af9e','#c4ad8a','#9eaaad','#af9aae','#b4ac8e'];
    for(let k=0;k<3;k++){const x=19+k*17,floors=2+(v+k)%3,h=floors*3.1,z=42+(k%2)*2;
     mass(x,z,14,19,h,frontage[(v+k)%6]);piece(x,h+.2,z,14.7,.43,19.7,ivory);
     for(let f=1;f<floors;f++)ribbon(x,z-9.55,1.81+f*3.03,10.8);
     piece(x,.28,z-9.57,10,2.4,.13,glass);piece(x,2.78,z-10.35,13,.27,1.8,k%2?blue:'#c28e65');
     piece(x+2,h+.64,z+1,6,1.47,6.6,stone);
    }
    paint(36,21,46,8,'#b0a48f');for(let x of [16,36,57]){plant(x,14,v%3===0,.74);seat(x,26)}
   }
  }
  streets();
  if(i===-8&&j===0)hospital();
  else if(i===-9&&j===1)school();
  else if(i===-10&&j===-2)gardens();
  else if(i===-9&&j===4)belvedere();
  else common();
  return {x:bx+36,z:bz+36,r:55,h:40,mesh:m.bake(true)};
 }
 return {block};
})();
