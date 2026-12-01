from pathlib import Path
import importlib.util,hashlib,json,argparse
from http.server import ThreadingHTTPServer
O=Path(__file__).resolve().parent;V=O.parent/'导演博物馆实际接续-v3-声景';spec=importlib.util.spec_from_file_location('frozen_museum_readonly_server',V/'serve_preview.py');base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
D=json.loads((O/'museum-visual-data.json').read_text(encoding='utf-8'))
for a in D['assets'].values():
 p=Path(a['path']);assert hashlib.sha256(p.read_bytes()).hexdigest()==a['sha256'];base.ASSETS[a['url']]=(p,a['sha256'])
for name in ['visual-preview.html','visual-preview.css','visual-preview.js','museum-visual-director.js','museum-visual-director.css','museum-visual-data.js','museum-visual-alignment.js','scene-visual-integration.js','integration.html']:base.RUNTIME['/'+name]=O/name
class Handler(base.Handler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path=='/':self.path='/visual-preview.html'
  try:self.handle_file(True)
  except(BrokenPipeError,ConnectionResetError):pass
 def do_HEAD(self):
  if self.path=='/':self.path='/visual-preview.html'
  self.handle_file(False)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--port',type=int,default=8799);args=p.parse_args();ThreadingHTTPServer(('127.0.0.1',args.port),Handler).serve_forever()
