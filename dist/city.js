'use strict';
const City=(()=>{
 const model=CityModel,places=KuroMap.places,s={player:{x:-8.9,z:-.4,yaw:.13,lift:0,vy:0,stride:0,anim:0,vx:0,vz:0},look:.13,pitch:.075,time:0,scale:1,driven:null};
 const p=s.player,pressed=new Set(),stick={x:0,y:0},touch=matchMedia('(pointer:coarse)').matches;
 let atlasTarget=null,job=null,discovered=new Set(),credits=0,deliveries=0,uiTime=0,saving=0,footclock=0,impactTime=0,toastEnd=0,nearest=null,ready=false,drag=null,stickPointer=null,lookLock=0,qualityTime=0,slow=0;
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),sound=(name,n=1)=>NeonAudio.effect(name,n);
 let story='new';
 const underway=()=>['delivery','pursuit','home'].includes(story);
 function storyGoal(){
  if(story==='delivery')return Lantern.drop;
  if(story==='home')return Lantern.home;
  if(story==='pursuit')return AirportArt.stations.reduce((a,b)=>distance(p,a)<distance(p,b)?a:b);
  return null;
 }
 function wardPanel(tag,title,line,actions){
  phase='city-chat';clearInput();NeonAudio.motion(0,0,0,false);
  panel('ward','<div class="eyebrow"><b></b>'+tag+'</div><h2>'+title+'</h2><p>'+line+'</p>',actions);
 }
 function wardDoor(){
  if(s.aircraft||s.boat||s.swim||s.chute||p.lift>1)return null;
  const palaceDoor=!s.driven&&Estate.nearbyDoor(p);
  if(palaceDoor)return palaceDoor;
  if(!s.driven&&distance(p,Estate.suite)<4)return Estate.suite;
  if(s.driven&&distance(p,Estate.garage)<10&&Math.abs(s.driven.v)<1)return Estate.garage;
  if(s.driven)return distance(p,Lantern.garage)<8&&Math.abs(s.driven.v)<1?Lantern.garage:null;
  return [Lantern.contact,Lantern.shop,Lantern.garage,Lantern.home].find(v=>distance(p,v)<3.8);
 }
 function wardUse(){
  const door=wardDoor();if(!door||phase!=='city')return;
  if(Estate.doors.includes(door)){
   if(Estate.toggleDoor(door,p)){sound('select',.45);refresh(true)}
   else toast('Step clear of the doorway');
   return;
  }
  const back=['Back to the street',resumeCity];
  if(door===Estate.suite){wardPanel('VESPER CREST ESTATE','Owner’s suite','Rest to restore health and save your progress at home.',[['Rest and save',()=>{health=100;vitals();persist();resumeCity();toast('Rested at Vesper Crest')}],['Keep exploring',resumeCity]]);return}
  if(door===Estate.garage){wardPanel('VESPER CREST PALACE','Private garage','Store your current vehicle in one of twelve marked bays.',[['Store vehicle',()=>{
   resumeCity();const car=s.driven;if(!car)return;
   StreetPhysics.rebuild(model,bureau.units,p,car,false);
   const bay=Estate.bays.find(v=>StreetPhysics.bodyFree(model,car,v)&&model.free(v.x+2.9,v.z,.45)&&!StreetPhysics.hit(car,{x:v.x+2.9,z:v.z,yaw:0},-1));
   if(!bay){toast('No clear bay for this vehicle');return}
   Object.assign(car,bay,{v:0});s.driven=null;Object.assign(p,{x:bay.x+2.9,z:bay.z,yaw:0,lift:0});persist();refresh(true);toast('Vehicle stored at Vesper Crest');
  }],['Back to the garage',resumeCity]]);return}
  if(door===Lantern.contact){
   if(story==='done'){wardPanel('YORU NIGHT MARKET','Mika','“They played the broadcast at dawn. Half the market stopped to listen. You made that happen.”',[back]);return}
   if(underway()){wardPanel('YORU NIGHT MARKET','Mika',Lantern.lines[story],[back]);return}
   if(job||bureau.status().stars){toast(job?'Finish or cancel your courier run first.':'Lose the patrols before meeting Mika.');return}
   wardPanel('LANTERN WARD · STORY','Last Light',story==='failed'?'“You made it back. I kept a second copy. Ready for another run?”':'Mika slides a cassette across the stall. “The city is closing our pirate station. Take our last recording to the van at East Quay. I left a car by the market.”',[
    [story==='failed'?'Retry delivery':'Accept delivery · ₡600',()=>{story='delivery';atlasTarget=null;persist();resumeCity();sound('greet',.65)}],back]);return
  }
  if(door===Lantern.home){
   if(bureau.status().stars){toast('Lose the patrols before going home.');return}
   if(story==='home'){story='done';credits+=600;persist();sound('finish',.65);
    wardPanel('MISSION COMPLETE · LANTERN WARD','Last Light','The radio on your kitchen shelf crackles to life. Mika’s voice comes through. “Kuro Bay, this one is yours.”<br><strong>₡600 received</strong>',[['Continue exploring',resumeCity]]);return}
   wardPanel('LANTERN APARTMENTS','Your apartment','A kettle, a spare mattress, and a radio tuned to Mika’s station.',[['Rest and save',()=>{health=100;vitals();persist();resumeCity();toast('Rested · progress saved')}],back]);return
  }
  if(door===Lantern.shop){
   wardPanel('LANTERN WARD','Corner Pantry','The night clerk keeps soup warm for the market crews. A bowl restores 30 health.',[['Buy soup · ₡15',()=>{resumeCity();if(health>=100||credits<15){toast(health>=100?'Already at full health':'You need ₡15');return}health=Math.min(100,health+30);credits-=15;vitals();persist();toast('Hot soup · health restored')}],back]);return
  }
  wardPanel('LANTERN MOTOR WORKS','Service bay',s.driven?'The mechanic can park this vehicle here. Its position is saved for your next session.':'Bring a vehicle to the forecourt and stop here to store it.',s.driven?[['Park vehicle',()=>{resumeCity();accessCar();if(!s.driven){persist();toast('Vehicle parked at Lantern Motor Works')}}],back]:[back]);
 }
 function storyTick(){
  if(story==='delivery'&&s.driven&&distance(p,Lantern.drop)<9&&Math.abs(s.driven.v)<2){
   story='pursuit';bureau.report(4,'Witness report at East Quay');persist();
   wardPanel('EAST QUAY · DISPATCH','A witness calls it in','The van doors shut on the recording. Across the road a dockworker reads your plate into a phone. Mika cuts in over the radio. “Keep moving. Azure Quay station is around the corner.”',[['Start escape',resumeCity]]);
  }else if(story==='pursuit'&&!bureau.status().stars){story='home';persist();toast('Mika · “You lost them. Come home.”',4)}
 }
 function failStory(){if(underway()){story='failed';atlasTarget='mika'}}
 const known=id=>places.find(v=>v.id===id),goal=()=>storyGoal()||(job?known(job):known(atlasTarget));
 const gear=['Unarmed','Pulse sidearm','Arc stunner'];
 const bureau=createBureau(s,toast,()=>{
  failStory();const fine=Math.min(credits,100);credits-=fine;
  if(s.aircraft){Aviation.reset(s.aircraft);s.aircraft=null;NeonAudio.flight(null,0,0)}if(s.driven)s.driven.v=0;s.driven=null;
  Object.assign(p,{x:-8.9,z:-.4,yaw:.13,lift:0,vy:0,vx:0,vz:0});
  s.look=.13;s.weapon=0;clearInput();persist();toast('Detained · released in Lantern Ward'+(fine?' · ₡'+fine+' fine':''),4);
 });
 let apronAlert=false;
 const nearestAircraft=()=>Aviation.fleet.find(a=>a.y<.25&&distance(a,p)<6.4*(a.size||1));
 let nextShot=0,radioTimer=0,closestLocal=null;
 function nearbyLocal(max=4.6){
  let best=null;for(const a of model.people){if(a.stun>0||Math.hypot(p.x-a.cx,p.z-a.cz)>51)continue;
   const v=model.route(a),d=distance(p,v);if(d<max&&bureau.clearSight(p,v)){max=d;best=a}}
  return best;
 }
 function talk(){
  if(phase!=='city'||s.driven||s.aircraft)return;if(wardDoor()===Lantern.contact){wardUse();return}const npc=nearbyLocal();if(!npc){toast('Approach a pedestrian to talk');return}
  if(bureau.status().stars){npc.panic=8;toast('“Please, stay away!”');return}
  npc.chat=3.5;sound('greet');const tips=[
   ['Mika','The vendors at Yoru Market stay open all night.','market'],
   ['Ivo','The last bus heads down to Southline. Want the stop on your map?','exchange'],
   ['Noor','The view from Vesper is worth the trip.','observatory'],
   ['Rin','The old arena lights up the west side after dark.','arena'],
   ['Aya','The Glasswater domes catch the last light of the day.','glasswater'],
   ['Remy','The terraced lookout has the best view of the western quarter.','beacon'],
   ['Tao','Follow the cargo vans east and you’ll reach the waterfront.','quay']];
  const [name,line,id]=tips[npc.id%tips.length];phase='city-chat';clearInput();NeonAudio.motion(0,0,0,false);
  panel('chat','<div class="eyebrow"><b></b>LOCAL RESIDENT</div><h2>'+name+'</h2><p>“'+line+'”</p>',[['Mark '+known(id).name,()=>{if(!job)atlasTarget=id;persist();resumeCity();toast(job?'Courier route active':'Waypoint set · '+known(id).name)}],['Leave conversation',resumeCity]]);
 }
 function equip(id){if(phase!=='city'||s.driven||s.aircraft)return;s.weapon=id??((s.weapon+1)%gear.length);sound('click');if(s.weapon)p.yaw=s.look;refresh(true);toast(gear[s.weapon])}
 const airArmed=()=>s.aircraft&&(s.aircraft.kind==='fighter'||Aviation.rotorcraft(s.aircraft));
 let kits=3;
 function bandage(){if(phase!=='city'||s.down||health>=100||!kits)return;kits--;health=Math.min(100,health+40);vitals();persist();toast('Field dressing applied',2)}
 let health=100,damageUntil=0,postcards=new Set();
 const scenic=['glasswater','beacon','gardens','observatory','quay'];
 function scenicStop(){return !s.aircraft&&!s.driven&&scenic.map(known).find(v=>distance(p,v)<14)}
 function postcard(){const spot=scenicStop();if(phase!=='city'||!spot||postcards.has(spot.id))return;
  if(bureau.status().stars){toast('Lose the patrol to take a postcard');return}
  postcards.add(spot.id);credits+=100;sound('discovery');$('#postcardFlash').animate?.([{opacity:.8},{opacity:0}],430);
  persist();refresh(true);toast('Postcard · '+spot.name+' · +100 credits',3)
 }
 function vitals(){
  const kit=$('#fieldKit');kit.textContent='Bandage · '+kits+' [K]';kit.disabled=health>=100||!kits;kit.onclick=bandage;
  $('#healthFill').style.width=health+'%';$('#healthValue').textContent=String(health);
  $('#vitals').classList.toggle('low',health<=30);
 }
 function downed(cause){
  failStory();race=null;health=0;s.down=true;phase='city-down';s.cause=cause;clearInput();NeonAudio.flight(null);NeonAudio.motion(0,0,0,false);NeonAudio.scene('pause');
  if(s.aircraft){const craft=s.aircraft;s.aircraft=null;Aviation.reset(craft)}
  if(s.driven){s.driven.v=0;s.driven=null}p.lift=0;p.anim=0;p.vy=0;
  $('#app').classList.add('downed');$('#cityHud').inert=true;$('#afterCause').textContent=cause+' · Tidecross Medical Center';$('#aftermath').hidden=false;$('#revive').focus();
  model.render(s);ImpactFX.frame(0);vitals();persist()
 }
 function hurt(amount,cause){
  if(s.down||phase!=='city')return;
  const loss=Math.max(1,Math.round(amount));health=Math.max(0,health-loss);
  ImpactFX.blood(p.x,p.lift+1.2,p.z);sound('impact',.45);vitals();damageUntil=s.time+.28;
  $('#vitals').classList.add('hit');if(!health)downed(cause)
 }
 function recover(){s.roof=false;s.swim=false;s.boat=s.chute=null;
  if(!s.down)return;const ward=known('medical');s.down=false;s.weapon=0;s.shot=null;health=100;kits=3;bureau.reset();
  ImpactFX.clear?.();Object.assign(p,{x:ward.x,z:ward.z,lift:0,vy:0,vx:0,vz:0,yaw:Math.PI});s.look=p.yaw;
  $('#cityHud').inert=false;$('#app').classList.remove('downed');$('#aftermath').hidden=true;resumeCity();vitals();persist();toast('Discharged · full health',3)
 }
 s.onPatrolFire=(o,level)=>{
  const end=[p.x,p.lift+1.15,p.z];ImpactFX.beam([o.x,1.36,o.z],end,'#ff926f');
  hurt(s.driven?3:4+level,'Downed during pursuit')
 };
 function hitPerson(a,v,officer,power,stun=false){
  ImpactFX.blood(v.x,1.1,v.z);
  if(officer){a.hp=Math.max(0,(a.hp??75)-power);if(!a.hp||stun)a.down=stun?6:22;return}
  a.hp=Math.max(0,(a.hp??65)-power);a.panic=12;a.stun=!a.hp?22:stun?6:.55
 }
 function airTrajectory(){
  const a=s.aircraft,heli=Aviation.rotorcraft(a),sn=Math.sin(s.look),cs=Math.cos(s.look);
  const from=[a.x+sn*3,a.y+1.65,a.z+cs*3],slope=heli?-.85:-.38+a.pitch*.5;
  const max=Math.min(530,Math.max(1,(from[1]-.12)/-slope));
  return {from,sn,cs,slope,max}
 }
 function fireAir(){
  if(!airArmed()||s.time<nextShot)return;
  const {from,sn,cs,slope,max}=airTrajectory(),heavy=s.aircraft.kind==='fighter';
  nextShot=s.time+(heavy?.52:.27);
  // Intersect the arcade beam with the city geometry before testing actors at the impact point.
  let reach=max;
  for(const o of model.obstacles){const ax=(o.x-o.w-from[0])/(sn||1e-9),bx=(o.x+o.w-from[0])/(sn||1e-9),az=(o.z-o.d-from[2])/(cs||1e-9),bz=(o.z+o.d-from[2])/(cs||1e-9);
   const first=Math.max(0,Math.min(ax,bx),Math.min(az,bz),(o.h-from[1])/slope),last=Math.min(reach,Math.max(ax,bx),Math.max(az,bz));if(first<=last)reach=first}
  const end=[from[0]+sn*reach,from[1]+slope*reach,from[2]+cs*reach],radius=heavy?6:3.3;
  const color=heavy?'#ffbd70':'#80edff';ImpactFX.beam(from,end,color);ImpactFX.burst(...end,heavy?'blast':'arc');
  let struck=false;const inside=v=>Math.hypot(v.x-end[0],1-end[1],v.z-end[2])<radius;
  for(const a of model.people){if(a.stun>0)continue;const v=model.route(a);if(inside(v)){hitPerson(a,v,false,heavy?85:45);struck=true}}
  for(const u of bureau.units){if(inside(u))u.pause=2;const o=u.officer;if(o&&!o.down&&inside(o)){hitPerson(o,o,true,heavy?85:45);struck=true}}
  sound(heavy?'impact':'pulse',.8);bureau.report(struck?3:1,'Airborne discharge')
 }
 function fire(){
  if(phase==='city'&&s.aircraft){fireAir();return}
  if(phase!=='city'||s.driven||s.aircraft||!s.weapon||s.time<nextShot)return;
  const stun=s.weapon===2,range=stun?24:52;nextShot=s.time+(stun?.87:.34);p.yaw=s.look;
  const sn=Math.sin(s.look),cs=Math.cos(s.look);let reach=range;
  for(let d=.7;d<range;d+=.6)if(model.sight(p.x+sn*d,p.z+cs*d,1.3)){reach=d;break}
  let target=null;for(const a of model.people){if(a.stun>0)continue;const v=model.route(a),dx=v.x-p.x,dz=v.z-p.z,along=dx*sn+dz*cs,side=Math.abs(dx*cs-dz*sn);
   if(along>0&&along<reach&&side<.55+along*.027){target=a;reach=along}}
  let officer=null,officerPos=null;
  for(const u of bureau.units){const o=u.officer;if(!o||o.down>0)continue;const dx=o.x-p.x,dz=o.z-p.z,along=dx*sn+dz*cs;if(along>0&&along<reach&&Math.abs(dx*cs-dz*sn)<.56+along*.025){reach=along;officer=o;officerPos=o;target=null}}
  let patrol=null;for(const u of bureau.units){const dx=u.x-p.x,dz=u.z-p.z,along=dx*sn+dz*cs;if(along>0&&along<reach&&Math.abs(dx*cs-dz*sn)<1.2){reach=along;patrol=u;target=null;officer=null}}
  for(const a of model.people)if(distance(p,model.route(a))<23)a.panic=8;
  if(target)hitPerson(target,model.route(target),false,stun?10:38,stun);if(officer)hitPerson(officer,officerPos,true,stun?12:42,stun);if(patrol){patrol.pause=2.5;ImpactFX.burst(patrol.x,.95,patrol.z,'arc')}
  s.shot={from:[p.x+cs*.24+sn*.5,p.lift+1.35,p.z-sn*.24+cs*.5],to:[p.x+sn*reach,1.28,p.z+cs*reach],until:s.time+.16,color:stun?'#bb90ff':'#87f6ff'};
  sound(stun?'stun':'pulse');bureau.report(officer||patrol?3:target?2:1,officer?'Officer struck':patrol?'Patrol struck':target?'Civilian struck':'Weapon discharge');persist();refresh(true);
 }
 function candidate(){
  let best=null,limit=4.9;
  function consider(car,source,pose){const d=distance(p,pose);if(d<limit){best={car,source,pose};limit=d}}
  for(const c of model.parked)consider(c,'parked',c);
  for(const a of model.traffic)consider(a,'traffic',model.route(a));
  for(const u of bureau.units)consider(u,'patrol',u);
  return best;
 }
 function streetAudio(){
  let near=null,min=60;for(const car of model.traffic){const v=model.route(car),d=distance(p,v);if(d<min){min=d;near={...v,kind:car.kind}}}
  let cop=null,policeRange=140;for(const u of bureau.units){const d=distance(p,u);if(d<policeRange){cop=u;policeRange=d}}
  const pan=v=>v?clamp(((v.x-p.x)*Math.cos(s.look)-(v.z-p.z)*Math.sin(s.look))/18,-1,1):0;
  NeonAudio.street({kind:s.driven?.kind??0,traffic:near?(1-min/60)**2:0,trafficKind:near?.kind??0,passPan:pan(near),siren:cop?1-policeRange/140:0,sirenPan:pan(cop),heat:bureau.status().stars});
 }
 function restore(){const data=get('city-progress',{});if(!data||typeof data!=='object')return;
 story=Lantern.stages.includes(data.story)?data.story:"new";
 kits=Number.isInteger(data.kits)?clamp(data.kits,0,3):3;postcards=new Set((Array.isArray(data.postcards)?data.postcards:[]).filter(id=>scenic.includes(id)));health=Number.isFinite(data.health)?clamp(data.health,0,100):100;s.cause=data.cause||'Emergency recovery';
 s.survey=!!data.survey;s.weapon=[0,1,2].includes(data.weapon)?data.weapon:0;
 if(Array.isArray(data.taken))for(const record of data.taken.slice(0,model.traffic.length+12)){if(!record||!model.types[record.kind]||!Number.isFinite(record.x)||!Number.isFinite(record.z))continue;
  const index=model.traffic.findIndex(a=>a.trafficId===record.id);if(record.id>=0&&index<0)continue;if(index>=0)model.traffic.splice(index,1);
  model.parked.push({kind:record.kind,x:record.x,z:record.z,yaw:Number(record.yaw)||0,v:0,taken:true,sourceId:record.id})}
 let tank=model.parked.find(c=>c.kind===6);
 if(!tank){tank={x:144,z:315,yaw:Math.PI,kind:6,v:0};model.parked.push(tank)}
 tank.claimed=!!data.tankClaimed;
 if(Array.isArray(data.tank)&&data.tank.length===3&&data.tank.every(Number.isFinite)&&model.free(data.tank[0],data.tank[1],1.7))[tank.x,tank.z,tank.yaw]=data.tank;
 credits=Math.max(0,Number(data.credits)||0);deliveries=Math.max(0,Number(data.deliveries)||0);discovered=new Set(Array.isArray(data.seen)?data.seen.filter(known):[]);job=known(data.job)?.id||null;atlasTarget=known(data.target)?.id||null;
 if(Array.isArray(data.cars))data.cars.slice(0,model.parked.length).forEach((pose,i)=>{if(Array.isArray(pose)&&pose.length===3&&pose.every(Number.isFinite)&&model.free(pose[0],pose[1],1.19)){const c=model.parked.filter(c=>c.kind!==6&&!c.pitSpare)[i];if(!c)return;
 if(pose[0]===286&&pose[1]===85&&c.kind===2){[c.x,c.z,c.yaw]=[275,85,pose[2]];return}
 if(c.kind===7&&((pose[1]<-35&&pose[1]>-55&&Math.abs(pose[0]-Circuit.x)<20)||model.nearbyObstacles(pose[0],pose[1],2).some(o=>Math.abs(o.x-pose[0])<o.w+1.2&&Math.abs(o.z-pose[1])<o.d+2.4)))return;[c.x,c.z,c.yaw]=pose}});
 if(Number.isFinite(data.x)&&Number.isFinite(data.z)&&model.free(data.x,data.z,.42)){p.x=data.x;p.z=data.z}
 if(Number.isFinite(data.yaw))p.yaw=s.look=data.yaw;
 if(data.tankSeat){s.driven=tank;p.x=tank.x;p.z=tank.z;p.yaw=s.look=tank.yaw}
 else if(Number.isInteger(data.seat)&&model.parked.filter(c=>c.kind!==6&&!c.pitSpare)[data.seat]){s.driven=model.parked.filter(c=>c.kind!==6&&!c.pitSpare)[data.seat];p.x=s.driven.x;p.z=s.driven.z;p.yaw=s.look=s.driven.yaw}
 else {const car=model.parked.find(c=>distance(c,p)<1.23);if(car){for(let k of [1,-1]){let x=car.x+k*2.45*Math.cos(car.yaw),z=car.z-k*2.45*Math.sin(car.yaw);if(model.free(x,z,.42)){p.x=x;p.z=z;break}}}}
 Aviation.restore(data.airfleet);if(Number.isInteger(data.airSeat)&&Aviation.fleet[data.airSeat]){s.aircraft=Aviation.fleet[data.airSeat];s.driven=null;Object.assign(p,{x:s.aircraft.x,z:s.aircraft.z,lift:s.aircraft.y,yaw:s.aircraft.yaw});s.look=p.yaw}
 if(Array.isArray(data.boats))Waterfront.fleet.forEach((b,i)=>{const v=data.boats[i];if(Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)&&Waterfront.water(v[0],v[1])){[b.x,b.z,b.yaw]=v;b.v=0}});
 if(!s.aircraft&&!s.driven){const b=Number.isInteger(data.boatSeat)&&Waterfront.fleet[data.boatSeat];
 if(b){s.boat=b;p.x=b.x;p.z=b.z;p.yaw=s.look=b.yaw}
 else if(data.swimming&&Waterfront.water(data.x,data.z)){s.swim=true;p.x=data.x;p.z=data.z;p.lift=-1.12}}
 bureau.restore(data.heat);
 // Commit the restored balance and clear the pending stake in the same snapshot.
 if(Number.isSafeInteger(data.pendingRaceStake)&&data.pendingRaceStake>0){
  credits+=data.pendingRaceStake;
  save('city-progress',{...data,credits,pendingRaceStake:0});
 }
 }
 function persist(){const tank=model.parked.find(c=>c.kind===6),cars=model.parked.filter(c=>c.kind!==6&&!c.pitSpare);save('city-progress',{boats:Waterfront.fleet.map(b=>[b.x,b.z,b.yaw]),boatSeat:Waterfront.fleet.indexOf(s.boat),swimming:!!s.swim,story,kits,health,postcards:[...postcards],cause:s.cause,tankClaimed:!!tank?.claimed,tank:tank?[tank.x,tank.z,tank.yaw]:null,tankSeat:!!tank&&s.driven===tank,survey:!!s.survey,airSeat:Aviation.fleet.indexOf(s.aircraft),airfleet:Aviation.fleet,credits,pendingRaceStake:race?.stake??0,deliveries,seen:[...discovered],heat:bureau.save(),weapon:s.weapon,taken:model.parked.filter(c=>c.taken).map(c=>({kind:c.kind,x:c.x,z:c.z,yaw:c.yaw,id:c.sourceId})),job,target:atlasTarget,x:p.x,z:p.z,yaw:p.yaw,seat:cars.indexOf(s.driven),cars:cars.map(c=>[c.x,c.z,c.yaw])})}
 function toast(text,seconds=2.1){$('#cityToast').textContent=text;toastEnd=s.time+seconds}
 function clearInput(){pressed.clear();stick.x=stick.y=0;stickPointer=null;drag=null;$('#stick i').style.transform='';p.vx=p.vz=0}
 function enter(startId=null){close();audioStart();NeonAudio.scene('city');phase='city';page='city';$('#app').className='citygame';$('#hub').hidden=true;$('#cityHud').hidden=false;document.title='Neon Apex — Kuro Bay';$('#world').setAttribute('aria-label','Kuro Bay city in third person');clearInput();model.build();if(!ready){s.weapon=0;restore();ready=true}
 if(health===0){downed(s.cause);return}vitals();
 if(startId&&!underway()&&!bureau.status().stars){const dest=known(startId);if(dest){s.boat=s.chute=null;s.swim=false;if(s.aircraft){Aviation.reset(s.aircraft);s.aircraft=null;NeonAudio.flight(null,0,0)}if(s.driven)s.driven.v=0;s.driven=null;p.x=dest.x;p.z=dest.id==='circuit'?Circuit.z+102:dest.z;p.lift=p.vy=0;s.look=p.yaw=['airport','circuit'].includes(dest.id)?Math.PI:.13}}
 lastFrame=performance.now();uiTime=0;toast('KURO BAY  /  FREE ROAM');refresh(true);model.render(s)}
 function leave(){NeonAudio.flight(null,0,0);persist();clearInput();close();title()}
 function resumeCity(){if(s.down)return;close();phase='city';clearInput();lastFrame=performance.now();audioStart();NeonAudio.scene('city');refresh(true)}
 function pauseCity(){if(page!=='city'||s.down)return;NeonAudio.flight(null,0,0);phase='city-pause';clearInput();NeonAudio.motion(0,0,0,false);NeonAudio.scene('pause');persist();panel('city-pause','<div class="eyebrow"><b></b>KURO BAY</div><h2>City <span>paused</span></h2>',[['Resume exploring',resumeCity],['City map',atlas],['Controls',controls],['Sound mixer',()=>soundPanel(pauseCity)],['Return to title',leave]])}
 function controls(){const line=(a,b)=>'<div class="row"><span>'+a+'</span><kbd>'+b+'</kbd></div>';panel('city-guide','<div class="eyebrow"><b></b>OPEN WORLD</div><h2>City <span>controls</span></h2>'+line('Walk, accelerate and steer','WASD / arrows')+line('Look around','Drag or Q / R')+line('Sprint / jump','Shift / Space')+line('Take or exit a vehicle','E / F')+line('Talk / select equipment','T / 1–3')+line('Fire equipped weapon','J / click')+line('Brake or reverse','S / ↓')+line('Horn / handbrake','H / Space')+line('Air throttle / turn','W S / A D')+line('Climb / descend','Space / Shift')+line('Chase / overhead view','V')+line('Scenic postcard','B at a viewpoint')+line('Open city map','M')+(touch?'<p>Move with the left stick. Drag the street view to look around.</p>':''),[['Back',pauseCity]])}
 function accessCar(){if(phase!=='city')return;
 if(s.chute){s.chute.open=true;return}
 if(s.aircraft&&s.aircraft.y>2){const a=s.aircraft;s.chute={open:false,vx:Math.sin(a.yaw)*a.v,vz:Math.cos(a.yaw)*a.v,vy:a.vy||0};s.aircraft=null;Aviation.reset(a);NeonAudio.flight(null,0,0);toast('Freefall · E to open parachute');return}
 if(s.boat){const b=s.boat;b.v=0;s.boat=null;for(const side of [-1,1]){const x=b.x+Math.cos(b.yaw)*side*(b.beam/2+1),z=b.z-Math.sin(b.yaw)*side*(b.beam/2+1);if(Waterfront.water(x,z)){p.x=x;p.z=z;break}}s.swim=true;p.lift=0;return}
 const vessel=!s.aircraft&&!s.driven&&(s.swim||!Waterfront.deck(p.x,p.z))&&Waterfront.nearby(p);if(vessel){s.boat=vessel;s.swim=false;s.weapon=0;p.x=vessel.x;p.z=vessel.z;p.yaw=s.look=vessel.yaw;return}
 const craft=s.aircraft||(!s.driven&&nearestAircraft());
 if(craft){
  if(s.aircraft){if(craft.y>.25||craft.v>3){toast('Land and reduce throttle to exit');return}
   let out=null;for(const side of [1,-1]){let x=craft.x+Math.cos(craft.yaw)*side*4,z=craft.z-Math.sin(craft.yaw)*side*4;if(model.free(x,z,.45)){out={x,z};break}}if(!out){toast('Taxi to a clear spot to exit');return}
   Object.assign(p,out,{lift:0,vy:0});craft.v=craft.power=0;s.aircraft=null;NeonAudio.flight(null,0,0);toast('On foot')
  }else{if(!craft.private&&bureau.status().stars===0)bureau.report(2,'Unauthorized aircraft');s.aircraft=craft;s.weapon=0;Object.assign(p,{x:craft.x,z:craft.z,lift:craft.y,yaw:craft.yaw});s.look=craft.yaw;toast(!Aviation.rotorcraft(craft)?'Throttle up, then hold climb above 70 km/h':'Hold climb to lift off',5)}
  clearInput();persist();refresh(true);return
 }
 if(s.driven){const car=s.driven;if(Math.abs(car.v)>5){toast('Slow down to exit');return}let out=null;for(let [dx,dz] of [[2,0],[-2,0],[0,-3.5],[0,3.5]]){let x=car.x+Math.cos(car.yaw)*dx+Math.sin(car.yaw)*dz,z=car.z-Math.sin(car.yaw)*dx+Math.cos(car.yaw)*dz;if(model.free(x,z,.49)&&!StreetPhysics.hit(p,{x,z,yaw:car.yaw},-1)&&!model.people.some(a=>distance(model.route(a),{x,z})<.84)){out={x,z};break}}if(!out){toast('Move away from the wall to exit');return}
 car.v=0;p.x=out.x;p.z=out.z;p.yaw=car.yaw;s.driven=null;p.lift=p.vy=0;sound('exit');toast('On foot');}
 else{const pick=candidate();if(!pick){toast('Approach a vehicle');return}
   if(pick.source==='parked'){nearest=pick.car;if(nearest.kind===6&&!nearest.claimed){nearest.claimed=true;bureau.report(2,'Armored vehicle taken')}}else{
    const list=pick.source==='traffic'?model.traffic:bureau.units;list.splice(list.indexOf(pick.car),1);
    nearest={...pick.pose,kind:pick.car.kind,v:0,taken:true,sourceId:pick.car.trafficId??-1};model.parked.push(nearest);
    bureau.report(pick.source==='patrol'?4:2,'Vehicle theft');sound('theft')}
   s.driven=nearest;p.x=nearest.x;p.z=nearest.z;p.yaw=s.look=nearest.yaw;p.lift=p.vy=0;sound('enter');toast((pick.source==='parked'?'Driving · ':'Vehicle taken · ')+(nearest.name||nearest.car?.name||model.types[nearest.kind].name))}clearInput();persist();refresh(true)}
 function closestCar(){const pick=candidate();return pick?{...pick.car,moving:pick.source!=='parked'}:null}
 function jump(){if(phase!=='city'||s.driven||s.aircraft||p.lift>.015||p.vy>0)return;p.vy=5.7;sound('jump')}
 function motion(dt){Estate.updateDoors(dt,p);const left=pressed.has('a')||pressed.has('arrowleft'),right=pressed.has('d')||pressed.has('arrowright'),up=pressed.has('w')||pressed.has('arrowup'),down=pressed.has('s')||pressed.has('arrowdown');let side=clamp(Number(right)-Number(left)+stick.x,-1,1),forward=clamp(Number(up)-Number(down)-stick.y,-1,1);const turnKey=Number(pressed.has('r'))-Number(pressed.has('q'));s.look+=turnKey*1.9*dt;if(turnKey)lookLock=1.4;lookLock=Math.max(0,lookLock-dt);impactTime-=dt;
 if(s.chute){const c=s.chute,open=c.open;
 p.yaw+=side*dt*(open?1.45:.65);s.look=p.yaw;
 const speed=open?8+forward*3:forward*4,drag=open?1.4:.22;
 c.vx+=(Math.sin(p.yaw)*speed-c.vx)*(1-Math.exp(-drag*dt));c.vz+=(Math.cos(p.yaw)*speed-c.vz)*(1-Math.exp(-drag*dt));
 const terminal=open?4.4+forward*1.2+Math.abs(side)*.9:48;c.vy=(c.vy-9.81*dt)/(1+9.81*Math.abs(c.vy)*dt/(terminal*terminal));
 const nx=p.x+c.vx*dt,nz=p.z+c.vz*dt;
 if(!model.sight(nx,nz,p.lift+.6)){p.x=nx;p.z=nz}
 p.lift+=c.vy*dt;const roof=model.nearbyObstacles(p.x,p.z,.35).reduce((h,o)=>Math.abs(o.x-p.x)<o.w+.3&&Math.abs(o.z-p.z)<o.d+.3?Math.max(h,o.h):h,0);
 if(p.lift<=roof){if(roof&&open){s.chute=null;s.roof=true;p.lift=roof;p.vy=p.vx=p.vz=0;toast("Rooftop landing");return}
 const hard=c.vy< -14;s.chute=null;p.lift=0;p.vx=p.vz=p.vy=0;s.swim=Waterfront.water(p.x,p.z);if(hard&&!s.swim)hurt(100,'Hard landing');else toast(s.swim?'Splashdown':'Landed')}return}
 if(s.roof){const x=p.x+dt*3*(Math.cos(s.look)*side+Math.sin(s.look)*forward),z=p.z+dt*3*(Math.cos(s.look)*forward-Math.sin(s.look)*side);
 const roof=model.nearbyObstacles(x,z,.4).reduce((h,o)=>Math.abs(o.x-x)<o.w+.3&&Math.abs(o.z-z)<o.d+.3?Math.max(h,o.h):h,0);
 if(roof<=p.lift+.3){p.x=x;p.z=z;if(side||forward)p.yaw=s.look+Math.atan2(side,forward);p.stride+=dt*7;p.anim=Math.min(1,Math.hypot(side,forward));if(roof<p.lift-.5){s.roof=false;s.chute={open:false,vx:0,vz:0,vy:0}}else p.lift=roof}return}
 if(s.boat){const b=s.boat;Waterfront.sail(b,dt,side,forward);p.x=b.x;p.z=b.z;p.yaw=b.yaw;s.look+=angle(s.look,b.yaw)*(1-Math.exp(-dt*3));p.lift=b.beam*.48;return}
 if(!s.aircraft&&!s.driven&&(s.swim||(Waterfront.water(p.x,p.z)&&!Waterfront.deck(p.x,p.z)))){s.swim=true;p.lift=-1.12;
 const dx=Math.cos(s.look)*side+Math.sin(s.look)*forward,dz=-Math.sin(s.look)*side+Math.cos(s.look)*forward,step=dt*2.8/Math.max(1,Math.hypot(dx,dz));
 const x=p.x+dx*step,z=p.z+dz*step;if(Waterfront.water(x,z)){p.x=x;p.z=z}else if(model.free(Math.min(301,x),z,.4)&&x<304){p.x=Math.min(301,x);p.z=z;s.swim=false;p.lift=0;p.vy=0;p.vx=p.vz=0}
 if(dx||dz)p.yaw=Math.atan2(dx,dz);return}
 if(s.aircraft){
  const a=s.aircraft,climb=Number(pressed.has(' '))-Number(pressed.has('shift'));
  const event=Aviation.tick(a,dt,side,forward,climb,model);
  if(event==='crash'){hurt(100,'Aircraft lost');return}
  if(event==='boundary')toast('Returning to Kuro Bay airspace');
  p.x=a.x;p.z=a.z;p.yaw=a.yaw;p.lift=a.y;if(!drag&&lookLock===0)s.look+=angle(s.look,a.yaw)*(1-Math.exp(-dt*3.8));
  s.viewBlend=(s.viewBlend||0)+((s.survey?1:0)-(s.viewBlend||0))*(1-Math.exp(-dt*4));NeonAudio.flight(Aviation.rotorcraft(a)?'heli':'jet',a.power,a.v/63);return
 }
 if(s.driven){const c=s.driven,params=model.types[c.kind];const braking=pressed.has(' ');if(forward)c.v+=forward*dt*(forward<0&&c.v>0?params.acc*2.8:params.acc);else c.v*=Math.exp(-dt*params.drag);if(braking)c.v*=Math.exp(-dt*params.brake);c.v=clamp(c.v,-9,params.max);if(Math.abs(c.v)<.1&&!forward)c.v=0;
 const oldYaw=c.yaw;c.yaw+=c.kind===6?side*.92*dt:side*params.turn*Math.min(1,Math.abs(c.v)/5)*Math.sign(c.v)*dt*(braking?1.2:1);const nx=c.x+Math.sin(c.yaw)*c.v*dt,nz=c.z+Math.cos(c.yaw)*c.v*dt;if((Waterfront.water(nx,nz)&&!Waterfront.deck(nx,nz))||!StreetPhysics.bodyFree(model,c,{x:nx,z:nz,yaw:c.yaw})){c.yaw=oldYaw;if(Math.abs(c.v)>4&&impactTime<0){if(Math.abs(c.v)>10){hurt((Math.abs(c.v)-7)*1.55,'Vehicle collision');if(s.down)return}s.crash={x:c.x,z:c.z};s.crashUntil=s.time+3;sound('impact',.60);impactTime=.8}c.v*=-.21}else{c.x=nx;c.z=nz;StreetPhysics.put(c,c,c.kind)}p.x=c.x;p.z=c.z;p.yaw=c.yaw;
 if(Math.abs(c.v)>6&&impactTime<0){for(const a of model.people){if(a.stun>0||Math.hypot(a.cx-p.x,a.cz-p.z)>45)continue;if(distance(p,model.route(a))<1.26){hitPerson(a,model.route(a),false,Math.abs(c.v)*3);a.stun=Math.max(5,a.stun);bureau.report(2,'Reckless driving');impactTime=1.2;c.v*=.64;sound('impact');break}}}
 if(!drag&&lookLock===0)s.look+=angle(s.look,c.yaw)*(1-Math.exp(-dt*3.6));NeonAudio.motion(Math.abs(c.v)/params.max,braking&&Math.abs(c.v)>4?.45:0,0,true)}
 else{const strength=Math.min(1,Math.hypot(side,forward)),run=pressed.has('shift'),speed=run?8.0:3.65;if(strength){let h=Math.hypot(side,forward);side/=h;forward/=h}
 const sn=Math.sin(s.look),cs=Math.cos(s.look),vx=(cs*side+sn*forward)*speed*strength,vz=(-sn*side+cs*forward)*speed*strength,blend=1-Math.exp(-dt*(strength?10:15));p.vx+=(vx-p.vx)*blend;p.vz+=(vz-p.vz)*blend;
 const walkFree=(x,z)=>model.free(x,z,.49)&&!model.people.some(a=>{if(Math.abs(a.cx-x)>45||Math.abs(a.cz-z)>45)return false;const v=model.route(a);return Math.hypot(v.x-x,v.z-z)<.84})&&!StreetPhysics.hit(p,{x,z,yaw:p.yaw},-1);if(walkFree(p.x+p.vx*dt,p.z))p.x+=p.vx*dt;else p.vx=0;if(walkFree(p.x,p.z+p.vz*dt))p.z+=p.vz*dt;else p.vz=0;
 const v=Math.hypot(p.vx,p.vz);if(s.weapon)p.yaw=s.look;else if(v>.2)p.yaw+=angle(p.yaw,Math.atan2(p.vx,p.vz))*(1-Math.exp(-dt*11));p.anim+=(Math.min(1.4,v/3.9)-p.anim)*(1-Math.exp(-dt*8));p.stride+=dt*v*(2.55-.65*Math.min(1,v/8));p.vy-=14*dt;p.lift+=p.vy*dt;if(p.lift<=0){if(p.vy< -3)sound('land',.48);p.lift=0;p.vy=0}
 if(p.lift===0&&v>.55){footclock+=v*dt;if(footclock>(run?1.85:1.36)){footclock=0;sound('step',run?.60:.40)}}NeonAudio.motion(0,0,0,false)}
 }
 let race=null,beat=-1,passNear=false;
 $('#ticketDesk').onclick=()=>{clearInput();phase='city-chat';panel('chat','<div class="eyebrow">HALO GRAND PRIX</div><h2>Race day admission</h2><p>General admission is free. Follow the start straight to the Vortex paddock. Practice pays ₡25 for beating the 54-second course record.</p>',[['Watch from grandstand',()=>{s.seated=true;resumeCity();toast('Grandstand view · move to leave',4)}],['Mark starting grid',()=>{atlasTarget='circuit';persist();resumeCity()}],['Close',resumeCity]])};
 $('#grid').onclick=()=>{
  if(race||s.driven?.kind!==7||distance(p,known('circuit'))>12)return;
  const stake=Number($('#stake').value);if(stake>credits){toast('Insufficient credits · choose practice');return}
  credits-=stake;race={stake,start:s.time,gate:1,car:s.driven};persist();sound('go');
 };
 function replenishPits(){
  Circuit.paddock.forEach((bay,design)=>{
   const cars=model.parked.filter(c=>c.kind===7&&c.design===design);
   const stock=cars.find(c=>!c.pitSpare),spare=cars.find(c=>c.pitSpare);
   if(!stock)return;
   const clear=distance(p,bay)>5.5&&!model.parked.some(c=>c!==stock&&c!==spare&&distance(c,bay)<5.5);
   if(stock!==s.driven&&distance(p,stock)>24&&clear){
    Object.assign(stock,bay,{yaw:0,v:0});
    if(spare&&spare!==s.driven)model.parked.splice(model.parked.indexOf(spare),1);
   }else if(clear&&distance(stock,bay)>8&&(!spare||(spare!==s.driven&&distance(p,spare)>24))){
    if(spare)Object.assign(spare,bay,{yaw:0,v:0});
    else model.parked.push({...bay,design,kind:7,v:0,yaw:0,pitSpare:true});
   }else if(spare&&spare!==s.driven&&distance(stock,bay)<4&&distance(spare,bay)<.5){
    model.parked.splice(model.parked.indexOf(spare),1);
   }
  });
 }
 function circuitFrame(){
  const here=Circuit.inside(p.x,p.z),entry=here&&distance(p,known('circuit'))<=12&&s.driven?.kind===7;
  $('#gp').hidden=!entry&&!race;$('#stake').hidden=$('#grid').hidden=!!race;
  if(s.seated&&(pressed.size||s.driven||s.aircraft||s.down||Math.hypot(stick.x,stick.y)>.1))s.seated=false;
  const booking=Math.hypot(p.x-(Circuit.x+83),p.z-(Circuit.z+133))<17&&!s.driven&&!s.aircraft;
  $('#ticketDesk').hidden=!booking||s.seated;
  const spectator=s.seated?{x:Circuit.x+21,z:Circuit.z+133}:p;
  const passing=here&&distance(spectator,Circuit.pos(s.raceAngle??s.time*.35,3))<21;
  if(passing&&!passNear)sound('gpPass',.85);passNear=passing;
  if(here&&beat!==Math.floor(s.time*2.5)){beat=Math.floor(s.time*2.5);sound('grandstand',.65)}
  if(!race){s.raceGate=null;s.raceAngle=null;$('#split').textContent='';return}
  const age=s.time-race.start;s.raceAngle=age*2*Math.PI/Circuit.lapTime;
  s.raceGate=race.gate;const goal=Circuit.pos(race.gate*Math.PI/8);
  const offset=Circuit.trackDistance(p);
  if(distance(p,goal)<12&&offset<9)race.gate++;
  $('#split').textContent='  '+Math.max(0,Circuit.lapTime-age).toFixed(1)+' s · Gate '+Math.min(16,race.gate)+'/16';
  if(age>=Circuit.lapTime||race.car!==s.driven||!here||race.gate>16||offset>18){
   const win=race.gate>16&&age<Circuit.lapTime;if(win)credits+=2*race.stake+(race.stake?0:25);
   toast(win?'Race won · +₡'+(race.stake||25):'Race lost · −₡'+race.stake,4);race=null;persist();sound('finish')
  }
 }
 function stationHere(){return !s.boat&&!s.swim&&!s.chute&&!s.driven&&!s.aircraft&&p.lift<1&&AirportArt.stations.find(st=>distance(p,st)<3.4)}
 $('#metroRide').onclick=()=>{
  const from=stationHere();if(!from)return;
  clearInput();phase='city-chat';
  panel('chat','<div class="eyebrow">KURO BAY METRO</div><h2>'+from.name+'</h2><p>Choose a destination. City rail travel is free.</p>',[
   ...AirportArt.stations.filter(st=>st!==from).map(st=>[st.name,()=>{
    p.x=st.x;p.z=st.z;p.vx=p.vz=p.vy=p.lift=0;persist();resumeCity();sound('discovery');toast('Arrived · '+st.name)
   }]),['Leave station',resumeCity]])
 };
 function checkPlaces(){$('#metroRide').hidden=!stationHere();if(p.lift>4)return;const apron=p.x>=-504&&p.x< -288&&p.z< -345;if(apron&&!apronAlert&&!s.aircraft){apronAlert=true;const lit=Math.sin(s.time*.8)>.12;if(lit)bureau.report(2,'Apron beacon triggered');else toast('Airside · aircraft available',3)}if(!apron)apronAlert=false;let dirty=false;for(const v of places)if(distance(p,v)<8.2&&!discovered.has(v.id)){discovered.add(v.id);sound('discovery');toast('Discovered  /  '+v.name,3);dirty=true}
 if((health<100||kits<3)&&!bureau.status().stars&&distance(p,known('medical'))<6){kits=3;health=100;vitals();persist();toast('Treated at Tidecross · full health',3)}
 const active=goal();if(!underway()&&active&&distance(p,active)<7){if(job){credits+=250;deliveries++;job=null;sound('finish');toast('Delivery complete  /  +250 credits',3.5)}else{sound('discovery',.6);toast('Arrived  /  '+active.name)}atlasTarget=null;dirty=true}if(dirty)persist()}
 function chartBounds(w,h){const east=Math.max(360,p.x+45);return {cx:(east-750)/2,f:Math.min(w/(east+750),h/915)}}
 function drawMap(canvas,full,selection){const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,f=full?chartBounds(w,h).f:1.58,cx=full?chartBounds(w,h).cx:p.x,cz=full?0:p.z,xy=(x,z)=>[(x-cx)*f+w/2,(cz-z)*f+h/2],pt=(x,z,col,rad)=>{const [a,b]=xy(x,z);g.fillStyle=col;g.beginPath();g.arc(a,b,rad,0,Math.PI*2);g.fill()};g.fillStyle='#12232c';g.fillRect(0,0,w,h);let xedge=xy(303,0)[0];g.fillStyle='#17434f';g.fillRect(xedge,0,w-xedge,h);g.lineWidth=full?3.3:4.5;g.strokeStyle='#455962';g.beginPath();for(let n=-10;n<=4;n++){g.moveTo(...xy(n*72,-432));g.lineTo(...xy(n*72,432))}for(let n=-6;n<=6;n++){g.moveTo(...xy(-720,n*72));g.lineTo(...xy(302,n*72))}g.stroke();g.fillStyle='#2a514a';let garden=xy(-204,-85);g.fillRect(...garden,48*f,48*f);
 const rect=(x,z,width,depth,color)=>{const [a,b]=xy(x,z);g.fillStyle=color;g.fillRect(a,b,width*f,depth*f)};
 const estate=Estate.grounds;
 rect(estate.x,estate.z,estate.width,estate.depth,'#665344');
 rect(-211,418,62,53,'#a78763');rect(-209,348,65,25,'#a78763');
 rect(Estate.gate.x-7,Estate.gate.z+2,14,4,'#eac277');
 const inlet=Estate.inlet,runway=Estate.runway;
 rect(inlet.west,432,inlet.east-inlet.west,432-inlet.mouth-12,'#216577');
 rect(runway.west,runway.z+runway.width/2,runway.east-runway.west,runway.width,'#65747d');
 rect(runway.west,runway.z+1,runway.east-runway.west,2,'#bac9cf');
 for(const pad of Estate.pads){rect(pad.x-9,pad.z+9,18,18,'#827958');pt(pad.x,pad.z,'#ffe2a0',full?2:3)}
 rect(-72,126,375,36,'#216577');for(let x=0;x<=288;x+=72)rect(x-7,144,14,72,'#83939a');
 for(const b of Waterfront.fleet)pt(b.x,b.z,'#ffd79e',full?2.8:4);
 rect(72,432,216,144,'#354a47');rect(80,413,198,18,'#7c8982');rect(134,383,19,94,'#5c6c65');rect(-503,-288,215,143,'#364d53');rect(-501,-392,211,23,'#75878a');rect(-404,-302,78,41,'#67958c');for(const a of Aviation.fleet)pt(a.x,a.z,'#a7ffe2',full?2.8:4);
 g.strokeStyle='#eca976';g.lineWidth=full?2:4;g.beginPath();for(let i=0;i<=120;i++){const v=Circuit.pos(i*Math.PI/60);if(i)g.lineTo(...xy(v.x,v.z));else g.moveTo(...xy(v.x,v.z))}g.stroke();
 g.strokeStyle='#40c4bb';g.lineWidth=full?1.8:2;g.beginPath();AirportArt.stations.forEach((st,i)=>{const v=xy(st.x,st.z);if(i)g.lineTo(...v);else g.moveTo(...v)});g.stroke();for(const st of AirportArt.stations)pt(st.x,st.z,'#adfff4',3);
 const target=selection||goal();if(target){g.strokeStyle='#c6ff39';g.lineWidth=1.6;g.setLineDash([4,5]);g.beginPath();g.moveTo(...xy(p.x,p.z));g.lineTo(...xy(target.x,target.z));g.stroke();g.setLineDash([])}
 for(let v of places){const [x,y]=xy(v.x,v.z);g.fillStyle=v.color;g.beginPath();g.arc(x,y,full?6.4:4.5,0,Math.PI*2);g.fill();if(full){g.fillStyle='#0d222b';g.font='bold 9px monospace';g.textAlign='center';g.fillText(v.mark,x,y+3.1)}}
 for(const u of bureau.units)pt(u.x,u.z,'#ff687e',full?4.2:5);if(!full)for(const c of model.parked)pt(c.x,c.z,'#e9be75',2.8);const [x,y]=xy(p.x,p.z);g.save();g.translate(x,y);g.rotate(p.yaw);g.fillStyle='#d1ff4f';g.strokeStyle='#152622';g.lineWidth=1.5;g.beginPath();g.moveTo(0,-9);g.lineTo(6,6);g.lineTo(0,3);g.lineTo(-6,6);g.closePath();g.fill();g.stroke();g.restore();g.fillStyle='#d5e2e1';g.textAlign='left';g.font='bold 12px monospace';g.fillText('N',9,16)}
 function hudGoal(){const active=goal(),box=$('#waypointFloat');if(!active){box.hidden=true;return}const v=Renderer.project([active.x,3.1,active.z]);if(!v){box.hidden=true;return}const cam=Renderer.camera;let u=v[0]/cam.w,w=v[1]/cam.h;box.hidden=u<.06||u>.83||w<.1||w>.76;if(!box.hidden){box.style.left=u*100+'%';box.style.top=w*100+'%';box.querySelector('span').textContent=Math.round(distance(p,active))+' m'}}
 function refresh(force=false){nearest=closestCar();const c=s.driven,v=goal(),kind=c?(c.name||model.types[c.kind].name):'On foot';$('#districtName').textContent=KuroMap.area(p.x,p.z);$('#wallet').textContent='₡ '+credits;$('#travelMode').textContent=c?kind.toUpperCase():'ON FOOT';$('#vehicleSpeed').textContent=c?Math.round(Math.abs(c.v)*3.6)+' km/h':pressed.has('shift')&&p.anim>.4?'Sprinting':'Free roam';$('#cityGoal').textContent=v?(job?'Delivery · ':'')+v.name+' · '+Math.round(distance(p,v))+' m':discovered.size+' / '+places.length+' landmarks';
 updateActions();
 let b=$('#useCar');b.hidden=!c&&!nearest;b.textContent=c?'E  ·  Exit vehicle':nearest?'E  ·  '+(nearest.moving?'Take ':'Drive ')+(nearest.name||nearest.car?.name||model.types[nearest.kind].name):'';if(touch)b.textContent=b.textContent.replace('E  ·  ','');$('#controlLine').textContent=c?'WASD  DRIVE  ·  H  HORN  ·  M  MAP':'WASD  MOVE  ·  T  TALK  ·  1–3  GEAR  ·  J  FIRE  ·  M  MAP';$('#runTouch').textContent=c?'Horn':'Sprint';$('#jumpTouch').textContent=c?'Brake':'Jump';drawMap($('#radar'),false);if(s.time>=toastEnd)$('#cityToast').textContent='';if(!force)hudGoal();
 const air=s.aircraft,near=!s.driven&&nearestAircraft();const deck=$('#flightDeck');deck.hidden=!air;
 if(air){const heading=(Math.round(air.yaw*180/Math.PI)%360+360)%360;$('#flightHeading').textContent=String(heading).padStart(3,'0')+'°';$('#flightAlt').textContent=Math.round(air.y)+' m';$('#flightThrottle').value=air.power;$('#flightPhase').textContent=air.y<.25?(!Aviation.rotorcraft(air)&&air.v>19?'ROTATE':'GROUND'):air.vy>1?'CLIMB':air.vy< -1?'DESCENT':Aviation.rotorcraft(air)&&air.v<2?'HOVER':'CRUISE'}
 if(air){$('#viewFlight').textContent=s.survey?'View · Overhead':'View · Chase';$('#viewFlight').setAttribute('aria-pressed',String(!!s.survey))}
 if(air||near){b.hidden=!!air&&(air.y>.25||air.v>3);b.textContent=air?'E · Exit aircraft':'E · Board '+near.name}
 if(air){$('#travelMode').textContent=air.name.toUpperCase();$('#vehicleSpeed').textContent=Math.round(air.v*3.6)+' km/h';$('#cityGoal').textContent='ALT '+Math.round(air.y)+' m  ·  THR '+Math.round(air.power*100)+'%';$('#controlLine').textContent='W/S THROTTLE · A/D TURN · SPACE CLIMB · SHIFT DESCEND · V VIEW';if(airArmed()){$('#fireTouch').hidden=false;$('#fireTouch').textContent=touch?'Fire':'J · '+(air.kind==='fighter'?'Nova cannon':'Arc emitter');if(!touch)$('#controlLine').textContent+=' · J FIRE'}$('#jumpTouch').textContent='Climb';$('#runTouch').textContent='Descend';$('#equip').hidden=$('#talkNpc').hidden=true}
 if(air&&air.y>2){b.hidden=false;b.textContent='E · Bail out'}
 if(!air&&!c){const vessel=(s.swim||!Waterfront.deck(p.x,p.z))&&Waterfront.nearby(p);if(s.boat||vessel||s.chute){b.hidden=false;b.textContent=s.chute?(s.chute.open?'Canopy open':'E · Deploy parachute'):s.boat?'E · Enter water':'E · Board '+vessel.name}
 if(s.boat||s.swim||s.chute){$('#travelMode').textContent=s.boat?.name||(s.swim?'Swimming':s.chute.open?'Parachuting':'Freefall');$('#vehicleSpeed').textContent=s.boat?Math.round(Math.abs(s.boat.v)*3.6)+' km/h':s.chute?Math.round(p.lift)+' m':'Riverglass';$('#controlLine').textContent=s.chute?'A/D TURN · W DIVE · S FLARE · E DEPLOY':s.boat?'W/S THROTTLE · A/D HELM · E EXIT':'WASD SWIM · APPROACH BANK TO CLIMB OUT'}}
 if(!s.driven&&p.x>75&&p.z>=275&&p.z<315){$('#cityGoal').textContent='Motor pool ahead · flight deck beyond'}
 else if(p.x< -315&&p.x> -410&&p.z< -284&&p.z> -347&&!s.driven){$('#cityGoal').textContent=p.z>-303?'Departures · main entrance':p.z>-333?'Concourse · gates straight ahead':Math.sin(s.time*.8)>.12?'Apron beacon · scanning':'Apron beacon · clear'}}
 function updateActions(){
  const door=wardDoor(),button=$('#wardAction');button.hidden=!door;
  if(door)button.textContent=(touch?'':'T · ')+(Estate.doors.includes(door)?(door.target?'Close ':'Open ')+door.name:door===Lantern.contact?'Meet Mika':door===Estate.suite?'Rest and save':door===Estate.garage?'Store vehicle':door.name);
  const brief=$('#storyBrief');brief.hidden=story==='done'||(!underway()&&distance(p,Lantern.contact)>90&&story!=='failed');
  if(!brief.hidden)brief.querySelector('span').textContent=story==='delivery'&&!s.driven?'Pick up a road vehicle, then drive to East Quay.':Lantern.lines[story];

  if(s.time>damageUntil)$('#vitals').classList.remove('hit');const spot=scenicStop();$('#takePostcard').hidden=!spot||postcards.has(spot.id);const h=bureau.status();$('#heatBar').hidden=!h.stars;$('#heatStars').textContent='★'.repeat(h.stars)+'☆'.repeat(5-h.stars);
  $('#heatLabel').textContent=h.capture>.2?'DETAINING  '+Math.round(h.capture/4*100)+'%':h.search?'SEARCHING  '+h.remaining+'s':'IN PURSUIT';
  $('#app').classList.toggle('armed',Boolean(s.weapon&&!s.driven));$('#crosshair').hidden=!s.weapon||!!s.driven;
  $('#equip').hidden=!!s.driven;$('#equip').textContent=gear[s.weapon];$('#equip').title='Cycle equipment (1–3)';
  $('#fireTouch').textContent='Fire';$('#fireTouch').hidden=!touch||!s.weapon||!!s.driven;
  closestLocal=!s.aircraft&&!s.driven&&nearbyLocal();$('#talkNpc').hidden=!closestLocal||!!door;$('#talkNpc').textContent=touch?'Talk':'T · Talk';
 }
 function frame(dt,t){if(!ready||phase!=='city')return;s.time+=dt;let left=dt;while(left>.00001&&!s.down){const sub=Math.min(1/36,left);StreetPhysics.rebuild(model,bureau.units,p,s.driven,!!s.aircraft);motion(sub);if(s.down)return;if(!s.driven&&!s.aircraft)StreetPhysics.put(p,p,-1);model.update(sub,p,s);bureau.tick(sub);left-=sub}if(s.down)return;replenishPits();circuitFrame();checkPlaces();storyTick();
 const raw=(t-(s.lastRender||t))/1000;s.lastRender=t;if(raw>.001&&raw<.25){slow=slow*.94+raw*.06;qualityTime+=dt;if(qualityTime>1.5){qualityTime=0;if(slow>.031)s.scale=Math.max(.58,s.scale-.10);else if(slow<.018)s.scale=Math.min(1,s.scale+.04)}}
 $('#world').style.setProperty('--sky',((s.look/(Math.PI*2))*110+50)+'%');model.render(s);ImpactFX.frame(dt);if(airArmed()){const a=airTrajectory(),aim=Renderer.project([a.from[0]+a.sn*a.max,a.from[1]+a.slope*a.max,a.from[2]+a.cs*a.max]),cam=Renderer.camera,marker=$('#airAim');marker.hidden=!aim||aim[0]<0||aim[1]<0||aim[0]>cam.w||aim[1]>cam.h;if(!marker.hidden){marker.style.left=100*aim[0]/cam.w+'%';marker.style.top=100*aim[1]/cam.h+'%'}}else $('#airAim').hidden=true;uiTime-=dt;saving+=dt;if(uiTime<=0){uiTime=.12;streetAudio();refresh()}if(saving>4){saving=0;persist()}}
 function atlas(){phase='city-map';NeonAudio.flight(null,0,0);clearInput();NeonAudio.motion(0,0,0,false);NeonAudio.scene('pause');const active=goal();panel('atlas','<div class="eyebrow"><b></b>KURO BAY</div><h2>City <span>atlas</span></h2><p class="atlas-sub">'+(job?'Courier run · Deliver to '+known(job).name:'Select a pin or search. Lime arrow: you · Gold dots: boats · Teal line: metro.')+'</p><div class="atlas-grid"><canvas id="atlasCanvas" class="atlas-chart" width="520" height="450" aria-label="Kuro Bay street map"></canvas><div class="atlas-list"><input id="placeSearch" type="search" aria-label="Search destinations" placeholder="Search places or districts"><div class="landmarks">'+places.slice().sort((a,b)=>distance(p,a)-distance(p,b)).map(v=>'<button data-place="'+v.id+'" class="'+(active===v?'selected':'')+'"><i style="color:'+v.color+'">'+v.mark+'</i>'+v.name+(discovered.has(v.id)?'<small>✓</small>':'')+'</button>').join('')+'</div></div></div><div class="atlas-selection"><strong id="placeInfo" aria-live="polite">Choose a destination</strong><button disabled id="mapPin">Set waypoint</button><button disabled id="mapTravel">Travel here</button></div><div class="map-stats"><span>'+discovered.size+' / '+places.length+' DISCOVERED</span><span>'+postcards.size+' / 5 POSTCARDS</span><span>'+deliveries+' DELIVERIES</span></div>',[['Return to city',resumeCity],[job?'Cancel delivery':'Take courier job · ₡250',()=>{if(underway()){resumeCity();toast('Finish Last Light first');return}if(job){job=null;atlasTarget=null;toast('Delivery cancelled')}else{let other=places.filter(v=>distance(p,v)>65);job=other[deliveries%other.length].id;atlasTarget=null;sound('discovery');toast('Package collected  /  '+known(job).name,3.2)}persist();resumeCity()}]]);
 modal.classList.add('atlas');const chart=$('#atlasCanvas'),rows=$$('[data-place]');let selected=null;
 const travelOK=()=>!job&&!underway()&&!race&&!bureau.status().stars&&!s.aircraft&&!s.driven&&!s.boat&&!s.chute&&!s.roof&&!s.swim;
 function select(v){selected=v;for(const row of rows)row.classList.toggle('selected',row.dataset.place===v.id);
 $('#placeInfo').textContent=v.name+' · '+Math.round(distance(p,v))+' m';
 $('#mapPin').disabled=!!job||underway();$('#mapTravel').disabled=!travelOK();
 $('#dialogBody .atlas-sub').textContent=travelOK()?'Set a waypoint to explore on foot, or travel directly.':'Direct travel is available on foot in free roam without a pursuit.';
 drawMap(chart,true,v)}
 for(const row of rows)row.onclick=()=>select(known(row.dataset.place));
 $('#placeSearch').oninput=e=>{const query=e.target.value.trim().toLowerCase();for(const row of rows){const v=known(row.dataset.place);row.hidden=![v.name,v.area,v.keywords].join(' ').toLowerCase().includes(query)}if(!Array.from(rows).some(row=>!row.hidden))$('#placeInfo').textContent='No matching places';else if(!selected)$('#placeInfo').textContent='Choose a destination'};
 chart.onclick=e=>{const r=chart.getBoundingClientRect(),{cx,f}=chartBounds(chart.width,chart.height),x=cx+((e.clientX-r.left)/r.width-.5)*chart.width/f,z=(.5-(e.clientY-r.top)/r.height)*chart.height/f;
 const nearest=places.reduce((a,b)=>distance(a,{x,z})<distance(b,{x,z})?a:b);if(distance(nearest,{x,z})*f<18)select(nearest)};
 $('#mapPin').onclick=()=>{if(!selected)return;atlasTarget=selected.id;persist();resumeCity();toast('Waypoint · '+selected.name)};
 $('#mapTravel').onclick=()=>{if(!selected||!travelOK())return;let spot=null;
 for(let r=0;r<=24&&!spot;r+=2)for(let k=0;k<8;k++){const x=selected.x+r*Math.cos(k*Math.PI/4),z=selected.z+r*Math.sin(k*Math.PI/4);if(model.free(x,z,.55)&&!Waterfront.water(x,z)&&!model.parked.some(c=>Math.hypot(x-c.x,z-c.z)<3)){spot={x,z};break}}
 if(!spot){$('#placeInfo').textContent='Arrival blocked · set a waypoint instead';return}
 Object.assign(p,spot,{lift:0,vx:0,vz:0,vy:0});atlasTarget=null;resumeCity();checkPlaces();persist();refresh(true);toast('Arrived · '+selected.name)};
 if(active)select(active);else drawMap(chart,true)}
 function cancel(){if(modalKind==='city-guide')pauseCity();else resumeCity()}
 modal.addEventListener('close',()=>{if(modalKind!=='atlas')modal.classList.remove('atlas')});
 $('#takePostcard').onclick=postcard;$('#revive').onclick=recover;$('#explore').onclick=launch;$('#equip').onclick=()=>equip();$('#talkNpc').onclick=talk;$('#fireTouch').onclick=fire;$('#atlasOpen').onclick=$('#radarButton').onclick=atlas;$('#cityPause').onclick=pauseCity;$('#useCar').onclick=accessCar;
 $('#wardAction').onclick=wardUse;
 const changeView=()=>{if(s.aircraft){s.survey=!s.survey;refresh(true);persist()}};$('#viewFlight').onclick=changeView;
 const actionable=['k','b','v','w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift',' ','q','r','e','f','m','p','escape','h','1','2','3','t','j'];
 addEventListener('keydown',e=>{if(page!=='city'||s.down)return;const k=e.key.toLowerCase();if(modal.open){if(k==='m'&&e.target?.id!=='placeSearch'&&!e.repeat&&modalKind==='atlas'){e.preventDefault();resumeCity()}return}if(!actionable.includes(k))return;e.preventDefault();if(!e.repeat){if(['1','2','3'].includes(k)){equip(Number(k)-1);return}if(k==='k'){bandage();return}if(k==='b'){postcard();return}if(k==='v'){changeView();return}if(k==='j'){fire();return}if(k==='t'){if(wardDoor())wardUse();else talk();return}if(k==='m'){atlas();return}if(k==='p'||k==='escape'){pauseCity();return}if(k==='e'||k==='f'){accessCar();return}if(k==='h'&&s.driven)sound('horn');if(k===' '&&!s.driven)jump()}pressed.add(k)});
 addEventListener('keyup',e=>pressed.delete(e.key.toLowerCase()));const world=$('#world');world.addEventListener('pointerdown',e=>{if(page!=='city'||phase!=='city')return;world.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0}});world.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;drag.moved+=Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y);s.look-=(e.clientX-drag.x)*.006;s.pitch=clamp(s.pitch+(e.clientY-drag.y)*.004,-.22,.9);drag.x=e.clientX;drag.y=e.clientY;lookLock=1.3});
 world.addEventListener('pointerup',e=>{if(drag&&drag.moved<6&&e.button===0&&(s.weapon||airArmed())&&e.pointerType!=='touch')fire()});world.addEventListener('lostpointercapture',()=>{drag=null});
 const joy=$('#stick');function joystick(e){const rect=joy.getBoundingClientRect(),dx=(e.clientX-rect.left-rect.width/2)/(rect.width*.38),dy=(e.clientY-rect.top-rect.height/2)/(rect.height*.38),len=Math.max(1,Math.hypot(dx,dy));stick.x=dx/len;stick.y=dy/len;joy.querySelector('i').style.transform='translate('+stick.x*22+'px,'+stick.y*22+'px)'}
 joy.onpointerdown=e=>{e.preventDefault();stickPointer=e.pointerId;joy.setPointerCapture(e.pointerId);joystick(e)};joy.onpointermove=e=>{if(stickPointer===e.pointerId)joystick(e)};joy.onlostpointercapture=()=>{stick.x=stick.y=0;stickPointer=null;joy.querySelector('i').style.transform=''};
 for(const [id,key] of [['runTouch','shift'],['jumpTouch',' ']]){let b=$('#'+id);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);pressed.add(key);if(key===' '&&!s.driven)jump();if(key==='shift'&&s.driven)sound('horn')};b.onlostpointercapture=()=>pressed.delete(key)}
 const suspend=()=>{if(page==='city'&&phase==='city')pauseCity()};addEventListener('blur',suspend);document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});addEventListener('pagehide',()=>{if(ready)persist()});return {enter,frame,cancel}
})();
