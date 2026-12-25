"""Murder mystery server: serves public/ and links detectives over WebSocket. Standard library only.

  python3 server.py          play on this computer      http://localhost:31415
  python3 server.py --lan    let others on your Wi-Fi join too
On a host such as Render it listens on $PORT automatically.
"""
import asyncio, base64, hashlib, json, os, re, socket, struct, sys, time
from urllib.parse import urlsplit, parse_qs

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'public')
TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
         '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json'}
FILES = {'/' + f: os.path.join(ROOT, f) for f in os.listdir(ROOT) if os.path.splitext(f)[1] in TYPES}
FILES['/'] = os.path.join(ROOT, 'index.html')
MAX_MSG, MAX_ROOMS, MAX_LOG, SEATS, KEEP = 65536, 2000, 800, 6, 3 * 3600
rooms = {}   # code -> {'cfg', 'ep': case number, 'log': [entries in the order everybody applies them], 'seats': [...], 'fin', 't'}

def frame(op, data=b''):
    n = len(data)
    return bytes([0x80 | op]) + (bytes([n]) if n < 126 else b'\x7e' + struct.pack('>H', n) if n < 65536 else b'\x7f' + struct.pack('>Q', n)) + data

def send(w, obj):
    if w and not w.is_closing(): w.write(frame(1, json.dumps(obj, separators=(',', ':')).encode()))

async def read_message(r, w):
    """One whole text message, or None when the connection ends."""
    buf = b''
    while True:
        a, b = await asyncio.wait_for(r.readexactly(2), 90)
        op, n = a & 15, b & 127
        if n == 126: n = struct.unpack('>H', await r.readexactly(2))[0]
        elif n == 127: n = struct.unpack('>Q', await r.readexactly(8))[0]
        if not b & 128 or n + len(buf) > MAX_MSG: return None
        mask = await r.readexactly(4)
        data = bytes(c ^ mask[i & 3] for i, c in enumerate(await r.readexactly(n)))
        if op == 8: return None
        if op == 9: w.write(frame(10, data)); continue
        if op == 10: continue
        buf += data
        if a & 128: return buf

def good_cfg(c):
    return isinstance(c, dict) and isinstance(c.get('code'), str) and 0 < len(c['code']) <= 24 and c.get('size') in (5, 6, 7, 8) and c.get('mode') in ('coop', 'race')
clean = lambda c: {k: c[k] for k in ('code', 'size', 'mode')}
name = lambda m: str(m.get('n') or 'Detective')[:16]

def tell(room, obj):
    for s in room['seats']: send(s['w'], obj)

def roster(room):
    for i, s in enumerate(room['seats']):
        send(s['w'], {'t': 'who', 'me': i, 'p': [{'n': p['n'], 'on': bool(p['w']), 's': p['s'], 'fin': p['fin']} for p in room['seats']]})

def state(room): return {'t': 'all', 'cfg': room['cfg'], 'ep': room['ep'], 'log': room['log']}

async def play(r, w, code, uid):
    first = await read_message(r, w)
    hi = json.loads(first) if first else None
    if not isinstance(hi, dict) or hi.get('t') != 'hello': return
    now = time.time()
    for k in [k for k, v in rooms.items() if not any(s['w'] for s in v['seats']) and now - v['t'] > KEEP]: del rooms[k]
    room, log = rooms.get(code), hi.get('log') if isinstance(hi.get('log'), list) else []
    ep = hi.get('ep') if isinstance(hi.get('ep'), int) else 1
    if not room:   # a new game, or one this server forgot when it restarted: the first detective back brings the notes
        if not good_cfg(hi.get('cfg')): return send(w, {'t': 'none'})
        if len(rooms) >= MAX_ROOMS: return send(w, {'t': 'busy'})
        room = rooms[code] = {'cfg': clean(hi['cfg']), 'ep': ep, 'log': log[:MAX_LOG], 'seats': [], 'fin': 0, 't': now}
    elif room['cfg']['mode'] == 'coop' and ep == room['ep'] and hi.get('cfg') and hi['cfg'].get('code') == room['cfg']['code'] and len(log) > len(room['log']):
        room['log'] = log[:MAX_LOG]; tell(room, state(room))
    seat = next((s for s in room['seats'] if s['uid'] == uid), None)
    if not seat:
        if len(room['seats']) >= SEATS: return send(w, {'t': 'full'})
        seat = {'uid': uid, 'w': None, 'n': '', 's': {}, 'fin': 0}; room['seats'].append(seat)
    if seat['w']: seat['w'].close()
    seat['w'], seat['n'] = w, name(hi)
    send(w, state(room)); roster(room)
    async def ping():
        while True: await asyncio.sleep(25); w.write(frame(9))
    beat = asyncio.create_task(ping())
    try:
        while (raw := await read_message(r, w)) is not None:
            m = json.loads(raw); room['t'] = time.time()
            if not isinstance(m, dict): break
            if m.get('t') == 'act' and m.get('ep') == room['ep'] and room['cfg']['mode'] == 'coop' and isinstance(m.get('a'), list) and len(raw) < 900 and len(room['log']) < MAX_LOG:
                e = {'a': m['a'], 'by': seat['n']}; room['log'].append(e)
                tell(room, {'t': 'act', 'ep': room['ep'], 'i': len(room['log']) - 1, 'e': e, 'seat': room['seats'].index(seat)})
            elif m.get('t') == 'me' and isinstance(m.get('s'), dict) and len(raw) < 900:
                seat['s'] = m['s']
                if m['s'].get('done') and m['s'].get('ep') == room['ep'] and not seat['fin']: room['fin'] += 1; seat['fin'] = room['fin']
                roster(room)
            elif m.get('t') == 'new' and m.get('ep') == room['ep'] and good_cfg(m.get('cfg')):
                room.update(cfg=clean(m['cfg']), ep=room['ep'] + 1, log=[], fin=0)
                for s in room['seats']: s['s'], s['fin'] = {}, 0
                tell(room, state(room)); roster(room)
            await w.drain()
    finally:
        beat.cancel(); room['t'] = time.time()
        if seat['w'] is w: seat['w'] = None; roster(room)

async def handle(r, w):
    try:
        head = (await asyncio.wait_for(r.readuntil(b'\r\n\r\n'), 15)).decode('latin-1').split('\r\n')
        method, target, _ = head[0].split(' ', 2)
        h = {k.strip().lower(): v.strip() for k, _, v in (l.partition(':') for l in head[1:] if l)}
        url = urlsplit(target)
        if url.path == '/ws':
            q = parse_qs(url.query); code, uid = q.get('room', [''])[0], q.get('id', [''])[0]
            if h.get('upgrade', '').lower() == 'websocket' and urlsplit(h.get('origin', '')).netloc == h.get('host') and re.fullmatch('[A-Z0-9]{5}', code) and re.fullmatch('[a-z0-9]{8,40}', uid):
                key = base64.b64encode(hashlib.sha1((h.get('sec-websocket-key', '') + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').encode()).digest()).decode()
                w.write(f'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: {key}\r\n\r\n'.encode())
                await play(r, w, code, uid)
            else: w.write(b'HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\nConnection: close\r\n\r\n')
        else:
            path = FILES.get(url.path)
            if method in ('GET', 'HEAD') and path:
                with open(path, 'rb') as f: body = f.read()
                w.write(f'HTTP/1.1 200 OK\r\nContent-Type: {TYPES[os.path.splitext(path)[1]]}\r\nContent-Length: {len(body)}\r\nCache-Control: no-cache\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n'.encode())
                if method == 'GET': w.write(body)
            else: w.write(b'HTTP/1.1 404 Not Found\r\nContent-Length: 9\r\nConnection: close\r\n\r\nNot found')
        await w.drain()
    except (asyncio.IncompleteReadError, asyncio.LimitOverrunError, asyncio.TimeoutError, ConnectionError, ValueError): pass
    finally: w.close()

async def main():
    lan = '--lan' in sys.argv; hosted = os.environ.get('PORT'); port = int(hosted or 31415)
    while True:
        try: s = await asyncio.start_server(handle, '0.0.0.0' if hosted or lan else '127.0.0.1', port); break
        except OSError:
            if hosted or port > 31435: raise
            port += 1   # taken by another program: try the next one
    print(f'Playing at http://localhost:{port}')
    if lan:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as k:
            try: k.connect(('192.0.2.1', 9)); print(f'On your Wi-Fi: http://{k.getsockname()[0]}:{port}')
            except OSError: pass
    async with s: await s.serve_forever()

if __name__ == '__main__':
    try: asyncio.run(main())
    except KeyboardInterrupt: pass
