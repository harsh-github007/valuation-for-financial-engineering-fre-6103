import {best,value,base} from './model.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
function near(x,y,t=.005){assert.ok(Math.abs(x-y)<t,x+' vs '+y)}
test('workbook closing statement',()=>{
 const v=best(base)
 for(const [key,n] of Object.entries({face:145.55,owner:89.77,debt:138.34,equity:7.66,premium:56.22,loss:.01,taxes:5.11}))near(v[key],n)
 near(v.owner-value(44,base,false).owner,17.52)
 near(best(base,false).face,44.42)
})
for(const [k,f,p] of [[1,286.43,97.50],[5,182.65,92.97],[10,145.55,89.77],[20,114.05,85.99],[30,98.61,83.67],[50,82.57,80.86],[100,66.77,77.65],[200,56.77,75.36],[350,51.83,74.16]]){
 test(k+'% fee',()=>{
  const v=best({...base,fee:k/100})
  near(v.face,f,.011)
  near(v.owner,p)
 })
}
test('zero debt',()=>near(value(0,base).owner,60))
test('trigger and default partition',()=>{
 for(const face of [1,50,145,600]){
  const v=value(face,base)
  near(v.trigger+v.defaultRisk,value(face,base,false).defaultRisk,1e-10)
 }
})
