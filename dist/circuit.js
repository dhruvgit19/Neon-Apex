'use strict';
const Circuit=(()=>{
 const x=-396,z=-72,rx=88,rz=48;
 function pos(a,lane=0){return {x:x+(rx+lane)*Math.sin(a),z:z+(rz+lane)*Math.cos(a),yaw:Math.atan2(rx*Math.cos(a),-rz*Math.sin(a))}}
 function build({R,C,q,box,solid}){
  const m=new R.Mesh();
  q(m,x,z,216,144,0,C('#477267'));
  function strip(a,b,inner,outer,color){
   const points=[pos(a,inner),pos(b,inner),pos(b,outer),pos(a,outer)];
   m.quad(...points.map(p=>[p.x,.08,p.z]),C(color));
  }
  for(let i=0;i<96;i++){
   let a=i*Math.PI/48,b=(i+1)*Math.PI/48;
   strip(a,b,-7,7,'#323a46');
   for(let edge of [-8,7])strip(a,b,edge,edge+1,i%2?'#ed584f':'#e4dbc4');
  }
  for(let g=0;g<16;g++)for(const lane of [-8.6,8.6]){
   const gate=pos(g*Math.PI/8,lane);
   box(m,gate.x,0,gate.z,.44,2.6,.44,C('#273642'));
   box(m,gate.x,2.6,gate.z,.52,.55,.52,C('#c6ff68'),3);
  }
  for(let row=0;row<5;row++)for(let side of [-1,1]){
   const zz=z+side*(58+row*2),h=1+row*.88;
   box(m,x,0,zz,132,h,2,C('#364254'));solid(x,zz,132,2,h);
   for(let n=0;n<55;n++){let xx=x-64+n*2.35;box(m,xx,h,zz,.56,.85,.5,C(['#e36a59','#678dab','#d8c68e','#dadcda'][(n*7+row)%4]));box(m,xx,h+.85,zz,.36,.35,.34,C('#bb9077'))}
  }
  for(let side of [-1,1])for(let n=-2;n<=2;n++){let xx=x+n*31,zz=z+side*68;box(m,xx,0,zz,.45,16,.45,C('#71808d'));solid(xx,zz,.45,.45,16);box(m,xx,16,zz,5,.65,1,C('#fff0ba'),3)}
  for(let n=0;n<12;n++)q(m,x,z+rz-6+n,1,1,.1,C(n%2?'#eee8d6':'#141923'));
  return {x,z,r:135,h:20,mesh:m.bake()}
 }
 return {x,z,pos,build,inside:(a,b)=>Math.abs(a-x)<108&&Math.abs(b-z)<72}
})();
