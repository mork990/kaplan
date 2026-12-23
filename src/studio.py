"""Run in Blender 4.3 from the project directory to export the detailed cast."""
import bpy, numpy as np, json,gzip,math
from pathlib import Path
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.world=bpy.data.worlds.new("Soft grey");scene.world.color=(.12,.15,.19)
s=Path('ready').read_text()
n,_,_,_,dyn=json.loads(s.split('const [split,count,stat,batches,dyn]=')[1].split(';let ebo')[0])
buf=gzip.decompress(Path('mesh.gz').read_bytes())
ix=np.frombuffer(buf[n:],'<u4');v=np.frombuffer(buf[:n],np.uint8).reshape((-1,24))
actors=json.loads(Path('reference/actors.json').read_text())
photo=bpy.data.images.load(str(Path('faces.png').resolve()));photo.pack()
flag=bpy.data.images.load(str(Path('tex/12.jpg').resolve()));flag.pack()
def material(name,img=None):
 mat=bpy.data.materials.new(name);mat.use_nodes=True;tree=mat.node_tree;nodes=tree.nodes
 surf=nodes.get('Principled BSDF');surf.inputs['Roughness'].default_value=.75
 if img:
  node=nodes.new('ShaderNodeTexImage');node.image=img
 else:
  node=nodes.new('ShaderNodeVertexColor');node.layer_name='Base'
 node.location=(-390,190);tree.links.new(node.outputs['Color'],surf.inputs['Base Color'])
 return mat
mats=[material('Woven fabric and details'),material('Portrait scan',photo),material('Flag',flag)]
def coll(name):
 col=bpy.data.collections.new(name);scene.collection.children.link(col);return col
cast=[coll('01   Field staff'),coll('02   Pedestrians'),coll('03   Gathering')]
for i,id in enumerate([*range(230,235),*range(200,222),*range(250,258)]):
 officer=id in range(230,235)
 f=[1,4,9,10,13][id-230] if officer else (id-200)%50
 _,ax,ay,bx,by,_,_,dr,x,y,z,h,_=actors[f];ang=math.atan2((by-ay)*dr,(bx-ax)*dr)
 a,b=dyn[str(id)];uniq,indices=np.unique(ix[a:a+b],return_inverse=True)
 raw=v[uniq].copy()
 xyz=raw[:,:12].copy().view('<f4').astype(float)-[x,y,z]
 normal=raw[:,16:19].astype('i1').astype(float)/127.
 for V in (xyz,normal):
  V[:,:2]=V[:,:2]@np.array([[math.sin(ang),-math.cos(ang)],[-math.cos(ang),-math.sin(ang)]])
 # Reorient to face the camera with a right-handed frame
 xyz[:,0]*=-1;normal[:,0]*=-1
 mat=raw[:,19].astype(int);uv=raw[:,12:16].copy().view('<i2')/256.
 mask=(mat>=66)&(uv[:,1]<16)&(uv[:,0]>4)&(uv[:,0]<12.6)
 uv[mask]=(uv[mask]/16+np.column_stack([(mat[mask]-66)%4,(mat[mask]-66)//4]))*.25
 uv[mask,1]=1.-uv[mask,1]
 name=['Patrol','Liaison','Medical','Community','Support'][id-230] if officer else ('Resident ' if id<250 else 'Participant ')+str(f+1).zfill(2)
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(xyz.tolist(),[],indices.reshape((-1,3)).tolist())
 obj=bpy.data.objects.new(name,mesh);cast[0 if officer else 1 if id<250 else 2].objects.link(obj)
 obj.location=((i%5-2)*1.38,i//5*1.79,0)
 for m in mats:mesh.materials.append(m)
 uvLayer=mesh.uv_layers.new(name='Portrait UV')
 uvLayer.data.foreach_set('uv',uv[indices.ravel()].astype('f').ravel())
 col=mesh.color_attributes.new(name='Base',type='BYTE_COLOR',domain='POINT')
 C=raw[:,20:23].astype('f')/255;C[(mat>=53)&(mat<=60)]=[.09,.16,.27]
 col.data.foreach_set('color_srgb',np.column_stack([C,np.ones(len(C))]).astype('f').ravel())
 selected=np.where(mask,1,np.where(mat==12,2,0))
 mesh.polygons.foreach_set('material_index',np.min(selected[indices.reshape(-1,3)],axis=1).astype('i').ravel())
 mesh.polygons.foreach_set('use_smooth',np.ones(len(mesh.polygons),dtype=bool))
 mesh.normals_split_custom_set_from_vertices(normal.tolist())
 for sign in [1,-1]:
  for limb,part in enumerate(['Thigh','Shin','Foot','UpperArm','Forearm'],1):
   ids=np.flatnonzero((mat==52)&(uv[:,0]==limb*sign))
   if len(ids):obj.vertex_groups.new(name=part+('.L' if sign==1 else '.R')).add(ids.tolist(),1.,'REPLACE')
 mesh.update()
def orient(obj,pt):obj.rotation_euler=(Vector(pt)-obj.location).to_track_quat('-Z','Y').to_euler()
for a,b,z,w in [(-4,-4,5,650),(4,-2,3,380),(0,3,6,780)]:
 bpy.ops.object.light_add(type='AREA',location=(a,b,z));light=bpy.context.object;light.data.energy=w;light.data.shape='DISK';light.data.size=4;orient(light,(0,0,1))
bpy.ops.object.camera_add(location=(1.3,-7.6,1.55));scene.camera=bpy.context.object;scene.camera.data.lens=48;orient(scene.camera,(0,0,1))
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   a=area.spaces.active;a.shading.color_type='VERTEX';a.region_3d.view_perspective='CAMERA';a.overlay.show_overlays=False
scene.render.resolution_x=1920;scene.render.resolution_y=840
assert len([o for o in scene.objects if o.type=='MESH'])==35
bpy.ops.wm.save_as_mainfile(filepath=str(Path('Kaplan-V9-Cast.blend').resolve()),compress=True)
