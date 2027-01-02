"""blender -b --factory-startup --python-exit-code 1 -P Art/fleet.py"""
import bpy,bmesh,json,math,random,base64,struct
from pathlib import Path
from math import sin,cos,tau
root=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
data={}
mats=[]
for name,rgb in zip(['Carbon','Ceramic','Titanium','Emitter'],[(.04,.07,.11),(.72,.055,.025),(.42,.55,.69),(1,.57,.13)]):
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.metallic=.6;mats.append(m)
def begin(name):
 global group
 group=name;data[name]=[]
def save(mesh,mat,smooth=False):
 mesh.update();mesh.calc_loop_triangles()
 obj=bpy.data.objects.new(group,bpy.data.meshes[mesh.name]);bpy.context.collection.objects.link(obj)
 i=len(data)-1;obj.location=((i%4)*4,-(i//4)*4,0)
 mesh.materials.append(mats[mat])
 for p in mesh.polygons:p.use_smooth=smooth
 raw=bytearray(struct.pack('<H',len(mesh.vertices)))
 for v in mesh.vertices:
  raw.extend(struct.pack('<3h',*[round(c*10000) for c in (v.co.x,v.co.z,-v.co.y)]))
 for t in mesh.loop_triangles:raw.extend(struct.pack('<3H',*t.vertices))
 data[group].append([mat,base64.b64encode(raw).decode()])
def part(mat,*sections,n=6,angle=0):
 verts=[];faces=[]
 for x,z,w,h,y in sections:
  for i in range(n):
   a=tau*(i+.5)/n;u=z+w*sin(a);v=y+h*cos(a)
   verts.append((x*cos(angle)-u*sin(angle),-x*sin(angle)-u*cos(angle),v))
 for i in range(n):
  for j in range(len(sections)-1):
   k=j*n+i;l=j*n+(i+1)%n;faces.append((k,l,l+n,k+n))
 faces.extend([list(reversed(range(n))),list(range(len(verts)-n,len(verts)))])
 mesh=bpy.data.meshes.new(group);mesh.from_pydata(verts,[],faces);save(mesh,mat)
def rail(m,x,end,z,w,h,y=0):
 part(m,(x,z,w,h,y),(end,z,w,h,y),n=8)
for name,length,width in [('gunner',.68,.64),('scout',1.45,.38),('lancer',1.86,.27),('carrier',1.06,.74),('warden',.8,.66),('drone',.96,.38),('weaver',.59,.55)]:
 begin(name)
 part(0,(-.95,0,width*.62,.18,0),(-.38,0,width,.37,0),(length*.63,0,width*.75,.25,0),(length,0,.09,.09,0),n=8)
 part(1,(-.76,0,width*.7,.11,.25),(-.28,0,width*.78,.21,.33),(length,0,.07,.045,.095))
 part(3,(-.34,0,.13,.06,.5),(.05,0,.15,.06,.415),(length*.69,0,.045,.03,.24))
 rail(3,-1.06,-.94,0,width*.49,.14)
 if name=='weaver':
  for j in range(4):
   a=j*tau/4
   part(1,(.25,0,.15,.1,0),(.86,.2,.29,.26,.1),(1.05,.82,.055,.07,.24),angle=a)
   part(3,(.76,.18,.17,.08,.33),(.97,.5,.08,.04,.32),angle=a)
  continue
 for s in (-1,1):
  if name=='gunner':
   z=s*.57
   part(0,(-1.06,z,.27,.25,0),(-.45,z,.55,.36,0),(.52,z,.25,.23,0))
   part(1,(-1,s*.87,.25,.14,.12),(-.49,s*.82,.44,.28,.16),(.44,z,.24,.14,.15))
   rail(2,.22,1.3,z,.135,.135,.1);rail(0,.93,1.25,z,.175,.175,.1);rail(3,1.24,1.34,z,.15,.15,.1)
   for j in range(3):rail(2,-.69+j*.15,-.62+j*.15,s*.8,.18,.032,.396)
   rail(3,-1.13,-1.04,z,.2,.18)
  elif name=='carrier':
   z=s*.81
   rail(0,-1.16,.94,z,.34,.34)
   for j in range(4):
    x=-1.05+j*.48;rail(1,x,x+.38,z,.36,.33,.09)
   rail(3,-1.24,-1.15,z,.26,.26);rail(2,.91,1.06,z,.28,.28)
   rail(3,-.88,.59,z,.05,.04,.4)
  elif name=='warden':
   part(1,(-.76,s*1.35,.1,.14,0),(.24,s*1.04,.43,.33,.08),(.81,s*.57,.53,.39,.09),(1.04,s*.28,.24,.15,.1))
   part(3,(-.4,s*1.38,.05,.05,.16),(.3,s*1.34,.07,.11,.23),(.86,s*.67,.08,.1,.32))
  else:
   x,z={'scout':(-1.29,1.48),'lancer':(-1.53,.61),'drone':(.97,.94)}[name]
   part(1,(x,s*z,.07,.055,.15),(-.51,s*z*.61,z*.54,.18,0),(.63,s*.19,.12,.08,0),n=4)
   rail(2,-1.16,-.25,s*.37,.16,.17,.02);rail(3,-1.25,-1.15,s*.37,.12,.14,.02)
   if name=='lancer':rail(3,.25,1.44,s*.135,.038,.045,.18)
begin('panel')
part(2,(-1,-.28,.6,.16,.1),(.38,0,1.1,.19,0),(1,.22,.47,.21,.31),n=4)
rail(3,-.91,.54,-.48,.14,.22)
begin('bell')
part(2,(-1,0,.91,.91,0),(-.32,0,.46,.46,0),(.86,0,.54,.54,0),n=8)
rail(3,.38,.72,0,.63,.63)
begin('boom')
rail(2,-1.32,1,0,.21,.21);rail(0,-.35,.67,.29,.88,.22);rail(3,-.56,-.13,0,.42,.42)
for name,level in [('basalt',2),('world',4),('closeup',6)]:
 begin(name);bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=level,radius=1)
 if name=='basalt':
  rng=random.Random(32)
  for v in bm.verts:v.co*=rng.uniform(.73,1.19)
 mesh=bpy.data.meshes.new(name);bm.to_mesh(mesh);bm.free();save(mesh,2,name!='basalt')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Fleet.blend'),compress=True)
(root.parent/'public/fleet.js').write_text('const fleetData='+json.dumps(data,separators=(',',':'))+';\n')
