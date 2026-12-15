import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {bond,metrics,risk,discount,forward,decode,zero} from './model.mjs';
const {quotes,params:p,settlement}=JSON.parse(readFileSync(new URL('./quotes.json',import.meta.url)));
const bonds=quotes.map((r,i)=>bond(r,settlement,p,i));
const close=(actual,expected,tol=1e-8)=>assert.ok(Math.abs(actual-expected)<tol,actual+' vs '+expected);
test('quote conversion and invalid ticks',()=>{
  close(decode(99.312),99.9765625);assert.throws(()=>decode(99.318));
});
test('schedule counts and dates',()=>{
  assert.equal(bonds.length,353);
  const flows=bonds.flatMap(b=>b.flows);
  assert.equal(flows.length,5627);assert.equal(new Set(flows.map(f=>f.date)).size,245);
});
test('accruals and dirty prices match all cached Excel rows',()=>{
  for(const b of bonds){close(b.accrued,quotes[b.id][5]);close(b.price,quotes[b.id][6])}
});
test('calibration diagnostics',()=>{
  const m=metrics(bonds);
  close(m.rmse,.14751439267318475);close(m.mae,.088659024782061155);
  close(m.max,.94838904489168385);close(m.inside,66/353);
});
test('zero maturity and forward discount identity',()=>{
  close(zero(0,p),p[0]+p[1]);close(discount(0,p),1);
  close(Math.exp(-forward(2,7,p)*5),discount(7,p)/discount(2,p));
});
test('parallel DV01 matches central repricing',()=>{
  const book=bonds.map(asset=>({asset,face:1000}));
  const up=risk(book,1,1),down=risk(book,-1,-1);
  close((down.pnl-up.pnl)/2,up.dv01,.001);
  close(risk(book,0,0).pnl,0);
});
test('independent coefficients reproduce the saved refit objective',()=>{
  const refit=JSON.parse(readFileSync(new URL('./refit.json',import.meta.url)));
  close(metrics(quotes.map((r,i)=>bond(r,settlement,refit.params,i))).rmse,refit.rmse);
});
test('full precision date conventions and differing accruals',()=>{
  const exact=quotes.map((r,i)=>bond(r,settlement,p,i,true));
  close(exact[0].t,11/365);
  assert.equal(exact.filter(b=>Math.abs(b.accrued-bonds[b.id].accrued)>1e-8).length,50);
  close(metrics(exact).rmse,.14754034549294132);
});
test('single payment and nonparallel shock use payment time',()=>{
  const asset=bonds[0], face=500;
  const r=risk([{asset,face}],-50,100);
  close(r.duration,asset.t);
  close(r.convexity,asset.t**2);
  close(r.shocked,asset.price*5*Math.exp(-asset.t*(-50+150*asset.t/30)/10000));
});
