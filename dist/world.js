'use strict';
// Sample the spline by travelled distance so bends do not alter vehicle speed.
const Track=(()=>{
 const knots=[[0,0],[2,195],[-58,310],[-7,410],[140,441],[255,385],[298,286],[224,185],[259,87],[286,-11],[218,-105],[73,-131]];
 const pts=[],arc=[0];let length=0;
 for(let i=0;i<knots.length;i++){
  const [a,b,c,d]=[-1,0,1,2].map(k=>knots[(i+k+knots.length)%knots.length]);
  for(let j=0;j<60;j++){let t=j/60;pts.push([0,1].map(n=>.5*(2*b[n]+(c[n]-a[n])*t+(2*a[n]-5*b[n]+4*c[n]-d[n])*t*t+(3*b[n]-3*c[n]+d[n]-a[n])*t*t*t)))}
 }
 pts.push(pts[0]);for(let i=1;i<pts.length;i++){length+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);arc.push(length)}
 const wrap=s=>(s%length+length)%length;
 function at(s,x=0,h=0){s=wrap(s);let a=0,b=pts.length-1;while(b-a>1){let m=(a+b)>>1;if(arc[m]<=s)a=m;else b=m}
 const p=pts[a],q=pts[b],l=arc[b]-arc[a],f=(s-arc[a])/l,dx=(q[0]-p[0])/l,dz=(q[1]-p[1])/l,k=s/length*2*Math.PI,bank=.075*Math.sin(3*k)+.045*Math.sin(5*k);
 return {x:p[0]+(q[0]-p[0])*f+dz*x,y:4*Math.sin(2*k)+2*Math.sin(5*k)+bank*x+h,z:p[1]+(q[1]-p[1])*f-dx*x,dx,dz,bank}}
 const pads=[.09,.32,.56,.81].map((f,i)=>({s:length*f,x:[-3.8,3.4,-1.8,3.7][i]}));
 return {at,length,wrap,pts,pads}
})();
const paintSets=[['Acid Lime','#91b627','#ceff54'],['Ion Blue','#28809b','#63e3ff'],['Solar Flare','#be582c','#ffbe56'],['Ultra Violet','#7350a6','#d695ff']];
const Renderer=(()=>{
 const canvas=document.querySelector('#world'), hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255),mul=(a,f)=>a.map(v=>v*f),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>mul(v,1/(Math.hypot(...v)||1));
 const axis=[[1,0,0],[0,1,0],[0,0,1]],zero=[0,0,0],fog=[.071,.133,.174];let gl,ctx,program,loc={},ready=false,cam,queue=[],world=[],cars=[],ghostCar,thrust,stage,shadow;
 class Mesh{
  constructor(){this.v=[];this.faces=[];this.mat=0}
  tri(a,b,c,col,uv=[[0,1],[1,1],[1,0]]){if(!gl){this.faces.push({points:[a,b,c],col,mat:this.mat});return}let i=0;for(let p of [a,b,c])this.v.push(...p,...col,this.mat,...uv[i++])}
  quad(a,b,c,d,col){if(!gl){this.faces.push({points:[a,b,c,d],col,mat:this.mat});return}this.tri(a,b,c,col);this.tri(a,c,d,col,[[0,1],[1,0],[0,0]])}
  box(x,y,z,w,h,l,col){const p=(a,b,c)=>[x+a*w/2,y+b*h,z+c*l/2];
   this.quad(p(-1,1,-1),p(1,1,-1),p(1,1,1),p(-1,1,1),col);
   for(let s of [-1,1]){this.quad(p(-1,0,s),p(1,0,s),p(1,1,s),p(-1,1,s),mul(col,s>0?.86:.73));this.quad(p(s,0,-1),p(s,0,1),p(s,1,1),p(s,1,-1),mul(col,s>0?.59:.70))}}
  bake(){this.v=new Float32Array(this.v);this.count=this.v.length/9;if(gl){this.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,this.v,gl.STATIC_DRAW);this.v=null}return this}
 }
 const point=(s,x,h=0)=>{const p=Track.at(s,x,h);return [p.x,p.y,p.z]};
 function car(paint){const m=new Mesh(),base=hex(paint[1]),stripe=hex(paint[2]),dark=hex('#1d2931'),metal=hex('#74858a'),glass=hex('#385d70'),light=hex('#ff333e'),ion=hex('#52daff');
 function hull(rows,colors){const ring=([z,w,b,t])=>[[-w,b,z],[-w*.82,t,z],[w*.82,t,z],[w,b,z]];let r=ring(rows[0]);m.quad(...r,dark);for(let i=1;i<rows.length;i++){const q=ring(rows[i]);for(let k=0;k<3;k++)m.quad(r[k],r[k+1],q[k+1],q[k],colors[k]);r=q}m.quad(...r,dark)}
 hull([[-2.72,1.32,.19,.66],[-1.71,1.58,.11,.87],[.91,1.32,.20,.88],[2.61,.79,.24,.52]],[mul(base,.66),base,mul(base,.8)]);
 hull([[-1.52,.87,.79,.83],[-.73,.76,.85,1.43],[.37,.69,.87,1.45],[1.4,.79,.75,.81]],[glass,hex('#263643'),hex('#437583')]);
 for(let s of [-1,1]){const p=(x,y,z)=>[s*x,y,z];m.quad(p(.91,.48,2.16),p(1.37,.70,1.17),p(1.84,.93,-1.4),p(1.25,.96,-2.39),mul(base,1.16));m.quad(p(1.84,.93,-1.4),p(1.25,.96,-2.39),p(1.41,.2,-2.48),p(1.83,.25,-1.33),dark);m.quad(p(1.33,.98,-1.72),p(1.46,.98,-1.58),p(1.26,.86,.6),p(1.17,.85,.92),stripe);
 m.box(s*.99,.74,-2.06,.15,.65,.30,dark);m.box(s*1.55,1.31,-2.22,.10,.27,.6,base);
 m.box(s*.92,.14,-2.67,.7,.42,.31,metal);m.box(s*.92,.19,-2.845,.57,.28,.06,ion);m.box(s*.92,.25,-2.886,.34,.13,.03,[.86,1,1]);m.box(s*.86,.62,-2.74,.92,.1,.09,light);m.box(s*.78,.5,2.07,.34,.08,.39,ion)}
 for(let k of [-1,1]){for(let j=0;j<6;j++)m.box(k*(.60+j*.102),.23,-2.895,.024,.19,.028,dark);m.box(k*.53,.70,-2.68,.4,.044,.07,[1,.68,.60]);m.box(k*.38,1.44,-.65,.10,.016,.65,stripe);m.box(k*1.10,.54,-2.73,.33,.04,.08,metal)}
 m.box(0,.25,-2.72,.80,.18,.11,dark);for(let i=0;i<8;i++)m.box(-.33+i*.095,.25,-2.79,.029,.14,.05,metal);
 m.box(0,1.36,-2.22,3.18,.09,.5,dark);m.box(0,1.45,-2.19,3.12,.025,.11,stripe);m.box(0,.62,-2.75,.87,.06,.07,light);for(let i=0;i<5;i++)m.box(0,.86,-1.39-i*.13,1,.05,.066,metal);return m.bake()}
 function buildWorld(){const L=Track.length,N=Math.ceil(L/4),step=L/N;let seed=217;const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};const teal=hex('#52dce5'),lime=hex('#bded39'),steel=hex('#485862'),road=hex('#26323c');
 for(let start=0;start<N;start+=12){const m=new Mesh(),band=(s,t,x,xx,h,c)=>m.quad(point(s,x,h),point(s,xx,h),point(t,xx,h),point(t,x,h),c);for(let i=start;i<Math.min(N,start+12);i++){let s=i*step,t=s+step;band(s,t,-8.7,8.7,0,i%8===0?mul(road,1.04):road);
 for(let k of [-1,1]){band(s,t,k*7.6,k*7.76,.025,[.66,.72,.75]);band(s,t,k*7.96,k*8.64,.035,i%4<2?[.43,.51,.54]:[.17,.21,.24]);m.quad(point(s,k*8.72,-2),point(t,k*8.72,-2),point(t,k*8.72,.64),point(s,k*8.72,.64),steel);band(s,t,k*8.63,k*8.93,.65,i%5===0?teal:[.22,.29,.33]);if(i%4===0)band(s,t,k*2.8,k*2.86,.018,[.42,.49,.54]);
 if(i%11===0){for(let j=0;j<5;j++){let at=s+j*.62,xx=k*(6.2+j*.095);band(at,at+1.8,xx,xx+k*(.13+j*.03),.022,[.18,.30,.35])}const p=point(s,k*9.5);m.box(...p,.24,7,.24,steel);m.box(p[0],p[1]+7,p[2],1.85,.16,.51,[.63,.92,.99])}
 }if(i%26===0){let p=point(s,0,-18);m.box(...p,4,17,5,steel)}
 if(i===0){for(let col=0;col<16;col++)for(let j=0;j<2;j++)band(j,j+1,-8+col,-7+col,.05,(j+col)%2?road:[.86,.90,.91])}
 if(i%71<3){const c=i%142<71?lime:teal;for(let k of [-1,1]){let p=point(s,k*9.1);m.box(...p,.78,9.5,1.01,steel);m.box(p[0],p[1]+3,p[2],.80,3.8,1.03,c)}
 let a=point(s,-9.25,9.5),b=point(s,9.25,9.5),d=point(s+.85,-9.25,9.5),e=point(s+.85,9.25,9.5);m.quad(a,b,e,d,steel);m.quad(a,b,[b[0],b[1]+.65,b[2]],[a[0],a[1]+.65,a[2]],c)}
 for(const pad of Track.pads)if(pad.s>=s&&pad.s<t){band(pad.s,pad.s+13,pad.x-1.9,pad.x+1.9,.048,hex('#176269'));for(let j=0;j<4;j++)for(let k of [-1,1]){let z=pad.s+j*3; m.quad(point(z,pad.x+k*1.75,.061),point(z+.8,pad.x+k*1.75,.061),point(z+2.4,pad.x,.061),point(z+1.5,pad.x,.061),teal)}}
 }world.push({mesh:m.bake(),pos:point((start+5)*step,0),radius:39})}
 for(let gx=-10;gx<=18;gx++)for(let gz=-10;gz<=23;gz++){const x=gx*28+rand()*9,z=gz*28+rand()*9;if(rand()<.15||Track.pts.some((p,i)=>i%5===0&&Math.hypot(x-p[0],z-p[1])<29))continue;
 const m=new Mesh(),w=11+rand()*10,l=10+rand()*12,h=19+rand()**1.65*128,b=-18,c=[.12+rand()*.10,.18+rand()*.095,.23+rand()*.086];m.box(x,b,z,w,h,l,c);if(h>68){m.box(x,b+h,z,w*.62,6,l*.71,mul(c,1.07));if(rand()>.5)m.box(x,b+h+6,z,.37,12,.37,[.47,.58,.61])}
 const lamps=rand()>.53?[.98,.63,.31]:[.38,.72,.78];for(let y=b+7;y<b+h-3;y+=5+rand()*3){if(rand()<.26)continue;const cc=mul(lamps,.49+rand()*.5),hh=.45+rand()*.55;for(let side of [-1,1]){let zf=z+side*(l*.5+.04),xf=x+side*(w*.5+.04);if(rand()>.17)m.quad([x-w*.40,y,zf],[x+w*.31,y,zf],[x+w*.31,y+hh,zf],[x-w*.40,y+hh,zf],cc);if(rand()>.35)m.quad([xf,y,z-l*.37],[xf,y,z+l*.39],[xf,y+hh,z+l*.39],[xf,y+hh,z-l*.37],cc)}}
 if(rand()>.82)m.box(x+w*.35,b+h*.30,z-l*.5-.1,.85,h*.60,.23,rand()>.46?teal:lime);
 world.push({mesh:m.bake(),pos:[x,b+h/2,z],radius:h*.61+15,building:true})}
 }
 function init(){if(ready)return;ready=true;try{gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'high-performance'})}catch{}if(gl){
 const shader=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,CityMaterials.vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,CityMaterials.fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);for(const k of ['p','c','surface','uv']){loc[k]=gl.getAttribLocation(program,k);gl.enableVertexAttribArray(loc[k])}for(let k of ['org','ax','ay','az','eye','rgt','up','fwd','lens','city','tick','posters','heights'])loc[k]=gl.getUniformLocation(program,k);gl.enable(gl.DEPTH_TEST);
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,CityMaterials.atlas());gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.uniform1i(loc.posters,0);gl.uniform1i(loc.heights,1);gl.activeTexture(gl.TEXTURE1);const heightTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,heightTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,1,1,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,new Uint8Array([0]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.activeTexture(gl.TEXTURE0)
 }else ctx=canvas.getContext('2d');
 cars=paintSets.map(car);ghostCar=car(['Ghost','#3794a4','#b1ffff']);let f=new Mesh();for(let k of [-1,1]){for(let j=0;j<5;j++){let a=j*Math.PI*2/5,b=(j+1)*Math.PI*2/5;f.tri([k*.92+.25*Math.cos(a),.32+.12*Math.sin(a),-2.85],[k*.92+.25*Math.cos(b),.32+.12*Math.sin(b),-2.85],[k*.92,.31,-5.31],j%2?[.35,.83,1]:[.13,.46,.91])}}thrust=f.bake();const g=new Mesh();g.box(0,-.3,0,200,.2,200,[.095,.144,.18]);for(let i=-28;i<=28;i++){g.box(i*2,-.09,0,.014,.01,120,[.25,.36,.42]);g.box(0,-.09,i*2,120,.01,.014,[.25,.36,.42])}stage=g.bake();const sh=new Mesh();for(let i=0;i<16;i++){let a=i*Math.PI/8,b=(i+1)*Math.PI/8;sh.tri([0,0,0],[1.75*Math.cos(a),0,2.73*Math.sin(a)],[1.75*Math.cos(b),0,2.73*Math.sin(b)],[.065,.09,.113])}shadow=sh.bake();buildWorld()}
 function begin(eye,target,fov,cityTime=-1,resolution=1){init();const dpr=Math.min(devicePixelRatio,gl?1.5:1.05)*resolution,w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}let fwd=unit(sub(target,eye)),rgt=unit(cross([0,1,0],fwd)),up=unit(cross(fwd,rgt)),lens=1/Math.tan(fov*.5);cam={eye,fwd,rgt,up,lens,w,h};if(gl){gl.uniform1f(loc.city,cityTime>=0?1:0);gl.uniform1f(loc.tick,cityTime);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);for(let k of ['eye','rgt','up','fwd'])gl.uniform3fv(loc[k],cam[k]);gl.uniform2f(loc.lens,lens*h/w,lens)}else{queue=[];ctx.clearRect(0,0,w,h)}}
 function draw(m,org=zero,ax=axis[0],ay=axis[1],az=axis[2]){if(gl){for(let [k,v] of [['org',org],['ax',ax],['ay',ay],['az',az]])gl.uniform3fv(loc[k],v);gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);gl.vertexAttribPointer(loc.p,3,gl.FLOAT,false,36,0);gl.vertexAttribPointer(loc.c,3,gl.FLOAT,false,36,12);gl.vertexAttribPointer(loc.surface,1,gl.FLOAT,false,36,24);gl.vertexAttribPointer(loc.uv,2,gl.FLOAT,false,36,28);gl.drawArrays(gl.TRIANGLES,0,m.count);return}
 const {eye,rgt,up,fwd,lens,w,h}=cam,scale=h*lens*.5;
 for(const face of m.faces){let cameraPoints=[],front=0;
  for(const v of face.points){const x=org[0]+ax[0]*v[0]+ay[0]*v[1]+az[0]*v[2]-eye[0],y=org[1]+ax[1]*v[0]+ay[1]*v[1]+az[1]*v[2]-eye[1],z=org[2]+ax[2]*v[0]+ay[2]*v[1]+az[2]*v[2]-eye[2];let depth=x*fwd[0]+y*fwd[1]+z*fwd[2];cameraPoints.push([x*rgt[0]+y*rgt[1]+z*rgt[2],x*up[0]+y*up[1]+z*up[2],depth]);if(depth>=.18)front++}
  if(!front)continue;if(front<cameraPoints.length){const clipped=[];let prev=cameraPoints[cameraPoints.length-1];for(let next of cameraPoints){if((prev[2]>=.18)!==(next[2]>=.18)){let t=(.18-prev[2])/(next[2]-prev[2]);clipped.push([prev[0]+t*(next[0]-prev[0]),prev[1]+t*(next[1]-prev[1]),.18])}if(next[2]>=.18)clipped.push(next);prev=next}cameraPoints=clipped}
  let pts=[],depth=0;for(let v of cameraPoints){pts.push(w/2+scale*v[0]/v[2],h/2-scale*v[1]/v[2]);depth+=v[2]}depth/=cameraPoints.length;let bucket=Math.round(depth/18);if(face.bucket!==bucket){let f=Math.exp(-Math.max(bucket,0)*.068);face.css='rgb('+face.col.map((c,k)=>Math.min(255,Math.round(255*(c*f+fog[k]*(1-f))))).join(',')+')';face.bucket=bucket}queue.push([depth,pts,face.css])}}
 function heightfield(obstacles){if(!gl)return;const size=256,bytes=new Uint8Array(size*size),sample=v=>Math.max(0,Math.min(size-1,Math.floor((v+320)*size/640)));
  for(let o of obstacles){const h=Math.round(Math.min(160,o.h)*255/160);for(let z=sample(o.z-o.d);z<=sample(o.z+o.d);z++)for(let x=sample(o.x-o.w);x<=sample(o.x+o.w);x++){let i=z*size+x;bytes[i]=Math.max(bytes[i],h)}}
  gl.activeTexture(gl.TEXTURE1);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,size,size,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,bytes);gl.activeTexture(gl.TEXTURE0)}
 function end(){if(gl)return;queue.sort((a,b)=>b[0]-a[0]);for(const [,p,col] of queue){ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(p[0],p[1]);for(let n=2;n<p.length;n+=2)ctx.lineTo(p[n],p[n+1]);ctx.closePath();ctx.fill()}}
 const fx=document.querySelector('#effects'),fxc=fx.getContext('2d');
 function effectFrame(){let w=canvas.width,h=canvas.height;if(fx.width!==w||fx.height!==h){fx.width=w;fx.height=h}fxc.clearRect(0,0,w,h);fxc.globalCompositeOperation='lighter'}
 function project(p){const v=sub(p,cam.eye),d=dot(v,cam.fwd);if(d<=.3)return null;const f=cam.h*cam.lens/(2*d);return [cam.w/2+dot(v,cam.rgt)*f,cam.h/2-dot(v,cam.up)*f,f]}
 function halo(p,size,rgb,intensity,aspect=1){let q=project(p);if(!q)return;const radius=q[2]*size;if(radius<1)return;fxc.save();fxc.translate(q[0],q[1]);fxc.scale(1,aspect);let grad=fxc.createRadialGradient(0,0,0,0,0,radius);grad.addColorStop(0,'rgba('+rgb+','+intensity+')');grad.addColorStop(.2,'rgba('+rgb+','+intensity*.57+')');grad.addColorStop(1,'rgba('+rgb+',0)');fxc.fillStyle=grad;fxc.fillRect(-radius,-radius,2*radius,2*radius);fxc.restore()}
 function exhaust(s,x,turn,jet,drift,time){const p=Track.at(s,x),angle=Math.atan2(p.dx,p.dz)+turn*(drift?.24:.065),sn=Math.sin(angle),cs=Math.cos(angle),h=.45+.05*Math.sin(time*7+s*.17);for(let sign of [-1,1]){let xx=x+sign*.92;const pos=[p.x+cs*sign*.92-sn*2.92,p.y+h+.31,p.z-sn*sign*.92-cs*2.92];halo(pos,.64+jet*.48,'32,189,255',.79);halo(pos,.19,'196,255,255',.98,.73);halo(point(s-3.15,xx,.07),.95+jet*.65,'24,149,205',.3,.27)}
 halo(point(s-2.85,x,h+.66),1.78,'255,38,34',.31,.15)}
 function velocityLines(r){let intensity=Math.max(0,(r.v-72)/43)*.23+r.jet*.52;if(intensity<.04)return;let w=cam.w,h=cam.h;fxc.strokeStyle='rgba(176,230,248,'+Math.min(.33,intensity*.39)+')';fxc.lineWidth=1.15;fxc.beginPath();for(let i=0;i<44;i++){let a=i*2.39996+.05,phase=(r.time*(.74+r.jet*.6)+i*.617)%1,rad=.50+.6*phase*phase,dx=Math.cos(a)*w*.78,dy=Math.sin(a)*h*.83,l=(.013+.065*r.jet)*phase;fxc.moveTo(w*.5+dx*rad,h*.47+dy*rad);fxc.lineTo(w*.5+dx*(rad+l),h*.47+dy*(rad+l))}fxc.stroke()}
 function race(r){let cp=Track.at(r.s-9.8-r.jet*1.45,r.x*.81,4.3),t=Track.at(r.s+12,r.x*.65,1.05);begin([cp.x,cp.y,cp.z],[t.x,t.y,t.z],1.00+.12*r.jet);
 for(let o of world){const v=sub(o.pos,cam.eye),z=dot(v,cam.fwd),x=Math.abs(dot(v,cam.rgt));if(z+o.radius<0||z>(gl?630:210)+o.radius||x>z*cam.w/(cam.h*cam.lens)+o.radius*1.8)continue;draw(o.mesh)}
 const show=(s,x,color,turn,drift,boost)=>{const p=Track.at(s,x),a=Math.atan2(p.dx,p.dz)+turn*(drift?.24:.065),sn=Math.sin(a),cs=Math.cos(a),roll=p.bank-turn*.14,ax=[cs*Math.cos(roll),Math.sin(roll),-sn*Math.cos(roll)],ay=[-cs*Math.sin(roll),Math.cos(roll),sn*Math.sin(roll)],az=[sn,0,cs],o=[p.x,p.y+.45+.05*Math.sin(r.time*7+s*.17),p.z];draw(shadow,[p.x,p.y+.08,p.z],[p.dz,p.bank,-p.dx],axis[1],[p.dx,0,p.dz]);draw(color===-1?ghostCar:cars[color],o,ax,ay,az);if(boost)draw(thrust,o,ax,ay,az)};
 if(r.ghost&&Math.abs(r.s-r.ghost.s)>4.6)show(r.ghost.s,r.ghost.x,-1,r.ghost.turn,false,false);for(let a of r.bots)show(a.s,a.x,a.color,0,false,false);show(r.s,r.x,r.color,r.turn,r.drift,r.jet>.2);end();effectFrame();exhaust(r.s,r.x,r.turn,r.jet,r.drift,r.time);velocityLines(r)}
 function garage(t,color){let a=t*.15+2.76;begin([Math.sin(a)*8.1,3.45,Math.cos(a)*8.1],[0,.65,0],.77);draw(stage);let x=canvas.clientWidth>560?1.65:0;let o=mul(cam.rgt,x);draw(shadow,[o[0],-.06,o[2]]);draw(cars[color],[o[0],.2+.06*Math.sin(t),o[2]]);end()}
 return {race,garage,heightfield,init,begin,draw,end,Mesh,project,effectFrame,halo,car,hex,get accelerated(){return !!gl},get camera(){return cam},get shadow(){return shadow}}
})();
