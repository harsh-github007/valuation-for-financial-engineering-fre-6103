import {settle,scenarios,sweep} from './model.mjs'
import {el,usd,table,stats,chart,setup,download} from './view.mjs'
const names=Object.keys(scenarios)
const money=x=>usd(x)+'m'
const bushels=x=>Math.round(x*1e6).toLocaleString('en-US')+' bu'
const select=el('scenario')
names.forEach(name=>select.add(new Option(name,name)))
function load(name){
  select.value=name
  const [crop,price,basis]=scenarios[name]
  el('crop').value=crop*1000
  el('price').value=price
  el('basis').value=basis
  render(true)
}
function state(){
  return {crop:+el('crop').value/1000,price:+el('price').value,basis:+el('basis').value,
    short:+el('short').value/1000,bundle:el('bundle').checked,
    payout:scenarios[select.value][3],cost:Math.min(2,Math.max(0,+el('cost').value/1e6))}
}
function render(animate){
  const a=state(),r=settle(a)
  el('cost').disabled=!a.short
  el('q').value=bushels(a.crop)
  el('s').value=bushels(a.short)
  el('f').value=usd(a.price)
  el('b').value=usd(a.basis)
  el('story').textContent=(a.short>a.crop?'The short position exceeds the crop by '+bushels(a.short-a.crop)+'. ':'The local price is '+usd(a.price+a.basis)+' per bushel. ')+
    'Insurance pays '+money(r.insurance)+'. The hedge '+(r.change<0?'reduces':'increases')+' profit by '+money(Math.abs(r.change))+'.'
  stats([['Unhedged',money(r.open)],['Selected hedge',money(r.profit)],['Hedge effect',money(r.change)],['Cash price',usd(a.price+a.basis)]])
  chart(sweep(a).map(v=>[v.price,v.profit,v.open]),[a.price,r.profit,r.open],v=>{el('price').value=v;render()},animate)
  table('ledger',['Component','USD'],[['Crop sales',r.cash],['Prepaid costs',-2],['Short futures',r.futures],['Puts',r.options],['Drought payment',r.insurance],['Bundle premium',r.premium],['Futures costs',r.fees],['Profit',r.profit]].map(([label,v])=>[label,usd(v*1e6).replace(/\B(?=(\d{3})+(?!\d))/g,',')]))
  table('cases',['Scenario','Crop','Futures','Unhedged','Selected hedge'],names.map(name=>{
    const [crop,price,basis,payout]=scenarios[name],c=settle({...a,crop,price,basis,payout})
    return ['<button>'+name+'</button>',bushels(crop),usd(price),money(c.open),money(c.profit)]
  }))
  el('cases').querySelectorAll('button').forEach(b=>b.onclick=()=>{load(b.textContent);window.scrollTo(0,0)})
}
table('results',['Strategy','Profit SD','Mean profit','1st percentile'],[
  ['Unhedged',.934,1.42,-1.37],['Full short',1.038,1.4,-2.59],['Exchange + puts + policy',.479,1.13,-.49],
  ['OTC + puts + policy',.478,1.11,-.52],['Puts + policy',.482,1.08,-.52]
].map(([name,sd,mean,tail])=>[name,'$'+sd.toFixed(3)+'m',money(mean),money(tail)]))
el('figures').innerHTML=['profit_distribution','drought_seasons','risk_attribution','stress_tests','full_reselection'].map((name,i)=>{
  const title=name.replaceAll('_',' ')
  return '<details><summary>0'+(i+1)+' · '+title+'</summary><img alt="'+title+'" src="figures/0'+(i+1)+'_'+name+'.png"></details>'
}).join('')
select.onchange=()=>load(select.value)
el('cost').onchange=()=>{el('cost').value=Math.round(state().cost*1e6);render()}
function reset(){
  el('short').value=310
  el('bundle').checked=true
  el('cost').value=18693
  load(names[0])
}
el('csv').onclick=()=>{
  const data=sweep(state())
  download('harvest',[Object.keys(data[0]),...data.map(Object.values)])
}
reset()
setup(render,reset)
