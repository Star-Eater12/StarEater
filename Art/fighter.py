"""From the repository root run blender -b --factory-startup --python Art/fighter.py"""
import bpy, math, struct, base64, json
from pathlib import Path
from math import sin,cos,pi
here=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
mats=[]
for name,rgb in zip(['Titanium','Porcelain','Canopy','Copper','Ion'],[(.052,.075,.11),(.63,.72,.81),(.014,.084,.15),(.93,.18,.025),(.04,.77,1)]):
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.metallic=.63;m.roughness=.21;m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Metallic'].default_value=.63;p.inputs['Roughness'].default_value=.22
 if name=='Ion':p.inputs['Emission Color'].default_value=(*rgb,1);p.inputs['Emission Strength'].default_value=6
 mats.append(m)
def solid(name,v,f,mat,bevel=0):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(v,[],f);mesh.materials.append(mats[mat]);mesh.update()
 ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob)
 if bevel:
  mod=ob.modifiers.new('Machined edges','BEVEL');mod.width=bevel;mod.segments=1;mod.limit_method='ANGLE';mod.angle_limit=.49
 return ob
def loft(name,sections,mat,n=8,bev=0):
 v=[];f=[]
 for x,y,z,w,h in sections:
  for i in range(n):
   a=(i+.5)*2*pi/n;v.append((x,y+w*cos(a),z+h*sin(a)))
  j=len(v)-n
  if j:
   for i in range(n):
    k=(i+1)%n;f.append([j-n+i,j-n+k,j+k,j+i])
 f.extend([list(range(n))[::-1],list(range(j,j+n))]);return solid(name,v,f,mat,bev)
def panel(name,s,path,height,mat,bev=.004):
 if s<0:path=path[::-1]
 n=len(path);v=[(x,s*y,z+dz) for dz in [0,height] for x,y,z in path]
 f=[list(range(n))[::-1],list(range(n,2*n))]
 for i in range(n):j=(i+1)%n;f.append((i,j,n+j,n+i))
 solid(name,v,f,mat,bev)
loft('Keel',[(-1.26,0,0,.24,.13),(-.83,0,0,.44,.28),(-.16,0,0,.42,.3),(.91,0,.015,.25,.16),(1.85,0,.018,.052,.044)],0,8,.014)
loft('Dorsal carapace',[(-1.17,0,.15,.23,.06),(-.61,0,.19,.4,.145),(.18,0,.12,.43,.193),(1.08,0,.064,.23,.12),(1.86,0,.041,.045,.045)],1,8,.012)
loft('Cockpit gasket',[(-.42,0,.296,.19,.05),(-.07,0,.303,.263,.172),(.39,0,.242,.22,.16),(.94,0,.17,.1,.047)],0)
loft('Sapphire canopy',[(-.38,0,.324,.16,.045),(-.055,0,.333,.24,.166),(.38,0,.271,.204,.149),(.87,0,.196,.093,.037)],2,12)
for side in [-1,1]:
 s=side
 def tube(name,x1,x2,y,z,r,R,m,n=10):
  loft(name,[(x1,y*s,z,r,r),(x2,y*s,z,R,R)],m,n)
 panel('Delta spar',s,[(-1.2,1.66,.018),(-.84,.23,0),(1.06,.21,.01),(-.38,1.51,.02)],.074,0,.018)
 panel('Wing skin',s,[(-1.11,1.57,.097),(-.75,.41,.091),(.91,.27,.09),(-.44,1.46,.11)],.022,1)
 panel('Flaperon',s,[(-1.07,1.5,.124),(-.82,.74,.12),(-.65,.72,.12),(-.89,1.48,.13)],.018,0)
 panel('Vector stripe',s,[(-.86,1.54,.122),(-.19,.55,.124),(.12,.53,.124),(-.69,1.49,.136)],.008,3,0)
 for j in range(3):
  y=.87+j*.133
  panel('Radiator',s,[(-.71,y,.135),(-.67,y-.06,.135),(-.34-j*.07,y-.06,.135),(-.38-j*.07,y,.135)],.012,0,0)
 for j in range(2):
  tube('Rail',-1.17,-.38,1.49+j*.08,.1,.052,.055,0,6);tube('Barrel',-.38,.04-j*.15,1.49+j*.08,.1,.033,.021,1,6)
 tube('Navigation light',-1.19,-1.16,1.49,.1,.038,.038,4)
 loft('Turbine',[(-1.32,s*.52,.02,.162,.162),(-.95,s*.52,.02,.25,.25),(-.26,s*.49,.025,.29,.26),(.56,s*.395,.034,.15,.14),(.94,s*.35,.055,.05,.05)],0,12)
 for x,w,r,m in [(-1.34,.05,.173,1),(-1.25,.04,.2,0),(-1.18,.042,.216,1),(-1.10,.04,.233,0),(-1.04,.037,.24,3),(-.985,.033,.251,1)]:
  tube('Nozzle collar',x,x+w,.52,.02,r,r+.004,m,16)
 tube('Glow chamber',-1.357,-1.332,.52,.02,.139,.149,4,16)
 tube('Injector',-1.38,-1.357,.52,.02,.071,.091,0)
 tube('Ignition',-1.388,-1.38,.52,.02,.049,.049,4)
 loft('Intake shell',[(-.89,.52*s,.16,.23,.15),(-.31,.51*s,.168,.26,.191),(.74,.37*s,.101,.1,.086)],1,8,.009)
 for j in range(6):
  x=-.82+j*.066
  loft('Heat sink',[(x,s*.519,.304+j*.005,.129,.018),(x+.032,s*.519,.31+j*.005,.129,.022)],0,4)
 loft('Band',[(-.286,s*.51,.17,.263,.193),(-.16,s*.49,.169,.245,.18)],3)
 loft('Stabilizer',[(-1.21,.84*s,.54,.026,.046),(-1.02,.76*s,.36,.049,.293),(-.38,.635*s,.17,.066,.094)],1,4)
 loft('Tail flash',[(-1.202,.849*s,.54,.03,.046),(-1.015,.77*s,.53,.052,.068),(-.849,.73*s,.47,.03,.015)],3,4)
 tube('Sensor boom',.73,1.57,.224,.036,.055,.015,0,6)
 tube('Hull beacon',.73,1.15,.146,.168,.015,.01,4,6)
for i in range(8):
 x=-1.05+i*.072
 loft('Spine',[(x,0,.248+i*.011,.141,.032),(x+.04,0,.25+i*.011,.144,.034)],0,4)
bpy.context.view_layer.update()
out=[bytearray() for _ in mats];deps=bpy.context.evaluated_depsgraph_get()
for obj in bpy.context.scene.objects:
 ev=obj.evaluated_get(deps);me=ev.to_mesh();me.calc_loop_triangles();dst=out[mats.index(obj.data.materials[0])]
 for tri in me.loop_triangles:
  nx,ny,nz=tri.normal
  for i in tri.vertices:
   x,y,z=me.vertices[i].co;dst.extend(struct.pack('<6h',*[round(q*16000) for q in (x,z,-y,nx,nz,-ny)]))
 ev.to_mesh_clear()
(here.parent/'public/falcon.js').write_text('// Generated from Art/fighter.py. Signed 16-bit position + face normal.\nconst falcon='+json.dumps([base64.b64encode(b).decode() for b in out])+';\n')
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Falcon.blend'),compress=True)
print('triangles',sum(map(len,out))//36)
