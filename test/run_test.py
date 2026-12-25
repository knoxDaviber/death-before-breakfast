"""Starts the real server plus a test page and a tiny log catcher. Usage: run_test.py SECONDS PORT"""
import asyncio,sys,os,http.server,threading
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(H,'..')); port=int(sys.argv[2]); os.environ['PORT']=str(port)
import server
for f in ('play.html','engine.html','art.html'): server.FILES['/test/'+f]=os.path.join(H,f)
held={}
real=server.handle
async def handle(r,w):   # /forget stands in for a server restart: every room is lost
    if r._buffer==b'' : await asyncio.sleep(0.01)
    if bytes(r._buffer).startswith(b'GET /forget'): server.rooms.pop(bytes(r._buffer)[12:17].decode(),None)
    await real(r,w)
server.handle=handle
class L(http.server.BaseHTTPRequestHandler):
    def do_GET(s):   # an image that keeps the page 'loading' until its test has finished
        held.setdefault(s.path[1:],threading.Event()).wait(48); s.send_response(404); s.end_headers()
    def do_POST(s):
        t=s.rfile.read(int(s.headers['Content-Length'])).decode(); print(t.split('|',1)[1],flush=True)
        if ': done' in t or ': FAILED' in t: held.setdefault(t.split('|')[0],threading.Event()).set()
        s.send_response(204); s.end_headers()
    def log_message(s,*a): pass
threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1',port+1),L).serve_forever,daemon=True).start()
async def m():
    try: await asyncio.wait_for(server.main(),float(sys.argv[1]))
    except asyncio.TimeoutError: pass
asyncio.run(m())
