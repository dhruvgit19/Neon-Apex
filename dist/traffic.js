// Each traffic step reserves its swept path against the same oriented hulls used by player vehicles.
const StreetPhysics=(()=>{
 const dimensions=[[1.34,2.13],[1.06,2.5],[1.13,2.88],[1.32,4.25],[.43,1.36],[1.06,2.3],[1.65,3.45],[1.14,2.38],[.97,2.19],[1.14,2.49],[1.27,3.22]];
 const buckets=new Map(),entries=new Map(),size=14;
 function hull(p,kind=p.kind){
  const [w,d]=dimensions[kind]||[.38,.38];
  return {x:p.x,z:p.z,c:Math.cos(p.yaw||0),s:Math.sin(p.yaw||0),w,d,r:Math.hypot(w,d)};
 }
 function overlaps(a,b){
  const x=b.x-a.x,z=b.z-a.z;
  if(Math.abs(x)>a.r+b.r||Math.abs(z)>a.r+b.r)return false;
  const cos=Math.abs(a.c*b.c+a.s*b.s),sin=Math.abs(a.c*b.s-a.s*b.c);
  return Math.abs(x*a.c-z*a.s)<a.w+cos*b.w+sin*b.d &&
   Math.abs(x*a.s+z*a.c)<a.d+sin*b.w+cos*b.d &&
   Math.abs(x*b.c-z*b.s)<b.w+cos*a.w+sin*a.d &&
   Math.abs(x*b.s+z*b.c)<b.d+sin*a.w+cos*a.d;
 }
 const key=(x,z)=>(x+128)*512+z+128;
 function put(o,p,kind){const h=hull(p,kind),k=key(Math.floor(h.x/size),Math.floor(h.z/size));remove(o);let bucket=buckets.get(k);if(!bucket)buckets.set(k,bucket=new Map());bucket.set(o,h);entries.set(o,k)}
 function remove(o){const k=entries.get(o);if(k===undefined)return;const bucket=buckets.get(k);bucket.delete(o);if(!bucket.size)buckets.delete(k);entries.delete(o)}
 function hit(o,p,kind,margin=0,a=hull(p,kind)){a.d+=margin;a.r+=margin;const x=Math.floor(p.x/size),z=Math.floor(p.z/size);
  for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){const near=buckets.get(key(i,j));if(near)for(const [other,b] of near)if(other!==o&&overlaps(a,b))return other}
  return null;
 }
 function rebuild(model,units,player,car,airborne){
  entries.clear();buckets.clear();for(const o of model.parked)put(o,o,o.kind);for(const o of units)put(o,o,o.kind);
  if(!car&&!airborne)put(player,player,-1);
  for(const a of model.traffic)put(a,model.route(a),a.kind);
 }
 function advance(dt,model,accident){for(const a of model.traffic){
  let speed=a.actual??a.v;
  const sample=t=>model.route(a,t);
  const lead=sample(.7+speed*.55);
  const caution=accident&&(lead.x-accident.x)**2+(lead.z-accident.z)**2<144;
  const target=caution?Math.min(a.v,2):a.v;
  const nextSpeed=Math.max(0,Math.min(a.v,speed+(!bodyFree(model,a,lead)||speed>target?-15:3.5)*dt));
  const step=nextSpeed*dt,next=sample(step);if(!bodyFree(model,a,next)){a.actual=0;continue}
  a.actual=nextSpeed;a.t+=step;put(a,next,a.kind);
 }}
 function bodyFree(model,o,p){
  const h=hull(p,o.kind),limit=h.r+1;
  if(p.x-h.r< -719||p.x+h.r>303||p.z-h.r< -431||p.z+h.r>431)return false;
  if(p.z>=87&&p.z<=129&&p.x>=-75){
   for(const side of [-1,1])for(const end of [-1,1]){
    const x=p.x+side*h.w*h.c+end*h.d*h.s,z=p.z-side*h.w*h.s+end*h.d*h.c;
    if(Waterfront.water(x,z)&&!Waterfront.deck(x,z))return false;
   }
  }
  for(const b of model.nearbyObstacles(p.x,p.z,limit)){if(Math.abs(b.x-p.x)>b.w+limit||Math.abs(b.z-p.z)>b.d+limit)continue;
   if(overlaps(h,b))return false}
  return !hit(o,p,o.kind,0,h);
 }
 function seed(model){entries.clear();buckets.clear();for(const o of model.parked)put(o,o,o.kind);
  for(const a of model.traffic){let p=model.route(a);for(let i=0;i<90&&hit(a,p,a.kind,1);i++){a.t+=3.7;p=model.route(a)}put(a,p,a.kind)}
 }
 return {advance,rebuild,bodyFree,seed,hit,put,remove}
})();
