"""Synthetic documents only; Chromium, Python playwright, Pillow, reportlab required."""
import base64, io, os, pathlib, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from PIL import Image, ImageDraw, ImageFont
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs): super().__init__(*args,directory=str(ROOT/'public'),**kwargs)
    def end_headers(self):
        self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
        super().end_headers()
    def do_GET(self):
        if self.path=="/test-page":
            self.send_response(200);self.send_header("Content-Type","text/html");self.end_headers();self.wfile.write(b"<!doctype html><title>Document test</title>");return
        super().do_GET()
    def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
origin='http://127.0.0.1:'+str(server.server_port)
img=Image.new('RGB',(1400,400),'white');d=ImageDraw.Draw(img);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',64);d.text((50,85),'Bonjour mémoire documentaire',font=font,fill='black')
png=io.BytesIO();img.save(png,format='PNG');pdf=io.BytesIO();c=canvas.Canvas(pdf);c.drawString(40,700,'Intelligence documentaire test spectroscopie');c.showPage();c.save()
scan=io.BytesIO();c=canvas.Canvas(scan);c.drawImage(ImageReader(img),20,500,width=550,height=157);c.showPage();c.save()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':844});external=[]
    page.context.on('request',lambda r:external.append(r.url) if not r.url.startswith(origin) and not r.url.startswith('blob:') else None)
    page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(origin) else route.abort())
    page.goto(origin+'/test-page')
    for label,data,mime,expected,method in [('PDF texte',pdf.getvalue(),'application/pdf','spectroscopie','pdf-text'),('PNG OCR',png.getvalue(),'image/png','documentaire','ocr'),('PDF scan OCR',scan.getvalue(),'application/pdf','documentaire','ocr')]:
        result=page.evaluate("""async ({data,mime})=>{const {analyzeDocument}=await import('/document-analysis.mjs');return analyzeDocument(Uint8Array.from(atob(data),c=>c.charCodeAt(0)),mime,{language:'fra'});}""",{'data':base64.b64encode(data).decode(),'mime':mime})
        assert expected in result['text'].lower(),(label,result)
        assert result['analysis']['method']==method,(label,result)
        print(label+' : OK',flush=True)
    assert page.evaluate("""async()=>{const {analyzeDocument}=await import('/document-analysis.mjs');const c=new AbortController();c.abort();try{await analyzeDocument(new Uint8Array([1]),'application/pdf',{signal:c.signal});return false;}catch(e){return e.message.includes('annulée');}} """)
    print('Annulation : OK',flush=True)
    assert not external,external
    print('Aucune requête externe : OK',flush=True)
    browser.close()
server.shutdown()
