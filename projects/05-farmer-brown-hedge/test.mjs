import test from 'node:test'
import assert from 'node:assert/strict'
import {settle,sweep} from './model.mjs'
const base={price:4,crop:1,basis:-.25,short:.31,payout:0,cost:.018693,bundle:true}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9)
test('normal harvest and puts',()=>{
 const r=settle(base)
 near(r.open,1.75)
 near(r.options,.57)
 near(r.profit,1.131307)
})
test('no contracts',()=>near(settle({...base,short:0,bundle:false,payout:3}).profit,1.75))
test('insurance',()=>near(settle({...base,payout:3}).change-settle(base).change,3))
test('full hedge locks crop price without options',()=>sweep({...base,bundle:false,short:1}).forEach(r=>near(r.profit,1.75-base.cost)))
test('overhedge loses on rising prices',()=>assert.ok(settle({...base,crop:.3,price:7}).profit<settle({...base,crop:.3,price:6}).profit))
