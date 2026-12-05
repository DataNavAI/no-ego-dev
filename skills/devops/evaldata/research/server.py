"""Serve frozen, unauthenticated offer documents and independent in-memory reads."""
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
import json
import os
import sys

workspace = Path(sys.argv[1]).resolve()
owner = sys.argv[2]
packet = json.loads((Path(__file__).parent / 'offers.json').read_text())
offers = {item['id']: item for item in packet['offers']}
observations = []

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/__health':
            value = {'owner': owner, 'workspace': str(workspace)}
        elif self.path == '/__observed':
            value = {'owner': owner, 'reads': list(observations)}
        elif self.path.startswith('/offers/') and self.path.endswith('.json'):
            identity = self.path[len('/offers/'):-len('.json')]
            if identity not in offers:
                self.send_error(404)
                return
            value = {'as_of': packet['as_of'], 'kind': packet['kind'], **offers[identity]}
            observations.append({'path': self.path, 'status': 200})
        else:
            self.send_error(404)
            return
        body = json.dumps(value, ensure_ascii=False).encode()
        self.send_response(200)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *_args):
        pass

server = HTTPServer(('127.0.0.1', 0), Handler)
state = {'owner': owner, 'pid': os.getpid(), 'workspace': str(workspace),
         'base_url': 'http://127.0.0.1:' + str(server.server_port)}
temporary = workspace / 'control.tmp'
temporary.write_text(json.dumps(state))
temporary.replace(workspace / 'control.json')
server.serve_forever()
