export const el = id => document.getElementById(id)
export const usd = x => (x<-.000001?'−':'')+'$'+Math.abs(x).toFixed(2)
export function stats(items) {
  el('numbers').innerHTML=items.map(([label,value])=>'<span>'+label+'<b>'+value+'</b></span>').join('')
}
export function table(id,headers,rows){
  const row=(cells,tag)=>'<tr>'+cells.map(v=>'<'+tag+'>'+v+'</'+tag+'>').join('')+'</tr>'
  el(id).innerHTML='<table><thead>'+row(headers,'th')+'</thead><tbody>'+rows.map(r=>row(r,'td')).join('')+'</tbody></table>'
}
export function chart(rows,selected,choose,animate=false){
  const box=el('plot'), w=Math.max(300,box.clientWidth), h=w<500?220:268
  const values=rows.flatMap(r=>r.slice(1))
  const low=Math.floor(Math.min(...values)), high=Math.ceil(Math.max(...values))
  const x=v=>50+(w-75)*(v-rows[0][0])/(rows.at(-1)[0]-rows[0][0])
  const y=v=>16+(h-48)*(high-v)/(high-low||1)
  let html='<svg role="img" aria-label="'+box.dataset.label+'" viewBox="0 0 '+w+' '+h+'">'
  for(let i=0;i<=4;i++){
    const v=low+(high-low)*i/4
    html+='<line x1="50" x2="'+(w-25)+'" y1="'+y(v)+'" y2="'+y(v)+'"/><text x="44" y="'+(y(v)+4)+'" text-anchor="end">'+usd(v).replace(/\.00$/,'')+'</text>'
  }
  if(low<0&&high>0)html+='<line class="zero" x1="50" x2="'+(w-25)+'" y1="'+y(0)+'" y2="'+y(0)+'"/>'
  const ticks=w<500?3:6
  for(let i=0;i<=ticks;i++){
    const v=rows[Math.round((rows.length-1)*i/ticks)][0]
    html+='<text x="'+x(v)+'" y="'+(h-8)+'" text-anchor="middle">$'+v+'</text>'
  }
  const sx=x(selected[0])
  html+='<path d="M'+sx+' 12V'+(h-32)+'" stroke="#65635d" stroke-dasharray="3 4"/>'
  for(const k of [2,1]){
    const color=k===1?'var(--a)':'var(--b)'
    html+='<path class="curve '+(animate?'draw':'')+'" stroke="'+color+'" pathLength="1" d="M'+rows.map(r=>x(r[0])+','+y(r[k])).join(' L')+'"/><circle cx="'+sx+'" cy="'+y(selected[k])+'" r="5" fill="'+color+'" stroke="white"/>'
  }
  box.innerHTML=html+'</svg>'
  box.onclick=e=>{
    const ratio=(e.clientX-box.getBoundingClientRect().left-50)/(w-75)
    choose(rows[Math.round(Math.max(0,Math.min(1,ratio))*(rows.length-1))][0])
  }
}
export function setup(render,reset){
  function route(){
    const current=document.querySelector('main > section[id="'+CSS.escape(location.hash.slice(1))+'"]')||document.querySelector('main > section')
    document.querySelectorAll('main > section').forEach(s=>s.hidden=s!==current)
    document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+current.id?'page':'false'))
    el('controls').hidden=current!==document.querySelector('main > section')
    if(!el('controls').hidden)render(true)
    window.scrollTo(0,0)
  }
  window.onhashchange=route
  window.onresize=()=>{if(!el('controls').hidden)render()}
  el('reset').onclick=reset
  document.querySelectorAll('input').forEach(i=>i.oninput=()=>render())
  route()
}
export function download(name,rows){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([rows.map(r=>r.join(',')).join('\n')],{type:'text/csv'}))
  a.download=name+'.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
