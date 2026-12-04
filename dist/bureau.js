// Patrols follow the boulevard grid. Sight checks use the same buildings as the camera.
function createBureau(state, notify, onBooked) {
 const model=CityModel, player=state.player,units=[];
 state.units=units;
 const lastKnown={x:player.x,z:player.z};
 let severity=0,unseen=0,capture=0,spawnClock=0,sightClock=0,seen=false,serial=0;
 const stars=()=>severity>0?Math.min(5,Math.ceil(severity/2)):0;
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const road=(n,lo,hi)=>Math.max(lo,Math.min(hi,Math.round(n/72)*72));
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 function report(weight,label) {
  lastKnown.x=player.x;lastKnown.z=player.z;const old=stars();severity=clamp(severity+weight,1,10);unseen=0;seen=true;
  for(const u of units){u.lastX=player.x;u.lastZ=player.z}
  if(stars()>old){spawnClock=0;NeonAudio.effect('alert')}
  notify(label+' · '+stars()+'★',2.3);
 }
 function reset(){severity=0;unseen=0;capture=0;units.length=0;seen=false}
 function clearSight(a,b) {
  const d=distance(a,b),count=Math.ceil(d/3);
  for(let i=1;i<count;i++){const t=i/count;if(model.sight(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,1.35))return false}
  return true;
 }
 function spawn(){
  const gx=road(lastKnown.x,-432,216),gz=road(lastKnown.z,-360,360);
  const options=[[gx,gz+72],[gx-72,gz],[gx+72,gz],[gx,gz-72],[gx,gz]];
  const start=serial++%4;
  for(let i=0;i<options.length;i++){
   const [x,z]=options[(start+i)%options.length];if(!model.free(x,z,1)||Math.hypot(x-player.x,z-player.z)<23||units.some(u=>Math.hypot(x-u.x,z-u.z)<6))continue;
   units.push({x,z,yaw:0,kind:5,v:0,lastX:lastKnown.x,lastZ:lastKnown.z,tx:x,tz:z,pause:0,sees:false});return;
  }
 }
 function nextRoad(u){
  const gx=road(u.x,-432,288),gz=road(u.z,-360,360),dx=road(u.lastX,-432,288)-gx,dz=road(u.lastZ,-360,360)-gz;
  if(Math.abs(dx)+Math.abs(dz)<1){u.tx=gx;u.tz=gz;return}
  if(Math.abs(dx)>Math.abs(dz)){u.tx=gx+Math.sign(dx)*72;u.tz=gz}else{u.tx=gx;u.tz=gz+Math.sign(dz)*72}
 }
 function tick(dt){
  const level=stars();if(!level)return;
  spawnClock-=dt;if(units.length<level+1&&spawnClock<=0){spawn();spawnClock=1.8}
  sightClock-=dt;
  if(sightClock<=0){sightClock=.18;seen=false;for(const u of units){u.sees=player.lift<12&&distance(u,player)<32+level*6&&clearSight(u,player);if(u.sees){seen=true;lastKnown.x=player.x;lastKnown.z=player.z;u.lastX=player.x;u.lastZ=player.z}}}
  unseen=seen?0:unseen+dt;
  let close=false;
  for(const u of units){
   if(u.pause>0){u.pause-=dt;continue}
   const d=distance(u,player),direct=u.sees&&d<45;
   if(direct){u.tx=player.x;u.tz=player.z}
   else if(Math.hypot(u.tx-u.x,u.tz-u.z)<1.2)nextRoad(u);
   const dx=u.tx-u.x,dz=u.tz-u.z,len=Math.hypot(dx,dz);if(len>.4){
    const speed=(direct&&!state.driven?3.4+level*.42:9+level*1.7),step=Math.min(speed*dt,len);
    const nx=u.x+dx/len*step,nz=u.z+dz/len*step;
    const yaw=Math.atan2(dx,dz);if(StreetPhysics.bodyFree(model,u,{x:nx,z:nz,yaw})){u.x=nx;u.z=nz}
    else {if(StreetPhysics.bodyFree(model,u,{x:nx,z:u.z,yaw}))u.x=nx;else if(StreetPhysics.bodyFree(model,u,{x:u.x,z:nz,yaw}))u.z=nz;u.tx=road(u.x,-432,288);u.tz=road(u.z,-360,360)}
    if(StreetPhysics.bodyFree(model,u,{x:u.x,z:u.z,yaw}))u.yaw=yaw;StreetPhysics.put(u,u,u.kind);
   }
   if(d<(state.driven?6:4)&&u.sees)close=true;
  }
  capture=clamp(capture+dt*(close?1:-1.8),0,4.1);
  if(capture>=4){reset();onBooked();return}
  if(unseen>=8+level*2.4){reset();NeonAudio.effect('evaded');notify('Pursuit cleared',3)}
 }
 function status(){return {stars:stars(),search:!seen&&unseen>1.4,remaining:Math.max(0,Math.ceil(8+stars()*2.4-unseen)),capture}}
 return {report,tick,status,clearSight,reset,units,save:()=>severity,restore:v=>{lastKnown.x=player.x;lastKnown.z=player.z;severity=clamp(Number(v)||0,0,10);spawnClock=0;unseen=0}};
}
