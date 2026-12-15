import {base,best,value} from './model.mjs'
import {el,usd,stats,chart,table,setup,download} from './view.mjs'
const presets=[{}, {fee:.01},{vol:.9},{distress:90},{tax:.1}]
const reference=[[1,286.43],[5,182.65],[10,145.55],[20,114.05],[30,98.61],[50,82.57],[100,66.77],[200,56.77],[350,51.83]]
const pc=x=>(100*x).toFixed(2)+'%'
let a,optimal,baseline,rows,manual=false
function calculate(){
  a={fee:el('fee').value/100,vol:el('vol').value/100,tax:el('tax').value/100,distress:+el('distress').value}
  optimal=best(a)
  const raw=best(a,false)
  baseline=el('whole').checked?[Math.floor(raw.face),Math.ceil(raw.face)].map(f=>value(f,a,false)).sort((l,r)=>r.owner-l.owner)[0]:raw
  rows=Array.from({length:601},(_,f)=>[f,value(f,a).owner,value(f,a,false).owner])
  el('feeIntro').textContent='Volatility '+pc(a.vol)+' · Tax rate '+pc(a.tax)+' · Distress cost '+usd(a.distress)+'. Each row uses a new debt search.'
  table('scan',['Fee','Workbook debt','Model debt','Premium','Owner value'],reference.map(([fee,face])=>{
    const v=best({...a,fee:fee/100})
    return ['<button>'+fee+'%</button>',usd(face),usd(v.face),usd(v.premium),usd(v.owner)]
  }))
  el('scan').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
    el('fee').value=reference[i][0];update();location.hash='debt'
  })
}
function render(animate=false){
  const v=manual?value(+el('face').value,a):optimal
  const other=value(v.face,a,false)
  el('face').value=v.face
  for(const [id,key] of [['k','fee'],['v','vol'],['t','tax']])el(id).value=el(key).value+'%'
  el('z').value=usd(a.distress)
  el('f').value=usd(v.face)
  el('story').textContent='With protection, owner value peaks at '+usd(optimal.owner)+' on '+usd(optimal.face)+' of debt. Without protection, the best '+(el('whole').checked?'whole-dollar ':'')+'debt amount is '+usd(baseline.face)+'.'
  const end=Math.min(600,Math.ceil(Math.max(180,optimal.face*1.5,v.face*1.12,baseline.face*1.3)/30)*30)
  chart(rows.slice(0,end+1),[v.face,v.owner,other.owner],f=>{manual=true;el('face').value=f;render()},animate)
  stats([['Selected debt',usd(v.face)],['Owner value',usd(v.owner)],['Gain vs. baseline',usd(v.owner-baseline.owner)],['Payout probability',pc(v.trigger)]])
  const fields=[['Debt face','face'],['Debt proceeds','debt'],['Equity','equity'],['PV of taxes','taxes'],['PV of distress','loss'],['Premium','premium'],['Fee in premium','feeCost'],['Owner value','owner'],['Default probability','defaultRisk']]
  table('ledger',['At issue','Best without protection','Same debt · no protection','Selected · protected'],
    fields.map(([title,key])=>[title,...[baseline,other,v].map(r=>key==='defaultRisk'?pc(r[key]):usd(r[key]))]))
  el('trigger').textContent=v.face?'The contract pays only above '+usd(v.lower)+' and below '+usd(v.face)+'. The thresholds shown here are rounded.':'With no debt, the contract cannot pay.'
  const asset=+el('asset').value
  el('outcome').textContent=!el('asset').value||!el('asset').validity.valid?'Enter an amount from $0 to $1,000 with at most two decimal places.':
    asset>=v.face?'No payment. Assets cover the debt.':asset<=v.lower?'No payment. The firm defaults. Distress consumes '+usd(Math.min(asset,a.distress))+'.':'The counterparty pays '+usd(v.face-asset)+'. The firm repays the debt in full.'
}
function update(){
  el('preset').value='Custom'
  manual=false;calculate();render()
}
function preset(i){
  const settings={...base,...presets[i]}
  for(const key in settings)el(key).value=settings[key]*(key==='distress'?1:100)
  el('preset').selectedIndex=i
  manual=false;calculate();render(true)
}
function reset(){
  el('whole').checked=true;el('asset').value=80;preset(0)
}
reset()
setup(render,reset)
el('preset').onchange=e=>preset(e.target.selectedIndex)
for(const key in base)el(key).oninput=update
el('whole').oninput=()=>{calculate();render()}
el('face').oninput=()=>{manual=true;render()}
el('opt').onclick=()=>{manual=false;render()}
el('csv').onclick=()=>download('debt-scan',[['face','protected_owner','unprotected_owner'],...rows])
