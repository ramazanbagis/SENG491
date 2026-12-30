"""Serve only this experiment on loopback. No installs, uploads or downloads."""
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import Request, build_opener, ProxyHandler, HTTPRedirectHandler
from urllib.error import HTTPError, URLError
import webbrowser

MODELS=('qwen3:1.7b','qwen3:0.6b')
APP=Path(__file__).with_name('Vibra08_MVP.html')
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*unused):
        return None
def query(model,prompt,opener=None):
    if model not in MODELS or not isinstance(prompt,str) or not 1<=len(prompt)<=5000:
        raise ValueError('Desteklenmeyen istek.')
    schema={'type':'object','properties':{'order':{'type':'string'},'reason':{'type':'string'}},'required':['order','reason'],'additionalProperties':False}
    body={'model':model,'stream':False,'think':False,'format':schema,
          'options':{'temperature':0,'num_predict':240},
          'messages':[{'role':'system','content':'Sadece JSON üret. order sıralanmış harfler, reason Türkçe gerekçedir. Bilgi eksikse order boş olmalı. Aksi halde tüm alarm harflerini birer kez kullan.'},{'role':'user','content':prompt}]}
    req=Request('http://127.0.0.1:11434/api/chat',data=json.dumps(body).encode(),headers={'Content-Type':'application/json'},method='POST')
    client=opener or build_opener(ProxyHandler({}),NoRedirect())
    with client.open(req,timeout=58) as resp:
        text=json.loads(resp.read(512000))['message']['content']
    if not isinstance(text,str) or not text.strip():raise ValueError('Yanıt boş.')
    return text
class Local(BaseHTTPRequestHandler):
    def reply(self,status,obj):
        b=obj if isinstance(obj,bytes) else json.dumps(obj).encode()
        self.send_response(status)
        self.send_header('Content-Type',('text/html' if isinstance(obj,bytes) else 'application/json')+'; charset=utf-8')
        self.send_header('Content-Length',str(len(b)))
        self.send_header('X-Frame-Options','DENY')
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        self.wfile.write(b)
    def do_GET(self):
        if self.path=='/' and self.headers.get('Host')==self.server.local:
            return self.reply(200,APP.read_bytes())
        self.reply(404,{})
    def do_POST(self):
        if (self.path!='/rank' or self.headers.get('Host')!=self.server.local or
            self.headers.get('Origin')!='http://'+self.server.local or self.headers.get('X-Vibra')!='local' or
            self.headers.get_content_type()!='application/json'):
            return self.reply(403,{'error':'Geçersiz yerel istek.'})
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 1<=size<=24000:raise ValueError()
            payload=json.loads(self.rfile.read(size))
            model=payload['model']
            return self.reply(200,{'output':query(model,payload['prompt'])})
        except HTTPError as e:
            msg='Model bulunamadı. Terminalde ollama pull '+model+' komutunu kullanın.' if e.code==404 else 'Ollama hata verdi. HTTP '+str(e.code)
        except (URLError,OSError):
            msg='Ollama yanıt vermedi. Yerel servisi ve seçili modeli kontrol edin.'
        except (ValueError,KeyError,TypeError):
            msg='Geçersiz istek veya model yanıtı.'
        return self.reply(400,{'error':msg})
if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),Local) as srv:
        srv.local='127.0.0.1:'+str(srv.server_port)
        url='http://'+srv.local+'/'
        print('Vibra 08 • '+url+'   Kapatmak için Ctrl+C',flush=True)
        webbrowser.open(url)
        try:srv.serve_forever()
        except KeyboardInterrupt:pass
