'use strict';
// Sample the spline by travelled distance so bends do not alter vehicle speed.
const Renderer=(()=>{
 const canvas=document.querySelector('#world'), hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255),mul=(a,f)=>a.map(v=>v*f),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>mul(v,1/(Math.hypot(...v)||1));
 const axis=[[1,0,0],[0,1,0],[0,0,1]],zero=[0,0,0],fog=[.071,.133,.174];let gl,ctx,program,loc={},ready=false,cam,queue=[],shadow;
 class Mesh{
  constructor(){this.v=[];this.faces=[];this.mat=0}
  tri(a,b,c,col,uv=[[0,1],[1,1],[1,0]]){if(!gl){this.faces.push({points:[a,b,c],col,mat:this.mat});return}let i=0;for(let p of [a,b,c])this.v.push(...p,...col,this.mat,...uv[i++])}
  quad(a,b,c,d,col){if(!gl){this.faces.push({points:[a,b,c,d],col,mat:this.mat});return}this.tri(a,b,c,col);this.tri(a,c,d,col,[[0,1],[1,0],[0,0]])}
  box(x,y,z,w,h,l,col){const p=(a,b,c)=>[x+a*w/2,y+b*h,z+c*l/2];
   const sideMaterial=this.mat;if(sideMaterial===1||sideMaterial===2||sideMaterial===6)this.mat=0;
   this.quad(p(-1,1,-1),p(1,1,-1),p(1,1,1),p(-1,1,1),col);this.mat=sideMaterial;
   for(let s of [-1,1]){this.quad(p(-1,0,s),p(1,0,s),p(1,1,s),p(-1,1,s),mul(col,s>0?.86:.73));this.quad(p(s,0,-1),p(s,0,1),p(s,1,1),p(s,1,-1),mul(col,s>0?.59:.70))}}
  bake(simplify=false){
   if(simplify){
    const distant=new Mesh();
    // Keep large roof, terrain and facade faces at distance. Use the source mesh's exact positions.
    const large=(ax,ay,az,bx,by,bz,cx,cy,cz)=>{
     const u=bx-ax,v=by-ay,w=bz-az,x=cx-ax,y=cy-ay,z=cz-az;
     return (v*z-w*y)**2+(w*x-u*z)**2+(u*y-v*x)**2>48;
    };
    if(gl){const a=this.v;for(let i=0;i<a.length;i+=27){if(large(a[i],a[i+1],a[i+2],a[i+9],a[i+10],a[i+11],a[i+18],a[i+19],a[i+20]))for(let j=i;j<i+27;j++)distant.v.push(a[j])}}
    else distant.faces=this.faces.filter(f=>large(...f.points[0],...f.points[1],...f.points[2]));
    this.distant=distant.bake();
   }
   this.v=new Float32Array(this.v);this.count=this.v.length/9;if(gl){this.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,this.v,gl.STATIC_DRAW);this.v=null}return this}
 }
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
 function init(){if(ready)return;ready=true;try{gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'high-performance'})}catch{}if(gl){
 const shader=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,CityMaterials.vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,CityMaterials.fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);for(const k of ['p','c','surface','uv']){loc[k]=gl.getAttribLocation(program,k);gl.enableVertexAttribArray(loc[k])}for(let k of ['org','ax','ay','az','eye','rgt','up','fwd','lens','city','tick','posters','heights'])loc[k]=gl.getUniformLocation(program,k);gl.enable(gl.DEPTH_TEST);
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,CityMaterials.atlas());gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.uniform1i(loc.posters,0);gl.uniform1i(loc.heights,1);gl.activeTexture(gl.TEXTURE1);const heightTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,heightTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,1,1,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,new Uint8Array([0]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.activeTexture(gl.TEXTURE0)
 }else ctx=canvas.getContext('2d');
 const sh=new Mesh();for(let i=0;i<16;i++){let a=i*Math.PI/8,b=(i+1)*Math.PI/8;sh.tri([0,0,0],[1.75*Math.cos(a),0,2.73*Math.sin(a)],[1.75*Math.cos(b),0,2.73*Math.sin(b)],[.065,.09,.113])}shadow=sh.bake()}
 function begin(eye,target,fov,cityTime=-1,resolution=1){init();const dpr=Math.min(devicePixelRatio,gl?1.5:1.05)*resolution,w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}let fwd=unit(sub(target,eye)),rgt=unit(cross([0,1,0],fwd)),up=unit(cross(fwd,rgt)),lens=1/Math.tan(fov*.5);cam={eye,fwd,rgt,up,lens,w,h};if(gl){gl.uniform1f(loc.city,cityTime>=0?1:0);gl.uniform1f(loc.tick,cityTime);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);for(let k of ['eye','rgt','up','fwd'])gl.uniform3fv(loc[k],cam[k]);gl.uniform2f(loc.lens,lens*h/w,lens)}else{queue=[];ctx.clearRect(0,0,w,h)}}
 // One reusable indexed mesh for skinned characters. Share the city camera and depth buffer.
 function animatedMesh(count,indices){
  const data=new Float32Array(count*6);
  if(gl){
   const buf=gl.createBuffer(),elements=gl.createBuffer();
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
   gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
   return {buf,elements,data,count:indices.length,update(){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,data)}};
  }
  const points=Array.from({length:count},()=>[0,0,0]),faces=[];
  for(let i=0;i<indices.length;i+=3)faces.push({points:[points[indices[i]],points[indices[i+1]],points[indices[i+2]]],col:[0,0,0],mat:0});
  return {data,faces,update(){
   for(let i=0;i<count;i++)for(let k=0;k<3;k++)points[i][k]=data[i*6+k];
   for(let i=0;i<faces.length;i++){const f=faces[i],j=indices[i*3]*6+3;for(let k=0;k<3;k++)f.col[k]=data[j+k];f.bucket=null}
  }};
 }
 function draw(m,org=zero,ax=axis[0],ay=axis[1],az=axis[2]){if(gl){for(let [k,v] of [['org',org],['ax',ax],['ay',ay],['az',az]])gl.uniform3fv(loc[k],v);gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);
 if(m.elements){
  gl.vertexAttribPointer(loc.p,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(loc.c,3,gl.FLOAT,false,24,12);
  gl.disableVertexAttribArray(loc.surface);gl.vertexAttrib1f(loc.surface,0);gl.disableVertexAttribArray(loc.uv);gl.vertexAttrib2f(loc.uv,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.elements);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0);
  gl.enableVertexAttribArray(loc.surface);gl.enableVertexAttribArray(loc.uv);return
 }
 gl.vertexAttribPointer(loc.p,3,gl.FLOAT,false,36,0);gl.vertexAttribPointer(loc.c,3,gl.FLOAT,false,36,12);gl.vertexAttribPointer(loc.surface,1,gl.FLOAT,false,36,24);gl.vertexAttribPointer(loc.uv,2,gl.FLOAT,false,36,28);gl.drawArrays(gl.TRIANGLES,0,m.count);return}
 const {eye,rgt,up,fwd,lens,w,h}=cam,scale=h*lens*.5;
 for(const face of m.faces){let cameraPoints=[],front=0;
  for(const v of face.points){const x=org[0]+ax[0]*v[0]+ay[0]*v[1]+az[0]*v[2]-eye[0],y=org[1]+ax[1]*v[0]+ay[1]*v[1]+az[1]*v[2]-eye[1],z=org[2]+ax[2]*v[0]+ay[2]*v[1]+az[2]*v[2]-eye[2];let depth=x*fwd[0]+y*fwd[1]+z*fwd[2];cameraPoints.push([x*rgt[0]+y*rgt[1]+z*rgt[2],x*up[0]+y*up[1]+z*up[2],depth]);if(depth>=.18)front++}
  if(!front)continue;if(front<cameraPoints.length){const clipped=[];let prev=cameraPoints[cameraPoints.length-1];for(let next of cameraPoints){if((prev[2]>=.18)!==(next[2]>=.18)){let t=(.18-prev[2])/(next[2]-prev[2]);clipped.push([prev[0]+t*(next[0]-prev[0]),prev[1]+t*(next[1]-prev[1]),.18])}if(next[2]>=.18)clipped.push(next);prev=next}cameraPoints=clipped}
  let pts=[],depth=0;for(let v of cameraPoints){pts.push(w/2+scale*v[0]/v[2],h/2-scale*v[1]/v[2]);depth+=v[2]}depth/=cameraPoints.length;let bucket=Math.round(depth/18);if(face.bucket!==bucket){let f=Math.exp(-Math.max(bucket,0)*.023);face.css='rgb('+face.col.map((c,k)=>Math.min(255,Math.round(255*(c*f+fog[k]*(1-f))))).join(',')+')';face.bucket=bucket}queue.push([depth,pts,face.css])}}
 function heightfield(obstacles){if(!gl)return;const size=256,bytes=new Uint8Array(size*size),sample=v=>Math.max(0,Math.min(size-1,Math.floor((v+512)*size/1024)));
  for(let o of obstacles){const h=Math.round(Math.min(160,o.h)*255/160);for(let z=sample(o.z-o.d);z<=sample(o.z+o.d);z++)for(let x=sample(o.x-o.w);x<=sample(o.x+o.w);x++){let i=z*size+x;bytes[i]=Math.max(bytes[i],h)}}
  gl.activeTexture(gl.TEXTURE1);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,size,size,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,bytes);gl.activeTexture(gl.TEXTURE0)}
 function end(){if(gl)return;queue.sort((a,b)=>b[0]-a[0]);for(const [,p,col] of queue){ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(p[0],p[1]);for(let n=2;n<p.length;n+=2)ctx.lineTo(p[n],p[n+1]);ctx.closePath();ctx.fill()}}
 const fx=document.querySelector('#effects'),fxc=fx.getContext('2d');
 function effectFrame(){let w=canvas.width,h=canvas.height;if(fx.width!==w||fx.height!==h){fx.width=w;fx.height=h}fxc.clearRect(0,0,w,h);fxc.globalCompositeOperation='lighter'}
 function project(p){const v=sub(p,cam.eye),d=dot(v,cam.fwd);if(d<=.3)return null;const f=cam.h*cam.lens/(2*d);return [cam.w/2+dot(v,cam.rgt)*f,cam.h/2-dot(v,cam.up)*f,f]}
 function halo(p,size,rgb,intensity,aspect=1){let q=project(p);if(!q)return;const radius=q[2]*size;if(radius<1)return;fxc.save();fxc.translate(q[0],q[1]);fxc.scale(1,aspect);let grad=fxc.createRadialGradient(0,0,0,0,0,radius);grad.addColorStop(0,'rgba('+rgb+','+intensity+')');grad.addColorStop(.2,'rgba('+rgb+','+intensity*.57+')');grad.addColorStop(1,'rgba('+rgb+',0)');fxc.fillStyle=grad;fxc.fillRect(-radius,-radius,2*radius,2*radius);fxc.restore()}
 return {animatedMesh,heightfield,init,begin,draw,end,Mesh,project,effectFrame,halo,car,hex,get accelerated(){return !!gl},get camera(){return cam},get shadow(){return shadow}}
})();
