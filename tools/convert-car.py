from pathlib import Path
import json,struct
import sys
b=Path(sys.argv[1]).read_bytes()
end=20+struct.unpack('<I',b[12:16])[0]
j=json.loads(b[20:end])
raw=b[end+8:]

import numpy as np
parts={}
def arr(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]
 return np.frombuffer(raw, dtype={5126:'f',5123:'H',5125:'I',5121:'B'}[a['componentType']],offset=v.get('byteOffset',0)+a.get('byteOffset',0),count=a['count']*(3 if a['type']=='VEC3' else 1)).reshape(a['count'],-1)
def walk(i,parent,w=None):
 n=j['nodes'][i];mat=parent@np.array(n.get('matrix',np.eye(4))).reshape(4,4).T
 if 'translation'in n:mat[:3,3]+=parent[:3,:3]@n['translation']
 if i in [80,85,90,95]:
  w=[80,85,90,95].index(i)
  mat[:3,3]=0
  if w<2:mat[:3,:3]=np.array([[.8660254,0,.5],[0,1,0],[-.5,0,.8660254]])@mat[:3,:3]
 if 'mesh'in n and i not in [23,32,100]:
  for p in j['meshes'][n['mesh']]['primitives']:
   m=p['material']
   P=arr(p['attributes']['POSITION'])@mat[:3,:3].T+mat[:3,3]
   N=arr(p['attributes']['NORMAL'])@mat[:3,:3].T
   I=arr(p['indices']).flatten()
   if w is None:
    P[:,2]=P[:,2]*1.066+.137
    P[:,1]*=.974
    name='shell'
    if i in [54,55,56,75,76,79]:name='mirror'+str(int(P[:,0].mean()>0))
    if i in [38,49]:
     for side in [0,1]:
      idx=I.reshape(-1,3)
      idx=idx[(P[idx,0].mean(axis=1)>0)==side].flatten()
      if len(idx):parts.setdefault((name,m+side*100),[]).append((P,N,idx))
     continue
    if i in [40,34,41]:print(i,P.min(0),P.max(0))
   else:
    name=('pad' if m==16 else 'wheel')+str(w)
    P*=.974
   parts.setdefault((name,m),[]).append((P,N,I))
 for c in n.get('children',[]):walk(c,mat,w)
walk(0,np.diag([-1,1,-1,1]))
d=dict(asset=dict(version='2.0',copyright='Car Concept by Eric Chadwick, Darmstadt Graphics Group GmbH (2024), CC BY 4.0. Adapted for RIFTORQUE.'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[])
blob=bytearray()
def attr(a,index=False):
 blob.extend(bytes(-len(blob)%4))
 data=a.astype('I' if index else 'f').tobytes()
 d['bufferViews'].append(dict(buffer=0,byteOffset=len(blob),byteLength=len(data)))
 ac=dict(bufferView=len(d['bufferViews'])-1,componentType=5125 if index else 5126,count=len(a),type='SCALAR' if index else 'VEC3')
 if not index:ac.update(min=a.min(0).tolist(),max=a.max(0).tolist())
 d['accessors'].append(ac);blob.extend(data)
 return len(d['accessors'])-1
for (name,m),chunks in parts.items():
 pos=[];norm=[];inds=[];offset=0
 for p,n,i in chunks:
  pos.append(p);norm.append(n);inds.append(i.astype('I')+offset);offset+=len(p)
 idx=len(d['nodes'])
 d['scenes'][0]['nodes'].append(idx)
 d['nodes'].append(dict(name=name+'_'+str(m),mesh=idx))
 d['meshes'].append(dict(primitives=[dict(attributes=dict(POSITION=attr(np.vstack(pos)),NORMAL=attr(np.vstack(norm))),indices=attr(np.concatenate(inds),True))]))
d['buffers']=[dict(byteLength=len(blob))]
h=json.dumps(d,separators=(',',':')).encode();h+=b' '*(-len(h)%4)
Path('src/kasumi-assets/rt017.glb').write_bytes(struct.pack('<4sIII4s',b'glTF',2,len(h)+len(blob)+28,len(h),b'JSON')+h+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
print(len(blob),sum(a['count']//3 for a in d['accessors'] if a['type']=='SCALAR'),[n['name'] for n in d['nodes']])

