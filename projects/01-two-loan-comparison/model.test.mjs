import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loan,pool} from './model.mjs';
const a=loan(5000,24,10,0,10), b=loan(5000,24,7,2,10);
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<.005,actual+' vs '+expected);
test('workbook payments, fees and borrowing rates',()=>{
  close(a.payment,230.72); close(b.payment,228.34);
  close(a.apr,10); close(b.apr,8.96);
  close(a.rows[24].cost,537.39); close(b.rows[24].cost,480.16);
});
test('payoff crossover and continuation value are distinct',()=>{
  for(let i=1;i<=24;i++){
    assert.equal(a.rows[i].cost<b.rows[i].cost,i<=10);
    close(a.rows[i].pv,a.rows[i].balance);
    if(i<24) assert.ok(b.rows[i].pv<b.rows[i].balance);
  }
});
test('expected pool receipts reproduce workbook',()=>{
  const result=pool(b,1000,2,.5,1);
  close(result.value,5050507.65);close(result.npv,50507.65);
});
test('immediate default and first-payment settlement',()=>{
  close(pool(b,1,0,100,0).value,0);
  close(pool(b,1,0,0,100).value,b.payment+b.rows[1].balance);
});
test('zero rates, single payment and long terms amortize fully',()=>{
  for(const offer of [loan(1200,12,0,0,0),loan(5000,1,0,2,0),loan(350000,360,6,1,6)]){
    close(offer.rows.at(-1).balance,0);
    close(offer.rows.slice(1).reduce((v,r)=>v+r.principal,0),offer.financed);
  }
});

import {feeLimit,accelerate,refinance,defaultLimit} from './model.mjs';
test('fee limit yields equal costs through each settlement month',()=>{
  for(let t=1;t<=24;t++){
    const limit=feeLimit(a,b,t);
    close(loan(5000,24,7,limit/50,10).rows[t].cost,a.rows[t].cost);
  }
});
test('scheduled, accelerated and capped payoff',()=>{
  close(accelerate(a,0,0,1).saved,0);
  const plan=accelerate(a,50,200,6);
  assert.equal(plan.rows.length,19);
  close(plan.saved,125.8);
  close(plan.rows.reduce((sum,r)=>sum+r[1]+r[2],0),a.financed+plan.interest);
  const paid=accelerate(b,0,10000,1);
  assert.equal(paid.rows.length,1);
  close(paid.rows[0][2],b.rows[1].balance);
});
test('same rate and zero fee refinance is neutral',()=>{
  close(refinance(b,6,7,0).saving,0);
  assert.ok(refinance(b,6,7,2).saving<0);
  assert.equal(refinance(b,24,5,1),null);
});
test('monthly default break-even solves NPV at zero',()=>{
  const price=d=>pool(b,1000,2,d,1).npv;
  const threshold=defaultLimit(price,99);
  close(price(threshold),0);
  assert.ok(price(threshold+.01)<0);
  assert.equal(defaultLimit(()=>-1,99),null);
  assert.equal(defaultLimit(()=>1,99),99);
});
test('delayed recoveries arrive after maturity and are discounted once',()=>{
  const loan1=loan(1000,1,5,0,5);
  const s=pool(loan1,10,12,100,0,40,3,true);
  assert.equal(s.rows.length,4);
  close(s.rows[0][6],0);
  close(s.rows[3][6],4000);
  close(s.value,4000/1.01**4);
});
test('expected flows reconcile to portfolio value and end with no live loans',()=>{
  const s=pool(b,1000,2,.5,1,40,6,true);
  close(s.value,s.rows.reduce((sum,r)=>sum+r[7],0));
  assert.equal(s.rows[23][8],0);
  assert.equal(s.rows[23][3],0);
});
test('high rate long term balance stays positive through the penultimate month',()=>{
  const long=loan(5000,480,100,2,0);
  assert.ok(long.rows[479].balance>0);
  close(accelerate(long,0,0,1).saved,0);
  close(loan(1000,1,100,100,0).apr,1400);
});
