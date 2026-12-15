import {zero,discount,forward,bond,metrics,risk,shock} from './model.mjs';
const $=id=>document.getElementById(id), val=id=>$(id).valueAsNumber;
const fix=(x,n=4)=>x.toFixed(n), pct=x=>fix(x*100,3)+'%';
const usd=x=>x.toLocaleString('en-US',{style:'currency',currency:'USD'});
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
let source,refit,p,bonds,page,selected,holdings;
const names=['curve','bonds','risk','fit'];
const link=b=>'<button data-id="'+b.id+'">'+b.date+' · '+b.coupon+'%</button>';
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const line=(fn,end=30)=>range(end*10+1,i=>[i/10,fn(i/10)]);
const seen=new Set();
function plot(id,series,end,unit,marker,points){
  const w=$(id).clientWidth,h=w<550?255:330,l=60,r=w-20,bot=h-33;
  const values=points?points.map(b=>b.error).concat(0):series.flat().map(z=>z[1]);
  const min=Math.min(...values),max=Math.max(...values),pad=(max-min)*.08||.1;
  const x=t=>l+t/end*(r-l),y=v=>bot-(bot-18)*(v-min+pad)/(max-min+2*pad);
  let svg='';
  for(let i=0;i<=4;i++){
    const v=min+i*(max-min)/4;
    svg+='<path stroke="#d6d5ce" stroke-dasharray="3 4" d="M'+l+' '+y(v)+'H'+r+'"/><text x="'+(l-9)+'" y="'+(y(v)+4)+'" text-anchor="end">'+fix(v,2)+unit+'</text>';
  }
  for(const t of (w<520?[0,10,20,end]:[0,5,10,15,20,25,end]))
    svg+='<text x="'+x(t)+'" y="'+(h-8)+'" text-anchor="middle">'+t+'y</text>';
  if(points){
    svg+='<path stroke="#444" d="M'+l+' '+y(0)+'H'+r+'"/>';
    for(const b of points)svg+='<circle data-id="'+b.id+'" cx="'+x(b.t)+'" cy="'+y(b.error)+'" r="4" fill="'+(b.inside?'#087566':'#235a7b')+'" opacity=".68"><title>'+b.date+' · '+b.coupon+'% · '+fix(b.error)+'</title></circle>';
  }
  series.forEach((s,i)=>{
    const path=s.map(([t,v])=>x(t)+','+y(v)).join(' ');
    svg+='<polyline points="'+path+'" class="'+(seen.has(id)?'':'draw')+'" stroke="'+(i?'#a44527':'#235a7b')+'" stroke-width="2.6" fill="none" pathLength="1"/>';
  });
  if(marker){
    const [t,v]=marker;
    svg+='<path stroke="#a44527" stroke-dasharray="4 3" d="M'+x(t)+' 12V'+bot+'"/><circle cx="'+x(t)+'" cy="'+y(v)+'" r="6" stroke="white" stroke-width="2" fill="#a44527"/>';
  }
  put(id,'<svg width="100%" height="'+h+'" fill="#565664" font-size="12">'+svg+'</svg>');
  seen.add(id);
}
function drawCurve(){
  const i=$('series').selectedIndex,end=i===2?29:30;
  const fn=[t=>100*zero(t,p),t=>discount(t,p),t=>100*forward(t,t+1,p)][i];
  $('t').max=end;
  const t=val('t');
  plot('plot',[line(fn,end)],end,i===1?'':'%',[t,fn(t)]);
  text('tenor',fix(t,1)+(t===1?' year':' years'));
  stats('readout',[['Zero rate',pct(zero(t,p))],['Discount factor',fix(discount(t,p),6)],['1y forward',t<=29?pct(forward(t,t+1,p)):'Beyond 30y']]);
  text('caption',['Continuously compounded annual rate','Value today of $1 at maturity','Annual rate for the year after the selected maturity'][i]);
  present();
}
function present(){
  put('pv',$('future').checkValidity()&&Number.isFinite(val('future'))?'<small>Present value</small>'+usd(val('future')*discount(val('t'),p)):'Check amount');
}
function curve(){
  drawCurve();
  const rows=[.25,.5,1,2,3,5,7,10,15,20,25,30];
  table('bench',['Tenor','Zero rate','Discount factor','1y forward','PV of $100'],rows.map(t=>[t+(t===1?' year':' years'),pct(zero(t,p)),fix(discount(t,p),6),t<=29?pct(forward(t,t+1,p)):'—',usd(100*discount(t,p))]));
  const row=t=>[t,zero(t,p),discount(t,p),t<=29?forward(t,t+1,p):''];
  const head=['Years','Zero decimal','Discount factor','1y forward decimal'];
  csv('curveCSV','curve',[head,...range(301,i=>row(i/10))]);
  const dates=new Map(bonds.flatMap(b=>b.flows.map(f=>[f.date,f.t])));
  csv('datesCSV','payment-dates',[['Date',...head],...[...dates].sort().map(([date,t])=>[date,...row(t)])]);
}
$('plot').onclick=e=>{
  const box=$('plot').getBoundingClientRect();
  $('t').value=(e.clientX-box.left-60)*Number($('t').max)/(box.width-80);drawCurve();
};
$('t').oninput=drawCurve;$('series').onchange=drawCurve;$('future').oninput=present;
const head=['Maturity','Coupon %','Bid','Ask','Observed dirty','Model dirty','Error','Inside spread'];
const record=b=>[b.date,b.coupon,b.bid,b.ask,b.dirty,b.price,b.error,b.inside?'Yes':'No'];
function grid(id,rows){
  table(id,['Maturity · coupon',...head.slice(2)],rows.map(b=>[link(b),...record(b).slice(2,-1).map(v=>fix(v)),b.inside?'Yes':'No']));
}
function list(){
  const q=$('search').value.trim().replace('%',''),mode=$('filter').selectedIndex;
  const results=bonds.filter(b=>(!mode||b.inside===(mode===1))&&(b.date.includes(q)||String(b.coupon).includes(q)));
  results.sort([(a,b)=>a.t-b.t,(a,b)=>Math.abs(b.error)-Math.abs(a.error),(a,b)=>b.coupon-a.coupon][$('order').selectedIndex]);
  text('count',results.length+' of '+bonds.length+' securities');
  grid('list',results);csv('bondCSV','bonds',[head,...results.map(record)]);
}
function detail(){
  const b=bonds[selected];
  $('asset').value=selected;
  stats('detail',[['Clean midpoint',fix(b.clean)],['Accrued interest',fix(b.accrued)],['Dirty midpoint',fix(b.dirty)],['Model dirty',fix(b.price)],['Pricing error',fix(b.error)],['Asked yield',b.yieldPct+'%']]);
  const columns=['Payment date','Years','Cash flow','Discount factor','Present value'];
  const rows=b.flows.map(f=>[f.date,f.t,f.amount,f.df,f.pv]);
  table('payments',columns,rows.map(([d,t,a,f,v])=>[d,fix(t),fix(a),fix(f,7),fix(v,6)]));
  csv('cashCSV','cash-flows',[columns,...rows]);
}
$('asset').onchange=()=>{selected=+$('asset').value;detail()};
$('filter').onchange=$('order').onchange=$('search').oninput=list;
$('add').onclick=()=>{holdings.set(selected,(holdings.get(selected)||0)+10000);location.hash='risk'};
document.addEventListener('click',e=>{
  const id=e.target.getAttribute('data-id');
  if(id===null)return;
  selected=+id;
  if(page==='bonds'){detail();window.scrollTo(0,0)}else location.hash='bonds';
});
function diagnostics(){
  const m=metrics(bonds);
  stats('stats',[['Price RMSE',fix(m.rmse,6)],['Mean absolute error',fix(m.mae,6)],['Largest absolute error',fix(m.max,6)],['Inside bid–ask',bonds.filter(b=>b.inside).length+' / 353']]);
  plot('scatter',[],30,'',null,bonds);
  const sorted=[...bonds].sort((a,b)=>Math.abs(b.error)-Math.abs(a.error));
  grid('outliers',sorted.slice(0,6));
  csv('resCSV','residuals',[head,...sorted.map(record)]);
  table('coeff',['Parameter','Workbook','Independent fit'],['β₀','β₁','β₂','β₃','τ₁ (years)','τ₂ (years)'].map((name,i)=>[name,fix(source.params[i],8),fix(refit.params[i],8)]));
}
const nearest=t=>bonds.reduce((a,b)=>Math.abs(a.t-t)<Math.abs(b.t-t)?a:b).id;
function sample(){
  holdings=new Map([2,10,30].map(t=>[nearest(t),10000]));
  $('short').value=$('long').value=100;
}
function stress(){
  const s=val('short'),l=val('long');
  text('sLabel',s+' bp');text('lLabel',l+' bp');
  plot('stress',[line(t=>100*zero(t,p)),line(t=>100*zero(t,p)+shock(t,s,l)/100)],30,'%');
  const book=[...holdings].map(([id,face])=>({asset:bonds[id],face}));
  const r=risk(book,s,l);
  const rows=book.map(pos=>{
    const a=risk([pos],s,l);
    return [pos.asset.date,pos.asset.coupon,pos.face,a.base,a.shocked,a.pnl,a.dv01,a.duration,a.convexity];
  });
  const invalid=book.some(({face})=>!(face>=1&&face<=1e9));
  $('bookCSV').disabled=invalid||!book.length;
  for(const [i,row] of rows.entries()){
    const tr=$('holdings').querySelectorAll('tbody tr')[i];
    row.slice(3).forEach((v,k)=>tr.cells[k+2].textContent=invalid?'—':k<4?usd(v):fix(v,2));
  }
  if(!$('bookCSV').disabled){
    stats('impact',[['Base value',usd(r.base)],['Shocked value',usd(r.shocked)],['P&L',usd(r.pnl)],['DV01',usd(r.dv01)],['Duration',fix(r.duration,2)+' y'],['Convexity',fix(r.convexity,2)+' y²']]);
    text('summary','Second-order P&L estimate '+usd(r.estimate)+' · Full repricing less estimate '+usd(r.pnl-r.estimate)+'.');
    csv('bookCSV','portfolio',[['Maturity','Coupon %','Face','Base','Shocked','PnL','DV01','Duration','Convexity','Short bp','Long bp'],...rows.map(row=>[...row,s,l])]);
  }else{
    text('impact',invalid?'Enter face values from $1 to $1 billion.':'Add a bond to get started.');text('summary','');
  }
}
function positions(){
  table('holdings',['Maturity · coupon','Face ($)','Base','Shocked','P&L','DV01','Duration','Convexity',''],[...holdings].map(([id,face])=>[
    link(bonds[id]),'<input type="number" min="1" max="1000000000" step="any" aria-label="Face for row '+(id+2)+'" data-face="'+id+'" value="'+(face||'')+'">',
    '','','','','','','<button data-remove="'+id+'">Remove</button>']));
  stress();
}
$('holdings').oninput=e=>{holdings.set(+e.target.dataset.face,e.target.valueAsNumber);stress()};
$('holdings').onclick=e=>{if(e.target.dataset.remove!==undefined){holdings.delete(+e.target.dataset.remove);positions()}};
$('short').oninput=$('long').oninput=stress;
$('reset').onclick=()=>{sample();positions()};
const cases=[['Rates +100 bp',100,100],['Rates −100 bp',-100,-100],['Steepener',-50,75],['Flattener',75,-50],['No change',0,0]];
put('presets',cases.map(([name],i)=>'<button data-case="'+i+'">'+name+'</button>').join(''));
$('presets').onclick=e=>{
  const c=cases[e.target.dataset.case];if(!c)return;
  $('short').value=c[1];$('long').value=c[2];stress();
};
function navigate(){
  page=names.includes(location.hash.slice(1))?location.hash.slice(1):'curve';
  names.forEach(id=>$(id).hidden=page!==id);
  document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+page?'page':'false'));
  if(page==='curve')curve();
  if(page==='bonds'){detail();list()}
  if(page==='risk')positions();
  if(page==='fit')diagnostics();
  window.scrollTo(0,0);
}
function refresh(){
  p=$('params').selectedIndex?refit.params:source.params;
  bonds=source.quotes.map((r,i)=>bond(r,source.settlement,p,i,!!$('timing').selectedIndex));
  if(!holdings){
    sample();selected=nearest(10);
    put('asset',bonds.map(b=>'<option value="'+b.id+'">'+b.date+' · '+b.coupon+'% · row '+(b.id+2)+'</option>').join(''));
  }
  navigate();
}
$('help').onclick=()=>document.querySelector('dialog').showModal();
try{
  [source,refit]=await Promise.all([data('quotes.json'),data('refit.json')]);
  document.querySelector('main').hidden=false;
  refresh();
  $('status').hidden=true;
  $('params').onchange=$('timing').onchange=refresh;
  window.onhashchange=navigate;
  window.onresize=()=>{if(page==='curve')drawCurve();if(page==='risk')stress();if(page==='fit')diagnostics()};
}catch(e){text('status','Cannot load the curve. Serve the project folder locally and reload.');console.error(e)}
