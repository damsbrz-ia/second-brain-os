"""Optional actual Chromium local rendering. No external service or account."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from functools import partial
from threading import Thread
from tempfile import TemporaryDirectory
import os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT/'public')))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url);page.locator('#boot-video').wait_for(state='visible')
  assert page.locator('#login').evaluate('(e)=>e.inert')
  page.wait_for_function("document.getElementById('boot-video').currentTime > 0.1")
  assert page.locator('#boot-video').evaluate("(v)=>v.muted && v.playsInline && Math.abs(v.duration-17.4)<.3 && getComputedStyle(v).objectFit==='contain'")
  assert page.locator('#boot-canvas').is_hidden()
  # Test actual shader rendering using preserveDrawingBuffer in a separate canvas.
  result=page.evaluate("""async()=>{const {createBootRenderer}=await import('/boot-webgl.mjs');const c=document.createElement('canvas');c.width=390;c.height=844;const gl=c.getContext('webgl',{preserveDrawingBuffer:true});const r=createBootRenderer(c);if(!r)return null;r.draw(.35);const pixels=new Uint8Array(390*844*4);gl.readPixels(0,0,390,844,gl.RGBA,gl.UNSIGNED_BYTE,pixels);let min=255,max=0;for(let i=0;i<pixels.length;i+=4){min=Math.min(min,pixels[i]);max=Math.max(max,pixels[i]);}r.dispose();return {min,max,error:gl.getError()};}""")
  assert result and result['max']-result['min']>100 and result['error']==0,result
  if os.environ.get('SBOS_SCREENSHOT'):page.screenshot(path=os.environ['SBOS_SCREENSHOT'])
  page.locator('#boot-skip').click();page.locator('#boot').wait_for(state='hidden')
  assert not page.locator('#login').evaluate('(e)=>e.inert')
  for width in [320,390,430,1280]:
   page.set_viewport_size({'width':width,'height':844})
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
  page.goto(url+'/collaboration.html')
  for width in [320,390,430,1280]:
   page.set_viewport_size({'width':width,'height':844})
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
  page.emulate_media(reduced_motion='reduce');page.goto(url)
  assert page.locator('#boot').is_hidden()
  assert not errors,errors
  page.close()
  fallback=browser.new_page(viewport={'width':390,'height':844})
  fallback.add_init_script("""HTMLMediaElement.prototype.play=function(){return Promise.reject(new Error('forced fallback'))};const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t==='webgl'?null:original.call(this,t,...a)}""")
  fallback.goto(url);fallback.locator('#boot-canvas').wait_for(state='visible');assert fallback.locator('#boot-3d').is_hidden()
  fallback.keyboard.press('Escape');fallback.locator('#boot').wait_for(state='hidden')
  fallback.reload();fallback.locator('#boot-canvas').wait_for(state='visible');fallback.locator('#boot').wait_for(state='hidden',timeout=9000)
  browser.close()
  print('Chromium: lecture vidéo fixe, shader WebGL réel, contrôles, largeur 320/390/430/1280, fallback Canvas, arrêt temporisé et motion réduite OK.')
finally:
 server.shutdown()

