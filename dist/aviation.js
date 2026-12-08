// Kuro Bay flight model. The jet trades airspeed for lift; the utility helicopter can hover.
const Aviation=(()=>{
 const stands=[{kind:'jet',name:'Sora J-8',x:-385,z:-361,yaw:-Math.PI/2},{kind:'heli',name:'Kite H-4',x:-335,z:-362,yaw:0}];
 stands.push({kind:'fighter',name:'Vela F-9',x:115,z:404,yaw:Math.PI/2},{kind:'heavyheli',name:'Osprey H-12',x:181,z:337,yaw:Math.PI});
 stands.push({kind:'regional',name:'KuroLink 70 · Regional',x:-535,z:-341,yaw:Math.PI,size:1.8},{kind:'liner',name:'Bayline 260 · Widebody',x:-602,z:-342,yaw:Math.PI,size:3.2},{kind:'super',name:'Atlas 800 · Double deck',x:-672,z:-350,yaw:Math.PI,size:5.5});
 for(const [i,pad] of Estate.pads.entries())stands.push({...pad,kind:'heli',name:'Vesper H-4 · Pad '+(i+1),yaw:Math.PI,private:true});
 stands.push(...Estate.aircraft);
 const rotorcraft=a=>a.kind==='heli'||a.kind==='heavyheli';
 const fleet=stands.map(fresh);
 function fresh(s){return {...s,y:0,v:0,vy:0,bank:0,pitch:0,power:0,spin:0}}
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const approach=(a,b,rate,dt)=>a+(b-a)*(1-Math.exp(-rate*dt));
 function restore(saved){if(!Array.isArray(saved))return;for(let i=0;i<fleet.length;i++){const v=saved[i];if(!v||![v.x,v.z,v.y,v.yaw,v.v,v.vy,v.power].every(Number.isFinite))continue;
  if((v.x< -718||v.x>303)||Math.abs(v.z)>432||v.y<0||v.y>215)continue;
  Object.assign(fleet[i],{x:v.x,z:v.z,y:v.y,yaw:v.yaw,v:clamp(v.v,-6,80),vy:clamp(v.vy,-22,22),power:clamp(v.power,0,1)})}}
 function reset(a){Object.assign(a,fresh(stands[fleet.indexOf(a)]))}
 function tick(a,dt,turn,thrust,climb,model){
  const heli=rotorcraft(a),heavy=a.kind==='heavyheli',fighter=a.kind==='fighter',ground=a.y<.12;
  a.power=clamp(a.power+thrust*dt*(heli?.8:.56),0,1);
  a.v=approach(a.v,a.power*(heavy?38:heli?32:fighter?79:63),ground&&!heli?.65:.52,dt);
  const targetVy=heli?climb*(heavy?13:16):(a.v<19?-Math.min(15,(19-a.v)*1.5):climb*(6+a.v*.19));
  a.vy=approach(a.vy,targetVy,heli?2:1.3,dt);
  if(a.y<=0&&a.vy<0)a.vy=0;
  if(a.y<6&&climb<0)a.vy=Math.max(a.vy,-(2+a.y));
  a.yaw+=turn*dt*(heavy?1.03:heli?1.38:ground?1.05:fighter?1.15:.92)*(heli?1:clamp(a.v/3,.36,1));
  a.bank=approach(a.bank,-turn*(ground?0:heli?.24:.55),3.2,dt);
  a.pitch=approach(a.pitch,heli?-.12*a.power+a.vy*.007:a.vy*.022,2.7,dt);
  const y=clamp(a.y+a.vy*dt,0,210),x=a.x+Math.sin(a.yaw)*a.v*dt,z=a.z+Math.cos(a.yaw)*a.v*dt;
  if(y===210)a.vy=Math.min(0,a.vy);
  const boundary=x< -717||x>301||z< -429||z>429;
  if(boundary){a.yaw=Math.atan2(-100-a.x,-a.z);a.v*=.85;a.power*=.85;return 'boundary'}
  const samples=[[0,0],[0,heli?3:5],[heli?2.4:5.4,0],[heli?-2.4:-5.4,0]],cs=Math.cos(a.yaw),sn=Math.sin(a.yaw);
  if(heli){
   let roof=0;
   for(const o of model.nearbyObstacles(x,z,2.5)){
    if(Math.abs(x-o.x)<o.w+2.5&&Math.abs(z-o.z)<o.d+2.5)roof=Math.max(roof,o.h);
   }
   if(roof>0 && y<roof+.12){
    if(a.y>=roof+.10){a.x=x;a.z=z;a.y=roof+.12;a.vy=0;a.bank=a.pitch=0;a.spin+=dt*29;return}
    if(a.v>12)return 'crash';
    a.v=a.power=0;a.y=Math.max(a.y,y);a.spin+=dt*29;return
   }
  }
  const footprint=a.size||1;
  if(samples.some(([dx,dz])=>model.sight(x+(dx*cs+dz*sn)*footprint,z+(-dx*sn+dz*cs)*footprint,y+1))){if(a.v>12||a.y>1)return 'crash';a.v=0;a.power=0;return}
  if(!y&&a.y>0&&a.vy< -10)return 'crash';
  a.x=x;a.z=z;a.y=y;if(!y)a.vy=0;a.spin+=dt*(heli?29:14);
 }
 return {fleet,stands,rotorcraft,restore,reset,tick}
})();
