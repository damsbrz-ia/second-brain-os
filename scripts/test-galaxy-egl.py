# Optional Linux test: requires local EGL/GLES2 libraries (no network).
import os,ctypes as C,json,subprocess
from pathlib import Path
os.environ['EGL_PLATFORM']='surfaceless'
E=C.CDLL('libEGL.so.1');G=C.CDLL('libGLESv2.so.2')
I=C.c_int;P=C.c_void_p;F=C.c_float;U=C.c_uint
def bind(lib,n,r,args):
 f=getattr(lib,n);f.restype=r;f.argtypes=args;return f
d=bind(E,'eglGetDisplay',P,[P])(None)
assert bind(E,'eglInitialize',I,[P,P,P])(d,None,None)
a=(I*13)(0x3024,8,0x3023,8,0x3022,8,0x3033,1,0x3040,4,0x3038,0,0);cfg=P();num=I()
assert bind(E,'eglChooseConfig',I,[P,P,P,I,P])(d,a,C.byref(cfg),1,C.byref(num)) and num.value
assert bind(E,'eglBindAPI',I,[U])(0x30a0)
w,h=430,640
surf=bind(E,'eglCreatePbufferSurface',P,[P,P,P])(d,cfg,(I*5)(0x3057,w,0x3056,h,0x3038))
ctx=bind(E,'eglCreateContext',P,[P,P,P,P])(d,cfg,None,(I*3)(0x3098,2,0x3038))
assert bind(E,'eglMakeCurrent',I,[P,P,P,P])(d,surf,surf,ctx)
def g(n,r,args):return bind(G,n,r,args)
root=Path(__file__).resolve().parents[1]
sh=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import * as g from './public/galaxy-webgl.mjs'; console.log(JSON.stringify(g))"],cwd=root))
def shader(typ,src):
 s=g('glCreateShader',U,[U])(typ);b=C.c_char_p(src.encode());g('glShaderSource',None,[U,I,P,P])(s,1,C.byref(b),None);g('glCompileShader',None,[U])(s);v=I();g('glGetShaderiv',None,[U,U,P])(s,0x8b81,C.byref(v));log=C.create_string_buffer(4096);g('glGetShaderInfoLog',None,[U,I,P,P])(s,4096,None,log);assert v.value,log.value;return s
def program(v,f):
 p=g('glCreateProgram',U,[])()
 for s in [shader(0x8b31,sh[v]),shader(0x8b30,sh[f])]:g('glAttachShader',None,[U,U])(p,s)
 g('glLinkProgram',None,[U])(p);v=I();g('glGetProgramiv',None,[U,U,P])(p,0x8b82,C.byref(v));log=C.create_string_buffer(4096);g('glGetProgramInfoLog',None,[U,I,P,P])(p,4096,None,log);assert v.value,log.value;return p
p=program('BACKGROUND_VERTEX','BACKGROUND_FRAGMENT')
program('GRAPH_VERTEX','STAR_FRAGMENT');program('GRAPH_VERTEX','LINE_FRAGMENT')
g('glUseProgram',None,[U])(p);g('glViewport',None,[I,I,I,I])(0,0,w,h)
loc=g('glGetUniformLocation',I,[U,C.c_char_p])
for name,x,y in [(b'resolution',w,h),(b'origin',0,0)]:g('glUniform2f',None,[I,F,F])(loc(p,name),x,y)
for name,x in [(b'time',0),(b'zoom',1.55)]:g('glUniform1f',None,[I,F])(loc(p,name),x)
a=g('glGetAttribLocation',I,[U,C.c_char_p])(p,b'a_quad');verts=(F*8)(-1,-1,1,-1,-1,1,1,1)
g('glEnableVertexAttribArray',None,[U])(a);g('glVertexAttribPointer',None,[U,I,U,C.c_ubyte,I,P])(a,2,0x1406,0,0,verts);g('glDrawArrays',None,[U,I,I])(5,0,4)
pix=(C.c_ubyte*(w*h*4))();g('glReadPixels',None,[I,I,I,I,U,U,P])(0,0,w,h,0x1908,0x1401,pix)
assert g('glGetError',U,[])()==0
assert max(pix[::4])-min(pix[::4])>100
if os.environ.get('SBOS_SCREENSHOT'):
 from PIL import Image
 Image.frombytes('RGBA',(w,h),bytes(pix)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(os.environ['SBOS_SCREENSHOT'])
print('GLES2: 3 programmes compilés/compatibles, image calculée, pixels variés.')
