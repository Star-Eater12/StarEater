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
 uniform vec4 well;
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
  if((kind==1.||kind==2.)&&seed<0.){
   gl_Position=vec4(pos.xy*view.xy,.48-point.z*.03,1.);
   V=vec3(0.,0.,1.);
  }
  // Deflect the projected silhouettes of distant rocks and planets.
  if((kind==1.||kind==3.||kind==4.) && frame.w!=0. && center.y < -150. && d>0.){
   vec2 axis=vec2(view.w,1.);
   vec2 ray=(gl_Position.xy/d-well.xy)*axis;
   float rho=length(ray)/well.z;
   float warp=smoothstep(150.,220.,-center.y)/(rho*rho+4.);
   gl_Position.xy=(well.xy+rot(-2.2*warp)*ray*(1.+3.7*warp)/axis)*d;
  }
  if(kind==0.)gl_Position=vec4(point.xy,.99999,1.);
 }`;
 // The orbit plane is fixed. Gas and individual clumps move within it.
 const diskTilt=.28,diskPitch=.48;
 const fragment=`#version 300 es
 precision highp float;
 in vec3 localPos,N,V;
 flat in vec4 tint;
 flat in float kind,seed;
 uniform vec4 frame;
 uniform vec4 view;
 uniform vec4 well; // projected center, horizon radius and accumulated spin
 uniform sampler2D terra;
 out vec4 outColor;
 mat2 rotate2(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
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
  float twist=2.65*exp(-.51*d);
  vec2 ray=rotate2(twist)*rel*(1.-5.7/(d*d+.48));
  vec2 parallax=vec2(frame.y,-frame.z)*.00011;
  vec2 p=ray+well.xy*axis+parallax;
  vec2 a=p*1.57+vec2(2.4,6.1);
  float veil=fb(a+vec2(fb(a*1.7),fb(a+4.)));
  float band=exp(-2.6*abs(p.y-p.x*.35-.36+veil*.9));
  float f=pow(veil,2.5)*band;
  vec3 col=vec3(.007,.015,.031)+1.15*f*mix(vec3(.09,.23,.39),tint.rgb,smoothstep(.33,.68,noise(a+7.)));
  col+=pow(max(0.,veil-.45),2.)*band*vec3(.74,.65,.53);
  col+=stars((p+parallax)*77.,.86)*vec3(.53,.73,1.)+stars((p+parallax*3.)*29.,.97)*vec3(1.,.86,.72);
  vec2 b=p*2.7+vec2(.34,2.1);
  float nebula=fb(b+veil*2.4);
  float ridge=exp(-9.*abs(nebula-.49+p.y*.27-p.x*.08));
  float mist=pow(noise(b*1.6+veil*2.),2.);
  col+=ridge*mist*(tint.rgb*.28+vec3(.015,.052,.09));
  col+=vec3(.1,.34,.45)*pow(nebula,5.)*band;
  col+=vec3(.27,.58,.74)*exp(-abs(d-2.29)*3.)*(.13+stars(p*54.,.53));
  // Fine dust on top of the distant stellar nursery.
  float dust=fb(p*9.+nebula*5.);
  col+=(.48+hash(floor(p*950.))*.75)*pow(dust,3.)*band*vec3(.39,.54,.67);
  col+=stars(p*165.,.927)*(.3+band*.65)*vec3(.77,.85,1.);
  col+=vec3(.86,.47,.23)*pow(dust,2.)*exp(-abs(d-2.15)*1.46);

  return col*(1.-smoothstep(.48,1.58,length(uv))*.56);
 }
 // Sample a comoving patch of gas. Polar coordinates wrap without a seam.
 float plasma(float a,float u,float speed){
  float b=a+well.w*speed+u*1.52;
  vec2 v=vec2(cos(b),sin(b));
  float cloud=noise(3.2*v+u*1.7);
  float thread=fb(vec2(19.*u+cloud*2.7+v.x,v.y*3.+v.x));
  return (.16+cloud*cloud*1.9)*(.17+1.6*thread*thread);
 }
 vec4 singularity(vec2 q){
  float spin=well.w;
  q=rotate2(-${diskTilt})*q;
  float r=length(q),a=atan(q.y,q.x);
  float pitch=${diskPitch};
  // The far side is refracted above the shadow and again below it.
  vec2 plane=vec2(q.x,q.y/pitch);
  float u=length(plane),b=atan(plane.y,plane.x);
  float inner=plasma(b,u,1.52);
  float outer=plasma(b,u,.78);
  float gas=mix(inner,outer,smoothstep(1.47,2.4,u));
  float arm=b+spin*.96+u*1.32;
  float fire=pow(.5+.5*cos(arm*2.+.7*sin(arm)),5.);
  float band=smoothstep(1.05,1.4,u)*(1.-smoothstep(1.52,3.54,u));
  float front=1.-smoothstep(-.35,.04,q.y);
  float visible=mix(smoothstep(1.,1.16,r),1.,front);
  float filaments=noise(vec2(118.*u+4.*gas,8.*sin(b+spin*.77)));
  float disc=band*visible*(.19+gas*1.16+fire*.71)*(.87-.26*cos(b))*(.64+.65*filaments);
  disc+=.32*visible*exp(-abs(u-1.42)*39.);
  float arc=r-(1.14+.24*max(0.,sin(a)));
  float loop=exp(-abs(arc)*8.)*(.34+.85*abs(sin(a)))*plasma(a,arc+1.4,1.24);
  float rim=abs(r-1.);
  float flare=pow(.5+.5*cos(a+spin*1.63+rim*3.),14.);
  float edge=exp(-rim*49.)*(.78+1.8*flare)+exp(-rim*7.)*(.17+.59*flare);
  float outside=smoothstep(.95,1.02,r);
  float veins=noise(vec2(297.*u+gas*9.,7.*sin(b+spin*.7)));
  float shear=.79+.35*veins+.19*filaments;
  float power=disc*shear+edge+outside*loop;
  float photon=exp(-abs(r-1.026)*171.);
  power+=photon*(.69+.67*flare);
  power*=.97-.27*cos(b);
  float haze=.23*exp(-abs(q.y)*1.8-abs(q.x)*.54)+.13*exp(-rim*2.);
  vec3 color=tint.rgb*(power+haze*outside)+vec3(1.,.79,.48)*pow(power,2.8)*.21;
  color+=vec3(.23,.075,.025)*outside*exp(-rim*2.5);
  color=1.13*(1.-exp(-1.38*color));
  color+=vec3(.85,.76,.62)*.24*photon;
  color*=smoothstep(.48,.87,r);
  float alpha=max(1.-outside,smoothstep(.01,.82,power+haze));
  return vec4(color,alpha)*(1.-smoothstep(3.23,3.74,r));
 }
 // Noise in object coordinates avoids both a visible meridian and polar stretching.
 float lattice(vec3 p){
  p=fract(p*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
 }
 float field(vec3 p){
  vec3 a=floor(p),u=fract(p);u=u*u*(3.-2.*u);
  vec3 x=vec3(1,0,0),y=x.zxy,z=x.yzx;
  return mix(mix(mix(lattice(a),lattice(a+x),u.x),mix(lattice(a+y),lattice(a+x+y),u.x),u.y),
    mix(mix(lattice(a+z),lattice(a+x+z),u.x),mix(lattice(a+y+z),lattice(a+x+y+z),u.x),u.y),u.z);
 }
 float terrain(vec3 p){
  float h=0.,w=.51;
  for(int i=0;i<6;i++){
   h+=field(p)*w;
   p=2.06*mat3(.8,-.6,0.,.48,.64,-.6,.36,.48,.8)*p+13.4;
   w*=.49;
  }
  return h;
 }
 vec3 world(vec3 p,vec3 n,vec3 v,vec3 l){
  float id=floor(seed),key=fract(seed);
  vec3 off=vec3(7.,23.,61.)*key+id*3.;
  vec3 climate=fract(key*vec3(73.37,177.71,321.93));
  vec3 q=p*(1.34+climate.x*4.85)+off;
  float turbulence=terrain(q);
  float relief=terrain(q*1.74+.86*turbulence);
  float coast=.58*turbulence+.42*relief;
  float grit=terrain(q*16.+relief);
  float rough=abs(grit-.5);
  float lat=p.y;
  vec3 ground,emit=vec3(0.),air=vec3(.18,.48,.91);
  float mirror=0.;
  if(id==2.||id==3.){
   vec3 storm=normalize(vec3(sin(39.*key),climate.y-.5,cos(39.*key)));
   vec3 d=p-storm;
   float oval=length(d*vec3(4.,8.,4.));
   float bands=lat+.038*(relief-.5)+.095*exp(-oval*oval);
   float eddy=terrain(vec3(q.x+grit,bands*(16.+46.*climate.y)+key*77.,q.z));
   float winds=.23*sin(bands*(13.+34.*climate.x)+3.*eddy)+.19*sin(bands*68.+eddy*3.1)+.51*eddy+.2;
   vec3 dark=id==2.?vec3(.26,.12,.064):vec3(.018,.09,.19);
   air=id==2.?vec3(.93,.67,.38):vec3(.24,.74,.87);
   air=mix(air,id==2.?vec3(.85,.55,.99):vec3(.17,.95,.62),climate.z);
   dark=mix(dark,air*.24,climate.x);
   ground=mix(dark,air,clamp(winds,0.,1.));
   ground=mix(ground,vec3(.91,.88,.81),smoothstep(.72,.93,eddy));
   ground=mix(ground,dark*1.31,1.-smoothstep(.35,1.14,oval+.32*grit));
  }else if(id==1.||id==4.){
   float ridge=1.-abs(2.*relief-1.);
   air=id==1.?vec3(.9,.38,.16):vec3(.35,.8,.98);
   air=mix(air,id==1.?vec3(.5,.32,.49):vec3(.42,.46,.91),climate.y);
   ground=mix(air*.21,air,clamp(1.34*coast+grit*.44-.27,0.,1.));
   float fractures=abs(terrain(q*2.7+.65*grit)-.52);
   if(id==1.){
    emit=vec3(1.5,.28,.036)*exp(-fractures*(36.+climate.z*120.))*smoothstep(.45,.65,relief);
    ground*=.56+.42*ridge;
   }else{
    ground=mix(ground,vec3(.91,.97,1.),smoothstep(.44,.62,coast+rough*.36));
    ground*=.61+.39*smoothstep(0.,.018,fractures);
   }
  }else{
   float sea=(id==0.?.52:.435)+.22*(climate.y-.5);
   float h=coast+.048*(grit-.5)-sea;
   vec3 ocean=mix(vec3(.009,.044,.138),vec3(.032,.38,.47),exp(-abs(h)*37.));
   vec3 plain=mix(vec3(.066,.19,.112),vec3(.57,.34,.145),smoothstep(.4,.61,relief-abs(lat)*.1));
   if(id==5.){
    air=vec3(.21,.79,.69);
    ocean=mix(vec3(.006,.057,.063),vec3(.11,.64,.59),exp(-abs(h)*23.));
    plain=mix(vec3(.036,.16,.086),vec3(.48,.56,.14),smoothstep(.35,.68,relief));
   }
   plain=mix(plain,vec3(.75,.35,.13),smoothstep(.48,.98,climate.y));
   vec3 rock=mix(plain,vec3(.37,.33,.31),smoothstep(.075,.16,h));
   ground=mix(ocean,rock*(.65+.71*grit),smoothstep(-.003,.004,h));
   ground=mix(ground,vec3(.83,.88,.93),smoothstep(.79,.88,.51*(climate.z-.5)+abs(lat)+h*.83+rough*.28));
   mirror=1.-smoothstep(-.01,.015,h);
   vec3 wind=p;wind.xz=rotate2(.012*frame.x+.22*lat+.078*turbulence)*wind.xz;
   float cloud=terrain(wind*8.6+off+relief*.65);
   float cover=smoothstep(.52,.72,.32*(climate.x-.5)+cloud+.21*(grit-.5));
   ground=mix(ground,vec3(.93,.97,1.),cover*.89);
   mirror*=1.-cover;
   emit=vec3(1.,.51,.19)*smoothstep(.78,.97,field(q*68.))*smoothstep(.48,.62,grit)*exp(-abs(h-.018)*31.)*.8;
  }
  vec3 bump=cross(dFdx(n),dFdy(n));
  float detail=grit*(1.-mirror);
  vec3 dn=dFdx(n),dm=dFdy(n);
  vec3 grad=cross(dm,n)*dFdx(detail)+cross(n,dn)*dFdy(detail);
  vec3 perturbed=normalize(n-.008*grad/max(.0000001,length(bump)));
  float sun=dot(n,l);
  float diffuse=max(0.,dot(perturbed,l))*.52+max(0.,sun)*.48;
  float fres=pow(max(0.,1.-dot(n,v)),3.6);
  float spec=pow(max(0.,dot(n,normalize(v+l))),87.)*mirror;
  vec3 light=ground*(.047+1.29*diffuse)+spec*vec3(.61,.71,.86);
  light+=air*(fres*(.22+1.67*smoothstep(-.37,.65,sun))+.09*diffuse);
  light+=emit*(id==1.?1.:1.-smoothstep(-.3,.14,sun));
  return light;
 }
 // Sample a rotating sphere about a tilted axis. Keep the release front
 // in camera space so surface motion never pulls detached matter back.
 vec3 longitude(vec3 p,float angle,float tilt){
  p.xy=rotate2(-tilt)*p.xy;
  p.xz=rotate2(angle)*p.xz;
  p.xy=rotate2(tilt)*p.xy;
  return p;
 }
 float craters(vec2 p,vec2 light){
  vec2 id=floor(p);
  vec2 d=fract(p)-.5-.29*(vec2(hash(id),hash(id+41.))-.5);
  float r=length(d)/(.09+.26*hash(id+16.));
  float wall=smoothstep(.35,.91,r)*(1.-smoothstep(.91,1.14,r));
  float rim=smoothstep(.95,1.08,r)*(1.-smoothstep(1.08,1.32,r));
  return (rim-wall)*dot(d,light)*2.1-.12*(1.-smoothstep(.66,1.,r));
 }
 void main(){
  vec2 uv=localPos.xy;float r=length(uv);
  if(kind==0.){outColor=vec4(sky(uv),1.);return;}
  if(kind==6.){if(r>1.)discard;outColor=singularity(uv*3.75);return;}
  if(kind==11.){
   // Limb emission and rising threads of gas outside the photosphere.
   vec2 radial=uv*1.35;
   float h=length(radial)-1.;
   if(h<-.004||h>.35)discard;
   vec2 axis=normalize(radial);
   float t=frame.x;
   float edge=axis.x+.075*sin(axis.y*17.)+.038*sin(axis.y*53.);
   float visible=smoothstep(-.032,.045,edge-tint.a);
   float curl=fb(axis*9.+vec2(.31*t,4.*h-.67*t));
   vec2 p=rotate2(.035*t+.14*h+curl*.076)*axis;
   float stream=fb(p*79.+h*6.-t*.62);
   float corona=exp(-max(h,0.)*(12.+28.*(1.-curl)))*(.22+1.6*stream);
   float loop=0.;
   for(int i=0;i<5;i++){
    float j=float(i),angle=.51+1.33*j+.49*sin(j*9.17)-.064*t;
    vec2 local=rotate2(-angle)*axis;
    float rise=.024+.136*(.5+.5*sin(j*7.9+t*(.65+.09*j)));
    float band=h-rise*(1.-pow(min(1.,abs(local.y)/(.086+.034*cos(j*4.))),2.))+.065*(curl-.5);
    loop+=smoothstep(.991,.998,local.x)*exp(-abs(band)*121.)*(.1+.88*stream)*smoothstep(.01,.079,rise);
   }
   vec3 c=vec3(1.,.38,.064)*(corona+loop)+vec3(1.,.68,.22)*exp(-max(0.,h)*109.);
   outColor=vec4(c*visible*(1.-smoothstep(.21,.35,h)),0.);return;
  }
  if(kind==10.){
   // A narrow tear, with two independently moving layers of heated gas.
   vec2 q=rotate2(-.39)*uv;
   float t=frame.x, y=q.y;
   float taper=1.-smoothstep(.48,.91,abs(y));
   float mid=.075*sin(6.*y+.36*t)+.024*sin(15.*y-.52*t);
   float x=q.x-mid, dust=fb(vec2(8.*x,4.*y-.64*t));
   float width=(.072+.103*dust)*taper;
   float dist=abs(abs(x)-width);
   float filament=exp(-78.*dist)+.35*exp(-26.*dist);
   float flame=exp(-6.*abs(x))*(.4+1.6*dust);
   float trail=exp(-85.*abs(dist-.1-.065*sin(9.*y+2.*t+6.*dust)));
   vec3 color=vec3(1.,.36,.017)*flame+vec3(1.,.78,.28)*(filament+.52*trail);
   float shadow=1.-smoothstep(0.,.04,abs(x)-width);
   outColor=vec4(color*taper*(1.-shadow*.37),shadow*taper*.91);return;
  }
  if(kind==9.){
   float dist=r*1.14-1.;
   float strength=exp(-max(0.,dist)*38.)*(1.-smoothstep(.04,.139,dist));
   float sun=clamp(.41+dot(uv,vec2(-.61,.58)),.02,1.);
   outColor=vec4(tint.rgb*strength*sun*.68,0.);return;
  }
  if(kind==7.){float f=pow(max(0.,1.-r),3.);outColor=vec4(tint.rgb*f*tint.a,0.);return;}
  if(kind==8.){float f=1.-smoothstep(.012,.036,abs(r-.95));outColor=vec4(tint.rgb*f*tint.a,0.);return;}
  vec3 n=normalize(N),v=normalize(V),l=normalize(vec3(-.72,.52,.36));
  float facing=max(0.,dot(n,v)),diff=max(0.,dot(n,l));
  vec3 base=tint.rgb,p=localPos;
  float edge=pow(1.-facing,3.);
  vec3 col;
  if(kind==1.&&seed>=0.&&seed<6.){
   outColor=vec4(world(normalize(p),n,v,l),1.);return;
  }
  if((kind==1.||kind==2.)&&seed<0.){
    vec3 surface=normalize(p);
    if(surface.z<0.)discard;
    vec2 xy=surface.xy;
    float rim=1.-surface.z;
    float grain=fb(xy*64.+fb(xy*19.)*2.);
    float boundary=xy.x+.075*sin(xy.y*17.)+.038*sin(xy.y*53.)+.055*(grain-.5);
    float gap=boundary-tint.a;
    if(gap<0.)discard;
    if(seed==-1.){
     float t=frame.x;
     vec3 sun=longitude(surface,t*(.164-.044*surface.y*surface.y),-.21);
     float region=terrain(sun*3.5+7.);
     vec3 drift=vec3(region,field(sun*6.+t*.22),field(sun*7.-t*.16))-.5;
     float flow=terrain(8.*sun+2.7*drift+.08*t);
     float cells=terrain(sun*43.+drift*4.+flow*2.-t*.37);
     float granules=field(sun*154.+cells*1.7+t*.62);
     float spots=1.-smoothstep(.23,.36,.78*region+.22*flow);
     float heat=.32*region+.39*flow+.21*cells+.08*granules;
     col=mix(vec3(.58,.099,.009),vec3(1.55,1.16,.52),smoothstep(.24,.76,heat));
     col*=1.-.75*spots;
     col*=.59+.47*pow(surface.z,.58);
     col+=vec3(1.,.46,.08)*pow(rim,5.);
    }else if(seed==-2.){
     float t=frame.x-12.;
     vec3 globe=longitude(surface,-.079*t,.31);
     // The photographic plate covers one hemisphere. Its far limb rolls
     // away into shadow as the Earth turns, with separate upper winds.
     vec3 atlas=texture(terra,globe.xy*vec2(.488,-.488)+.5).rgb;
     float dusk=smoothstep(13.,20.,frame.x);
     vec3 light=normalize(vec3(-.84,.54-.22*dusk,.53-.94*dusk));
     float incidence=dot(surface,light);
     float day=smoothstep(-.22,.58,incidence);
     vec3 albedo=mix(vec3(.009,.036,.088),atlas,smoothstep(.0,.11,globe.z));
     float sea=smoothstep(.04,.2,atlas.b-atlas.r);
     float glint=pow(max(0.,dot(surface,normalize(light+vec3(0.,0.,1.)))),62.);
     vec3 wind=longitude(globe,-t*(.023+.019*cos(9.*globe.y)),.31);
     vec3 air=wind*vec3(5.,8.,5.);
     float weather=terrain(air+terrain(air*.85+t*.037)*2.4);
     float cloud=smoothstep(.53,.73,weather)*(.48+.52*field(air*8.));
     col=mix(albedo,vec3(.87,.93,.97),cloud*.63)*(.17+1.02*day)*(1.-.41*dusk);
     col+=vec3(.87,.86,.75)*glint*sea*.34*(1.-dusk);
     col+=vec3(.1,.42,.9)*(.035+pow(rim,3.)*.8)*(.24+.87*day);
     col+=vec3(.55,.83,1.)*pow(rim,10.)*(.25+.75*day);
    }else{
     float t=frame.x-12.;
     vec3 moon=longitude(surface,.069*t,-.22);
     float maria=smoothstep(.33,.56,terrain(moon*3.6+5.));
     float dust=terrain(moon*31.);
     vec3 light=normalize(vec3(-.89,.44-.05*t,.49-.096*t));
     vec2 ground=moon.xy/(1.+moon.z);
     float relief=craters(ground*8.,light.xy)+.57*craters(ground*23.,light.xy);
     float day=max(0.,dot(surface,light)+.42*relief+.16*(dust-.5));
     col=vec3(.88,.86,.82)*(.31+.35*maria+.41*dust+.29*relief)*(.045+pow(day,.72));
     col+=vec3(.028,.052,.095)*max(0.,surface.x);
    }
    col+=vec3(1.,.4,.09)*exp(-gap*56.)*(.6+grain);
    outColor=vec4(col,1.);return;
  }
  if(kind==2.){
    float t=frame.x;
    vec2 q=vec2(p.x+p.z*.38,p.y+p.z*.51)*4.;
    float f=fb(q*2.3+vec2(fb(q+t*.26),fb(q-t*.21))*3.);
    col=base*(.32+f*1.42)+vec3(1.,.88,.5)*pow(f,3.)*2.2+edge*.9;
  }else if(kind==3.){
    float u=length(p.xz);
    float k=.32+.68*noise(vec2(u*135.,seed));if(abs(u-1.47)<.029)discard;
    if(seed==15.){
     k=(.61+.28*noise(vec2(u*211.,seed))+.14*cos(u*81.))*(1.-.52*smoothstep(1.48,1.52,u));
     if(u<1.27||u>1.79)discard;
    }
    col=base*k*(.53+.45*smoothstep(-.52,.1,-p.z)); 
  }else if(kind==4.){
    vec3 lightDir=normalize(vec3(well.xy,-.25)+vec3(-.72,.58,-.16));
    float warm=max(0.,dot(n,lightDir));
    vec3 shine=vec3(1.,.66,.34);
    if(frame.w==0.&&seed==24.){
     float dust=noise(12.*(p.xy+p.z*.51));
     outColor=vec4(base*(.28+.5*diff+.15*dust+.22*warm),1.);return;
    }
    if(seed==25.||seed==26.){
     float grit=noise(18.*p.xy+p.z*5.);
     vec3 dust=base*(.34+.5*diff+.17*grit+.18*warm);
     if(seed==25.)dust+=vec3(.11,.24,.31)*edge;
     else dust+=vec3(1.,.43,.045)*pow(warm,3.)*(.44+.4*grit);
     outColor=vec4(dust,1.);return;
    }
    if(seed<0.){
     float fres=pow(max(0.,1.-facing),3.);
     float seam=step(.939,fract(4.*p.x+sign(p.z)*p.z*1.8));
     float fleck=noise(64.*p.xz);
     float panel=noise(floor(p.xz*vec2(8.,21.)));
     vec3 metal=base*(.84+.23*panel+.12*fleck-.28*seam);
     vec3 silver=vec3(.57,.74,1.);
     col=metal*(.25+.8*diff+.12*panel)+metal*shine*warm*1.62;
     col+=shine*pow(max(0.,dot(n,normalize(lightDir+v))),21.)*1.2;
     col+=silver*pow(max(0.,dot(n,normalize(v+vec3(.58,.42,-.45)))),30.)*.67;
     col+=fres*(.36*silver+shine*warm*1.36);
     if(seed==-3.)col+=vec3(.12,.43,.65)*fres;
    }else{
     if(seed==19.){
      vec2 uv=p.xy*7.+p.z;
      float maria=fb(uv),dust=fb(uv*8.);
      float craters=noise(uv*3.1);
      float rim=smoothstep(.72,.79,craters)-smoothstep(.8,.87,craters);
      float day=max(0.,dot(n,normalize(vec3(-.72,.35,.08))));
      col=base*(.35+.64*maria+.29*dust+.12*rim)*(.114+day)+edge*.075;
      outColor=vec4(col,1.);return;
     }
     float grain=noise(13.*(p.xy+p.z*.34))*.32+.68;
     col=base*grain*(.13+diff*.65)+shine*warm*warm*.43+edge*base*.33;
    }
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
 // Supply a complete sampler even before the optional Earth map arrives.
 const atlasTexture=gl.createTexture();
 gl.bindTexture(gl.TEXTURE_2D,atlasTexture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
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
 // A fighter built from lofted cross sections. Each material is one instanced draw.
 const plating=[],shell=[],glass=[],markings=[],jets=[];
 function loft(dest,sections,sides=8){
  const loops=sections.map(([x,y,z,h,d])=>Array.from({length:sides},(_,i)=>{
   const a=tau*(i+.5)/sides;
   return [x,y+h*Math.cos(a),z+d*Math.sin(a)]
  }));
  function face(p,q,r){
   const u=q.map((v,i)=>v-p[i]),v=r.map((w,i)=>w-p[i]);
   const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   for(let a of [p,q,r])dest.push(...a,...n)
  }
  for(let i=0;i<sides;i++){
   let k=(i+1)%sides;
   for(let j=1;j<loops.length;j++){
    const a=loops[j-1],b=loops[j];face(a[i],a[k],b[i]);face(b[i],a[k],b[k]);
   }
   face(loops[0][i],sections[0].slice(0,3),loops[0][k]);
   face(loops.at(-1)[i],loops.at(-1)[k],sections.at(-1).slice(0,3))
  }
 }
 // Nose, fuselage, canopy and ventral spine.
 loft(shell,[[-1.11,0,0,.14,.24],[-.65,.02,0,.34,.45],[.42,.01,0,.23,.36],[1.68,-.08,0,.05,.058]]);
 loft(plating,[[-.68,.24,0,.1,.25],[.38,.16,0,.13,.27],[1.66,-.053,0,.04,.063]]);
 loft(glass,[[-.28,.25,0,.06,.2],[.02,.29,0,.135,.188],[.32,.247,0,.11,.15],[.86,.107,0,.024,.094]]);
 loft(markings,[[.9,.095,0,.023,.042],[1.65,-.01,0,.012,.02]]);
 for(const s of [-1,1]){
  // Swept wings and armoured tips.
  loft(shell,[[-1.21,.04,s*1.41,.03,.095],[-.82,.05,s*.91,.115,.85],[-.25,.04,s*.65,.12,.58],[.72,-.03,s*.37,.04,.06]],4);
  loft(plating,[[-1.09,.086,s*1.43,.032,.048],[-.66,.135,s*.94,.039,.71],[.55,.007,s*.48,.032,.05]],4);
  loft(markings,[[-.88,.141,s*1.31,.016,.116],[-.47,.15,s*.988,.02,.156],[.31,.073,s*.55,.017,.03]],4);
  loft(shell,[[-1.19,.042,s*1.47,.065,.063],[-.85,.1,s*1.47,.06,.06],[-.51,.1,s*1.48,.013,.028]]);
  loft(plating,[[-1.07,.42,s*.76,.043,.027],[-.94,.39,s*.74,.287,.047],[-.31,.13,s*.63,.075,.05]],4);
  // Twin nacelles, combustors, nozzle collars and intake stripes.
  loft(shell,[[-1.32,.015,s*.52,.169,.162],[-1.04,.018,s*.52,.238,.219],[-.37,.016,s*.49,.259,.24],[.51,.018,s*.4,.131,.147],[.71,.008,s*.39,.057,.085]],10);
  loft(plating,[[-.84,.178,s*.52,.127,.188],[-.25,.183,s*.49,.107,.194],[.71,.045,s*.38,.081,.099]]);
  loft(markings,[[-.36,.204,s*.498,.117,.19],[-.19,.192,s*.494,.113,.19]]);
  for(let j=0;j<4;j++){
   let x=-1.29+j*.083,y=.199+j*.014;
   loft(plating,[[x,.02,s*.52,y,y],[x+.027,.02,s*.52,y,y]],10)
  }
  loft(jets,[[-1.355,.02,s*.52,.142,.135],[-1.313,.02,s*.52,.155,.145]],12);
  for(let i=0;i<4;i++)loft(shell,[[-.72+i*.062,.305,s*.52,.015,.11],[-.695+i*.062,.305,s*.52,.015,.11]],4)
 }
 // Full Blender geometry for close-ups, original low-poly mesh for small silhouettes.
 const falconParts=typeof falcon==='undefined'||typeof atob==='undefined'?null:falcon.map((encoded,i)=>{
  const raw=atob(encoded),vertices=new Float32Array(raw.length/2);
  for(let j=0;j<vertices.length;j++){
   const k=2*j,bits=raw.charCodeAt(k)|(raw.charCodeAt(k+1)<<8);
   vertices[j]=((bits<<16)>>16)/16000
  }
  return batch('falcon'+i,vertices)
 });
 const parts=[shell,plating,glass,markings,jets].map((mesh,i)=>batch('hull'+i,mesh));
 function fighter(x,y,z,r,pitch,yaw,roll,paint,accent,thrust,stretch=[1,1,1],flash=false){
  const palette=[0x263244,paint,0x0d253e,accent,thrust];
  const hull=falconParts&&r>29?falconParts:parts;
  hull.forEach((draw,i)=>draw(x,y,z,r,i===4?5:4,flash?0xfff9ef:palette[i],pitch,yaw,roll,...stretch,i===4?.42:-1-i));
  for(const s of [-1,1])for(let i=0;i<13;i++){
   const k=i/13,dx=(-1.36-k*(roll?1.38:.78))*r*stretch[0],dy=.02*r,dz=s*r*.52*stretch[2];
   const u=dx*cos(roll)-dy*sin(roll),v=dx*sin(roll)+dy*cos(roll);
   const h=v*cos(pitch)-dz*sin(pitch),l=v*sin(pitch)+dz*cos(pitch);
   glow(x+u*cos(yaw)-l*sin(yaw),y+h,z+u*sin(yaw)+l*cos(yaw),r*(.39-.2*k),thrust,.87*(1-k)**2)
  }
 }
 // Blender export. Merge components by material before instancing.
 const library={},fleet={};
 if(typeof fleetData!=='undefined')for(const [name,components] of Object.entries(fleetData)){
  const groups=library[name]=[[],[],[],[]];
  const smooth=name==='world'||name==='closeup';
  for(const [mat,encoded] of components){
   const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),view=new DataView(bytes.buffer);
   let pos=0;
   const read=()=>{pos+=2;return view.getUint16(pos-2,true)};
   const count=read(),points=[];
   for(let i=0;i<count;i++)points.push([0,1,2].map(()=>{pos+=2;return view.getInt16(pos-2,true)/10000}));
   while(pos<bytes.length){
    const a=points[read()],b=points[read()],c=points[read()];
    if(smooth){for(const v of [a,b,c])groups[mat].push(...v,...v);continue}
    const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((h,i)=>h-a[i]);
    for(const point of [a,b,c])groups[mat].push(...point,y*w-z*v,z*u-x*w,x*v-y*u)
   }
  }
  if(!smooth&&name!=='basalt')fleet[name]=groups.map((g,i)=>g.length?batch(name+i,g):null)
 }
 function model(name,x,y,z,r,pitch,yaw,roll,paint,lit,flash=false){
  if(!fleet[name]){fighter(x,y,z,r,pitch,yaw,roll,paint,lit,lit);return}
  const colors=[0x243244,paint,0xb7cddd,lit];
  fleet[name].forEach((draw,i)=>draw?.(x,y,z,r,i===3?5:4,flash?0xffffff:colors[i],pitch,yaw,roll,1,1,1,i===3?.23:-1))
 }
 // Cut hull plates, truss, fork, radiator, pipe elbow and paired tanks.
 const salvage=[
  [[0,0,1.06,.57,.14],[.52,.68,.49,.19,.12]],
  [[0,.5,1.25,.13,.14],[0,-.5,1.25,.13,.14],[-.7,0,.1,.51,.1],[.56,0,.1,.51,.1]],
  [[-.74,0,.22,.94,.33],[.22,.71,.95,.15,.23],[0,-.71,.78,.14,.15]],
  [[0,0,.18,1,.28],...[-.71,-.25,.21,.67].map(y=>[0,y,1,.095,.15])],
  [[-.52,0,.32,1,.34],[.24,-.69,.75,.32,.34],[.96,-.69,.1,.45,.44]],
  [[0,0,.84,.27,.15],[-.47,0,.32,1,.36],[.47,.12,.32,.78,.36]]
 ].map((parts,i)=>{
  const mesh=[];
  for(const [x,y,w,h,d] of parts){
   const pts=Array.from({length:8},(_,j)=>[x+(j&1?w:-w),y+(j&2?h:-h),j&4?d:-d]);
   for(const [a,b,c,e] of [[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[0,1,5,4],[2,3,7,6]]){
    tri(mesh,pts[a],pts[b],pts[c]);tri(mesh,pts[a],pts[c],pts[e])
   }
  }
  return batch('salvage'+i,mesh)
 });
 const bg=batch('sky',quad),sphere=batch('sphere',library.world?.[2]||orb),rings=batch('rings',band),gem=batch('shards',diamond),ship=batch('ships',wing),stone=batch('rocks',library.basalt?.[2]||rock),disc=batch('singularity',quad,true),light=batch('lights',quad,true);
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
 const colors=[0x398bd5,0xf79668,0x927cfd,0x52d5bf,0x7bcfff,0x86c678],hues=[0xff943e,0xb06fff,0xff3f61,0xffe185];
 const cos=Math.cos,sin=Math.sin;
 function glow(x,y,z,r,col,intensity=1){light(x,y,z,r,7,col,0,0,0,1,1,1,0,intensity)}
 function halo(x,y,z,r,col,opacity=1){light(x,y,z,r,8,col,0,0,0,1,1,1,0,opacity)}
 function planet(x,y,z,r,id,a,tilt,variant=0){
  sphere(x,y,z,r,1,colors[id],0,a,tilt,1,1,1,id+Math.min(.99999,Math.abs(variant)/tau));
  if(id===2){
   const ringPitch=.2+.55*Math.abs(sin(variant*11))-cameraTilt;
   rings(x,y,z,r,3,0xd3b696,ringPitch,0,tilt);
   if(sin(variant*7)>0)rings(x,y,z,r*1.59,3,0x9d8b83,ringPitch,0,tilt)
  }
  glow(x,y,z,r*1.69,colors[id],.29);
  if(r>26&&cameraTilt===0){
   const limb=r/Math.sqrt(1-(r/(distance-z))**2);
   light(x,y,z,limb*1.14,9,[0x57b8ff,0xfb6a31,0xc3894e,0x459adb,0x98caff,0x55bba9][id])
  }
 }
 function singularity(x,y,z,r,phase,t,spin=t*1.48,accent=hues[phase]){
  const k=scaleY/(1-(z*cos(cameraTilt)+y*sin(cameraTilt))/distance);
  gl.uniform4f(well,x*k/aspect,(y*cos(cameraTilt)-z*sin(cameraTilt))*k,r*k,spin);
  // Bright clumps shear around the same inclined plane as the gas.
  for(let i=0;i<19;i++){
   let d=1.28+1.61*(i*.618%1),a=i*12.92+spin*2.95/d**1.5;
   for(let j=0;j<10;j++){
    let b=a-j*.043,u=cos(b)*d,v=-sin(b)*d*diskPitch;
    if(v>0&&u*u+v*v<1.15)continue;
    let dx=r*(u*cos(diskTilt)-v*sin(diskTilt)),dy=r*(v*cos(diskTilt)+u*sin(diskTilt));
    glow(x+dx,y+dy*cos(cameraTilt),z-dy*sin(cameraTilt),r*(.18-j*.009),i%3?accent:0xffefb4,(1-j*.1)*.92)
   }
  }
  disc(x,y,z,r*3.75,6,accent);
 }
 function camera(w,h,unit,t,x,y,tilt,phase){
  cameraTilt=tilt;scaleY=2*unit/h;aspect=w/h;distance=Math.max(h*1.17,w*.71)/unit;
  gl.uniform4f(view,2*unit/w,2*unit/h,Math.max(h*1.17,w*.71)/unit,w/h);
  gl.uniform4f(frame,t,x,y,tilt);
  bg(0,0,0,1,0,[0x4583a6,0xa35ca6,0xb85a43,0xffb873][phase])
 }
 function title(w,h,t){
  camera(w,h,1,t,t*14,0,0,0);
  let mobile=w<721&&h>510,x=w*(mobile?.06:.214),y=h*(mobile?.256:.066),r=Math.min(w*(mobile?.17:.112),h*(mobile?.132:.194));
  for(let i=0;i<130;i++){
   let a=t*.044+i*44.7,d=r*(2.1+1.6*Math.abs(sin(i*11.74))),z=d*sin(a)*.59;
   let px=cos(a)*d,py=.25*px+z*.48+r*.24*sin(i*38.1);
   stone(x+px,y+py,z,r*(.012+.058*(sin(i*14)*.5+.5)**4),4,0x787490,t*.17+i,a*2,i,1.3,1,.75)
  }
  planet(x-r*1.50,y+r*1.14,-r*.87,r*.24,0,t*.09,-.25);
  planet(x+r*1.26,y+r*1.42,-r*.56,r*.25,2,t*.12,-.22);
  // A flight of ships passes above the debris plane and catches the light of the disk.
  const drift=sin(.22*t);
  for(const [u,v,z,size] of [[-.94,-1.34,.4,.09],[.07,-1.44,.59,.12],[.78,-1.29,.84,.415]]){
   const a=mobile?.64:1;
   fighter(x+r*(u+.10*drift),y+r*(v+.055*sin(t*.4+u)),r*z,r*size*a,
    -.25+.08*drift,4.14+.09*u,.71+.055*drift,0x9caabd,0xe05a18,0x47caff)
  }
  singularity(x,y,0,r,0,t);flush()
 }
 function game(w,h,unit,t,player,objects){
  const {food,enemies,boss,shots,fx,lasers,phase,collapse,moon,age,shake}=objects;
  let p=player;
  const entry=Math.max(0,1-age/1.6)**3;
  const plunge=Math.max(0,p.dash/.28);
  let tilt=.87-.048*sin(pi*plunge)**2-.22*entry;
  unit*=1+entry*.56-.045*sin(pi*plunge)**2;
  let sx=p.leanX+shake*sin(t*93)*.32,sz=p.leanY+shake*sin(t*81)*.32;
  camera(w,h,unit,t,p.x,p.y,tilt,phase);
  let dist=Math.max(h*1.17,w*.71)/unit;
  // Far field sits behind the play plane and drifts at a slower rate.
  let rad=Math.min(w,h)/unit,span=w/unit*2.7;
  const wrap=(x,b)=>((x%b)+b)%b-b*.5;
  let giant=wrap(w/unit*2.22-p.x*.13,span);
  planet(giant,-rad*1.03,-rad*.25,rad*.45,p.skyClass??(phase+1)%4,t*.042,-.24,p.skySeed||0);
  for(let i=0;i<143;i++){
   let a=i*287.937;
   let x=wrap(44*i+sin(i)*428-p.x*.35,span),z=wrap(i*73+cos(i)*60-p.y*.35,h/unit*2.9);
   stone(x,-220-190*sin(a)**2,z,5+15*(.5+.5*cos(a))**4,4,0x42466b,a+t*.13,a,a*.43,1.3,1,.84)
  }
  let px=p.x-sx,pz=p.y-sz;
  if(objects.rift){
   let x=objects.rift.x-px,z=objects.rift.y-pz;
   // Two fractured banks stand clear of the opening. The HUD owns the hold arc.
   disc(x,0,z,84,10,0xffbc53);
   for(let side of [-1,1])for(let j=0;j<15;j++){
    const v=j/7-1,span=Math.sqrt(Math.max(0,1-v*v)),h=side*17+j*9.34;
    const u=side*(21+11*span+6*sin(h))+5*sin(v*4+t*.36);
    const dx=u*cos(.39)-v*57*sin(.39),dy=u*sin(.39)+v*57*cos(.39);
    const depth=3*sin(t*.71+h),size=(3+8*span)*(.75+.25*cos(h));
    stone(x+dx,dy*cos(tilt)+depth*sin(tilt),z-dy*sin(tilt)+depth*cos(tilt),
     size,4,j%3?0x695447:0xa5723a,tilt*.3,h,.4+side*.24,.76,1.52,.83,26);
    glow(x+dx*.84,dy*cos(tilt),z-dy*sin(tilt),size*2,0xffa41c,.38)
   }
  }
  if(p.flash>0){
   let q=1-p.flash/.48;
   for(let j=0;j<135;j++){
    let a=j*tau/135,r=370*q;
    glow(sx+cos(a)*r,0,sz+sin(a)*r,42,0xffb047,1-q)
   }
  }
  for(let f of food){
   let q=f.fall||0,x=f.x-px,z=f.y-pz,r=f.r*(1-q*q),a=f.seed+t*(f.type===1?.23:.79),y=sin(a)*6*(1-q);
   if(q){
    // Recede along the viewing axis so the near side also slips behind the shadow.
    let sink=p.r*2.7*q*q*q;
    y-=sink*cos(tilt);z-=sink*sin(tilt);
    for(let j=1;j<=12;j++){
     let h=f.tail[f.tail.length-j];if(!h)break;
     glow(sx+h.x,y,sz+h.y-sink*sin(tilt),r*(1.9-j*.085),f.type===1?0xff9148:0x68ecff,.52-j*.04)
    }
   }
   if(Math.abs(x)>w/unit*1.1||Math.abs(z)>h/unit*1.45)continue;
   if(!q&&Math.hypot(f.vx,f.vy)>82)for(let j=1;j<9;j++)
    glow(x-f.vx*j*.008,y,z-f.vy*j*.008,r*1.5,0x83eaff,.32-j*.035);
   if(f.type===1)planet(x,y,z,r*1.35,f.id,a+q*5,-.35+sin(f.seed)*.28,f.seed);
   else if(f.type===0||f.wreck){
    const type=Math.floor(f.seed*31)%12;
    const paint=[0x8ca6b7,0xb7b6ac,0x927969,0x75889e,0xada08b][Math.floor(f.seed*19)%5];
    const pitch=.69*sin(a*1.3),yaw=a+q*5,roll=.48*cos(a);
    const marker=f.wreck?0xff735f:0x68d8f6;
    if(type<3&&fleet[['panel','bell','boom'][type]]){
     fleet[['panel','bell','boom'][type]].forEach((draw,i)=>draw?.(x,y,z,r*1.4,4,
       [0x273446,paint,0xa7aeb7,marker][i],pitch,yaw,roll,1,1,1,25))
    }else if(type<6){
     stone(x,y,z,r*1.28,4,paint,pitch,yaw,roll,1.35,.42+.14*(type%3),.82,25)
    }else{
     salvage[type-6](x,y,z,r*1.18,4,paint,pitch,yaw,roll,1,1,1,25)
    }
    glow(x,y,z,r*3.7,marker,.39)
   }
   else{
    let col=f.wreck?0xff735f:f.type===2?0xff609c:0x50eaff;
    gem(x,y,z,r*1.13,5,col,a+q*5,a*1.4,.4,1,1+q*1.8,1,.12);
    glow(x,y,z,r*4.7,col,.83);
    if(f.type===2)halo(x,y,z,r*1.8,col)
   }
  }
  function sun(x,z,r,i){
   let col=[0xff9d20,0xba61ff,0xff8726][i];
   sphere(x,0,z,r,2,col,.35,t*.35,.1);glow(x,0,z,r*2.94,col,1.8);
   for(let j=0;j<52;j++){
    let a=j*7.7+t*.42,d=r*(1.05+sin(j*3+t)*.094);
    gem(x+cos(a)*d,sin(a*4+t)*r*.23,z+sin(a)*d,r*.08,5,col,t,a,a,.65,1.56,1,.15)
   }
  }
  for(let e of enemies){
   let x=e.x-px,z=e.y-pz,r=e.r,a=e.a||0;
   if(e===boss){sun(x,z,r,phase);if(e.flare){
    for(let arm=0;arm<3;arm++)for(let j=0;j<42;j++){
     let a=t*1.35+arm*tau/3-j*.033,d=r*(1.02+.47*sin(j*pi/42));
     glow(x+cos(a)*d,sin(a*2)*r*.32,z+sin(a)*d,r*.35,0xffbb4e,.78)
    }
   }
   if(!e.flare&&e.fire<.54){
    halo(x,0,z,r+e.fire*83,0xff6985,.9);
    const count=[9,7,15][phase];
    for(let j=0;j<count;j++){
     let angle=phase===1?a+(j-3)*.17:a+j*tau/count+(e.turn+1)*.29;
     for(let q=1;q<=4;q++)glow(x+cos(angle)*(r+q*14),0,z+sin(angle)*(r+q*14),10,0xff658c,.94)
    }
   }continue}
   let bank=.24*sin(t*4+e.turn);
   const paint={scout:0xef3441,lancer:0xff9a22,weaver:0xc059ff,gunner:0xff3630,warden:0xe89332,carrier:0xc12748,drone:0xff4a57};
   const lit=e.kind==='weaver'?0xfbaaff:e.kind==='gunner'&&e.fire<.48?0xffefac:0xff8536;
   model(e.kind,x,0,z,r,bank*.55,e.kind==='weaver'?t*1.7:a,0,paint[e.kind],lit,e.flash>0);
   switch(e.kind){
    case 'weaver':
     for(let j=0;j<4;j++){
      let b=t*1.7+j*pi*.5+.52;
      glow(x+cos(b)*r,0,z+sin(b)*r,14,0xef42ff,.82)
     }break;
    case 'lancer':
     if(e.charge>0||e.rush>0)glow(x,0,z,r*2.15,0xff9f16,.93);
     break;
    case 'gunner':
     for(const side of [-1,1]){
      const dx=e.fire<.48?1.31:-1.12,dz=side*.57;
      glow(x+r*(dx*cos(a)-dz*sin(a)),0,z+r*(dx*sin(a)+dz*cos(a)),r*.85,0xff4816,1.25)
     }
     halo(x,0,z,r*1.62,0xff5478);
     if(e.fire<.48)for(let j=1;j<=16;j++)glow(x+cos(a)*j*18,0,z+sin(a)*j*18,9,0xff3434,.78);
     break;
    case 'warden':
     if(e.shield)for(let j=-4;j<=4;j++){
      const b=a+j*.335;
      gem(x+cos(b)*r*1.33,1,z+sin(b)*r*1.33,5,5,0xffbe53,pi*.5,b,0,1,1.14,1,.08)
     }break;
    default:glow(x,1,z,r*1.6,0xff4050,.53);break;
   }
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
  let pull=objects.pull;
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
  singularity(sx,0,sz,objects.horizon,phase,t,p.spin);
  flush();
  return (x,z)=>{x+=sx;z+=sz;let k=unit*dist/Math.max(1,dist-z*cos(tilt));return [x*k,z*sin(tilt)*k]}
 }

// Coordinates in the camera plane, +Y up. Replaying a frame never advances a simulation.
function lastOrbit(t){
 const ramp=(a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
 function ease(a,b){const u=ramp(a,b);return u*u*(3-2*u)}
 const earth=t>=11.2,pan=earth?ease(11.2,19.5):ease(0,4.6),push=earth?ease(23.6,26.8):ease(8,11);
 const x=earth?-1550+1160*pan+294*push:-520+152*pan+244*push;
 const y=earth?-32+65*pan:-91+40*pan;
 const r=(earth?110:151)+32*pan+82*push;
 const bodies=[];
 function add(id,cx,cy,size,start,end,travel){
  const progress=ramp(start,end);
  bodies.push({id,cx,cy,size,start,end,travel,progress,front:2.36*progress-1.18})
 }
 if(!earth){
  add(-1,520-127*pan-33*t,48+63*pan,378-148*pan,2.25,7.45,2.46)
 }else{
  const drift=ease(18.9,24.5);
  const cx=388+33*pan-167*drift,cy=-187+244*pan;
  const size=627-456*pan;
  add(-2,cx,cy,size,19.65,23.72,2.23);
  // A slow arc across the dark side. The Moon is stripped first.
  const a=3.12-.094*(t-11.2);
  add(-3,cx+(1.44*size+119)*Math.cos(a),cy+(1.44*size+119)*Math.sin(a),size*.234,17.55,18.86,1.55)
 }
 return {t,x,y,r,bodies,earth}
}
// Stratified samples of a disk. Every parcel has one release time, with no cycling.
const parcels=Array.from({length:6200},(_,i)=>{
 const jitter=k=>Math.abs(Math.sin(k*57.819)*43758.5453)%1;
 const a=tau*jitter(i+3),r=Math.sqrt((i+jitter(i))/6200);
 const u=r*Math.cos(a),v=r*Math.sin(a);
 return [u,v,Math.sin(i*12.7),.38+1.5*(i*.618034%1)**3]
});
function debris(scene,body,emit,stride=1){
 const {t,x,y,r}=scene,{cx,cy,size,start,end,travel,id}=body;
 if(t<start||t>end+travel*1.13)return;

 for(let i=0;i<parcels.length;i+=stride*(id===-3?6:1)){
  const [u,v,lane,mass]=parcels[i];
  const release=start+(end-start)*(1.18+u+.075*Math.sin(v*17)+.038*Math.sin(v*53))/2.36;
  const q=(t-release)/(travel*(1+.11*lane));
  if(q<=0||q>=1)continue;
  const dx=cx+u*size-x,dy=cy+v*size-y;
  const fall=q*q*(1.9-.9*q);
  const d=Math.hypot(dx,dy)*(1-fall)+r*.91*fall;
  const a=Math.atan2(dy,dx)*(1-fall)+fall*(.21+lane*.056)-2.69*q**4;
  const scale=(id===-3?1.9:id===-1?5.1:3.75)*mass*Math.min(1,q*22,(1-q)*12);
  emit(x+Math.cos(a)*d,y+Math.sin(a)*d,scale,q,i,id===-1?1:q,a)
 }
}
 let earthMap;
 function prepareEnding(){
  if(earthMap)return;
  earthMap=new Image();
  earthMap.onload=()=>{
   gl.bindTexture(gl.TEXTURE_2D,atlasTexture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,earthMap);
   gl.generateMipmap(gl.TEXTURE_2D)
  };
  if(location.protocol!=='file:')earthMap.src='./earth.webp'
 }
 let hero;
 // A single, seekable shot clock drives both renderers.
 function finale(t){
  if(!hero){
   hero=batch('closeup',library.closeup?.[2]||orb);
   const surface=batches.pop();batches.splice(batches.findIndex(b=>b.transparent),0,surface)
  }
  const w=canvas.width,h=canvas.height,unit=Math.min(w/1600,h/870);
  const scene=lastOrbit(t);
  const {x,y,r,earth}=scene;
  camera(w,h,unit,t,earth?610+t*5:t*5,earth?280:0,0,2);
  singularity(x,y,0,r,2,t,t*.59,earth?0xc591fe:0xff9c59);
  for(const body of scene.bodies){
   const {cx,cy,size,front,id}=body;
   if(front<1.18){
    hero(cx,cy,1,size,id===-1?2:1,0xffffff,0,0,0,1,1,1,id,front);
    if(id===-1){
     light(cx,cy,0,size*1.35,11,0xff821f,0,0,0,1,1,1,0,front);
     glow(cx,cy,0,size*3,0xff821f,.52*(1-body.progress))
    }
   }
   debris(scene,body,(u,v,scale,q,i,heat,angle)=>{
    const col=id===-1?(i%4?0xff962d:0xffdd85):heat>.79?0xffba63:heat>.54?0xd77545:id===-2?[0x90b9eb,0x75889e,0x526378,0xb7bdc3,0x977965][i%5]:0xaba8b4;
    if(id!==-1&&i%3===0)stone(u,v,2,scale*(i%17===0?2.25:1.21),4,col,t+i,angle,t*.6+i,.62+i%7*.19,.39+i%3*.32,.7+i%5*.14,24);
    glow(u,v,3,scale*(id===-1?3.15:2.1),col,id===-1?.24:.12+.14*heat);
    if(id===-1&&i%3===0)glow(u,v,4,scale*1.05,heat>.5?0xffefc8:0xe6f5ff,.8)
   });
  }
  flush()
 }
 function observe(w,h,t,id,variant,rotation,zoom){
  const portrait=w<=h*.98,unit=Math.min(w,h);
  const x=portrait?0:w*.159,y=portrait?h*.16:0;
  const r=unit*(portrait?.29:.32)*zoom*(id===2?.82:1);
  camera(w,h,1,t,t*14,0,0,0);
  gl.uniform4f(well,4,4,.015,0);
  planet(x,y,0,r,id,rotation+t*.048,-.27,variant);
  for(let i=0;i<84;i++){
   const a=i*18.22+.031*t,d=r*(2.3+sin(i*4.29)*.48);
   const z=sin(a)*d*.66;
   stone(x+d*cos(a),y+z*.51-d*cos(a)*.26,z,r*(.003+.015*(i%11/11)**3),4,0x697381,t*.09+i,a,i)
  }
  flush()
 }
 return {title,game,finale,prepareEnding,observe}
}
