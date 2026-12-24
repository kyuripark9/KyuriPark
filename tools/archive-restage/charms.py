# The three charms of Archive 034 as tools/archive-grade/keyring.py cuts them, saved for Blender: shape, print, letters, height, hole.
import sys,os,glob,unicodedata,numpy as np
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..'));sys.path.insert(0,R+'/tools/archive-grade')
import keyring as K
from PIL import Image
B=os.path.expanduser('~/Documents/Career/Portfolio/Sejong/branding/')
srcs=sorted(x for x in glob.glob(B+'*.jpg') if unicodedata.normalize('NFC',os.path.basename(x)).startswith('용천이'))
S=sys.argv[1];P0=dict(K.DEFAULTS)
for n,t in zip(('dragon','name','cloud'),K.TAGS):
    t=dict(t);t.update(t.get('on_sweep',{}))
    try:g=K.tag(t,srcs,P0)
    except Exception as e:print(n,'tag',repr(e));g=K.chrome_shape(t,srcs,P0)
    print(n,{k:(v.shape if hasattr(v,'shape') else v) for k,v in g.items()})
    np.savez(f'{S}/{n}.npz',**{k:v for k,v in g.items() if hasattr(v,'shape') or k=='hole'})
