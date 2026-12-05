'use strict';
const Circuit=(()=>{
 const x=-396,z=-144,lapTime=54;
 // Closed Catmull-Rom spline, resampled by distance for constant-speed rivals.
 const knots=[[0,120],[51,120],[78,111],[85,91],[70,68],[42,46],[31,26],[43,9],[71,-3],[81,-29],[80,-99],[65,-116],[46,-108],[40,-76],[17,-58],[-5,-70],[-34,-99],[-64,-111],[-83,-91],[-82,-38],[-65,-16],[-37,-8],[-22,14],[-36,37],[-65,54],[-81,82],[-70,110],[-47,120]];
 const samples=[],lengths=[0];
 for(let i=0;i<knots.length;i++)for(let k=0;k<12;k++){
  const t=k/12,n=knots.length;
  const coord=d=>{const [a,b,c,e]=[-1,0,1,2].map(v=>knots[(i+v+n)%n][d]);return .5*(2*b+(-a+c)*t+(2*a-5*b+4*c-e)*t*t+(-a+3*b-3*c+e)*t*t*t)};
  samples.push({x:x+coord(0),z:z+coord(1)});
 }
 samples.push(samples[0]);
 for(let i=1;i<samples.length;i++)lengths.push(lengths[i-1]+Math.hypot(samples[i].x-samples[i-1].x,samples[i].z-samples[i-1].z));
 const length=lengths[lengths.length-1];
 function pos(angle,lane=0){
  const meters=((angle/(2*Math.PI)%1)+1)%1*length;
  let lo=0,hi=samples.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(lengths[mid]<=meters)lo=mid;else hi=mid}
  const a=samples[lo],b=samples[hi],t=(meters-lengths[lo])/(lengths[hi]-lengths[lo]),yaw=Math.atan2(b.x-a.x,b.z-a.z);
  return {x:a.x+(b.x-a.x)*t-lane*Math.cos(yaw),z:a.z+(b.z-a.z)*t+lane*Math.sin(yaw),yaw}
 }
 function trackDistance(p){let best=Infinity;for(const v of samples)best=Math.min(best,(v.x-p.x)**2+(v.z-p.z)**2);return Math.sqrt(best)}
 function build({R,C,q,box,solid}){
  const m=new R.Mesh();
  q(m,x,z,216,288,0,C('#477267'));
  function strip(a,b,inner,outer,color){
   const points=[pos(a,inner),pos(b,inner),pos(b,outer),pos(a,outer)];
   m.quad(...points.map(p=>[p.x,.08,p.z]),C(color));
  }
  for(let i=0;i<240;i++){
   let a=i*Math.PI/120,b=(i+1)*Math.PI/120;
   strip(a,b,-7,7,'#323a46');
   for(let edge of [-8,7])strip(a,b,edge,edge+1,i%2?'#ed584f':'#e4dbc4');
  }
  for(let g=0;g<16;g++)for(const lane of [-8.6,8.6]){
   const gate=pos(g*Math.PI/8,lane);
   box(m,gate.x,0,gate.z,.44,2.6,.44,C('#273642'));
   box(m,gate.x,2.6,gate.z,.52,.55,.52,C('#c6ff68'),3);
  }
  for(let row=0;row<5;row++)for(let side of [-1,1]){
   const zz=z+side*(128+row*2),h=1+row*.88;
   box(m,x,0,zz,132,h,2,C('#364254'));solid(x,zz,132,2,h);
   for(let n=0;n<55;n++){let xx=x-64+n*2.35;box(m,xx,h,zz,.56,.85,.5,C(['#e36a59','#678dab','#d8c68e','#dadcda'][(n*7+row)%4]));box(m,xx,h+.85,zz,.36,.35,.34,C('#bb9077'))}
  }
  for(let side of [-1,1])for(let n=-2;n<=2;n++){let xx=x+n*31,zz=z+side*139;box(m,xx,0,zz,.45,16,.45,C('#71808d'));solid(xx,zz,.45,.45,16);box(m,xx,16,zz,5,.65,1,C('#fff0ba'),3)}
  for(let n=0;n<12;n++)q(m,x,z+120-6+n,1,1,.1,C(n%2?'#eee8d6':'#141923'));
  const steel=C('#233546'),silver=C('#a8bec5'),red=C('#ff593e'),ice=C('#e5fff8'),glass=C('#568699');
  const part=(xx,y,zz,w,h,d,c)=>box(m,x+xx,y,z+zz,w,h,d,c);
  const wall=(xx,zz,w,d,h,c)=>{part(xx,0,zz,w,h,d,c);solid(x+xx,z+zz,w,d,h)};
  // Covered stands, with separate roof bays and an open front.
  for(const side of [-1,1])for(let bay=-2;bay<=2;bay++){
   const xx=bay*27;
   wall(xx,side*138,.65,.7,12,silver);
   part(xx,11.8,side*132,26.7,.46,14,steel);
   part(xx,11.72,side*125,26.7,.22,.35,ice);
   for(let row=0;row<5;row++)part(xx,1.08+row*.88,side*(58+70+row*2),24,.35,.48,side>0?red:glass);
  }
  // Walk-in pit garages along the pit lane, with service carts and a glazed hospitality deck.
  q(m,x,z+99,84,12,.13,C('#63727a'));
  for(let i=-3;i<=3;i++){
   const xx=i*10;wall(xx,86,9.8,.55,4.8,steel);wall(xx-4.8,90,.35,8,4.8,silver);
   part(xx,4.7,90,10,.45,9,steel);part(xx,5.15,90,9.8,2.4,8,glass);
   part(xx,7.55,90,10,.28,9.5,silver);part(xx,4.42,94.5,9.6,.28,.3,i%2?red:ice);
   wall(xx+2,88,1.8,.85,1.2,red);part(xx,0.2,98,7,.03,.18,ice);
  }
  for(const end of [-1,1])q(m,x+end*44,z+106,7,18,.14,C('#63727a'));
  // Entrance concourse and three staffed ticket windows.
  for(let i=0;i<3;i++){const xx=74+i*9;wall(xx,133,7,4,1.1,steel);part(xx,1.1,133,6.8,.18,4.4,silver);
   for(const k of [-1,1])wall(xx+k*3.3,133,.24,4,3.4,steel);
   part(xx,3.4,133,8,.4,5,red);part(xx,1.3,133,1,.8,.65,glass);part(xx,2.1,133,.42,.45,.42,C('#c48d72'));
  }
  for(const side of [-1,1])wall(48,120+side*8,.72,.72,7,steel);
  part(48,7,120,1.3,1.4,17,steel);
  for(let n=0;n<5;n++)part(47.31,7.25,117+n*1.4,.12,.62,.68,red);
  return {x,z,r:184,h:20,mesh:m.bake()}
 }
 return {x,z,pos,build,length,lapTime,trackDistance,inside:(a,b)=>Math.abs(a-x)<108&&Math.abs(b-z)<144}
})();
