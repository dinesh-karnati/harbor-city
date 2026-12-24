"""Extract generic rigid armor panels from the licensed AEGIS Titan GLB.
Omit the original helmet, faceplate and chest core. Keep only used buffers.
Change all remaining finishes to Harbor City's independent blue/white palette.
AEGIS by Mnilax: https://github.com/Mnilax/aegis · https://x.com/mnilax
See public/assets/harbor/AEGIS-LICENSE.txt for the upstream terms.
"""
import sys,struct,json,hashlib
from pathlib import Path
source=Path(sys.argv[1]).read_bytes()
expected='16a6f7cfd186404be1e7e571489f9d7cb05efb8dc9d775dced91abf79f8c8f04'
assert hashlib.sha256(source).hexdigest()==expected,'Use pinned original Titan asset'
size=struct.unpack_from('<I',source,12)[0]
d=json.loads(source[20:20+size]);raw=source[28+size:]
out={'asset':{'version':'2.0','generator':'Harbor City component preparation','copyright':'AEGIS by Mnilax (c) 2026; AEGIS Attribution License 1.0','extras':{'source':'https://github.com/Mnilax/aegis','author':'https://x.com/mnilax','changes':'Generic armor parts only; original helmet, faceplate and chest core omitted; recolored.'}},'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'materials':[],'accessors':[],'bufferViews':[]}
buf=bytearray();views={};accs={};mats={}
palette={0:0x101827,1:0x53617b,2:0x4e789d,3:0x748897,4:0xa2b9c9,5:0x294457,6:0x121822,9:0x607b86,10:0x8fadb6,11:0x324b61,7:0x64e3ff,8:0xabf4ff}
def linear(x):return x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4
def material(i):
 if i in mats:return mats[i]
 src=d['materials'][i];slot=int(src['name']);color=palette[slot];rgb=[linear(((color>>s)&255)/255) for s in [16,8,0]]
 m={'name':str(slot),'pbrMetallicRoughness':{'baseColorFactor':rgb+[1],'metallicFactor':.62 if slot not in [0,6,7,8] else .07,'roughnessFactor':.35 if slot not in [0,6] else .72}}
 if slot in [7,8]:m['emissiveFactor']=rgb
 mats[i]=len(out['materials']);out['materials'].append(m);return mats[i]
def accessor(i):
 if i in accs:return accs[i]
 a=dict(d['accessors'][i]);old=a['bufferView']
 if old not in views:
  v=dict(d['bufferViews'][old]);off=v.get('byteOffset',0);p=raw[off:off+v['byteLength']]
  buf.extend(b'\0'*(-len(buf)%4));v['byteOffset']=len(buf);buf.extend(p)
  views[old]=len(out['bufferViews']);out['bufferViews'].append(v)
 a['bufferView']=views[old];accs[i]=len(out['accessors']);out['accessors'].append(a);return accs[i]
for n in d['nodes']:
 name=n['name']
 if name.startswith(('head__','spine__core__')) or name.endswith('__1') or name.endswith('__2'):continue
 mesh=d['meshes'][n['mesh']];ps=[]
 for p in mesh['primitives']:
  ps.append({'attributes':{key:accessor(i) for key,i in p['attributes'].items()},'indices':accessor(p['indices']),'mode':4,'material':material(p['material'])})
 out['scenes'][0]['nodes'].append(len(out['nodes']))
 out['nodes'].append({'name':name,'mesh':len(out['meshes'])})
 out['meshes'].append({'name':name,'primitives':ps})
out['buffers']=[{'byteLength':len(buf)}]
js=json.dumps(out,separators=(',',':')).encode();js+=b' '*(-len(js)%4);buf+=b'\0'*(-len(buf)%4)
result=struct.pack('<4sII',b'glTF',2,28+len(js)+len(buf))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+buf
Path(sys.argv[2]).write_bytes(result)
print(len(result),len(out['nodes']),hashlib.sha256(result).hexdigest())
