"""Run from the project root with blender -b --factory-startup -P tools/export-scene.py."""
import bpy, numpy as np, json, gzip, subprocess, math
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[1]
src=root/'src'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.world=bpy.data.worlds.new("Daylight")
scene.world.color=(.29,.34,.4)
scene.unit_settings.system='METRIC'
def coll(name):
    c=bpy.data.collections.new(name); scene.collection.children.link(c);return c
city=coll('01 | City • 32 m sectors')
hq=coll('02 | Command post')
units=coll('03 | Mounted unit and water truck')
lights=coll('04 | Camera and sun')
s=(src/'ready').read_text()
n,_,stat,batches,dyn=json.loads(s.split('const [split,count,stat,batches,dyn]=')[1].split(';let ebo')[0])
b=gzip.decompress((src/'mesh.gz').read_bytes())
ix=np.frombuffer(b[n:],'<u4');v=np.frombuffer(b[:n],np.uint8).reshape((-1,24))
matcache={}
def mat(t):
    if t in matcache:return matcache[t]
    m=matcache[t]=bpy.data.materials.new('Surface %02d'%t)
    m.use_nodes=True; tree=m.node_tree;p=tree.nodes.get('Principled BSDF')
    p.inputs['Roughness'].default_value=.73
    img=src/'tex'/(str(t)+('.png' if t==19 else '.jpg'))
    if 0<t<48 and img.is_file():
        tex=tree.nodes.new('ShaderNodeTexImage')
        tex.image=bpy.data.images.load(str(img));tex.image.pack();tex.image.filepath='//textures/'+img.name
        if t==19:tree.links.new(tex.outputs['Alpha'],p.inputs['Alpha'])
    else:
        tex=tree.nodes.new('ShaderNodeVertexColor');tex.layer_name='Base'
    tex.location=(-420,200);tree.links.new(tex.outputs['Color'],p.inputs['Base Color'])
    return m
def obj(name,c,pts,faces,rgb,typ,uv=None):
    f=faces.reshape((-1,3)).astype('i')
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(pts.tolist(),[],f.tolist())
    ob=bpy.data.objects.new(name,mesh);c.objects.link(ob)
    attr=mesh.color_attributes.new(name='Base',type='BYTE_COLOR',domain='POINT')
    attr.data.foreach_set('color_srgb',np.column_stack((rgb/255,np.ones(len(pts)))).astype('f').ravel())
    if uv is not None:
        channel=mesh.uv_layers.new(name='Game UV')
        channel.data.foreach_set('uv',uv[f.ravel()].astype('f').ravel())
    mask,slot=np.unique(typ[f[:,0]],return_inverse=True)
    for t in mask:mesh.materials.append(mat(int(t)))
    mesh.polygons.foreach_set('material_index',slot.astype('i').ravel())
    mesh.update();return ob
def batch(name,c,i,count):
    if not count:return
    idx,local=np.unique(ix[i:i+count],return_inverse=True);raw=v[idx]
    pts=raw[:,:12].copy().view('<f4')
    uv=raw[:,12:16].copy().view('<i2')/256
    uv[:,1]=1-uv[:,1]
    o=obj(name,c,pts,local,raw[:,20:23],raw[:,19],uv)
    o['index_start']=i;o['index_count']=count
for k,(i,count,x,y,z,r) in enumerate(batches):
    batch('City %03d | E%+04d N%+04d'%(k,x,y),city,i,count)
assert sum(len(o.data.polygons)*3 for o in city.objects)==stat
batch('HQ | vehicles, tables and equipment',hq,*dyn['120'])
js=(root/'v10/models.js').read_text()+(root/'v10/movement.js').read_text()
js+=s[s.index('const gradeData='):s.index('const [ramps,levels]')]
js+="""
const all=buildKaplanAssets(),data={};
for(let i of [300,301,302,310]){
 const [x,y,r]=i===310?[-32.5,-3.83,Math.PI]:pathHorse(i-300,0);
 data[i]={...all[i],pos:[x,y,grade(x,y)+.016],angle:r};
}console.log(JSON.stringify(data))
"""
unitsdata=json.loads(subprocess.run(['node'],input=js,text=True,capture_output=True,check=True).stdout)
for tag,item in unitsdata.items():
    a=np.array(item['V']);col=a[:,6].astype('i')
    rgb=np.column_stack((col>>16,(col>>8)&255,col&255))
    o=obj('Water truck' if tag=='310' else 'Horse and rider '+tag,units,a[:,:3],np.array(item['I']),rgb,a[:,7])
    o.location=item['pos'];o.rotation_euler.z=item['angle'];o['game_model_id']=int(tag)
    for k,part in enumerate(['Fixed','Front A','Front B','Rear A','Rear B','Tail','Head','Rider']):
        idx=np.flatnonzero(a[:,8]==k)
        if len(idx):o.vertex_groups.new(name=part).add(idx.tolist(),1.0,'REPLACE')
bpy.ops.object.light_add(type='SUN');sun=bpy.context.object;sun.data.energy=2.4;sun.rotation_euler=(.33,-.5,-.4)
bpy.ops.object.camera_add(location=(-53,-8.4,3.6));cam=scene.camera=bpy.context.object
cam.data.lens=30;cam.data.clip_end=2400
cam.rotation_euler=(Vector((-38,.5,1.94))-cam.location).to_track_quat('-Z','Y').to_euler()
for o in [sun,cam]:
    scene.collection.objects.unlink(o);lights.objects.link(o)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            a=area.spaces.active;a.shading.color_type='VERTEX';a.clip_end=3600
            a.region_3d.view_location=(-40,0,2);a.region_3d.view_distance=22
            a.region_3d.view_perspective='CAMERA';a.overlay.show_overlays=False
scene.render.resolution_x=1720;scene.render.resolution_y=802
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/Kaplan-V10-Scene.blend'),compress=True)
