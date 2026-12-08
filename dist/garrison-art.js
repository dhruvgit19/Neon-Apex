'use strict';
// Fort Meridian sits on reclaimed waterfront. Runway ends remain clear of perimeter structures.
const GarrisonArt=(()=>{
 const radarPose={x:223,y:27.7,z:313};
 const letters={A:[2,5,7,5,5],B:[6,5,6,5,6],C:[3,4,4,4,3],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],G:[3,4,5,5,3],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,2],K:[5,5,6,5,5],L:[4,4,4,4,7],M:[5,7,7,5,5],N:[5,7,7,7,5],O:[2,5,5,5,2],P:[6,5,6,4,4],R:[6,5,6,5,5],S:[3,4,2,1,6],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],Y:[5,5,2,2,2],0:[7,5,5,5,7],1:[2,6,2,2,7],2:[6,1,2,4,7],3:[6,1,2,1,6]};
 function label(m,x,y,z,word,k,col){
  const left=x-(word.length*4-1)*k/2;m.mat=3;
  for(let i=0;i<word.length;i++){const rows=letters[word[i]];if(!rows)continue;
   rows.forEach((v,r)=>{for(let j=0;j<3;j++){if(!(v&(4>>j)))continue;const a=left+(i*4+j)*k,b=y+(4-r)*k;
    m.quad([a,b,z],[a+k*.94,b,z],[a+k*.94,b+k*.94,z],[a,b+k*.94,z],col)}})}
  m.mat=0;
 }
 function build({R,C,box,q,solid,ringMesh,light}){
  const out=[],grass=C('#677869'),asphalt=C('#424e54'),apron=C('#8a9290'),cream=C('#e1ddc6'),lime=C('#daea89'),orange=C('#e5a05a'),steel=C('#485b60'),zinc=C('#9ca9a7'),ink=C('#28383e'),glass=C('#486e79'),lamp=C('#ffd8a0');
  const mesh=()=>new R.Mesh(),bake=(m,x,z,r,h)=>out.push({x,z,r,h,mesh:m.bake(true)});
  const wall=(m,x,z,w,d,h,col)=>{box(m,x,.04,z,w,h,d,col);solid(x,z,w,d,h)};
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
   const m=mesh(),x=72+72*i,z=288+72*j;
   for(let a=0;a<6;a++)for(let b=0;b<6;b++)q(m,x+a*12+6,z+b*12+6,12.02,12.02,-.025,b+j*6>=10?grass:((a+b)%3===0?C('#88908d'):apron));
   bake(m,x+36,z+36,54,2)
  }
  for(let i=0;i<6;i++){const x=90+36*i,m=mesh();
   q(m,x,404,36.01,24,.025,asphalt);q(m,x,404,11,.44,.055,cream);
   for(let side of [-1,1]){q(m,x,404+side*11.7,36,.22,.056,cream);
    for(let k of [-13,0,13])box(m,x+k,.08,404+side*12.3,.44,.13,.44,C('#bce7eb'),3)}
   if(i===0||i===5)for(let k of [-8,-6,-4,4,6,8])q(m,x+(i?8:-8),404+k,8,1,.06,cream);
   bake(m,x,404,28,2)
  }
  const route=mesh();
  q(route,145,327,14,76,.028,asphalt);q(route,176,363,195,13,.031,asphalt);q(route,111,378,12,40,.035,asphalt);
  for(let z=294;z<357;z+=9)q(route,145,z,.21,4.1,.046,cream);
  for(let x=84;x<270;x+=10)q(route,x,363,4.8,.2,.048,orange);
  q(route,111,378,.22,29,.049,orange);
  for(const side of [-1,1]){q(route,144+side*3.5,315,.19,10,.062,orange);q(route,144,315+side*4.9,7,.17,.063,orange)}
  const px=181,pz=337;q(route,px,pz,25,25,.06,steel);
  for(let i=0;i<36;i++){const p=(n,r)=>[px+Math.cos(n*Math.PI/18)*r,.085,pz+Math.sin(n*Math.PI/18)*r];route.quad(p(i,10),p(i,9.55),p(i+1,9.55),p(i+1,10),lime)}
  for(let s of [-1,1]){q(route,px+s*1.6,pz,.85,6,.091,cream);for(let t of [-1,1])box(route,px+s*11,.12,pz+t*11,.4,.19,.4,lime,3)}q(route,px,pz,3.4,.82,.092,cream);
  bake(route,178,344,109,2);
  const gate=mesh();
  function fence(x,z,w,d){
   wall(gate,x,z,w,d,1.15,steel);box(gate,x,1.15,z,w,1.85,d*.94,C('#78847c'));
   box(gate,x,2.94,z,w+.05,.18,d+.08,zinc);
   const horizontal=w>d,length=Math.max(w,d),steps=Math.ceil(length/9);
   for(let j=0;j<=steps;j++){const k=(j/steps-.5)*length;box(gate,x+(horizontal?k:0),0,z+(horizontal?0:k),.35,3.25,.35,ink)}
  }
  fence(105,290,62,.55);fence(220,290,130,.55);fence(74,340,.6,100);fence(286,340,.6,100);fence(180,430,212,.6);
  wall(gate,130,297,8,7,3.3,steel);box(gate,130,1.28,297,8.1,1.53,7.1,glass);box(gate,130,3.3,297,9,.38,7.9,zinc);
  for(let x of [136.5,153.5]){wall(gate,x,294,1.15,1.3,7.4,steel);box(gate,x,1.3,293.29,.76,3,.10,orange,3)}
  box(gate,145,6.7,294,19.8,1.7,1.4,ink);label(gate,145,7.12,293.27,'FORT MERIDIAN',.175,cream);
  for(let z of [301,305])for(let x of [137.8,152.2]){box(gate,x,.04,z,.5,1.13,.5,steel);box(gate,x,.78,z,.51,.22,.51,orange,3)}
  for(const side of [-1,1]){
   const x=145+side*11;
   wall(gate,x,286,2.7,2.8,10.6,steel);
   box(gate,x,9.7,286,3.2,.40,3.2,zinc);
   box(gate,x,10.1,286,1.2,1.1,1.2,lamp,3);
   box(gate,x,3.8,284.53,1.7,4.7,.08,ink);
   box(gate,x,5.2,284.45,1.23,.37,.07,orange,3);
   for(const z of [310,322,334,346]){light(gate,145+side*6.7,z);q(gate,145+side*4.8,z,1.9,.18,.051,cream)}
  }
  box(gate,145,10.1,286,23.4,.52,1.25,zinc);
  box(gate,145,9.96,285.32,22.8,.14,.08,orange,3);
  bake(gate,180,357,133,9);
  function hangar(x,z,w,d,code){
   const m=mesh(),y=6.2,rise=w*.235;
   // Ribbed barrel vault; the front is an open maintenance bay.
   for(const s of [-1,1])wall(m,x+s*w/2,z,.55,d,y,C('#647672'));
   wall(m,x,z+d/2,w,.5,y,steel);
   const section=(a,b)=>[x+(w*.5+.5)*Math.cos(a),y+rise*Math.sin(a),b];
   for(let i=0;i<12;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12,p=z-d/2-.5,e=z+d/2+.5;
    m.quad(section(a,p),section(b,p),section(b,e),section(a,e),i%3===1?C('#8e9f9a'):zinc);
    for(let t of [p,e])m.tri([x,y,t],section(a,t),section(b,t),steel)}
   for(let i=0;i<6;i++){const zz=z-d*.47+i*d*.187;for(let n=0;n<10;n++){const a=n*Math.PI/10,b=(n+1)*Math.PI/10;
    const p=(v,t)=>{const pt=section(v,t);pt[1]+=.08;return pt};m.quad(p(a,zz),p(b,zz),p(b,zz+.18),p(a,zz+.18),ink)}}
   for(const s of [-1,1]){wall(m,x+s*w*.43,z-d/2,w*.14,.55,y,steel);box(m,x+s*w*.37,.04,z-d/2-.34,.2,y,.1,orange)}
   box(m,x,y-.35,z-d/2-.36,w,.36,.25,ink);box(m,x,y-.38,z-d/2-.53,w*.52,.12,.12,lamp,3);
   label(m,x,y+.7,z-d/2-.54,code,.32,cream);
   for(let i=0;i<3;i++){const gx=x-w*.24+i*2.75;wall(m,gx,z+d*.32,2.36,2,1.3,steel);box(m,gx,1.2,z+d*.32,2.47,.14,2.1,orange)}
   for(let n of [-1,1])q(m,x+n*w*.29,z-d*.55,.21,4,.06,orange);
   bake(m,x,z,w*.8,18)
  }
  hangar(108,335,35,30,'DEPOT 01');hangar(230,343,40,28,'FLIGHT 02');
  const command=mesh();
  for(let i=0;i<2;i++){const x=170+i*24,z=305;wall(command,x,z,20,9,4.2,C('#697a70'));box(command,x,4.25,z,21,.38,10,steel);
   for(let j=0;j<5;j++)box(command,x-7.6+j*3.7,1.56,z-4.56,2.05,1.42,.13,glass);
   box(command,x,4.68,z,5.5,1.2,3,zinc)}
  wall(command,223,313,8,8,17.8,zinc);for(let i=0;i<5;i++)box(command,223,3+i*2.7,308.95,4,.84,.13,glass);
  ringMesh(command,223,17.8,313,5.6,5.6,7.25,7.25,2.3,steel,8,Math.PI/8);
  ringMesh(command,223,20.1,313,7.25,7.25,7.6,7.6,4.2,glass,8,Math.PI/8);
  ringMesh(command,223,24.3,313,7.8,7.8,6.8,6.8,1.1,zinc,8,Math.PI/8);
  ringMesh(command,223,25.4,313,1.8,1.8,1,1,2.3,steel,10);solid(223,313,10,10,28);
  for(const [x,z] of [[85,307],[204,318],[263,328],[94,369],[253,370]])light(command,x,z);
  bake(command,201,325,117,30);
  return out
 }
 function radar({R,C,box}){
  const m=new R.Mesh(),rim=C('#b3c3b9'),green=C('#77928c'),black=C('#374e52');
  box(m,0,0,0,.67,2.6,.67,black);box(m,0,1.75,0,9.2,.43,.53,black);
  for(let i=-5;i<5;i++){const a=i*.96,b=(i+1)*.96,z=x=>x*x*.052;
   m.quad([a,1.1,z(a)],[b,1.1,z(b)],[b,3.73,z(b)],[a,3.73,z(a)],i%2?green:rim);
   box(m,a,1.08,z(a)-.08,.09,2.74,.14,black)}
  box(m,0,2.27,1.55,.13,.13,3.1,black);box(m,0,2.17,3.07,.33,.33,.24,C('#eabb78'),3);
  return m.bake()
 }
 return {build,radar,radarPose}
})();
