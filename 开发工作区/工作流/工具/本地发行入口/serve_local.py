"""Single owned service entry, selected by exact activated CURRENT and its pinned local binding."""
import sys,json
from pathlib import Path
sys.dont_write_bytecode=True
import release_local as L
def main():
 current=L.ROOT/'发行版本/CURRENT.json';c=json.loads(current.read_bytes());binding=c.get('localActivationBinding');L.require(isinstance(binding,str),'CURRENT has no generic local binding');cfg,common=L.load(binding);L.run_component(cfg,'serve',sys.argv[1:])
if __name__=='__main__':
 try:main()
 except(ValueError,OSError,KeyError,AssertionError)as e:print(json.dumps(dict(status='REFUSED-current-service-binding',error=str(e)),ensure_ascii=False));raise SystemExit(2)
