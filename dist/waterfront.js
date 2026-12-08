// River coordinates are shared by the banks, chart, boarding and navigation.
const Waterfront=(()=>{
 const fleet=[['Ripple Jet',3,1.35,29,'#44d5b0'],['Kestrel Runabout',7,2.6,24,'#f16549'],['Luna Sport Yacht',13,4,19,'#c8d6e4'],['Aurora Flybridge',21,5.8,15,'#69869c'],['Solstice Cruise',44,9,10,'#fcf0d5']].map(([name,length,beam,max,color],i)=>({name,length,beam,max,color,x:[-52,24,100,176,246][i],z:90+beam/2+.4,yaw:Math.PI/2,v:0}));
 fleet.push(...Estate.yachts.map(y=>({...y})));
 const pier=(x,z)=>x>=-223.15&&x<=-218&&Estate.yachts.some(y=>Math.abs(z-y.z)<1.6);
 const water=(x,z)=>!pier(x,z)&&((x>=-72&&x<=1150&&((z>90&&z<126)||(x>303&&z>-430&&z<700)))
  ||(x>=Estate.inlet.west&&x<=Estate.inlet.east&&z>Estate.inlet.mouth+12&&z<=432)
  ||(x>=-720&&x<=1150&&z>432&&z<700));
 const profile=[[72,0],[76,.65],[84,5.2],[92,9.75],[96,10.4],[120,10.4],[124,9.75],[132,5.2],[140,.65],[144,0]];
 const spans=profile.slice(1).map(([z],i)=>[profile[i][0],z]);
 function deck(x,z){const axis=Math.round(x/72)*72;
 if(axis<0||axis>288||Math.abs(x-axis)>7||z<=72||z>=144)return 0;
 for(let i=1;i<profile.length;i++){
  const [b,h]=profile[i];if(z<=b){const [a,y]=profile[i-1];return y+(h-y)*(z-a)/(b-a)}
 }
 return 0}
 function nearby(p){return fleet.find(b=>{const dx=p.x-b.x,dz=p.z-b.z;
 return Math.abs(dx*Math.sin(b.yaw)+dz*Math.cos(b.yaw))<b.length*.48+2&&Math.abs(dx*Math.cos(b.yaw)-dz*Math.sin(b.yaw))<b.beam*.5+3})}
 function fits(b,x,z,yaw){for(const k of [-.48,0,.48])for(const j of [-.5,.5]){
 const X=x+k*b.length*Math.sin(yaw)+j*b.beam*Math.cos(yaw),Z=z+k*b.length*Math.cos(yaw)-j*b.beam*Math.sin(yaw);
 if(!water(X,Z)||fleet.some(o=>o!==b&&Math.abs((X-o.x)*Math.sin(o.yaw)+(Z-o.z)*Math.cos(o.yaw))<o.length*.49&&Math.abs((X-o.x)*Math.cos(o.yaw)-(Z-o.z)*Math.sin(o.yaw))<o.beam*.5))return false}return true}
 function sail(b,dt,side,fwd){b.v+=(fwd*(fwd<0?.32:1)*b.max-b.v)*(1-Math.exp(-dt*(fwd?1:.65)));
 const yaw=b.yaw+side*dt*(.35+Math.abs(b.v)/b.max)*Math.min(1,5/b.beam)*(b.v<-.3?-1:1);
 if(fits(b,b.x,b.z,yaw))b.yaw=yaw;
 const x=b.x+Math.sin(b.yaw)*b.v*dt,z=b.z+Math.cos(b.yaw)*b.v*dt;if(fits(b,x,z,b.yaw)){b.x=x;b.z=z}else b.v*=.25}
 function build({R,C,box}){
 for(const [i,b] of fleet.entries()){const m=new R.Mesh(),w=b.beam,l=b.length,h=.17*w;
 let prev;for(const [u,r] of [[-.5,.61],[-.38,.95],[.16,1],[.39,.65],[.51,.025]]){
 const ring=[[-w*r*.5,h,l*u],[-w*r*.32,-h*.6,l*u],[w*r*.32,-h*.6,l*u],[w*r*.5,h,l*u]];
 if(prev){for(let j=0;j<3;j++)m.quad(prev[j],prev[j+1],ring[j+1],ring[j],C(b.color));m.quad(prev[0],prev[3],ring[3],ring[0],C('#b89874'))}else m.quad(...ring,C(b.color));prev=ring}m.quad(...prev,C(b.color));
 if(!i){box(m,0,h,-.1,.58,.35,1.25,C('#253744'));box(m,0,h+.36,.46,.75,.08,.12,C('#cad6de'))}
 else for(let d=0;d<(i===4?4:i>=2?2:1);d++){let y=h+d*w*.24,width=w*(.74-.09*d),depth=l*(.59-.07*d);box(m,0,y,-l*.05,width,w*.2,depth,C('#dce3dc'));box(m,0,y+w*.06,-l*.05,width+.025,w*.10,depth+.025,C('#25475d'));box(m,0,y+w*.2,-l*.05,width*1.05,w*.04,depth*1.04,C('#e8e5d5'))}
 b.mesh=m.bake()}
 const m=new R.Mesh();for(let i=0;i<20;i++){const a=i*Math.PI/10,b=(i+1)*Math.PI/10,edge=t=>[3.2*Math.cos(t),2.9,1.9*Math.sin(t)];m.tri(edge(a),edge(b),[0,4.15,0],C(i%4<2?'#ff854e':'#e9e5cf'));if(i%3===0){const e=edge(a);m.tri(e,[e[0]+.035,e[1],e[2]],[Math.sign(e[0])*.22,1.35,0],C('#e9dcc2'))}}return m.bake()}
 return {spans,deck,fleet,water,nearby,sail,build};
})();
