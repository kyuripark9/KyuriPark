import numpy as np
from PIL import Image,ImageFilter
def finish(p,m):
    """the light a lens spreads from a bright screen, and a fine grain"""
    im=Image.open(p).convert('RGB');k=im.size[1]/1600 if im.size[0]>im.size[1] else im.size[0]/1600
    a=np.asarray(Image.open(m).convert('L').resize(im.size)).astype(np.float32)/255
    lit=Image.fromarray((np.asarray(im)*a[...,None]).astype(np.uint8));s=np.asarray(im).astype(np.float32)/255
    small=lit.resize((im.size[0]//4,im.size[1]//4),Image.BILINEAR);g=0
    for r,w in((7,.10),(28,.09),(110,.10)):g=g+w*np.asarray(small.filter(ImageFilter.GaussianBlur(r*k)).resize(im.size,Image.BICUBIC)).astype(np.float32)/255
    o=1-(1-s)*(1-g*np.array([1,.985,.95]));o=o+np.random.default_rng(1).normal(0,.0075,s.shape[:2])[...,None]
    return Image.fromarray((o.clip(0,1)*255).astype(np.uint8))
