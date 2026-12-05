// Short-lived effects live in world space, so camera motion does not drag hits across the screen.
const ImpactFX=(()=>{
  const flecks=[], waves=[], tracers=[];
  const cap=(list,limit,count)=>{const excess=list.length+count-limit;if(excess>0)list.splice(0,excess)};
  const between=(lo,hi)=>lo+Math.random()*(hi-lo);
  const project=(x,y,z)=>Renderer.project([x,y,z]);
  const valid=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
  function scatter(x,y,z,n,energy){
    cap(flecks,168,n);
    for(let i=0;i<n;i++){
      const a=between(0,Math.PI*2),speed=between(.6,energy?6:2.6);
      const life=energy?between(.18,.4):between(.24,.54);
      flecks.push({x,y,z,vx:Math.cos(a)*speed,vy:between(.7,energy?4.8:2.6),vz:Math.sin(a)*speed,
        life,max:life,size:between(.025,.063),color:energy?(i%2?'#ffefab':'#ffb26c'):(i%3?'#b03247':'#781f35'),energy});
    }
  }
  function blood(x,y,z){if(Number.isFinite(x+y+z))scatter(x,y,z,9,false)}
  function burst(x,y,z,kind='pulse'){
    if(!Number.isFinite(x+y+z))return;
    cap(waves,24,1);
    const arc=kind==='stun'||kind==='arc'||kind==='ion',blast=kind==='blast'||kind==='rocket'||kind==='flare';
    const life=blast?.40:.22;
    waves.push({x,y,z,life,max:life,r:blast?3.2:1.05,color:arc?'#79e5ff':blast?'#ffb77d':'#eafaad'});
    scatter(x,y,z,blast?18:5,true);
  }
  function beam(from,to,color='#b3efff'){
    if(!valid(from)||!valid(to))return;
    cap(tracers,24,1);tracers.push({from:from.slice(),to:to.slice(),color,life:.135,max:.135});
  }
  function walk(list,dt,draw){
    for(let i=list.length-1;i>=0;i--){const entry=list[i];entry.life-=dt;
      if(entry.life<=0){list.splice(i,1);continue}draw(entry,entry.life/entry.max)}
  }
  function frame(dt){
    if(!flecks.length&&!waves.length&&!tracers.length)return;
    const fx=document.querySelector('#effects'),g=fx.getContext('2d');
    const delta=Number.isFinite(dt)?Math.max(0,Math.min(dt,.1)):0;
    const px=Math.min(2,Math.max(.65,fx.width/(fx.clientWidth||fx.width)));
    g.save();g.lineCap='round';
    walk(tracers,delta,(t,f)=>{
      const a=Renderer.project(t.from),b=Renderer.project(t.to);if(!a||!b)return;
      g.globalCompositeOperation='lighter';g.strokeStyle=t.color;
      g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);
      g.globalAlpha=.16*f;g.lineWidth=6*px;g.stroke();
      g.globalAlpha=.87*f;g.lineWidth=1.65*px;g.stroke();
    });
    walk(waves,delta,(w,f)=>{
      const p=project(w.x,w.y,w.z);if(!p)return;
      const radius=Math.min(150*px,Math.max(1.4*px,w.r*(1-f+.11)*p[2]));
      g.strokeStyle=w.color;g.globalCompositeOperation='lighter';g.globalAlpha=f*.86;
      g.lineWidth=Math.max(.75,px*f*2.1);g.beginPath();g.arc(p[0],p[1],radius,0,Math.PI*2);g.stroke();
      if(f>.57){g.fillStyle=w.color;g.globalAlpha=(f-.57)*.86;g.beginPath();g.arc(p[0],p[1],radius*.66,0,Math.PI*2);g.fill()}
    });
    walk(flecks,delta,(v,f)=>{
      v.x+=delta*v.vx;v.y+=delta*v.vy;v.z+=delta*v.vz;v.vy-=delta*9;
      if(v.y<.02){v.y=.02;v.vx=v.vy=v.vz=0}
      const p=project(v.x,v.y,v.z);if(!p)return;
      const tail=project(v.x-v.vx*.028,v.y-v.vy*.028,v.z-v.vz*.028);
      g.globalCompositeOperation=v.energy?'lighter':'source-over';g.globalAlpha=Math.min(1,f*2)*.94;
      g.strokeStyle=v.color;g.lineWidth=Math.max(.88*px,Math.min(5.2*px,p[2]*v.size));
      g.beginPath();g.moveTo(tail?tail[0]:p[0],tail?tail[1]:p[1]);g.lineTo(p[0]+.16,p[1]+.16);g.stroke();
    });
    g.restore();
  }
  function clear(){flecks.length=waves.length=tracers.length=0}
  return {blood,burst,beam,frame,clear}
})();
