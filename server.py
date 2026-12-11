"""Lantern Run LAN server: serves the game and relays multiplayer positions.

Run it on one computer:   python server.py
Everyone on the same Wi-Fi opens the address it prints (http://<this-pc>:8123).
Only Python's standard library is used.
"""
import base64, hashlib, http.server, json, os, socket, socketserver, struct, sys, threading

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8123
ROOT = os.path.dirname(os.path.abspath(__file__))
GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'
clients = {}            # id -> handler
lock = threading.Lock()
next_id = [1]


def send_frame(sock, text):
    data = text.encode('utf-8')
    head = bytes([0x81])
    n = len(data)
    if n < 126: head += bytes([n])
    elif n < 65536: head += bytes([126]) + struct.pack('>H', n)
    else: head += bytes([127]) + struct.pack('>Q', n)
    sock.sendall(head + data)


def read_exact(f, n):
    buf = b''
    while len(buf) < n:
        chunk = f.read(n - len(buf))
        if not chunk: raise ConnectionError
        buf += chunk
    return buf


def read_frame(f):
    b1, b2 = read_exact(f, 2)
    op, masked, n = b1 & 0x0F, b2 & 0x80, b2 & 0x7F
    if n == 126: n = struct.unpack('>H', read_exact(f, 2))[0]
    elif n == 127: n = struct.unpack('>Q', read_exact(f, 8))[0]
    if n > 1 << 16: raise ConnectionError
    mask = read_exact(f, 4) if masked else b'\0\0\0\0'
    data = bytes(c ^ mask[i % 4] for i, c in enumerate(read_exact(f, n)))
    return op, data


def broadcast(msg, skip=None):
    with lock: targets = [h for i, h in clients.items() if i != skip]
    for h in targets:
        try:
            with h.wlock: send_frame(h.connection, msg)
        except OSError: pass


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)

    def log_message(self, *a): pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def do_GET(self):
        if self.path.split('?')[0] != '/ws': return super().do_GET()
        key = self.headers.get('Sec-WebSocket-Key')
        if not key: return self.send_error(400)
        accept = base64.b64encode(hashlib.sha1((key + GUID).encode()).digest()).decode()
        self.send_response(101)
        self.send_header('Upgrade', 'websocket'); self.send_header('Connection', 'Upgrade')
        self.send_header('Sec-WebSocket-Accept', accept)
        super(http.server.SimpleHTTPRequestHandler, self).end_headers()
        self.wlock = threading.Lock()
        with lock:
            pid = next_id[0]; next_id[0] += 1; clients[pid] = self
        try:
            with self.wlock: send_frame(self.connection, json.dumps({'t': 'id', 'id': pid}))
            while True:
                op, data = read_frame(self.rfile)
                if op == 8: break
                if op == 9:
                    with self.wlock: self.connection.sendall(bytes([0x8A, 0]))
                    continue
                if op != 1: continue
                try: msg = json.loads(data.decode('utf-8'))
                except ValueError: continue
                if not isinstance(msg, dict): continue
                msg['id'] = pid
                broadcast(json.dumps(msg), skip=pid)
        except (ConnectionError, OSError, ValueError):
            pass
        finally:
            with lock: clients.pop(pid, None)
            broadcast(json.dumps({'t': 'bye', 'id': pid}))
        self.close_connection = True


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def lan_ips():
    ips = set()
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.connect(('10.255.255.255', 1)); ips.add(s.getsockname()[0]); s.close()
    except OSError: pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET): ips.add(info[4][0])
    except OSError: pass
    return sorted(i for i in ips if not i.startswith('127.'))


if __name__ == '__main__':
    srv = Server(('0.0.0.0', PORT), Handler)
    print('Lantern Run is running. Players on the same Wi-Fi open:', flush=True)
    for ip in lan_ips() or ['<this computer\'s IP>']: print(f'   http://{ip}:{PORT}')
    print(f'   (this computer: http://127.0.0.1:{PORT})   Ctrl+C to stop.', flush=True)
    try: srv.serve_forever()
    except KeyboardInterrupt: pass
