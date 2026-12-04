'use strict';
// Local models face +Z. Section rings keep hard chines and long paint seams continuous.
const ServiceFleet=(()=>{
 function workshop({R,C,box}){
  const color={slate:C('#657983'),light:C('#99adb0'),belly:C('#384955'),metal:C('#727e80'),rubber:C('#212d35'),glass:C('#397082'),glint:C('#79bdd0'),orange:C('#eb925a'),cream:C('#e5ddba'),olive:C('#737962'),sage:C('#92967b'),pine:C('#47594d'),red:C('#fd6864'),green:C('#8ae3a2')};
  function shell(m,sections,swatches){
   const rings=sections.map(([x,z,w,b,h])=>[[x-w*.70,b,z],[x-w,b+h*.32,z],[x-w*.78,b+h*.78,z],[x-w*.36,b+h,z],[x+w*.36,b+h,z],[x+w*.78,b+h*.78,z],[x+w,b+h*.32,z],[x+w*.70,b,z]]);
   for(let j=1;j<rings.length;j++)for(let i=0;i<8;i++){const n=(i+1)%8;m.quad(rings[j-1][i],rings[j-1][n],rings[j][n],rings[j][i],swatches[i])}
   for(const ring of [rings[0],rings[rings.length-1]])for(let i=1;i<7;i++)m.tri(ring[0],ring[i],ring[i+1],swatches[0]);
  }
  function tire(m,x,y,z,r,w){for(let i=0;i<12;i++){
   const a=i*Math.PI/6,b=a+Math.PI/6;
   const p=(s,t,rad)=>[x+s*w/2,y+Math.cos(t)*rad,z+Math.sin(t)*rad];
   m.quad(p(-1,a,r),p(1,a,r),p(1,b,r),p(-1,b,r),color.rubber);
   for(const s of [-1,1]){
    m.quad(p(s,a,r),p(s,b,r),p(s,b,r*.69),p(s,a,r*.69),color.rubber);
    m.tri([x+s*w/2,y,z],p(s,a,r*.69),p(s,b,r*.69),i%3?color.metal:color.belly)
   }
  }}
  function landingGear(m,x,z,size){box(m,x,.18,z,.12,.7,.14,color.metal);tire(m,x,.33*size,z,.32*size,.23*size)}
  return {R,box,color,shell,tire,landingGear}
 }
 function fighter(kit){
  const {R,box,color:c,shell,landingGear}=workshop(kit),m=new R.Mesh();
  const aluminum=[c.belly,c.slate,c.light,c.slate,c.light,c.slate,c.belly,c.rubber];
  shell(m,[[0,-6.4,.58,1.22,.91],[0,-4.5,1.05,.99,1.35],[0,-1.5,1.37,.91,1.52],[0,2,1.13,.98,1.43],[0,5.6,.58,1.22,.82],[0,8.35,.025,1.39,.06]],aluminum);
  shell(m,[[0,.85,.51,2,.12],[0,1.8,.73,2.06,.70],[0,3.3,.55,2.06,.56],[0,4.65,.25,1.99,.07]],[c.belly,c.glass,c.glass,c.glint,c.glass,c.glass,c.belly,c.belly]);
  for(const s of [-1,1]){
   const pt=(x,y,z)=>[s*x,y,z];
   m.quad(pt(.75,1.66,4.05),pt(6.95,1.52,-3.46),pt(6.3,1.52,-4.42),pt(.83,1.5,-4.91),c.slate);
   m.quad(pt(1.1,1.67,2.7),pt(5.9,1.55,-3.45),pt(5.49,1.56,-3.4),pt(.98,1.67,2.0),c.light);
   m.quad(pt(.83,1.49,-4.91),pt(6.3,1.51,-4.42),pt(6.3,1.38,-4.42),pt(.83,1.39,-4.91),c.belly);
   m.quad(pt(1,1.8,-3.84),pt(3.17,3.85,-5.77),pt(3.12,3.8,-6.6),pt(1.2,1.7,-6.03),c.belly);
   m.quad(pt(2.82,3.54,-5.48),pt(3.14,3.81,-5.78),pt(3.11,3.77,-6.46),pt(2.8,3.51,-6.37),c.orange);
   shell(m,[[s*1.1,-6.26,.49,1.02,.85],[s*1.07,-3,.62,.97,1.13],[s*1.12,.58,.52,1.12,.86],[s*.98,1.4,.24,1.28,.35]],aluminum);
   box(m,s*1.09,1.15,-6.29,.65,.54,.07,c.rubber);box(m,s*1.09,1.35,-6.34,.41,.1,.04,c.orange,3);
   for(let i=0;i<4;i++)box(m,s*1.04,2.02,-4.7+i*.23,.58,.045,.085,c.belly);
   m.tri(pt(4.52,1.59,-2.8),pt(4.16,1.6,-3.27),pt(4.91,1.58,-3.27),c.cream);
   box(m,s*6.36,1.53,-3.82,.42,.07,.15,s<0?c.red:c.green,3);landingGear(m,s*.93,-1.62,1.04)
  }
  landingGear(m,0,4.04,.88);return {body:m.bake()}
 }
 function heavyHeli(kit){
  const {R,box,color:c,shell,landingGear}=workshop(kit),m=new R.Mesh(),paint=[c.pine,c.olive,c.sage,c.olive,c.sage,c.olive,c.pine,c.belly];
  shell(m,[[0,-5.8,.60,1.75,1.62],[0,-4.08,1.44,.93,2.32],[0,-2.9,1.67,.72,2.8],[0,2.95,1.6,.75,2.86],[0,4.29,1.35,1.02,2.3],[0,5.51,.59,1.25,1.32]],paint);
  for(const s of [-1,1]){
   const pt=(x,y,z)=>[s*x,y,z];
   m.quad(pt(.08,3.42,3.06),pt(1.08,3.25,3.19),pt(.80,2.10,5.25),pt(.07,2.13,5.38),c.glass);
   m.quad(pt(1.12,3.26,3.23),pt(1.46,2.91,3.06),pt(1.20,2.1,4.77),pt(.89,2.13,5.17),c.glint);
   for(let j=0;j<5;j++){const z=-2.7+j*1.08;m.quad(pt(1.69,1.94,z),pt(1.69,1.94,z+.72),pt(1.49,2.63,z+.72),pt(1.49,2.63,z),c.glass)}
   box(m,s*1.69,1.42,.26,.09,.20,6.02,c.cream);
   box(m,s*1.42,2.89,-2.98,.68,.68,2.18,c.belly);box(m,s*1.42,3.05,-4.09,.47,.36,.12,c.rubber);
   for(const z of [-3.46,3.26])landingGear(m,s*1.43,z,1.24);
   box(m,s*1.58,2.81,-1.93,.16,.085,.32,s<0?c.red:c.green,3)
  }
  const rotors=[];
  for(const [z,y] of [[3.08,4.35],[-3.85,5.17]]){
   shell(m,[[0,z-1.25,.44,3,.55],[0,z-.44,.65,3,y-3.4],[0,z+.65,.47,3,y-3.45],[0,z+1.37,.12,3,.32]],paint);
   box(m,0,y-.51,z,.22,.52,.22,c.metal);
   const rotor=new R.Mesh();
   for(let i=0;i<3;i++){const a=i*Math.PI*2/3,cs=Math.cos(a),sn=Math.sin(a),v=(w,r,h)=>[w*cs+r*sn,h,r*cs-w*sn];
    rotor.quad(v(-.13,.13,0),v(.19,.3,0),v(.27,4.66,.04),v(-.13,4.92,.04),c.rubber);
    rotor.quad(v(-.13,4.92,.04),v(.27,4.66,.04),v(.27,5.10,.04),v(-.13,5.34,.04),c.orange)
   }
   rotors.push({mesh:rotor.bake(),x:0,y,z})
  }
  return {body:m.bake(),rotors}
 }
 function tank(kit){
  const {R,box,color:c,shell,tire}=workshop(kit),m=new R.Mesh(),paint=[c.pine,c.olive,c.sage,c.olive,c.sage,c.olive,c.pine,c.belly];
  shell(m,[[0,-3.24,1.29,.44,.85],[0,-2.76,1.51,.4,1.19],[0,1.89,1.48,.42,1.11],[0,3.27,1.21,.72,.57]],paint);
  for(const s of [-1,1]){
   box(m,s*1.30,.20,0,.63,.72,5.69,c.rubber);for(let i=0;i<7;i++)tire(m,s*1.35,.52,-2.61+i*.87,.47,.52);
   for(let i=0;i<22;i++){const z=-2.87+i*.275;box(m,s*1.34,.058,z,.59,.095,.104,c.belly);box(m,s*1.33,1.01,z,.63,.098,.15,c.metal)}
   for(let j=0;j<5;j++)box(m,s*1.56,.94,-2.49+j*1.23,.12,.41,1.12,j%2?c.sage:c.olive);
   box(m,s*1.08,1.22,2.89,.37,.18,.14,c.cream,3);box(m,s*1.0,1.10,-3.16,.28,.13,.09,c.red,3);
   for(let j=0;j<4;j++)box(m,s*.74,1.59,-2.58+j*.18,.72,.06,.1,c.belly)
  }
  shell(m,[[0,-1.73,.78,1.52,.62],[0,-.91,1.20,1.52,.96],[0,.62,1.03,1.53,.91],[0,1.44,.54,1.56,.52]],paint);
  box(m,0,1.82,1.62,.45,.39,.88,c.belly);box(m,0,1.94,2.96,.23,.22,2.9,c.olive);box(m,0,1.93,4.31,.28,.24,.34,c.belly);
  box(m,-.38,2.44,-.26,.65,.15,.73,c.sage);box(m,.41,2.46,-.54,.38,.27,.39,c.pine);box(m,.41,2.59,-.32,.29,.08,.04,c.glint);
  box(m,-.82,2.17,-1.24,.035,1.0,.035,c.belly);return m.bake()
 }
 return {tank,aircraft:(kit,kind)=>kind==='fighter'?fighter(kit):heavyHeli(kit)}
})();
