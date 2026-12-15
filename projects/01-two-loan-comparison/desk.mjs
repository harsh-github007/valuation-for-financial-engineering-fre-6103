import {loan,pool,feeLimit,accelerate,refinance,defaultLimit} from './model.mjs?v=2';
const $=id=>document.getElementById(id);
const money=x=>x.toLocaleString('en-US',{style:'currency',currency:'USD'});
const fmt=x=>Math.abs(x)<.005?'$0.00':money(x);
const val=id=>$(id).valueAsNumber;
const input=(id,title,v,max=100,min=0,step='any')=>
  `<input required type="number" id="${id}" aria-label="${title}" min="${min}" max="${max}" step="${step}" value="${v}">`;
const field=(id,title,...args)=>`<label>${title}${input(id,title,...args)}</label>`;
$('terms').innerHTML=field('cash','Cash received ($)',5000,1e8,1)+field('term','Term (months)',24,480,1,1);
$('rates').innerHTML=[['rate','Rate / year (%)',10,7],['fee','Fee (%)',0,2]].map(([id,title,a,b])=>
  `<div><span>${title}</span>${input(id+'A','Chase '+title,a)}${input(id+'B','Wells Fargo '+title,b)}</div>`).join('');
$('discount').innerHTML=field('disc','Annual discount rate (%)',10);
$('pool').innerHTML=field('count','Loans',1000,1e6,1,1)+field('fund','Annual funding (%)',2)+field('def','Monthly defaults (%)',.5)+field('pre','Monthly prepayments (%)',1);
const cols=['Interest','Principal','Balance','Cost'];
const tr=(cells,tag='td')=>cells.map(x=>`<${tag}>${x}</${tag}>`).join('');
$('columns').innerHTML=tr([...cols,...cols],'th');
let A,B,n,cross,first=true;
const names=['Chase','Wells Fargo'];
const side=x=>Math.abs(x)<.005?0:Math.sign(x);
function chart(m){
  const w=$('chart').clientWidth,h=Math.min(325,Math.max(250,w*.45));
  const left=54,right=w-16,bottom=h-30;
  const high=Math.max(1,A.rows[n].cost,B.rows[n].cost);
  const x=i=>left+i*(right-left)/n,y=v=>bottom-v/high*(bottom-24);
  const axis=v=>v>=1e6?'$'+ +(v/1e6).toPrecision(3)+'M':v>=1000?'$'+ +(v/1000).toPrecision(3)+'k':v?money(v):'$0';
  let svg='';
  for(let i=0;i<=4;i++){
    const v=high*i/4;
    svg+=`<path d="M${left} ${y(v)}H${right}" stroke="#dad6d1" stroke-dasharray="3 3"/><text x="${left-7}" y="${y(v)+4}" text-anchor="end">${axis(v)}</text>`;
  }
  const ticks=Math.min(n,w<480?4:6);
  for(let i=0;i<=ticks;i++){
    const k=Math.round(n*i/ticks);
    svg+=`<text x="${x(k)}" y="${h-8}" text-anchor="middle">${k}</text>`;
  }
  if(cross){
    const cx=x(cross);
    svg+=`<path d="M${cx} 21V${bottom}" stroke="#787369" stroke-dasharray="4 4"/><text x="${Math.max(65,Math.min(cx,w-70))}" y="14" text-anchor="middle">Switch · mo. ${cross}</text>`;
  }
  svg+=`<path d="M${x(m)} 24V${bottom}" stroke="#202130"/>`;
  for(const [i,L] of [A,B].entries()){
    const color=i?'var(--b)':'var(--a)';
    const points=L.rows.map(r=>x(r.month)+','+y(r.cost)).join(' ');
    svg+=`<polyline class="${first?'draw':''}" points="${points}" fill="none" stroke="${color}" stroke-width="2.6" pathLength="1"/><circle cx="${x(m)}" cy="${y(L.rows[m].cost)}" r="5" stroke="white" stroke-width="1.5" fill="${color}"/>`;
  }
  $('chart').innerHTML=`<svg height="${h}" role="img" aria-label="Cumulative financing costs by payoff month. Full figures in the schedule." fill="#565664" font-size="12">${svg}</svg>`;
  first=false;
}
function select(){
  const m=val('month'),a=A.rows[m],b=B.rows[m],gap=a.cost-b.cost;
  const win=gap>0?1:0;
  const title=side(gap)?`<span class="${win?'b':'a'}">${names[win]}</span> saves ${money(Math.abs(gap))}`:'Both offers cost the same';
  const note=cross?'Lower cost switches in month '+cross+'.':'No reversal in cost over this term.';
  $('answer').innerHTML=`${title} in month ${m}<small><b class="a">Chase ${money(a.cost)}</b> &nbsp; / &nbsp; <b class="b">Wells Fargo ${money(b.cost)}</b> &nbsp; · &nbsp; ${note}</small>`;
  $('when').value=m+' of '+n;
  if(!$('compare').hidden) chart(m);
  const cap=feeLimit(A,B,m);
  $('ceiling').textContent=cap<-.005?'Even with no fee, Wells Fargo costs more at this payoff date.':
    'At month '+m+', Wells Fargo matches Chase with a financed fee of '+fmt(cap)+' ('+(100*cap/B.cash).toFixed(3)+'%). Its current fee is '+money(B.fee)+'.';
  const explain=(r,i)=>{
    const d=r.pv-r.balance;
    return names[i]+(side(d)?(d>0?' costs less to settle now by ':' costs less to continue by ')+money(Math.abs(d)):' has equal payoff and continuation values')+'.';
  };
  $('payoff').textContent=m===n?'Both balances reach zero after the final payment. Select an earlier month to compare settlement with continuing.':
    'After payment '+m+', at a '+val('disc')+'% annual discount rate, '+explain(a,0)+' '+explain(b,1);
  document.querySelector('#schedule tr.active')?.classList.remove('active');
  $('row'+m).classList.add('active');
}
const row=r=>[r.interest,r.principal,r.balance,r.cost];
function render(){
  $('pre').setCustomValidity(val('pre')+val('def')>100?'Combined monthly rates cannot exceed 100%.':'');
  const valid=validIn('aside input,#discount input');
  $('warning').hidden=valid;
  for(const page of ['strategy','lender','cases']) $(page).hidden=!valid||page!==current;
  $('ceiling').hidden=!valid;
  $('csv').disabled=!valid;
  for(const id of ['summary','chart','value','stress','answer','month','when']) $(id).hidden=!valid;
  if(!valid){$('payoff').textContent='Check the highlighted inputs to update results.';document.querySelector('tbody').innerHTML='';return}
  const atEnd=val('month')===Number($('month').max);
  n=val('term');$('month').max=n;
  if(atEnd) $('month').value=n;
  [A,B]=['A','B'].map(k=>loan(val('cash'),n,val('rate'+k),val('fee'+k),val('disc')));
  cross=null;
  let last=0;
  for(let i=1;i<=n;i++){
    const s=side(A.rows[i].cost-B.rows[i].cost);
    if(s && last && s!==last){cross=i;break}
    if(s) last=s;
  }
  $('summary').innerHTML=[['Financed','financed'],['Monthly','payment'],['Fee','fee'],['APR¹','apr']].map(([t,k])=>
    `<div><span>${t}</span>${[A,B].map(L=>'<b>'+(k==='apr'?L.apr.toFixed(2)+'%':money(L[k]))+'</b>').join('')}</div>`).join('')+'<p class="note">¹ Monthly cash-flow yield × 12, including the fee.</p>';
  document.querySelector('tbody').innerHTML=A.rows.slice(1).map((a,i)=>
    `<tr id="row${i+1}">${tr([i+1,...[...row(a),...row(B.rows[i+1])].map(fmt)])}</tr>`).join('');
  select();
  for(const id of ['at','after']){
    $(id).max=n;
    if(val(id)>n) $(id).value=n;
  }
  if(current==='strategy') planner();
  if(current==='cases') library();
  if(current!=='lender') return;
  $('contract').textContent=money(B.financed)+' financed · '+n+' months · '+money(B.payment)+' per month';
  $('analysis').hidden=!validIn('#pool input');
  if([...$('pool').querySelectorAll('input')].some(el=>!el.validity.valid)){
    $('value').textContent=$('pre').validationMessage || 'Check the highlighted portfolio inputs.';
    $('stress').hidden=true;
    return;
  }
  const stress=d=>price(d);
  lender();
  const {advance,value,npv}=stress(val('def'));
  $('value').innerHTML=[['Cash advanced',advance],['Present value',value],['Net present value',npv]].map(([t,v])=>`<div>${t}<b>${fmt(v)}</b></div>`).join('');
  const levels=[...new Set([0,val('def'),.5,1,2,5])].filter(d=>d+val('pre')<=100).sort((a,b)=>a-b);
  $('stress').innerHTML='<thead><tr>'+tr(['Monthly defaults','Present value','NPV','NPV / advance'],'th')+'</tr></thead><tbody>'+levels.map(d=>{
    const s=stress(d);
    return `<tr class="${d===val('def')?'active':''}">${tr([d+'%',fmt(s.value),fmt(s.npv),(100*s.npv/advance).toFixed(2)+'%'])}</tr>`;
  }).join('')+'</tbody>';
}
$('form').oninput=e=>{
  if(e.target.id==='probe') return probe();
  if(e.target.id==='caseName') return;
  if(e.target.id==='month') return select();
  render();
};
$('form').onsubmit=e=>e.preventDefault();
$('form').onreset=()=>setTimeout(()=>{$('month').value=24;render()});
$('help').onclick=()=>document.querySelector('dialog').showModal();
$('chart').onclick=e=>{
  const r=$('chart').getBoundingClientRect();
  $('month').value=Math.round(n*(e.clientX-r.left-54)/(r.width-70));
  select();
};
$('csv').onclick=()=>{
  const header=['Month',...names.flatMap(name=>[...cols,'PV remaining'].map(c=>name+' '+c))];
  const data=A.rows.slice(1).map((a,i)=>[i+1,...[a,B.rows[i+1]].flatMap(r=>[...row(r),r.pv].map(v=>v.toFixed(2)))]);
  download(header,data,"loan-comparison.csv");
};
function download(header,data,name){
  const url=URL.createObjectURL(new Blob([[header,...data].map(r=>r.join(',')).join('\r\n')],{type:'text/csv'}));
  const link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};

const validIn=selector=>[...document.querySelectorAll(selector)].every(el=>el.validity.valid);
const table=(labels,rows)=>'<table><thead><tr>'+tr(labels,'th')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+tr(row)+'</tr>').join('')+'</tbody></table>';
const brand=i=>'<b class="'+(i?'b':'a')+'">'+names[i]+'</b>';
$('budgetInput').innerHTML=field('budget','Monthly budget ($)',250,1e8);
$('extras').innerHTML=field('extra','Extra each month ($)',50,1e8)+field('lump','One-time payment ($)',200,1e8)+field('at','One-time payment month',6,480,1,1);
$('refi').innerHTML=field('after','After payment',6,480,1,1)+field('newRate','New annual rate (%)',5)+field('newFee','New fee (%)',1);
$('pool').insertAdjacentHTML('beforeend',field('recovery','Principal recovered (%)',0)+field('lag','Recovery delay (months)',0,120,0,1));
$('form').insertAdjacentHTML('afterbegin','<p id="warning" role="alert" hidden>Check the inputs in <a href="#compare">Compare</a> and <a href="#schedule">Schedule</a> to resume calculations.</p>');

// Shared plot with a zero baseline and an optional vertical test point.
function plot(id,series,maxX,label,marker){
  const w=$(id).clientWidth,h=245,l=63,r=w-24;
  const values=series.flatMap(s=>s.data);
  const min=Math.min(...values,0),max=Math.max(...values,0.001);
  const X=t=>l+(r-l)*t/maxX,Y=v=>18+190*(max-v)/(max-min);
  const compact=new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1});
  let html='';
  for(let i=0;i<=4;i++){
    const v=min+(max-min)*i/4,t=maxX*i/4;
    html+='<path stroke="#dad6d1" d="M'+l+' '+Y(v)+'H'+r+'"/><text x="'+(l-5)+'" y="'+(Y(v)+4)+'" text-anchor="end">'+compact.format(v)+'</text><text x="'+X(t)+'" y="232" text-anchor="middle">'+(id==='curve'?+t.toFixed(3)+'%':+t.toFixed(1))+'</text>';
  }
  html+='<path stroke="#777" d="M'+l+' '+Y(0)+'H'+r+'"/>';
  for(const {data,color,dash} of series){
    const points=data.map((v,i)=>X(i*maxX/(data.length-1))+','+Y(v)).join(' ');
    html+='<polyline fill="none" stroke="'+color+'" stroke-width="2.3" '+(dash?'stroke-dasharray="5 5"':'')+' points="'+points+'"/>';
  }
  if(marker) html+='<path stroke="#222" stroke-dasharray="3 3" d="M'+X(marker.x)+' 18V208"/><circle cx="'+X(marker.x)+'" cy="'+Y(marker.y)+'" r="5" fill="#a44527"/>';
  $(id).innerHTML='<svg height="'+h+'" fill="#565664" font-size="11" role="img" aria-label="'+label+'">'+html+'</svg><div class="small">'+label+'</div>';
}

function planner(){
  const ok=validIn('#strategy input');
  $('extraCSV').disabled=!ok;
  for(const id of ['afford','early','balances','replacement']) $(id).hidden=!ok;
  if(!ok) return;
  const offers=[A,B];
  $('afford').innerHTML=table(['Offer','Monthly payment','Budget left','Maximum cash at budget'],offers.map((o,i)=>
    [brand(i),money(o.payment),fmt(val('budget')-o.payment),money(o.cash*val('budget')/o.payment)]));
  const plans=offers.map(o=>accelerate(o,val('extra'),val('lump'),val('at')));
  $('early').innerHTML=table(['Offer','Payoff month','Months saved','Interest saved','Final payment'],plans.map((p,i)=>{
    const end=p.rows.at(-1);
    return [brand(i),p.rows.length,n-p.rows.length,fmt(p.saved),fmt(end[1]+end[2])];
  }));
  const colors=['var(--a)','var(--b)'];
  plot('balances',offers.flatMap((o,i)=>[
    {color:colors[i],data:o.rows.map(r=>r.balance),dash:true},
    {color:colors[i],data:o.rows.map((r,t)=>t?plans[i].rows[t-1]?.[4]??0:o.financed)}
  ]),n,'Balance ($) by month · Chase in blue, Wells Fargo in rust');
  $('extraCSV').onclick=()=>download(['Offer','Month','Scheduled','Extra','Interest','Ending balance'],plans.flatMap((p,i)=>p.rows.map(([m,...rest])=>[names[i],m,...rest.map(v=>v.toFixed(2))])),'repayment.csv');
  $('replacement').innerHTML=val('after')>=n?'No payments remain at maturity.':table(['Offer','Balance replaced','New fee','New payment','Net savings'],offers.map((o,i)=>{
    const ref=refinance(o,val('after'),val('newRate'),val('newFee'));
    return [brand(i),money(o.rows[val('after')].balance),money(ref.fee),money(ref.payment),fmt(ref.saving)];
  }));
}

const price=(d,f=val('fund'),details=false)=>pool(B,val('count'),f,d,val('pre'),val('recovery'),val('lag'),details);
const percent=x=>+x.toFixed(4)+'%';
let domain,curve;
function probe(){
  const x=val('probe'), y=price(x).npv;
  $('trial').textContent=percent(x)+' monthly · '+fmt(y)+' NPV';
  plot('curve',[{data:curve,color:'var(--a)'}],domain,'NPV ($) by monthly default rate',{x,y});
}
$('apply').onclick=()=>{$('def').value=val('probe');render()};
$('curve').onclick=e=>{
  const rect=$('curve').getBoundingClientRect();
  $('probe').value=(e.clientX-rect.left-63)/(rect.width-87)*domain;
  probe();
};
function lender(){
  const d=val('def'), f=val('fund'), max=100-val('pre');
  const limit=defaultLimit(x=>price(x).npv,max);
  $('threshold').textContent=limit===null?'Below cost':limit===max?'No loss':percent(limit);
  $('margin').textContent=limit===null?'The portfolio loses money even without defaults.':
    limit===max?'NPV stays nonnegative for all feasible default rates.':
    'Current defaults are '+(Math.abs(d-limit)*100).toFixed(2)+' basis points '+(d<=limit?'below':'above')+' break-even.';
  const onlyZero=max===0;
  for(const id of ['probe','apply','curve','trial']) $(id).hidden=onlyZero;
  document.querySelector('[for=probe]').hidden=onlyZero;
  if(!onlyZero){
    domain=Math.min(max,Math.max(2,d*1.5,(limit===max?0:limit)*1.6));
    $('probe').max=domain;
    $('probe').value=d;
    curve=Array.from({length:101},(_,i)=>price(i*domain/100).npv);
    probe();
  }
  const range=(center,steps,upper)=>[...new Set(steps.map(s=>Math.min(upper,Math.max(0,+(center+s).toFixed(8)))))];
  const funds=range(f,[-2,-1,0,1,2,3],100);
  const defaults=range(d,[-.5,-.25,0,.25,.5,1],max);
  $('matrix').innerHTML=table(['Default ↓ / Funding →',...funds.map(percent)],defaults.map(x=>[percent(x),...funds.map(y=>{
    const s=price(x,y),pct=100*s.npv/s.advance;
    const bg=(pct>=0?'35,111,102':'174,72,36')+','+Math.min(.3,.04+Math.abs(pct)*.025);
    const active=Math.abs(x-d)<1e-8 && Math.abs(y-f)<1e-8;
    return '<button type="button" data-d="'+x+'" data-f="'+y+'" aria-label="Defaults '+percent(x)+', funding '+percent(y)+', NPV '+fmt(s.npv)+'" aria-pressed="'+active+'" style="background:rgba('+bg+')" title="'+fmt(s.npv)+'">'+pct.toFixed(2)+'%</button>';
  })]));
  const cols=['Month','Opening loans','Defaults','Prepayments','Payments','Payoffs','Recovered','PV receipts','Closing loans'];
  const rows=price(d,f,true).rows;
  $('flows').innerHTML=table(cols,rows.map(row=>row.map((v,i)=>i===0?v:i>=4&&i<=7?fmt(v):v.toFixed(2))));
  $('flowCSV').onclick=()=>download(cols,rows.map(([t,...rest])=>[t,...rest.map(v=>v.toFixed(6))]),'portfolio.csv');
}
$('matrix').onclick=e=>{
  if(!e.target.matches('button'))return;
  $('def').value=e.target.dataset.d;
  $('fund').value=e.target.dataset.f;
  render();
};

const controls=[...document.querySelectorAll('#form input[type=number],#month')];
const storageKey='credit-desk-v1';
let saved=[];
try{saved=JSON.parse(localStorage.getItem(storageKey)||'[]')}catch{}
const titles=['Case','Cash','Term','Payoff month','Lower cost','Savings','Portfolio NPV'];
const baseline=Object.fromEntries(controls.map(el=>[el.id,Number(el.defaultValue)]));
const examples=[
  ['Workbook baseline','Borrow $5,000 for 24 months and pay on schedule.',{}],
  ['Early settlement','Settle after six payments, before the lower rate earns back the fee.',{month:6}],
  ['Higher origination fee','Raise the Wells Fargo fee from 2% to 4%.',{feeB:4}],
  ['Longer term','Spread the same $5,000 over 48 months.',{term:48,month:48}],
  ['Larger loan','Borrow $20,000 for 60 months and settle in month 36.',{cash:20000,term:60,month:36}],
  ['Funding squeeze','Raise annual funding costs from 2% to 5%.',{fund:5},'lender'],
  ['Default shock','Double monthly defaults from 0.5% to 1%.',{def:1},'lender'],
  ['Delayed recoveries','At 1% monthly defaults, recover 40% of principal six months later.',{def:1,recovery:40,lag:6},'lender'],
  ['Fast prepayments','Increase monthly prepayments from 1% to 5%.',{pre:5},'lender']
].map(([name,note,changes,page='compare'])=>{
  const inputs={...baseline,...changes};
  const {cash,term,month,rateA,rateB,feeA,feeB,disc,count,fund,def,pre,recovery,lag}=inputs;
  const a=loan(cash,term,rateA,feeA,disc), b=loan(cash,term,rateB,feeB,disc);
  const gap=a.rows[month].cost-b.rows[month].cost;
  const {npv}=pool(b,count,fund,def,pre,recovery,lag);
  return {name,note,page,inputs,gap:Math.abs(gap),winner:side(gap)?Number(gap>0):-1,npv};
});
function restoreCase({inputs,page='compare'}){
  $('month').max=inputs.term;
  controls.forEach(el=>el.value=inputs[el.id]);
  location.hash=page;
}
$('examples').innerHTML=examples.map((s,i)=>`
  <div class="example">
    <div><b>${s.name}</b><div class="small">${s.note}</div></div>
    <div><span>Month ${s.inputs.month} savings</span>${s.winner<0?'Tie':brand(s.winner)+' '+fmt(s.gap)}</div>
    <div><span>Portfolio NPV</span>${fmt(s.npv)}</div>
    <button type="button" data-example="${i}" aria-label="Load ${s.name}">Load ↗</button>
  </div>`).join('');
$('examples').onclick=e=>{
  const i=e.target.dataset.example;
  if(i!==undefined) restoreCase(examples[i]);
};
function library(){
  $('caseCSV').disabled=!saved.length;
  $('library').innerHTML=saved.length?table([...titles,''],saved.map((s,i)=>['',money(s.inputs.cash),s.inputs.term,s.inputs.month,s.winner===-1?'Tie':brand(s.winner),fmt(s.gap),fmt(s.npv),
    '<button type="button" data-load="'+i+'">Restore</button><button type="button" data-remove="'+i+'">Remove</button>'])):'No cases saved yet.';
  $('library').querySelectorAll('tbody tr').forEach((r,i)=>r.cells[0].textContent=saved[i].name);
}
function persist(message){
  try{localStorage.setItem(storageKey,JSON.stringify(saved));$('feedback').textContent=message}
  catch{$('feedback').textContent='Browser storage unavailable. Changes apply to this tab only.'}
  library();
}
$('save').onclick=()=>{
  const invalid=controls.find(el=>!el.validity.valid);
  if(invalid){$('feedback').textContent='Check '+invalid.getAttribute('aria-label')+' before saving.';return}
  const inputs=Object.fromEntries(controls.map(el=>[el.id,val(el.id)]));
  const gap=A.rows[inputs.month].cost-B.rows[inputs.month].cost;
  const name=$('caseName').value.trim()||'Scenario '+(saved.length+1);
  saved.push({name,inputs,gap:Math.abs(gap),winner:side(gap)?Number(gap>0):-1,npv:price(inputs.def).npv});
  $('caseName').value='';
  persist('Saved '+name+'.');
};
$('library').onclick=e=>{
  const {load,remove}=e.target.dataset;
  if(load!==undefined){
    restoreCase(saved[load]);
  }else if(remove!==undefined){
    saved.splice(Number(remove),1);
    persist('Case removed.');
  }
};
$('caseCSV').onclick=()=>exportCases(saved,'scenarios.csv');
$('exampleCSV').onclick=()=>exportCases(examples,'example-scenarios.csv');
const exportCases=(cases,filename)=>download([...titles,...controls.map(el=>el.id)],cases.map(s=>[
  '"'+(/^[=+@-]/.test(s.name)?"'":"")+s.name.replaceAll('"','""')+'"',s.inputs.cash,s.inputs.term,s.inputs.month,names[s.winner]||'Tie',s.gap.toFixed(2),s.npv.toFixed(2),...controls.map(el=>s.inputs[el.id])
]),filename);

let current;
function navigate(){
  const pages=['compare','strategy','schedule','lender','cases','cibil'];
  current=pages.includes(location.hash.slice(1))?location.hash.slice(1):'compare';
  for(const id of pages) $(id).hidden=id!==current;
  document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+current?'page':'false'));
  $('feedback').textContent='';
  $('form').hidden=current==='cibil';
  if(current!=='cibil')render();
  window.scrollTo(0,0);
}
document.querySelectorAll('nav a').forEach(a=>a.onclick=e=>{
  if(a.hash==='#'+current){e.preventDefault();window.scrollTo(0,0)}
});
window.onhashchange=navigate;
window.onresize=()=>{if(current==='cibil')return;if(current==='compare'&&!$('chart').hidden)chart(val('month'));else if(current==='strategy')planner();else if(current==='lender'&&!$('analysis').hidden&&!$('probe').hidden)probe()};
navigate();

const creditCases=[
  ['On-time payments',20000,0,0,[]],
  ['Late EMI',20000,0,0,[0,1,0]],
  ['Missed EMIs',20000,0,0,[2,2]],
  ['Card paydown',90000,60000,0,[]],
  ['Multiple applications',20000,0,4,[]]
];
const states=['On time','Late','Missed'];
const rupees=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0});
const history12=Array(12).fill(0);
$('creditFields').innerHTML=field('limitIN','Total card limits (₹)',100000,1e9,1,1)+field('usedIN','Card balances (₹)',20000,1e9,0,1)+field('paidIN','Planned paydown (₹)',0,1e9,0,1)+field('checksIN','Recent lender enquiries',0,999,0,1);
$('creditPresets').innerHTML=creditCases.map(([title],i)=>'<button type="button" data-credit="'+i+'">'+title+'</button>').join('');
function applyCredit(i){
  const [,used,paid,checks,events]=creditCases[i];
  $('limitIN').value=100000;
  $('usedIN').value=used;
  $('paidIN').value=paid;
  $('checksIN').value=checks;
  history12.fill(0);
  history12.splice(12-events.length,events.length,...events);
  showCredit();
}
function showCredit(){
  const late=history12.filter(v=>v===1).length,missed=history12.filter(v=>v===2).length;
  $('calendar').innerHTML=history12.map((v,i)=>`<button type="button" data-state="${v}" data-month="${i}">Month ${i+1}<b>${states[v]}</b></button>`).join('');
  $('record').textContent=(12-late-missed)+' on time · '+late+' late · '+missed+' missed';
  const limit=val('limitIN'), used=val('usedIN'),paid=val('paidIN'),checks=val('checksIN');
  $('paidIN').max=Number.isFinite(used)?used:1e9;
  const section=(heading,body)=>'<section><b>'+heading+'</b><p>'+body+'</p></section>';
  let html=section('EMI history',late+missed?'Late or missed payments can hurt your CIBIL Score. This example includes '+late+' late and '+missed+' missed payments.':'All 12 payments were on time, which supports a positive repayment history.');
  if(validIn('#creditFields input')){
    const before=100*used/limit,after=100*(used-paid)/limit;
    html+=section('Credit utilisation',`<span class="util">${before.toFixed(1)}% → ${after.toFixed(1)}%</span><span class="meter"><i style="width:${Math.min(100,before)}%"></i><i style="width:${Math.min(100,after)}%"></i></span>${rupees.format(used-paid)} left on ${rupees.format(limit)} of limits. High utilisation can weigh on your score. A payment changes reported utilisation once the lender reports the new balance.`);
    html+=section('Lender enquiries · '+checks,checks>1?'Repeated lender enquiries in a short period can affect your score. An enquiry does not mean a loan was granted.':checks===1?'One lender check may have a small effect. Your own score checks are separate.':'No recent lender checks in this example. Checking your own report does not lower your score.');
  }else html+=section('Check inputs',paid>used?'Paydown cannot exceed the card balance.':'Use whole numbers and a positive card limit.');
  $('effects').innerHTML=html;
}
$('calendar').onclick=e=>{
  const button=e.target.closest('button');
  if(!button)return;
  const m=Number(button.dataset.month);
  history12[m]=(history12[m]+1)%3;
  showCredit();
  $('calendar').children[m].focus({preventScroll:true});
};
$('creditFields').oninput=showCredit;
$('creditPresets').onclick=e=>{if(e.target.dataset.credit!==undefined)applyCredit(+e.target.dataset.credit)};
$('clearCredit').onclick=()=>applyCredit(0);
applyCredit(0);
