"""Pinned private H48; no media copies or import-time listener."""
import argparse
import hashlib
import importlib.util
import json
from http.server import ThreadingHTTPServer
from pathlib import Path

O = Path(__file__).parent
H = O.parent / 'DWL课外原生顺序联调-v1'
spec = importlib.util.spec_from_file_location('checkpoint46_parent', H / 'serve_checkpoint46.py')
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
base.OVER = O / 'app-checkpoint48'
base.ALIASES = json.loads((O / 'aliases-checkpoint48.json').read_text('utf-8'))
plan = json.loads((O / 'H48来源HTTP计划.json').read_text('utf-8'))
assert hashlib.sha256((O / 'aliases-checkpoint48.json').read_bytes()).hexdigest() == plan['aliasesSHA256']
base.PINS = {row['url']: row for row in plan['endpoints']}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8839)
    args = parser.parse_args()
    assert 1024 <= args.port <= 65535
    server = ThreadingHTTPServer(('127.0.0.1', args.port), base.Handler)
    server.daemon_threads = True
    print(f'H48 private http://127.0.0.1:{args.port}/ ; {len(base.PINS)} pinned endpoints; candidate only', flush=True)
    try:
        server.serve_forever()
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
