/* Star Eater — WebGL 2 renderer. World axes: x right, y altitude, z toward camera. */
function createSpace(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
 if(!gl) return null;
 const vertex=`#version 300 es
 precision highp float;
 layout(location=0) in vec3 point;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec4 center;
 layout(location=3) in vec4 material;
 layout(location=4) in vec4 paint;
 layout(location=5) in vec4 stretch;
 uniform vec4 view;
 uniform vec4 frame;
 out vec3 localPos,N,V;
 flat out vec4 tint;
 flat out float kind,seed;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 vec3 spin(vec3 p){
   p.xy=rot(material.w)*p.xy;
   p.yz=rot(material.y)*p.yz;
   p.xz=rot(material.z)*p.xz;
   return p;
 }
 vec3 camera(vec3 p){p.yz=rot(frame.w)*p.yz;return p;}
 void main(){
  kind=material.x; tint=paint; seed=stretch.w; localPos=point;
  vec3 o=camera(center.xyz);
  vec3 v=point*stretch.xyz*center.w;
  vec3 pos=o+((kind==0.||kind>=6.)?v:camera(spin(v)));
  N=camera(spin(normal/stretch.xyz));
  V=vec3(0.,0.,view.z)-pos;
  float d=view.z-pos.z;
  gl_Position=vec4(pos.xy*view.xy*view.z,d-2.,d);
  if(kind==0.)gl_Position=vec4(point.xy,.99999,1.);
 }`;
 const fragment=`#version 300 es
 precision highp float;
 in vec3 localPos,N,V;
 flat in vec4 tint;
 flat in float kind,seed;
 uniform vec4 frame;
 uniform vec4 view;
 uniform vec4 well; // projected center, horizon radius and accumulated spin
 out vec4 outColor;
 mat2 rotate2(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 // Inverse projection of a bent sheet through the horizon's ground position.
 vec3 fabric(vec2 offset){
  vec2 q=offset/view.xy;
  float z=-q.y/max(.12,sin(frame.w)-q.y*cos(frame.w)/view.z);
  vec2 plane=vec2(q.x*(1.-z*cos(frame.w)/view.z),z);
  float r=length(plane), reach=123.+well.z/view.y*1.65;
  float sag=exp(-r/reach);
  float wave=sin(r*.055-well.w*1.8);
  vec2 grid=rotate2(-1.32*sag*sag)*plane*(1.-.87*sag+.024*wave*sag);
  grid.y-=104.*sag;
  grid=(grid+frame.yz)/64.;
  vec2 line=abs(fract(grid+.5)-.5)/max(fwidth(grid),vec2(.0001));
  float d=min(line.x,line.y);
  float light=(.5*exp(-d*d*1.8)+.10*exp(-d*.52))*(.12+1.6*sag)*(.9+.25*wave);
  return mix(vec3(.33,.21,.94),vec3(.23,.88,1.),sag)*light*(1.-smoothstep(340.,710.,r));
 }
 float hash(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
   q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 p){
  vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
 }
 float fb(vec2 p){float f=0.,w=.52;for(int i=0;i<5;i++){f+=w*noise(p);p=mat2(1.62,1.27,-1.27,1.62)*p+13.;w*=.5;}return f;}
 float stars(vec2 p,float cut){
  vec2 id=floor(p);float n=hash(id);
  vec2 d=fract(p)-.2-.6*vec2(hash(id+9.),hash(id-8.));
  float r=dot(d,d);
  return step(cut,n)*(.4+.6*n)*(.7+.3*sin(2.*frame.x+n*691.))*(exp(-r*780.)+.14*exp(-r*45.));
 }
 vec3 sky(vec2 uv){
  vec2 axis=vec2(view.w,1.);
  vec2 rel=(uv-well.xy)*axis;
  float d=length(rel)/well.z;
  float twist=(2.65+.38*sin(well.w))*exp(-.51*d);
  vec2 ray=rotate2(twist)*rel*(1.-5.7/(d*d+.48));
  vec2 parallax=vec2(frame.y,-frame.z)*.00011;
  vec2 p=ray+well.xy*axis+parallax;
  vec2 a=p*1.57+vec2(2.4,6.1);
  float veil=fb(a+vec2(fb(a*1.7),fb(a+4.)));
  float band=exp(-2.6*abs(p.y-p.x*.35-.36+veil*.9));
  float f=pow(veil,2.5)*band;
  vec3 col=vec3(.009,.014,.052)+1.52*f*mix(vec3(.13,.25,.58),tint.rgb,smoothstep(.33,.68,noise(a+7.)));
  col+=pow(max(0.,veil-.45),2.)*band*vec3(1.,.51,.64);
  col+=stars((p+parallax)*77.,.86)*vec3(.53,.73,1.)+stars((p+parallax*3.)*29.,.97)*vec3(1.,.86,.72);
  vec2 b=p*2.7+vec2(.34,2.1);
  float nebula=fb(b+veil*2.4);
  float ridge=exp(-9.*abs(nebula-.49+p.y*.27-p.x*.08));
  float mist=pow(noise(b*1.6+veil*2.),2.);
  col+=ridge*mist*(tint.rgb*.28+vec3(.015,.052,.09));
  col+=vec3(.1,.34,.45)*pow(nebula,5.)*band;
  col+=vec3(.3,.64,1.)*exp(-abs(d-2.29)*3.)*(.22+stars(p*54.,.5));
  if(frame.w>.01)col+=fabric(uv-well.xy);
  return col*(1.-smoothstep(.48,1.58,length(uv))*.56);
 }
 vec4 singularity(vec2 q){
  float t=frame.x;
  q=rotate2(-.29-.17*sin(well.w*.43))*q;
  float r=length(q);
  float a=atan(q.y,q.x);
  float x=q.x;
  float y=q.y;
  float u=length(vec2(x,y*4.6));
  float arc=length(vec2(x,y*(y>0.?1.08:1.55)));
  float lens=abs(arc-1.28);
  float caustic=exp(-lens*12.)*smoothstep(.06,.68,abs(y))*1.16;
  float b=atan(y*4.6,x);
  float streak=fb(vec2(u*19.,sin(b+t*1.75+u*2.)*2.+t*.55));
  float dust=fb(vec2(u*6.,cos(b+t*1.1+u*2.)*3.-t));
  float disc=smoothstep(.86,1.14,u)*(1.-smoothstep(1.29,3.54,u))*(.31+streak*1.2+dust*.52);
  disc*=smoothstep(-.36,-.055,y)+smoothstep(.88,1.06,r)*(1.-smoothstep(-.36,-.055,y));
  // Differential rotation and hot plasma dragged into spiral arms.
  float arm=b+well.w+1.85*u;
  float hot=pow(.5+.5*cos(arm*2.+.47*sin(arm*3.)),5.);
  disc*=(.55+.88*hot+.29*sin(5.*arm+u*7.))*(1.-.29*cos(b));
  caustic*=.52+.66*pow(.5+.5*cos(a*3.+well.w*3.+arc*4.),2.);
  float rim=abs(r-1.);
  float phot=exp(-rim*74.)*2.15+.34*exp(-rim*8.);
  float haze=.48*exp(-abs(y)*3.-abs(x)*.63)+.25*exp(-abs(r-1.)*2.4);
  float energy=.92*disc+caustic*(.53+.8*noise(vec2(a*16.+t,arc*42.)))+phot;
  float knot=pow(.5+.5*cos(a*2.+well.w*2.+(r-1.)*6.),7.);
  energy+=knot*exp(-abs(r-1.11)*7.)*1.32;
  float black=1.-smoothstep(.975,1.006,r);
  vec3 col=tint.rgb*(energy+haze)+vec3(1.,.83,.52)*pow(energy,3.)*.28;
  col=mix(col,vec3(.001,.002,.009),black*(1.-smoothstep(-.29,-.045,y)*smoothstep(.97,1.24,u)));
  col+=vec3(1.,.86,.62)*exp(-rim*95.);
  col+=vec3(.34,.22,.94)*(.12+.57*knot)*exp(-abs(r-1.62)*3.);
  col+=vec3(.29,.12,.58)*exp(-rim*4.)*step(1.,r);
  col+=vec3(.24,.56,.92)*pow(max(0.,sin(a*23.+r*44.-t*5.)),8.)*.28*caustic;
  float opacity=max(black,max(smoothstep(.01,.5,energy),haze));
  return vec4(col,opacity)*(1.-smoothstep(3.38,3.74,r));
 }
 void main(){
  vec2 uv=localPos.xy;float r=length(uv);
  if(kind==0.){outColor=vec4(sky(uv),1.);return;}
  if(kind==6.){if(r>1.)discard;outColor=singularity(uv*3.75);return;}
  if(kind==7.){float f=pow(max(0.,1.-r),3.);outColor=vec4(tint.rgb*f*tint.a,0.);return;}
  if(kind==8.){float f=1.-smoothstep(.012,.036,abs(r-.95));outColor=vec4(tint.rgb*f*tint.a,0.);return;}
  vec3 n=normalize(N),v=normalize(V),l=normalize(vec3(-.72,.52,.36));
  float facing=max(0.,dot(n,v)),diff=max(0.,dot(n,l));
  vec3 base=tint.rgb,p=localPos;
  float edge=pow(1.-facing,3.);
  vec3 col;
  if(kind==1.){
    vec2 k=p.xy*3.6+vec2(p.z*2.,p.z)+seed*7.;
    float cloud=fb(k*1.7+fb(k));
    float bands=fb(vec2(p.x*3.+p.z,p.y*16.+cloud*4.));
    float storms=fb(k*5.3+cloud*3.);
    float f=seed<.5?cloud:bands;
    vec3 surface=mix(base*.28,base*1.32,smoothstep(.19,.77,f));
    if(seed<.5)surface=mix(surface,vec3(.22,.82,.6),smoothstep(.53,.565,cloud));
    surface=mix(surface,vec3(.96,.92,.89),smoothstep(.58,.8,bands)*.83);
    surface=mix(surface,vec3(.92,.97,1.),smoothstep(.56,.8,storms)*.49);
    col=surface*(.045+1.08*diff)+base*edge*.95+vec3(.22,.48,.96)*edge*.52;
    col+=pow(max(0.,dot(normalize(l+v),n)),30.)*.19;
  }else if(kind==2.){
    float t=frame.x;
    vec2 q=vec2(p.x+p.z*.38,p.y+p.z*.51)*4.;
    float f=fb(q*2.3+vec2(fb(q+t*.26),fb(q-t*.21))*3.);
    col=base*(.32+f*1.42)+vec3(1.,.88,.5)*pow(f,3.)*2.2+edge*.9;
  }else if(kind==3.){
    float u=length(p.xz);
    float k=.32+.68*noise(vec2(u*135.,seed));if(abs(u-1.47)<.029)discard;
    col=base*k*(.53+.45*smoothstep(-.52,.1,-p.z)); 
  }else if(kind==4.){
    col=base*(.19+diff*.93)+pow(max(0.,dot(n,normalize(l+v))),20.)*.65+edge*base*.36;
  }else{
    col=base*(.58+.67*diff)+edge*.45+vec3(seed);
  }
  outColor=vec4(col,1.);
 }`;
 const prog=gl.createProgram();
 function compile(type,src){
  let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(prog,s)
 }
 compile(gl.VERTEX_SHADER,vertex);compile(gl.FRAGMENT_SHADER,fragment);gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);
 const view=gl.getUniformLocation(prog,'view'),frame=gl.getUniformLocation(prog,'frame');
 const well=gl.getUniformLocation(prog,'well');
 let scaleY,aspect,distance;
 const batches=[];
 function batch(name,geometry,transparent=false){
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(geometry),gl.STATIC_DRAW);
  function attrib(i,size,stride,offset){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,stride*4,offset*4)}
  attrib(0,3,6,0);attrib(1,3,6,3);
  const stream=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,stream);
  for(let i=0;i<4;i++){attrib(i+2,4,16,i*4);gl.vertexAttribDivisor(i+2,1)}
  const data=[];batches.push({name,vao,stream,count:geometry.length/6,data,transparent});
  return (x,y,z,r,k,color,pitch=0,yaw=0,roll=0,w=1,h=1,d=1,seed=0,alpha=1)=>{
   data.push(x,y,z,r,k,pitch,yaw,roll,((color>>16)&255)/255,((color>>8)&255)/255,(color&255)/255,alpha,w,h,d,seed)
  }
 }
 const quad=[],orb=[],band=[],diamond=[],wing=[],rock=[];
 const faces=[0,1,3,0,3,2],pi=Math.PI,tau=pi*2;
 for(let j of faces)quad.push(j%2*2-1,(j>>1)*2-1,0,0,0,1);
 function tri(mesh,a,b,c){
  const [x,y,z]=b.map((q,i)=>q-a[i]),[u,v,w]=c.map((q,i)=>q-a[i]);
  let n=[y*w-z*v,z*u-x*w,x*v-y*u];
  if(n.reduce((s,q,i)=>s+q*a[i],0)<0)n=n.map(q=>-q);
  for(let p of [a,b,c])mesh.push(...p,...n)
 }
 function polar(a,b){return [Math.cos(a)*Math.sin(b),Math.cos(b),Math.sin(a)*Math.sin(b)]}
 for(let i=0;i<48;i++){
  for(let j=0;j<24;j++)for(let q of faces){
   let u=polar((i+q%2)*tau/48,(j+(q>>1))*pi/24);orb.push(...u,...u)
  }
  for(let q of faces){let a=(i+q%2)*tau/48,r=1.19+(q>>1)*.65;band.push(r*Math.cos(a),0,r*Math.sin(a),0,1,0)}
 }
 for(let i=0;i<5;i++){
  const side=j=>[Math.cos(j*tau/5)*.74,0,Math.sin(j*tau/5)*.74];
  for(let s of [-1,1])tri(diamond,[0,s*1.37,0],side(i),side(i+1))
 }
 for(let j=0;j<5;j++)for(let i=0;i<8;i++){
  function point(a,b){return polar(a*tau/8,b*pi/5).map(v=>v*(.85+.22*Math.sin(a%8*92+b*43)))}
  let a=point(i,j),b=point(i+1,j),d=point(i,j+1),e=point(i+1,j+1);
  tri(rock,a,b,d);tri(rock,b,d,e)
 }
 let tip=[1.6,0,0],tail=[-.71,0,0],high=[-.43,.49,0],low=[-.43,-.35,0];
 for(let side of [-1,1]){
  let fin=[-1.12,.15,side*1.2];for(let m of [high,low]){tri(wing,tip,fin,m);tri(wing,tail,fin,m)}
 }
 const bg=batch('sky',quad),sphere=batch('sphere',orb),rings=batch('rings',band),gem=batch('shards',diamond),ship=batch('ships',wing),stone=batch('rocks',rock),disc=batch('singularity',quad,true),light=batch('lights',quad,true);
 gl.enable(gl.DEPTH_TEST);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 function flush(){
  gl.viewport(0,0,canvas.width,canvas.height);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  for(let b of batches){
   if(!b.data.length)continue;
   if(b.transparent){gl.enable(gl.BLEND);gl.depthMask(false)}else{gl.disable(gl.BLEND);gl.depthMask(true)}
   gl.bindVertexArray(b.vao);gl.bindBuffer(gl.ARRAY_BUFFER,b.stream);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(b.data),gl.DYNAMIC_DRAW);
   gl.drawArraysInstanced(gl.TRIANGLES,0,b.count,b.data.length/16);b.data.length=0
  }
 }
 let cameraTilt=0;
 const colors=[0x398bd5,0xf79668,0x927cfd,0x52d5bf],hues=[0xff7834,0xb06fff,0xff3f61,0xffe185];
 const cos=Math.cos,sin=Math.sin;
 function glow(x,y,z,r,col,intensity=1){light(x,y,z,r,7,col,0,0,0,1,1,1,0,intensity)}
 function halo(x,y,z,r,col,opacity=1){light(x,y,z,r,8,col,0,0,0,1,1,1,0,opacity)}
 function planet(x,y,z,r,id,a,tilt){
  sphere(x,y,z,r,1,colors[id],0,a,tilt,1,1,1,id);
  if(id===2)rings(x,y,z,r,3,0xe3bbff,.38-cameraTilt,0,tilt);
  glow(x,y,z,r*1.96,colors[id],.59)
 }
 function singularity(x,y,z,r,phase,t,spin=t*1.48){
  const k=scaleY/(1-(z*cos(cameraTilt)+y*sin(cameraTilt))/distance);
  gl.uniform4f(well,x*k/aspect,(y*cos(cameraTilt)-z*sin(cameraTilt))*k,r*k,spin);
  // The event horizon occludes rear debris. The luminous lens is composited in front.
  let off=r*1.13;
  sphere(x,y-off*sin(cameraTilt),z-off*cos(cameraTilt),r*.92,4,0x000000,0,0,0);
  for(let i=0;i<94;i++){
   let a=i*33.5+spin*(.55+.17*(i%7)),d=r*(1.55+1.6*Math.abs(sin(i*11.74)));
   let u=cos(a)*d,v=sin(a)*d,dy=(.30+.17*sin(spin*.43))*u-.21*v+.09*r*sin(i*7.9);
   gem(x+u,y+dy*cos(cameraTilt)+v*sin(cameraTilt),z+v*cos(cameraTilt)-dy*sin(cameraTilt),r*(.006+.012*(i%3)),5,hues[phase],0,-a,pi/2,1,1.9,1,.28)
  }
  disc(x,y,z,r*3.75,6,hues[phase]);
 }
 function camera(w,h,unit,t,x,y,tilt,phase){
  cameraTilt=tilt;scaleY=2*unit/h;aspect=w/h;distance=Math.max(h*1.17,w*.71)/unit;
  gl.uniform4f(view,2*unit/w,2*unit/h,Math.max(h*1.17,w*.71)/unit,w/h);
  gl.uniform4f(frame,t,x,y,tilt);
  bg(0,0,0,1,0,[0x7863e6,0xc45de0,0xeb485a,0xffb873][phase])
 }
 function title(w,h,t){
  camera(w,h,1,t,t*14,0,0,0);
  let mobile=w<721&&h>500,x=w*(mobile?.16:.216),y=h*(mobile?.27:.025),r=Math.min(w*(mobile?.145:.109),h*.188);
  for(let i=0;i<130;i++){
   let a=t*.044+i*44.7,d=r*(2.1+1.6*Math.abs(sin(i*11.74))),z=d*sin(a)*.59;
   let px=cos(a)*d,py=.25*px+z*.48+r*.24*sin(i*38.1);
   stone(x+px,y+py,z,r*(.012+.058*(sin(i*14)*.5+.5)**4),4,0x787490,t*.17+i,a*2,i,1.3,1,.75)
  }
  planet(x-r*1.6,y+r*1.65,-r*.86,r*.34,0,t*.12,-.25);
  planet(x+r*1.17,y-r*1.78,r*.27,r*.52,2,t*.25,-.28);
  planet(x-r*1.74,y-r*1.33,r*.29,r*.155,1,t*.19,.28);
  singularity(x,y,0,r*(1+.012*sin(t)),0,t);flush()
 }
 function game(w,h,unit,t,player,objects){
  const {food,enemies,boss,shots,fx,lasers,phase,collapse,moon,age,shake}=objects;
  let p=player;
  const entry=Math.max(0,1-age/1.6)**3;
  const plunge=Math.max(0,p.dash/.28);
  let tilt=.87+.055*sin(age*.21)-.048*sin(pi*plunge)**2-.22*entry-.055*p.bank;
  unit*=1+entry*.56-.045*sin(pi*plunge)**2;
  let sx=p.leanX+shake*sin(t*93)*.32,sz=p.leanY+shake*sin(t*81)*.32;
  camera(w,h,unit,t,p.x,p.y,tilt,phase);
  let dist=Math.max(h*1.17,w*.71)/unit;
  // Far field sits behind the play plane and drifts at a slower rate.
  let rad=Math.min(w,h)/unit,span=w/unit*2.7;
  const wrap=(x,b)=>((x%b)+b)%b-b*.5;
  let giant=wrap(w/unit*2.22-p.x*.13,span);
  planet(giant,-rad*1.03,-rad*.25,rad*.45,(phase+1)%4,t*.07,-.24);
  for(let i=0;i<143;i++){
   let a=i*287.937;
   let x=wrap(44*i+sin(i)*428-p.x*.35,span),z=wrap(i*73+cos(i)*60-p.y*.35,h/unit*2.9);
   stone(x,-220-190*sin(a)**2,z,5+15*(.5+.5*cos(a))**4,4,0x42466b,a+t*.13,a,a*.43,1.3,1,.84)
  }
  let px=p.x-sx,pz=p.y-sz;
  if(objects.rift){
   let x=objects.rift.x-px,z=objects.rift.y-pz;
   for(let j=0;j<74;j++){
    let a=j*tau/74+t*.76,bright=j/74<objects.rift.hold/1.15;
    let u=x+cos(a)*67,v=z+sin(a)*67;
    glow(u,1,v,bright?24:11,0xffb534,bright?1.3:.88);
    if(j%6===0)gem(u,5+sin(a*3+t)*6,v,5,5,0xffbf55,t,a,0)
   }
   gem(x,20+6*sin(4*t),z,17,5,0xffad27,.22,t*2,.24,1,1,1,.15);
   glow(x,15,z,86,0xff9222,.68)
  }
  if(p.flash>0){
   let q=1-p.flash/.48;
   for(let j=0;j<135;j++){
    let a=j*tau/135,r=370*q;
    glow(sx+cos(a)*r,0,sz+sin(a)*r,42,0xffb047,1-q)
   }
  }
  for(let f of food){
   let x=f.x-px,z=f.y-pz,r=f.r,a=f.seed+t*.79,y=sin(a)*6;
   if(Math.abs(x)>w/unit*1.1||Math.abs(z)>h/unit*1.45)continue;
   if(Math.hypot(f.vx,f.vy)>82)for(let j=1;j<9;j++)
    glow(x-f.vx*j*.008,y,z-f.vy*j*.008,r*1.5,0x83eaff,.32-j*.035);
   if(f.type===1)planet(x,y,z,r*1.35,f.id,a,-.35+sin(f.seed)*.28);
   else{
    let col=f.type===2?0xff609c:0x50eaff;
    gem(x,y,z,r*1.13,5,col,a,a*1.4,.4,1,1,1,.12);
    glow(x,y,z,r*4.7,col,.83);
    if(f.type===2)halo(x,y,z,r*1.8,col)
   }
  }
  function sun(x,z,r,i){
   let col=[0xff9d20,0xba61ff,0xff4526][i];
   sphere(x,0,z,r,2,col,.35,t*.35,.1);glow(x,0,z,r*2.94,col,1.8);
   for(let j=0;j<52;j++){
    let a=j*7.7+t*.42,d=r*(1.05+sin(j*3+t)*.094);
    gem(x+cos(a)*d,sin(a*4+t)*r*.23,z+sin(a)*d,r*.08,5,col,t,a,a,.65,1.56,1,.15)
   }
  }
  for(let e of enemies){
   let x=e.x-px,z=e.y-pz,r=e.r,a=e.a||0;
   if(e===boss){sun(x,z,r,phase);if(e.fire<.54){
    halo(x,0,z,r+e.fire*83,0xff6985,.9);
    const count=[9,7,15][phase];
    for(let j=0;j<count;j++){
     let angle=phase===1?a+(j-3)*.17:a+j*tau/count+(e.turn+1)*.29;
     for(let q=1;q<=4;q++)glow(x+cos(angle)*(r+q*14),0,z+sin(angle)*(r+q*14),10,0xff658c,.94)
    }
   }continue}
   let bank=.36*sin(t*4+e.turn);
   if(e.kind==='gunner'){
    for(let i=0;i<3;i++){
     let b=a+i*tau/3+t*1.85;
     ship(x+cos(b)*22,sin(t)*5,z+sin(b)*22,8,4,0xffb777,.7,b+1.5)
    }
   }
   ship(x,0,z,r,4,e.flash>0?0xffffff:0xd91951,bank,a);
   ship(x,4,z,r*.67,5,0xff8979,bank,a,0,1,1,.37,.11);
   sphere(x,6,z,r*.27,4,0x311445,0,a,0,1.78,.74,1);
   for(let k of [-1,1]){
    let u=x-r*(cos(a)*.87+sin(a)*k*.79),v=z+r*(cos(a)*k*.79-sin(a)*.87);
    ship(u+cos(a)*r*.45,3,v+sin(a)*r*.45,r*.36,4,0xf75466,bank,a,0,1.6,.9,.45);
    for(let j=1;j<=6;j++){
     let l=j*r*.24;glow(u-cos(a)*l,0,v-sin(a)*l,r*(.53-j*.055),0xff3856,1.52-j*.18)
    }
    gem(u,0,v,r*.3,5,0xff6239,0,a,pi/2,1,2.1,1,.4);glow(u,0,v,r*1.4,0xff303c,1.6)
   }
   if(e.kind==='gunner'){halo(x,0,z,r*1.62,0xff5478);if(e.fire<.48)for(let j=1;j<=16;j++)glow(x+cos(a)*j*18,0,z+sin(a)*j*18,9,0xff3434,.78)}
  }
  for(let s of shots){
   let col=s.target?0x49ffdb:0xff355e,x=s.x-px,z=s.y-pz;
   gem(x,1,z,s.r*1.25,5,col,t*3,t*2,0,1,1,1,.33);glow(x,1,z,s.r*4,col,1.6)
  }
  for(let l of lasers)for(let i=0;i<40;i++){let q=i/40;glow(l.x-px+(l.X-l.x)*q,Math.sin(i*2)*4,l.y-pz+(l.Y-l.y)*q,12,0x67daff,1.3)}
  for(let f of fx){
   let q=f.life/f.max,col=parseInt(f.col.slice(1),16);
   if(f.wave)halo(f.x-px,0,f.y-pz,f.r*(1-q),col,q);
   else{let y=sin(q*pi)*f.vx*.12;gem(f.x-px,y,f.y-pz,f.r*q,5,col,t,q,0,1,1.6,1,.18);glow(f.x-px,y,f.y-pz,9*q,col,.8)}
  }
  for(let i=0;i<p.skills[0];i++){let [x,z]=moon(i);planet(x-px,14*sin(t*3+i),z-pz,13,i%3,t*2,.4)}
  for(let i=0;i<p.skills[5];i++){let a=t*-1.9+i*tau/p.skills[5],r=p.r+28;ship(sx+cos(a)*r,9,sz+sin(a)*r,9,5,0x4effe0,.5,a,0,1,.9,.7)}
  if(collapse){
   let {x,y,q,r}=collapse,l=Math.hypot(x-p.x,y-p.y),a=Math.atan2(y-p.y,x-p.x);
   for(let i=0;i<58;i++){let v=Math.max(0,q-i*.005),b=a+7*v*v,d=(1-v)*(l+75*v);glow(sx+cos(b)*d,0,sz+sin(b)*d,r*(1-v),0xff8a30,.65)}
   let b=a+7*q*q;sun(sx+cos(b)*(1-q)*(l+75*q),sz+sin(b)*(1-q)*(l+75*q),r*(1-q),(phase+2)%3)
  }
  let pull=108+24*objects.reach+48*p.skills[2]+p.lvl*3;
  for(let j=0;j<68;j++){
   let a=t*.35+tau*j/68;
   glow(sx+cos(a)*pull,0,sz+sin(a)*pull,4.2,0x81edff,.47)
  }
  for(let j=0;j<p.wake.length;j++){
   let f=p.wake[j],q=j/53;
   if(Math.hypot(f.x-p.x,f.y-p.y)>p.r)
    glow(f.x-px,0,f.y-pz,p.r*(.48+q),f.boost?0x45deff:0x806aff,q*(f.boost?.47:.12))
  }
  for(let i=0;i<88;i++){
   let q=(i*.618+t*.17)%1,a=i*17.34+p.spin*.54+q*q*4.9,d=p.r*1.46+(1-q)*pull*.87;
   let y=sin(i*6.9+p.spin)*d*.11;
   glow(sx+cos(a)*d,y,sz+sin(a)*d,2+q*4,i%4?0x92beff:0xffba57,q*.88)
  }
  if(p.inv>0)halo(sx,0,sz,p.r*1.58,0x89ffec,.65);
  singularity(sx,0,sz,p.r*1.29*(1+p.heat*.15)*(collapse?1+sin(collapse.q*pi)*1.25:1),phase,t,p.spin);
  flush();
  return (x,z)=>{x+=sx;z+=sz;let k=unit*dist/Math.max(1,dist-z*cos(tilt));return [x*k,z*sin(tilt)*k]}
 }
 return {title,game}
}
