"""Loopback-only interactive cash-flow simulator. All amounts in $ millions."""
from dataclasses import replace
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
import numpy as np
from cdo_simulation import Params, fixed_normals, run, promised_tranche

ROOT = Path(__file__).resolve().parent
BASE = Params()
DRAWS = fixed_normals(BASE)
FILES = {'/':'index.html','/desk.css':'desk.css','/app.js':'app.js','/paper.pdf':'paper/cdo_paper.pdf'}
TYPES = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.pdf':'application/pdf'}


def parameters(query):
    def number(key, default, maximum):
        value = float(query.get(key,default))
        if not 0 <= value <= maximum:
            raise ValueError(key)
        return value
    def choice(key, options):
        value=query.get(key,options[0])
        if value not in options:
            raise ValueError(key)
        return value
    a,b = number('a',20,100),number('b',10,100)
    if a+b>100:
        raise ValueError('Combined note principal exceeds $100m')
    return replace(BASE, pd_annual=number('pd',4,40)/100, lgd=number('lgd',60,100)/100,
                   rho=number('rho',20,95)/100, coupon=number('coupon',6,20)/100,
                   a_notional=a,b_notional=b,recovery=choice('recovery',['bis','par']),
                   amort=choice('amort',['bullet','level']))


def simulate(p):
    result = run(p,DRAWS,keep_paths=True)
    paths=result.pop('_paths')
    # default quarter 0 denotes survival through the final payment.
    dates=np.ceil(np.minimum(paths['tau'],6)*4)
    result['quarters']=np.where(dates<=20,dates,0).astype(int).tolist()
    result['cash']=paths['C'].round(10).tolist()
    result['due']=[promised_tranche(n,c,20,p.amort).tolist() for n,c in
                   [(p.a_notional,p.a_coupon),(p.b_notional,p.b_coupon)]]
    result['cases']=np.column_stack([paths['n_def'],*paths['totals'].values()]).round(10).tolist()
    result['counts']=np.bincount(paths['n_def'],minlength=11).tolist()
    return result


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        url=urlsplit(self.path)
        if url.path in ('/simulate', '/api/simulate', '/api/simulate.py'):
            try:
                query={k:v[0] for k,v in parse_qs(url.query,keep_blank_values=True).items()}
                payload=json.dumps(simulate(parameters(query)),allow_nan=False).encode()
            except ValueError as exc:
                return self.send_error(400,str(exc))
            mime='application/json'
        elif url.path in FILES:
            path=ROOT/FILES[url.path]
            payload=path.read_bytes()
            mime=TYPES[path.suffix]
        else:
            return self.send_error(404)
        self.send_response(200)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(payload)))
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        self.wfile.write(payload)


if __name__=='__main__':
    print('Open http://127.0.0.1:8177/',flush=True)
    ThreadingHTTPServer(('127.0.0.1',8177),Handler).serve_forever()
