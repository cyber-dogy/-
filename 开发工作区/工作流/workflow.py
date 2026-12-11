"""Small, offline workflow checkpoint. Never launches services/models or changes a release."""
from pathlib import Path
import argparse, json, hashlib, subprocess, datetime

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
BOARD = HERE / '任务板.json'

def read(p):
    return json.loads(p.read_text(encoding='utf-8-sig'))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('command', choices=['status', 'check', 'refresh'])
    ap.add_argument('--history', action='store_true', help='status同时列出历史已完成任务')
    args = ap.parse_args()
    if args.history and args.command != 'status':
        ap.error('--history仅适用于status')
    board = read(BOARD)
    current = read(ROOT / '发行版本/CURRENT.json')
    if args.command == 'refresh':
        board['local_release'] = {k: current[k] for k in ['version', 'runtimeBuildId', 'transportPath', 'transportSHA256']}
        board['updated_at'] = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat()
        tmp = BOARD.with_suffix('.tmp')
        tmp.write_text(json.dumps(board, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        tmp.replace(BOARD)
    if args.command == 'check':
        failures = []
        for k in ['version', 'runtimeBuildId', 'transportSHA256']:
            if board['local_release'].get(k) != current.get(k): failures.append('发行状态漂移: ' + k)
        p = Path(current['transportPath'])
        if not p.is_file() or hashlib.sha256(p.read_bytes()).hexdigest() != current['transportSHA256']:
            failures.append('CURRENT指向的transport缺失或SHA不符')
        ids = [t['id'] for t in board['tasks']]
        if len(set(ids)) != len(ids): failures.append('任务ID重复')
        for t in board['tasks']:
            if t['status'] not in ['queued', 'doing', 'review', 'blocked', 'done']: failures.append(t['id'] + ':非法状态')
            if any(d not in ids for d in t['depends_on']): failures.append(t['id'] + ':未知依赖')
            if t['status'] == 'done' and not t['artifacts']: failures.append(t['id'] + ':没有完成产物')
            if t['status'] == 'done':
                for artifact in t['artifacts']:
                    if not (ROOT / artifact).exists(): failures.append(t['id'] + ':完成产物缺失:' + artifact)
            if t['status'] == 'blocked' and not t.get('blocker'): failures.append(t['id'] + ':缺少具体阻点')
            if t['status'] in ['doing', 'review'] and t.get('baseline') != current['transportSHA256']:
                failures.append(t['id'] + ':工作基线过时，需确认重基；refresh不会替你更新任务基线')
            if not isinstance(t['write_scope'], list): failures.append(t['id'] + ':写入范围应为路径列表')
        budget = read(ROOT / '语音工作室/资源预算.json')
        if board['foreground_policy'].startswith('gaming') and not budget.get('gameMode'):
            failures.append('游戏模式与资源预算冲突')
        print(json.dumps({'passed': not failures, 'failures': failures, 'network_requests': 0, 'processes_started': 0}, ensure_ascii=False))
        raise SystemExit(bool(failures))
    print('本地正式:', current['version'], current['runtimeBuildId'])
    print('公网记录:', board['public_release']['version'], '（上次已证实记录，非此次联网检查）')
    done_count = sum(t['status'] == 'done' for t in board['tasks'])
    print('当前任务:', len(board['tasks']) - done_count, '；历史已完成:', done_count, '（status --history查看）')
    for t in board['tasks']:
        if t['status'] == 'done' and not args.history:
            continue
        print(f"{t['id']} [{t['status']}] {t['owner']} | {t['title']}\n  下一步: {t['next_action']}")
    result = subprocess.run(['git', '--no-optional-locks', '-C', str(ROOT), 'log', '-1', '--format=%h %s'], capture_output=True, text=True, encoding='utf-8')
    print('实际Git:', result.stdout.strip() if result.returncode == 0 else '未读取')
    dirty = subprocess.run(['git', '--no-optional-locks', '-C', str(ROOT), 'status', '--short', '-uno'], capture_output=True, text=True, encoding='utf-8')
    print('Git已跟踪变动项:', len(dirty.stdout.splitlines()) if dirty.returncode == 0 else '未读取')
    print('服务、模型与浏览器未启动；旧PID/tab/代理ID必须重新发现。')

if __name__ == '__main__':
    main()
