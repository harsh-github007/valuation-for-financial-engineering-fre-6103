"""Local Lintner valuation desk. Amounts in USD millions."""
from dataclasses import replace
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
import json
import numpy as np
from cdo_valuation import BASE, fixed_normals, simulate, lintner, structure_scan

ROOT=Path(__file__).resolve().parent
DRAWS=fixed_normals(BASE)
FILES={'/':('index.html','text/html'),'/app.js':('app.js','text/javascript'),
       '/style.css':('style.css','text/css'),'/paper.pdf':('paper/valuation.pdf','application/pdf')}


def evaluate(query):
    def value(key,default,low,high):
        x=float(query.get(key,default))
        if not low<=x<=high:
            raise ValueError(key)
        return x

    p=replace(BASE,b_notional=value('size',30,0,85),b_coupon=value('coupon',5.5,0,15)/100,
              rf=value('rf',4,0,15)/100,ytm=value('yield',9,0,20)/100,
              rho=value('rho',20,0,95)/100,pd_annual=value('pd',4,1,30)/100,
              lgd=value('lgd',60,10,100)/100)
    _,_,cash=simulate(p,DRAWS)
    result=lintner(p,cash)
    grid=np.arange(0,min(85,result['P_M']-p.a_notional)+1e-9,.25)
    rows=structure_scan(p,cash,grid)
    cases=np.column_stack([result['X'],result['dflt']['A'],result['dflt']['B']])
    summary={k:np.asarray(result[k]).tolist() for k in
             ('P_M','EM','cost','lam','varM','EV','risk_charge','V','cov','cov_M','PD_A','PD_B')}
    summary.update(cases=cases.round(8).tolist(),scan=rows,
                   gain=result['V'][2]-(result['P_M']-15-p.b_notional))
    return summary


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        url=urlsplit(self.path)
        if url.path in ('/value', '/api/value', '/api/value.py'):
            try:
                query={k:v[0] for k,v in parse_qs(url.query,keep_blank_values=True).items()}
                payload=json.dumps(evaluate(query),allow_nan=False).encode()
            except ValueError as exc:
                return self.send_error(400,str(exc))
            mime='application/json'
        elif url.path in FILES:
            name,mime=FILES[url.path]
            path=ROOT/name
            payload=path.read_bytes()
        else:
            return self.send_error(404)
        self.send_response(200)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(payload)))
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        self.wfile.write(payload)


if __name__=='__main__':
    print('Open http://127.0.0.1:8178/',flush=True)
    ThreadingHTTPServer(('127.0.0.1',8178),Handler).serve_forever()
