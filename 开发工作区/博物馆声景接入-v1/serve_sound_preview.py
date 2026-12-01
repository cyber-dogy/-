from pathlib import Path
from urllib.parse import unquote,urlsplit
from http.server import ThreadingHTTPServer
import importlib.util,json
O=Path(__file__).resolve().parent;R=O.parents[1];sp=importlib.util.spec_from_file_location('trusted_range',R/'交付版本/诡镇氛围伴侣-PWA-v0.1/启动服务.py');m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m)
ALLOWED={'index.html','preview.css','preview.js','museum-sound-owner.js','shared-native-music-owner.js','museum-sound-catalog.json','ATTRIBUTION.txt','museum-hall-preview.png','seam-auditions/museum-after-hours-tail6-head6.wav'}|{a['src']for a in json.loads((O/'museum-sound-catalog.json').read_text('utf-8'))['assets']}
class Handler(m.Handler):
 def translate_path(self,url):
  k=unquote(urlsplit(url).path).lstrip('/')or'index.html'
  p=(O/k).resolve()
  return str(p)if k in ALLOWED and p.is_relative_to(O)else str(O/'__blocked__')
 def list_directory(self,path):self.send_error(404);return None
if __name__=='__main__':ThreadingHTTPServer(('127.0.0.1',8795),Handler).serve_forever()
