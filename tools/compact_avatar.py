"""Pack a freely redistributable VRoid sample into a browser GLB.
Keeps skin, textures, rigged animations and the original blink shape.
Consolidates primitives by finish; drops unused expression data and VRM extensions.
Usage: python tools/compact_avatar.py input.glb output.glb
"""
import collections, io, json, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image

b=Path(sys.argv[1]).read_bytes(); size=struct.unpack_from('<I',b,12)[0]
j=json.loads(b[20:20+size]); raw=b[28+size:]
vrm=j['extensions']['VRM']
blink=next(x for x in vrm['blendShapeMaster']['blendShapeGroups'] if x['presetName']=='blink')['binds'][0]
# Preserve attribution and source restrictions outside engine-specific metadata.
j['asset']['extras']={'source':vrm['meta']['title'],'author':'VRoid Project / pixiv Inc.','license':'https://vroid.pixiv.help/hc/en-us/articles/4402394424089'}
j.pop('extensions',None);j.pop('extensionsUsed',None);j.pop('extensionsRequired',None)
oldviews=j['bufferViews']; oldacc=j['accessors']; blob=bytearray(); newviews=[]; newacc=[]
DT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
W={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def get_view(i):
    v=oldviews[i]; off=v.get('byteOffset',0); return raw[off:off+v['byteLength']]
def read(i):
    a=oldacc[i]; n=a['count']; dt=np.dtype(DT[a['componentType']]); w=W[a['type']]
    if 'bufferView' not in a: ar=np.zeros((n,w),dt)
    else:
        v=oldviews[a['bufferView']]; stride=v.get('byteStride',dt.itemsize*w)
        ar=np.ndarray((n,w),dtype=dt,buffer=get_view(a['bufferView']),offset=a.get('byteOffset',0),strides=(stride,dt.itemsize)).copy()
    if 'sparse' in a:
        s=a['sparse']; cnt=s['count']; inds=s['indices']; vals=s['values']; idx=np.frombuffer(get_view(inds['bufferView']),DT[inds['componentType']],count=cnt,offset=inds.get('byteOffset',0)); ar[idx]=np.frombuffer(get_view(vals['bufferView']),dt,count=cnt*w,offset=vals.get('byteOffset',0)).reshape(cnt,w)
    return ar
def put_view(data,target=None):
    blob.extend(b'\0'*(-len(blob)%4)); idx=len(newviews)
    v={'buffer':0,'byteOffset':len(blob),'byteLength':len(data)}
    if target:v['target']=target
    newviews.append(v);blob.extend(data);return idx
def put(ar, component, ty, norm=False, target=None, bounds=False):
    ar=np.asarray(ar,dtype=DT[component]); idx=len(newacc)
    a={'bufferView':put_view(ar.tobytes(),target),'componentType':component,'type':ty,'count':len(ar)}
    if norm:a['normalized']=True
    if bounds:a.update(min=ar.min(axis=0).tolist(),max=ar.max(axis=0).tolist())
    newacc.append(a);return idx
def copy(i):
    a=oldacc[i];return put(read(i),a['componentType'],a['type'],a.get('normalized',False),bounds=('min' in a))
for mi,mesh in enumerate(j['meshes']):
    groups=collections.defaultdict(list)
    for p in mesh['primitives']:groups[p['material']].append(p)
    new=[]
    for mat,prims in groups.items():
        attrs={}; indexes=[]; selections=[]; n=0
        for p in prims:
            unique, inverse=np.unique(read(p['indices']).ravel(),return_inverse=True); selections.append(unique);indexes.append(inverse.astype('uint32')+n);n+=len(unique)
        for key,idx in prims[0]['attributes'].items():
            a=oldacc[idx]; attrs[key]=put(np.concatenate([read(p['attributes'][key])[sel] for p,sel in zip(prims,selections)]),a['componentType'],a['type'],a.get('normalized',False),target=34962,bounds=key=='POSITION')
        idx=put(np.concatenate(indexes).reshape(-1,1),5123 if n<65536 else 5125,'SCALAR',target=34963)
        p={'attributes':attrs,'indices':idx,'material':mat,'mode':4}
        if mi==blink['mesh']:
            arrays=[]
            for orig,sel in zip(prims,selections):
                t=orig['targets'][blink['index']]
                arrays.append(read(t['POSITION'])[sel] if 'POSITION' in t else np.zeros((len(sel),3),dtype='f4'))
            p['targets']=[{'POSITION':put(np.concatenate(arrays),5126,'VEC3',target=34962,bounds=True)}]
        new.append(p)
    mesh['primitives']=new
    if mi==blink['mesh']:mesh['extras']={'targetNames':['Blink']}
for skin in j['skins']:skin['inverseBindMatrices']=copy(skin['inverseBindMatrices'])
for a in j['animations']:
    cache={}
    for sm in a['samplers']:
        for k in ['input','output']:
            i=sm[k]
            if i not in cache:cache[i]=copy(i)
            sm[k]=cache[i]
# Keep only actual rendered textures, preserving alpha in cutout/translucent detail.
oldimages=j['images']; oldtex=j['textures']; newimages=[]; newtex=[]; texcache={}
for mat in j['materials']:
    mat.pop('extensions',None)
    # Original VRM normal maps reference texture slots we discard. Use original
    # color texture and mesh normals instead of stale texture indices.
    for field in ('normalTexture','occlusionTexture','emissiveTexture'): mat.pop(field,None)
    p=mat['pbrMetallicRoughness']; p.pop('metallicRoughnessTexture',None);tex=p.get('baseColorTexture')
    if not tex:continue
    idx=tex['index']; opaque=mat.get('alphaMode','OPAQUE')=='OPAQUE'
    cachekey=(idx,opaque)
    if cachekey not in texcache:
        t=dict(oldtex[idx]); image=oldimages[t['source']]; im=Image.open(io.BytesIO(get_view(image['bufferView']))).convert('RGBA')
        # Hair benefits from alpha coverage; garment and face details retain 1024 px.
        limit=1024 if any(x in mat['name'] for x in ('CLOTH','SKIN','HAIR')) else 512
        im.thumbnail((limit,limit),Image.Resampling.LANCZOS)
        f=io.BytesIO()
        if opaque or im.getchannel('A').getextrema()==(255,255):
            im.convert('RGB').save(f,'JPEG',quality=84,optimize=True);mime='image/jpeg'
        else:
            im=im.quantize(192,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE)
            im.save(f,'PNG',optimize=True);mime='image/png'
        ni=len(newimages);newimages.append({'name':image.get('name','texture'),'mimeType':mime,'bufferView':put_view(f.getvalue())});t['source']=ni
        texcache[cachekey]=len(newtex);newtex.append(t)
    tex['index']=texcache[cachekey]
    p['metallicFactor']=0
    p['roughnessFactor']=0.83
    # Tiny eye/brow overlays need their original flat color; main surfaces receive city lights.
    if any(x in mat['name'] for x in ('Eye','FaceBrow','FaceEyelash','FaceEyeline','FaceMouth')):
        mat['extensions']={'KHR_materials_unlit':{}}
        j['extensionsUsed']=['KHR_materials_unlit']
j['images']=newimages;j['textures']=newtex
j['bufferViews']=newviews;j['accessors']=newacc;j['buffers']=[{'byteLength':len(blob)}]
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4);blob+=b'\0'*(-len(blob)%4)
out=struct.pack('<4sII',b'glTF',2,28+len(js)+len(blob))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(blob),b'BIN\0')+blob
Path(sys.argv[2]).write_bytes(out)
print(sys.argv[2],len(out),'bytes',sum(len(m['primitives']) for m in j['meshes']),'primitives',len(newimages),'images')
