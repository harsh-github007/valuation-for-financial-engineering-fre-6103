const $=id=>document.getElementById(id), val=id=>$(id).valueAsNumber;
const fix=(x,n=4)=>x.toFixed(n), pct=x=>fix(x*100,3)+'%';
const put=(id,html)=>$(id).innerHTML=html;
const text=(id,s)=>$(id).textContent=s;
const cells=(row,tag)=>row.map(x=>'<'+tag+'>'+x+'</'+tag+'>').join('');
const table=(id,head,rows)=>put(id,'<table><thead><tr>'+cells(head,'th')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+cells(row,'td')+'</tr>').join('')+'</tbody></table>');
const stats=(id,items)=>put(id,'<div class="statline">'+items.map(([k,v])=>'<span>'+k+'<b>'+v+'</b></span>').join('')+'</div>');
function csv(id,name,rows){
  $(id).onclick=()=>{
    const link=document.createElement('a');
    link.download=name+'.csv';
    link.href=URL.createObjectURL(new Blob([rows.map(row=>row.join(',')).join('\r\n')],{type:'text/csv'}));
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
}
const data=async url=>(await fetch(url)).json();
const money=x=>'$'+fix(x,2)+'m', percent=x=>fix(x*100,1)+'%';
const base={pd:4,lgd:60,rho:20,coupon:6,a:20,b:10,recovery:'bis',amort:'bullet'};
const scenarios=[
 ['Base pool',{}],['Clustered defaults',{rho:60}],['Par recovery',{recovery:'par'}],
 ['Equal principal',{amort:'level'}],['Larger Class A',{a:70}],['Credit downturn',{pd:12,lgd:85,rho:60}],
 ['No defaults',{pd:0}]
];
const numeric=[['pd','Annual default (%)',40],['lgd','Loss given default (%)',100],['rho','Gaussian correlation (%)',95],['coupon','Annual coupon (%)',20],['a','Class A ($m)',100],['b','Class B ($m)',100]];
$('inputs').insertAdjacentHTML('afterbegin',numeric.map(([k,s,max])=>'<label>'+s+'<input type="number" required min="0" max="'+max+'" step="any" name="'+k+'"></label>').join(''));
const options=()=>put('preset',scenarios.map(([s],i)=>'<option value="'+i+'">'+s+'</option>').join(''));
options();
for(let i=0;i<=10;i++)$('defaults').add(new Option(i+' defaults',i));
let active=0,model,index=120,paths=[],generation=0;
const cache=new Map();
async function get(params){
  const query=new URLSearchParams(params).toString();
  if(cache.has(query))return cache.get(query);
  const res=await fetch('/simulate?'+query);
  if(!res.ok)throw Error('Check the inputs. Total note principal must stay within $100m.');
  const result=await res.json();
  if(cache.size>10)cache.delete(cache.keys().next().value);
  cache.set(query,result);
  return result;
}
function bar(label,x,max,color='var(--a)'){
  return '<div class="bar"><span>'+label+'</span><div><i style="background:'+color+';width:'+100*x/(max||1)+'%"></i></div><b>'+money(x)+'</b></div>';
}
const headings=['Case','Defaults','Pool','Class A','Class B','Equity'];
function poolView(){
  const m=model,eq=m.total_cash.equity;
  const missed=paths.filter(short).length;
  text('story',missed?missed+' of 1,000 cases miss a promised note payment. Use the case explorer to see when the shortfall occurs.':
    'Both notes receive every scheduled payment in these 1,000 cases. Equity receives '+money(eq.mean)+' on average and '+money(eq.p5)+' at the fifth percentile.');
  put('bars',m.counts.map((x,i)=>'<button data-count="'+i+'" '+(x?'':'disabled')+' title="'+i+' defaults in '+x+' cases">'+x+'<i style="height:'+80*x/Math.max(...m.counts)+'%"></i>'+i+'</button>').join(''));
  stats('stats',[['Mean defaults',fix(m.E_defaults,3)],['Bonds defaulting',percent(m.share_defaulting_5y)],['Class A shortfall rate',percent(m.A.P_shortfall)],['Class B shortfall rate',percent(m.B.P_shortfall)],['Mean equity',money(eq.mean)],['Equity, 5th percentile',money(eq.p5)]]);
  table('dist',['Recipient','Mean','Std. dev.','Minimum','5th pct.','Median','95th pct.','Maximum'],Object.entries(m.total_cash).map(([k,v],i)=>[['Collateral','Class A','Class B','Equity'][i],...['mean','std','min','p5','p50','p95','max'].map(j=>money(v[j]))]));
  csv('export','all-cases',[headings,...paths]);
}
function short(row){
  return row[3]<model.promised_total.A-1e-8||row[4]<model.promised_total.B-1e-8;
}
function records(){
  const n=$('defaults').value;
  const result=paths.filter(row=>(n===''||row[1]===+n)&&(!$('miss').checked||short(row)));
  if($('sort').selectedIndex===1)result.sort((x,y)=>x[5]-y[5]);
  if($('sort').selectedIndex===2)result.sort((x,y)=>y[1]-x[1]);
  text('count',result.length+' of 1,000 cases');
  table('records',headings,result.map(([i,d,...rest])=>['<button data-index="'+(i-1)+'">'+i+'</button>',d,...rest.map(money)]));
  $('records').scrollTop=0;
  csv('filtered','selected-cases',[headings,...result]);
}
function waterfall(){
  $('case').value=index+1;
  put('timeline',model.quarters[index].map((q,i)=>'<span class="'+(q?'failed':'')+'">Bond '+(i+1)+'<b>'+(q?'Q'+q:'—')+'</b></span>').join(''));
  stats('totals',paths[index].slice(2).map((v,i)=>[headings[i+2],money(v)]));
  const [a,b]=model.due;
  const rows=model.cash[index].map((v,i)=>{
    const A=Math.min(v,a[i]),B=Math.min(v-A,b[i]);
    return [i+1,v,A,B,Math.max(0,v-A-B),a[i]-A,b[i]-B];
  });
  const cols=['Quarter','Pool','Class A','Class B','Equity','A unpaid','B unpaid'];
  table('schedule',cols,rows.map(([q,...vs])=>['<button data-quarter="'+q+'">Q'+q+'</button>',...vs.map(x=>fix(Math.max(0,x),4))]));
  csv('download','case-'+(index+1),[cols,...rows.map(row=>row.map(x=>+x.toFixed(10)))]);
  const q=val('q'),r=rows[q-1];
  text('qLabel','Q'+q+' · '+money(r[1])+' available');
  put('allocation',r.slice(2,5).map((v,i)=>bar(cols[i+2],v,r[1],['#235a7b','#a44527','#23786c'][i])).join(''));
  text('due','Promised in Q'+q+' · A '+money(a[q-1])+' · B '+money(b[q-1])+' · Combined unpaid '+money(r[5]+r[6]));
  $('schedule').querySelectorAll('tbody tr')[q-1].className='active';
}
async function stressView(){
  const token=generation;
  text('compare','Calculating scenarios…');
  const data=await Promise.all(scenarios.map(([,cfg])=>get({...base,...cfg})));
  if(token!==generation)return;
  const cols=['Scenario','Mean defaults','Mean equity','Equity 5th pct.','A shortfall %','B shortfall %'];
  const rows=data.map((x,i)=>[scenarios[i][0],x.E_defaults,x.total_cash.equity.mean,x.total_cash.equity.p5,100*x.A.P_shortfall,100*x.B.P_shortfall]);
  table('compare',cols,rows.map(([name,d,e,p,a,b],i)=>['<button data-scenario="'+i+'">'+name+'</button>',fix(d,3),money(e),money(p),fix(a,1)+'%',fix(b,1)+'%']));
  $('compare').querySelectorAll('tbody tr')[active].className='active';
  put('comparison',rows.map(([name,,,v],i)=>bar(name,v,Math.max(...rows.map(r=>r[3])),i===active?'var(--b)':'var(--a)')).join(''));
  text('definition','Clustered defaults raises correlation to 60%. Larger Class A issues $70m of senior notes. Credit downturn combines 12% annual default probability, 85% loss given default and 60% correlation.');
  csv('stressCSV','credit-stress',[cols,...rows]);
}
function view(){
  if(!model)return;
  const ids=['pool','waterfall','stress','cases'];
  const page=ids.includes(location.hash.slice(1))?location.hash.slice(1):'pool';
  ids.forEach(id=>$(id).hidden=id!==page);
  document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+page?'page':'false'));
  if(page==='pool')poolView();
  if(page==='cases')records();
  if(page==='waterfall')waterfall();
  if(page==='stress')stressView().catch(()=>text('compare','Could not load comparison. Check the local server.'));
}
async function apply(i,custom){
  const token=++generation;
  const cfg={...base,...(custom||scenarios[i][1])};
  const msg=$('message');
  msg.className='';text('message','Calculating…');
  try{
    const response=await get(cfg);
    if(token!==generation)return;
    if(custom){scenarios[7]=['Custom',custom];options()}
    model=response;active=i;
    paths=model.cases.map((r,j)=>[j+1,...r]);
    $('preset').value=i;
    for(const [key,v] of Object.entries(cfg))$('inputs').elements[key].value=v;
    $('inputs').hidden=true;
    $('toggle').textContent='Edit assumptions';
    text('message','Annual default '+cfg.pd+'% · Loss given default '+cfg.lgd+'% · Correlation '+cfg.rho+'% · Coupon '+cfg.coupon+'% · A $'+cfg.a+'m · B $'+cfg.b+'m · '+(cfg.recovery==='bis'?'Reduced payments':'Par recovery')+' · '+(cfg.amort==='bullet'?'Bullet':'Level principal'));
    document.querySelector('main').hidden=false;
    view();
  }catch(e){
    if(token!==generation)return;
    $('preset').value=active;msg.className='error';msg.textContent=e.message+' Previous results remain unchanged.';
  }
}
$('inputs').onsubmit=e=>{
  e.preventDefault();
  const cfg=Object.fromEntries(new FormData(e.target));
  if(+cfg.a + +cfg.b>100){text('message','Combined Class A and B principal cannot exceed $100m. Previous results remain unchanged.');return}
  apply(7,cfg);
};
$('toggle').onclick=()=>{$('inputs').hidden=!$('inputs').hidden;text('toggle',$('inputs').hidden?'Edit assumptions':'Hide assumptions')};
$('help').onclick=()=>document.querySelector('dialog').showModal();
$('preset').onchange=()=>apply(+$('preset').value);
$('reset').onclick=()=>{index=120;$('q').value=20;$('defaults').value='';$('miss').checked=false;$('sort').selectedIndex=0;apply(0)};
$('case').onchange=()=>{if($('case').checkValidity()&&val('case')>=1)index=val('case')-1;waterfall()};
$('next').onclick=()=>{index=(index+1)%1000;waterfall()};
$('worst').onclick=()=>{index=paths.reduce((x,y)=>x[5]<=y[5]?x:y)[0]-1;waterfall()};
$('q').oninput=waterfall;
$('defaults').onchange=$('miss').onchange=$('sort').onchange=records;
document.addEventListener('click',e=>{
  const d=e.target.closest('button')?.dataset;
  if(!d)return;
  if(d.count!==undefined){$('defaults').value=d.count;$('miss').checked=false;location.hash='cases'}
  if(d.index!==undefined){index=+d.index;location.hash='waterfall'}
  if(d.quarter!==undefined){$('q').value=d.quarter;waterfall()}
  if(d.scenario!==undefined)apply(+d.scenario);
});
window.onhashchange=()=>{view();window.scrollTo(0,0)};
apply(0);
