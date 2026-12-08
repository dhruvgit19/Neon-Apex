// Shared GPU materials for the open world. All texture coordinates are world-space
// except the facade advertisements, which occupy a single packed texture atlas.
const CityMaterials=(()=>{
 const signs=[
 ['YORU','夜市','NIGHT MARKET','#f65a51','#340d34'],['PRISM','光機','OPTICAL SYSTEMS','#63f1e7','#102940'],
 ['AZURA','海湾','MARINE TRANSIT','#6cd4ff','#123453'],['KINETIC','動力','ION MOTORS','#b7ee36','#263422'],
 ['SOBA 24','麺屋','NOODLE BAR','#ffb355','#412234'],['LUMEN','夜光','SOUND & VISION','#f183dd','#332447'],
 ['ORBITAL','軌道','CITY METRO','#ad9bfa','#252947'],['KURO BAY','黒湾','PORT AUTHORITY','#d8d3b0','#243e43']];
 function atlas(){const a=document.createElement('canvas');a.width=1024;a.height=512;const g=a.getContext('2d');signs.forEach(([name,jp,sub,ink,bg],i)=>{
 const x=i%2*512,y=Math.floor(i/2)*128;g.save();g.translate(x,y);g.fillStyle=bg;g.fillRect(0,0,512,128);g.fillStyle=ink;g.fillRect(7,8,6,111);g.font='900 italic 48px Arial';g.fillText(name,22,69,355);g.font='bold 13px monospace';g.fillText(sub,24,100);g.strokeStyle=ink;g.lineWidth=2;g.strokeRect(395,14,98,97);g.font='bold 33px sans-serif';g.fillText(jp,410,77,70);for(let k=0;k<9;k++)g.fillRect(267+k*10,91,3+(k%3),13);g.fillStyle='rgba(3,10,19,.17)';for(let k=0;k<128;k+=4)g.fillRect(0,k,512,1);g.restore()});return a}
 const vertex=`attribute vec3 p,c;attribute float surface;attribute vec2 uv;uniform vec3 org,ax,ay,az,eye,rgt,up,fwd;uniform vec2 lens;varying vec3 col,wp;varying vec2 st;varying float depth,mat;
 void main(){wp=org+ax*p.x+ay*p.y+az*p.z;vec3 v=wp-eye;float z=dot(v,fwd);gl_Position=vec4(dot(v,rgt)*lens.x,dot(v,up)*lens.y,z*1.0004-mix(.32,2.0,smoothstep(8.,55.,eye.y)),z);col=c;depth=z;mat=surface;st=uv;}`;
 const fragment=`precision highp float;varying vec3 col,wp;varying vec2 st;varying float depth,mat;uniform sampler2D posters,heights;uniform float city,tick;uniform vec3 eye;
 float cover(vec3 p,float stepLen){vec2 lookup=(p.xz+vec2(-.64,.77)*stepLen+vec2(512.))/1024.;float height=texture2D(heights,clamp(lookup,0.,1.)).r*160.;return smoothstep(-1.8,1.4,height-p.y-stepLen*.51);}
 float hash(vec2 p){return fract(sin(dot(p,vec2(21.731,75.349)))*4375.645);}
 void main(){if(city<.5){float f=1.-exp(-max(depth,0.)*.004);gl_FragColor=vec4(mix(col,vec3(.071,.133,.174),min(.96,f)),1.);return;}
 vec3 c=col;float farFade=1.-smoothstep(120.,320.,depth);float yy=wp.y;
 if(mat>.5&&mat<2.5){
 vec2 cell=vec2((wp.x+wp.z)*(.61+.05*mat),wp.y*(mat<1.5?.57:.38));vec2 f=fract(cell),id=floor(cell);float lit=hash(id+floor((wp.x-wp.z)*.012));
 float pane=smoothstep(.07,.12,f.x)*(1.-smoothstep(.84,.93,f.x))*smoothstep(.12,.2,f.y)*(1.-smoothstep(.79,.86,f.y));float shade=mix(.47,1.,f.y)*mix(.65,1.,step(.12,abs(f.x-.5)));
 vec3 glow=mix(vec3(.16,.60,.75),vec3(1.,.59,.25),hash(vec2(floor(id.x/3.),floor(id.y/2.))));float on=smoothstep(.42,.73,lit);c+=pane*glow*(.075+.67*on)*shade*mix(.58,1.,farFade);c+=vec3(.10,.10,.16)*exp(-abs(yy-18.)*.04)*pane;
 }else if(mat>2.5&&mat<3.5){c*=1.26;}
 else if(mat>3.5&&mat<4.5){float lane=abs(mod(wp.x+36.,72.)-36.);float road=min(lane,abs(mod(wp.z+36.,72.)-36.));float along=lane<abs(mod(wp.z+36.,72.)-36.)?wp.z:wp.x;
 float stripe=exp(-.5*pow((road-5.5)/1.05,2.));float pool=.3+.7*pow(.5+.5*cos(along*.31),3.);float glint=pool*.36;vec3 tint=mix(vec3(.10,.53,.65),vec3(.76,.30,.20),.5+.5*sin(along*.12));
 c+=stripe*glint*tint*.64+vec3(.009,.012,.015);}
 else if(mat>4.5&&mat<5.5){vec2 tile=abs(fract(wp.xz/2.)-.5);c*=mix(1.,.65,smoothstep(.478,.499,max(tile.x,tile.y))*farFade);c+=.024*hash(floor(wp.xz*.5));}
 else if(mat>5.5&&mat<6.5){vec2 grid=fract(vec2((wp.x+wp.z)*.43,wp.y*.48));float glass=step(.06,grid.x)*step(.09,grid.y);float shelf=step(.89,fract(wp.y*1.25));float goods=step(.43,hash(floor(vec2((wp.x+wp.z)*2.6,wp.y*1.25))))*step(.38,fract(wp.y*1.25));vec3 warmth=mix(vec3(.12,.24,.28),vec3(.90,.54,.26),.38+.45*hash(floor(vec2((wp.x+wp.z)*.37,wp.y*.48))));c=mix(col*.45,warmth*(.85-.26*goods-.26*shelf)+.035*sin((wp.x+wp.z)*2.4+wp.y),glass);}
 else if(mat>6.5&&mat<7.5){vec2 w=wp.xz-vec2(tick*.85,0.);float wave=sin(w.x*1.2+w.y*2.7+2.*sin(w.x*.37))+sin(w.y*3.2-w.x*.74+sin(w.y*.63));c+=vec3(.045,.17,.21)*smoothstep(.65,1.96,wave)*exp(-depth*.034);}
 else if(mat>9.5){float id=floor(mat-10.+.1);vec2 p=(vec2(mod(id,2.),floor(id/2.))+clamp(st,vec2(.002),vec2(.998)))/vec2(2.,4.);c=texture2D(posters,p).rgb*1.18;}
 if(mat<9.5&&abs(mat-3.)>.1&&mat<6.5){
 float shade=max(max(cover(wp,3.)*.86,cover(wp,11.)*.86),max(cover(wp,27.)*.80,cover(wp,53.)*.72));
 c=mix(col+(mat>.5&&mat<2.5?vec3(.07,.075,.08):vec3(0.)),c,1.-smoothstep(40.,190.,depth));float nearby=exp(-max(0.,depth)*.005);c*=mix(vec3(1.12,1.045,.99),vec3(.74,.80,.90),shade*nearby);
 if(mat<.5)c+=vec3(.019,.024,.034)*(1.-shade)*nearby;
 }
 if(wp.x>-76.&&wp.x<6.&&wp.z>-13.&&wp.z<70.){
  float zone=(1.-smoothstep(31.,42.,abs(wp.x+34.)))*(1.-smoothstep(31.,43.,abs(wp.z-27.)));
  if(mat>3.5&&mat<5.5&&wp.y<.5){
   float rip=sin(wp.z*18.+sin(wp.x*4.)+tick*2.)*.23+sin(wp.z*5.+wp.x*2.)*.38;
   float v=wp.x+rip;vec3 glow=vec3(0.);
   for(int i=0;i<5;i++){float k=float(i),dx=(v+54.-k*9.)/1.55;
    glow+=mix(vec3(.04,.80,1.),vec3(1.,.08,.37),mod(k,2.))*exp(-dx*dx*.56);}
   float shimmer=.45+.55*pow(.5+.5*sin(wp.z*21.+sin(wp.x*3.+tick)),2.);
   c=mix(c,c*.42+glow*shimmer*exp(-abs(wp.z-12.)*.043),zone*.90);
  }else if(mat<2.5)c*=mix(vec3(1.),vec3(.68,.64,.85),zone);
  c=mix(c,vec3(.40,.22,.44),zone*.28*smoothstep(12.,90.,depth));
 }
 float haze=1.-exp(-max(depth,0.)*mix(.0032,.00092,smoothstep(5.,95.,eye.y)));vec3 air=mix(vec3(.18,.235,.34),vec3(.28,.24,.35),clamp(wp.y*.005,0.,1.));gl_FragColor=vec4(mix(c,air,min(.94,haze)),1.);}`;
 return {signs,atlas,vertex,fragment}
})();
