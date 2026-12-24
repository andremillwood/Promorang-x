# Run from the repository root with blender -b -P scripts/render_promocard.py
# Then convert foil.png -quality 86 apps/web/public/promocard-foil.webp
import bpy as b, math as m, os
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=32
s.cycles.use_denoising=False
s.render.film_transparent=True
s.render.resolution_x=s.render.resolution_y=900
s.world=b.data.worlds.new('Softbox')
s.world.color=(.24,.19,.17)
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
def metal(name,c,r):
 a=b.data.materials.new(name);a.use_nodes=True
 f=a.node_tree.nodes.get('Principled BSDF').inputs
 f['Base Color'].default_value=(*c,1);f['Metallic'].default_value=.82;f['Roughness'].default_value=r
 return a
amber=metal('Copper',(1,.174,.016),.26)
gold=metal('Champagne',(1,.57,.2),.21)
dark=metal('Oxide',(.17,.033,.008),.24)
img=b.data.images.load(os.path.abspath('apps/web/src/assets/promorang-mark.png'))
w,h=img.size;alpha=list(img.pixels)[3::4]
edges={}
for y in range(h):
 for x in range(w):
  if alpha[y*w+x]<.5:continue
  a=[(x,y),(x+1,y),(x+1,y+1),(x,y+1)]
  for i,j in zip(a,a[1:]+a[:1]):
   if (j,i) in edges: del edges[j,i]
   else:edges[i,j]=1
n=dict(edges.keys());pts=[min(n)]
while n[pts[-1]]!=pts[0]:pts.append(n[pts[-1]])
def simplify(p):
 a,c=p[0],p[-1];d,k=max((((v-a).cross(c-a)).length/(a-c).length,i) for i,v in enumerate(p))
 return [a,c] if d<.009 else simplify(p[:k+1])[:-1]+simplify(p[k:])
p=[Vector(((x-w/2)/100,(y-h/2)/100,0)) for x,y in pts]
p=simplify(p[:len(p)//2+1])[:-1]+simplify(p[len(p)//2:]+[p[0]])[:-1]
for i in range(13):
 a=b.data.curves.new('P','CURVE');a.dimensions='2D';a.fill_mode='BOTH';a.extrude=.033;a.bevel_depth=.012;a.bevel_resolution=3
 t=a.splines.new('POLY');t.points.add(len(p)-1);t.use_cyclic_u=True
 for q,v in zip(t.points,p):q.co=(*v,1)
 obj=b.data.objects.new('Layer',a);s.collection.objects.link(obj)
 obj.location.z=(i-6)*.112
 a.materials.append(amber if i==12 or i%3==0 else gold if i%3==1 else dark)
def aim(o):o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(5,-3,8));s.camera=b.context.object;aim(s.camera);s.camera.data.type='ORTHO';s.camera.data.ortho_scale=4.3
s.camera.rotation_euler.rotate_axis('Z',-1.18)
for pos,size,power in [((-4,4,5),3,650),((2,4,-2),2,650),((4,-4,1),2,450),((-4,0,4),1,220)]:
 b.ops.object.light_add(type='AREA',location=pos);o=b.context.object;aim(o);o.data.energy=power;o.data.shape='RECTANGLE';o.data.size=size;o.data.size_y=.55
s.render.filepath=os.path.abspath('foil.png')
b.ops.render.render(write_still=True)
