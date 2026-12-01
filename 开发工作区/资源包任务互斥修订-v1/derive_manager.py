"""Derive a narrow manager patch from exact current and already-reviewed sources."""
from pathlib import Path
import argparse,json,hashlib
D=Path(__file__).resolve().parent.parent
H=lambda b:hashlib.sha256(b).hexdigest()
def build(out):
 out=out.resolve();assert out.is_relative_to(D.resolve())and not out.exists()
 p=D.parent/'交付版本/诡镇氛围伴侣-PWA-v0.1/app/pack-manager.js';q=D/'首版封装/程序实现/pack-manager.js'
 b=p.read_bytes();old=q.read_bytes();assert H(b)=='e9d7253b28f688e69f501951fe19b8c54b8be14e1abd2566867a8513d87ff594';assert H(old)=='f768006b87c0d1acf421c3c1d98592ddd7fa240ec122c20389d9665b9b10d2f8'
 s=b.decode('utf-8-sig');a=next(x for x in s.splitlines()if x.startswith(' async function locked(action)'));fixed=next(x for x in old.decode('utf-8-sig').splitlines()if x.startswith(' async function locked(action)'));s=s.replace(a,fixed)
 needle='const payload=await payloadOf(m,cache);const record=';assert s.count(needle)==1
 s=s.replace(needle,"if(signal.aborted)throw new DOMException('已暂停，可再次点击继续下载','AbortError');if(!await canModify())throw Error('文件已保存到暂存区，请关闭演绎页面后再次完成安装');const payload=await payloadOf(m,cache);if(signal.aborted)throw new DOMException('已暂停，可再次点击继续下载','AbortError');const record=")
 assert H(s.encode())=='b9b37d739280ffada236d6f312357db2a0b7265cc331665f78a8ae9231f33260'
 out.mkdir();(out/'pack-manager.js').write_bytes(s.encode());print(json.dumps({'candidate':str(out),'SHA256':H(s.encode()),'formalChanged':False}))
if __name__=='__main__':
 a=argparse.ArgumentParser(description=__doc__);a.add_argument('--out',required=True,type=Path);build(a.parse_args().out)