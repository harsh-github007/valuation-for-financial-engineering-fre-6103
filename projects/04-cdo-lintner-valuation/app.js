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
const money=v=>(v<-.00001?'−':'')+'$'+Math.abs(v).toFixed(2)+'m';
const pc=v=>(v*100).toFixed(1)+'%';
const fields=[['size','Class B face ($m)',30,0,85],['coupon','Class B coupon (%)',5.5,0,15],['rf','Risk-free rate (%)',4,0,15],['yield','Pool yield (%)',9,0,20],['pd','Annual default (%)',4,1,30],['lgd','Loss given default (%)',60,10,100],['rho','Gaussian correlation (%)',20,0,95]];
const base=Object.fromEntries(fields.map(([k,,v])=>[k,v]));
const presets=[{},{size:67},{size:67.25},{rho:60},{pd:10,lgd:85},{rf:6}];
$('inputs').insertAdjacentHTML('afterbegin',fields.map(([k,label,v,min,max])=>'<label>'+label+'<input type="number" name="'+k+'" value="'+v+'" required min="'+min+'" max="'+max+'" step="any"></label>').join(''));
let r,c,page,version=0;
const names=['Class A','Class B','Residual'];
function valuation(){
  const cost=r.P_M-15-c.size;
  text('story','The bank retains '+money(r.V[2])+' of model value. Selling both notes at par leaves '+money(cost)+' of net investment, a '+(r.gain<0?'loss':'gain')+' of '+money(Math.abs(r.gain))+'.'+(cost<0?' This structure exceeds the sizing budget.':''));
  const high=Math.max(...r.EV,...r.V);
  put('bars',names.map((name,i)=>'<section>'+name+[r.EV[i],r.V[i]].map(v=>'<div class="strip"><div><i style="width:'+Math.max(0,v/high*100)+'%"></i></div>'+money(v)+'</div>').join('')+'</section>').join(''));
  stats('stats',[['Expected PV',money(r.EM)],['Risk charge',money(r.cost)],['Pool price',money(r.P_M)],['PV variance',fix(r.varM,3)],['Price of risk λ',fix(r.lam,5)]]);
  const head=['Claim','Expected PV','Cov. with pool','Risk charge','Value','Shortfall %'];
  const rows=names.map((n,i)=>[n,r.EV[i],r.cov_M[i],r.risk_charge[i],r.V[i],i===2||i===1&&!c.size?'':100*[r.PD_A,r.PD_B][i]]);
  table('allocation',head,rows.map(([n,e,cov,a,v,d])=>[n,money(e),fix(cov),money(a),money(v),d===''?'—':fix(d,1)+'%']));
  csv('download','tranche-values',[head,...rows]);
  table('matrix',['Claim',...names,'Row sum'],names.map((n,i)=>[n,...r.cov[i].map(x=>fix(x)),fix(r.cov_M[i])]));
}
function sizing(){
  const rows=r.scan,cap=val('cap')/100,idx=val('point'),picked=rows[idx];
  const allowed=s=>!s.PD_A&&s.PD_B<=cap+1e-10&&(!$('fair').checked||s.V_B>=s.N_B-1e-9);
  const optimum=rows.filter(allowed).reduce((a,b)=>!a||b.gain>a.gain?b:a,null);
  text('rate',pc(cap));text('amount',money(picked.N_B));
  $('best').disabled=!optimum;
  if(optimum){
    stats('opt',[['Best face',money(optimum.N_B)],['Bank gain',money(optimum.gain)],['B shortfall',pc(optimum.PD_B)]]);
    $('best').onclick=()=>load({...c,size:optimum.N_B},6,true);
  }else text('opt','No feasible size. Check Class A shortfalls.');
  $('use').onclick=()=>load({...c,size:picked.N_B},6,true);
  const first=rows.find(s=>s.gain>1e-9);
  text('cutoff',first?'First positive gain on the unrestricted grid at '+money(first.N_B)+' face, with '+pc(first.PD_B)+' Class B shortfalls.':'No positive gain on the unrestricted grid.');
  stats('inspect',[['Constraint check',allowed(picked)?'Pass':'Fail'],['Class B value',money(picked.V_B)],['Shortfall rate',pc(picked.PD_B)],['Residual value',money(picked.V_E)],['Bank gain',money(picked.gain)]]);
  const keys=Object.keys(rows[0]);
  csv('gridCSV','size-scan',[[...keys,'feasible'],...rows.map(s=>[...Object.values(s),allowed(s)])]);
  const w=$('plot').clientWidth,h=252,lo=Math.min(0,...rows.map(s=>s.gain)),hi=Math.max(0,...rows.map(s=>s.gain));
  const X=i=>58+(w-84)*i/(rows.length-1),Y=g=>h-(h-15)*(g-lo)/(hi-lo||1);
  let html='';
  for(let i=0;i<=4;i++){
    const v=lo+i*(hi-lo)/4,j=Math.round(i*(rows.length-1)/4);
    html+='<path d="M58 '+Y(v)+'H'+(w-26)+'" stroke="#ccc"/><text x="51" y="'+(Y(v)+4)+'" text-anchor="end">'+fix(v,2)+'</text><text x="'+X(j)+'" y="276" text-anchor="middle">'+rows[j].N_B+'</text>';
  }
  html+='<path d="M58 '+Y(0)+'H'+(w-26)+'" stroke="#333"/>';
  rows.forEach((s,i)=>html+='<circle cx="'+X(i)+'" cy="'+Y(s.gain)+'" r="2.2" fill="'+(allowed(s)?'#235a7b':'#a44527')+'"/>');
  put('plot','<svg width="100%" height="290" fill="#565664" font-size="11">'+html+'<circle cx="'+X(idx)+'" cy="'+Y(picked.gain)+'" r="6" fill="#222" stroke="white"/></svg>');
}
function cases(){
  const i=$('filter').selectedIndex;
  const rows=r.cases.map((s,k)=>[k+1,...s]).filter(s=>[true,s[5],s[4],!s[4]&&!s[5]][i]);
  if($('sort').checked)rows.sort((a,b)=>a[3]-b[3]);
  text('count',rows.length+' of 1,000 cases');
  const head=['Case','A PV','B PV','Residual PV','A short','B short'];
  table('list',head,rows.map(([j,a,b,e,u,v])=>[j,money(a),money(b),money(e),u?'Yes':'No',v?'Yes':'No']));
  csv('casesCSV','case-values',[head,...rows]);
}
function show(){
  if(!r)return;
  const pages=['value','size','cases','method'];
  page=pages.includes(location.hash.slice(1))?location.hash.slice(1):'value';
  pages.forEach(id=>$(id).hidden=id!==page);
  document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+page?'page':'false'));
  if(page==='value')valuation();
  if(page==='size')sizing();
  if(page==='cases')cases();
}
async function load(params,i,open=false){
  const token=++version;
  text('status','Repricing 1,000 paths…');
  try{
    const response=await fetch('/value?'+new URLSearchParams(params));
    if(!response.ok)throw Error('Invalid assumptions');
    const result=await response.json();
    if(token!==version)return;
    c=params;r=result;
    $('preset').selectedIndex=i;
    for(const [key,v] of Object.entries(c))$('inputs').elements[key].value=v;
    $('inputs').hidden=true;document.querySelector('main').hidden=false;
    $('point').max=r.scan.length-1;$('point').value=Math.round(c.size*4);
    text('status','Class B '+money(c.size)+' at '+c.coupon+'% · Risk-free '+c.rf+'% · Yield '+c.yield+'% · Annual default '+c.pd+'% · LGD '+c.lgd+'% · Correlation '+c.rho+'%');
    if(open)location.hash='value';
    show();window.scrollTo(0,0);
  }catch(e){text('status','Unable to reprice. Check the inputs and local server. Prior results are unchanged.')}
}
$('preset').onchange=e=>load({...base,...presets[e.target.selectedIndex]},e.target.selectedIndex);
$('toggle').onclick=()=>$('inputs').hidden=!$('inputs').hidden;
$('inputs').onsubmit=e=>{e.preventDefault();load(Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,+v])),6)};
$('cap').oninput=$('fair').onchange=$('point').oninput=sizing;
$('plot').onclick=e=>{const b=$('plot').getBoundingClientRect();$('point').value=(e.clientX-b.left-58)/(b.width-84)*(r.scan.length-1);sizing()};
$('filter').onchange=$('sort').onchange=cases;
window.onhashchange=()=>{show();window.scrollTo(0,0)};
window.onresize=()=>{if(page==='size')sizing()};
load(base,0);
