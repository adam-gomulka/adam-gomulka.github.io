/* The chart of the five limits, and the Cite button.
   The words are in _data/text.yml, the numbers in numbers.js. */

const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;');
// the line under each small chart, in the order of S in numbers.js
const V=['tau','muon','electron','tau_to_muon_or_electron','muon_to_electron'].map(k=>esc(say(words_.verdicts[k])));
const LO=4,HI=10, sci=v=>{const e=Math.floor(Math.log10(v*1.005));return[(v/10**e).toFixed(1),e]};
let step=2,u=[1,1],hov=-1,yours=null,sw=0;                 // u: progress of "include the mass" and "compare"
const meas=document.createElement('canvas').getContext('2d');
const wrap=(s,w,px,b='')=>{meas.font=b+px+'px "Alegreya Sans", sans-serif';const o=[''];for(const k of s.split(' ')){const n=(o[o.length-1]+' '+k).trim();if(meas.measureText(n).width>w&&o[o.length-1])o.push(k);else o[o.length-1]=n}return o};
function plot(){
  const el=$('plot'),w=$('pbox').clientWidth,cols=w<620?2:w<860?3:5,rows=Math.ceil(5/cols),side=cols===5;
  const free=$('pbox').clientHeight,stuck=getComputedStyle(document.querySelector('.stick')).position==='sticky';
  const h=stuck?Math.max(320,free):side?480:rows*(cols===2?312:356)+26, ph=(h-(side?0:26))/rows, L=side?66:42,gap=cols===2?16:24,cw=(w-L-(cols-1)*gap)/cols; if(cw<20)return;
  const T=cols===2?62:50,B=side?116:cols===2?86:92,fs=cols===2?15.5:16.5;
  const e=k=>k<.5?4*k*k*k:1-(-2*k+2)**3/2,a=e(u[0]),c=e(u[1]);
  let o=`<defs><pattern id="ht" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="var(--ink)" stroke-width="1.2" opacity=".5"/></pattern>`;
  let g='';
  S.forEach((s,i)=>{
    const x0=L+(i%cols)*(cw+gap),y0=(i/cols|0)*ph,top=y0+T,base=y0+ph-B,X=m=>x0+(Math.log10(m)+3)/5*cw,Y=v=>base-(Math.log10(v)-LO)/(HI-LO)*(base-top);
    const pts=s.p.map(([m,v])=>[X(m),Y(v)+(Y(s.d||1e4)-Y(v))*(1-a)]),line=pts.map((q,k)=>(k?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1)).join('');
    o+=`<clipPath id="c${i}"><rect x="${x0}" y="${top}" width="${cw}" height="${base-top}"/></clipPath><clipPath id="k${i}"><rect x="${x0}" y="${top}" width="${cw*c}" height="${base-top}"/></clipPath>`;
    g+=wrap(s.n,cw,cols===2?17.5:19,'700 ').map((t,k,q)=>`<text class="b" x="${x0}" y="${top-12-(q.length-1-k)*19}" style="font-size:${cols===2?17.5:19}px">${t}</text>`).join('');
    for(let k=LO;k<=HI;k++)g+=`<line x1="${x0}" x2="${x0+cw}" y1="${Y(10**k)}" y2="${Y(10**k)}" stroke="var(--ink)" opacity="${k===LO?1:.13}" stroke-width="${k===LO?1.5:1}"/>`+(i%cols===0&&k%2===0?`<text x="${x0-8}" y="${Y(10**k)+5}" text-anchor="end" style="font-size:${fs}px">10<tspan dy="-6" style="font-size:12px">${k}</tspan></text>`:'');
    g+=`<g clip-path="url(#c${i})">`;
    // drawn first, so it shows only where it goes beyond the other limit
    if(a>0)g+=`<path d="${s.w.map((q,k)=>(k?'L':'M')+X(q[0]).toFixed(1)+' '+Y(q[1]).toFixed(1)).join('')}L${X(100)} ${base}Z" fill="url(#ht)" opacity="${a}"/>`;
    if(s.d&&a<1)g+=`<rect x="${x0}" width="${cw}" y="${Y(s.d)}" height="${base-Y(s.d)}" fill="var(--field)" opacity="${1-a}"/>`;
    g+=`<path d="${line}L${pts[pts.length-1][0]} ${base}L${pts[0][0]} ${base}Z" fill="var(--field)"${s.d?` opacity="${Math.min(1,a*1.5)}"`:''}/>`;
    g+='</g>';
    if(s.d)g+=`<line x1="${x0+2}" x2="${x0+cw}" y1="${Y(s.d)}" y2="${Y(s.d)}" stroke="var(--ink)" stroke-width="2.4" stroke-dasharray="1 6.5" stroke-linecap="round"/>`;
    if(a>0)g+=`<path d="${line}" fill="none" stroke="var(--hot)" stroke-width="3.2" stroke-linejoin="round" opacity="${Math.min(1,a*3)}"/>`+(a>.98?pts.map((q,k)=>`<circle cx="${q[0]}" cy="${q[1]}" r="${cols===2?2.8:3.6}" fill="var(--paper)" stroke="var(--hot)" stroke-width="2"/>`).join(''):'');
    if(c>0)for(const q of s.o||[])g+=`<line clip-path="url(#k${i})" x1="${x0}" x2="${x0+cw}" y1="${Y(q[0])}" y2="${Y(q[0])}" stroke="var(--ink)" stroke-width="2.2"/>`+(q[1]?`<text class="halo" x="${x0+3}" y="${Y(q[0])-8}" opacity="${c}" style="font-size:${fs}px">${q[1]}</text>`:'');
    for(const m of[.001,.1,10])g+=`<line x1="${X(m)}" x2="${X(m)}" y1="${base}" y2="${base+5}" stroke="var(--ink)"/>`+(hov<0?`<text x="${X(m)}" y="${base+21}" text-anchor="middle" style="font-size:${fs}px">${m}</text>`:'');
    if(c>0&&hov<0)g+=`<g opacity="${c}">`+wrap(V[i],cw,fs).map((t,k)=>`<text x="${x0}" y="${base+43+k*18}" style="font-size:${fs}px">${t}</text>`).join('')+'</g>';
    if(yours&&s.key){const x=X(yours.m),y=Y(10**yours.f),r=x>x0+cw*.55;g+=`<circle cx="${x}" cy="${y}" r="7" fill="var(--ink)" stroke="var(--paper)" stroke-width="2.5"/><text class="b halo" x="${r?x-12:x+12}" y="${y-10}" text-anchor="${r?'end':'start'}" style="font-size:${fs}px">${esc(say(LAB.your_axion))}</text>`}
    if(hov>=0){const m=M[hov],q=s.p.find(q=>q[0]===m||(m===.1&&s.p[0][0]===.12&&q[0]===.12)),mm=q?q[0]:m,x=X(mm);
      g+=`<line x1="${x}" x2="${x}" y1="${top}" y2="${base}" stroke="var(--ink)" stroke-width="1.3"/>`+(q?`<circle cx="${x}" cy="${Y(q[1])}" r="6" fill="var(--hot)" stroke="var(--paper)" stroke-width="2"/>`:'');
      const n=q&&sci(q[1]);g+=`<text class="b" x="${x0}" y="${base+22}" style="font-size:${fs}px">${mm} eV</text>`+(q?`<text x="${x0}" y="${base+42}" style="font-size:${fs}px">${cols===2?'>':'above'} ${n[0]} × 10<tspan dy="-6" style="font-size:12px">${n[1]}</tspan><tspan dy="6"> GeV</tspan></text>`:wrap('no meaningful limit',cw,fs).map((t,k)=>`<text x="${x0}" y="${base+42+k*18}" style="font-size:${fs}px">${t}</text>`).join(''))}
  });
  el.setAttribute('viewBox',`0 0 ${w} ${h}`);el.style.height=h+'px';el.innerHTML=o+'</defs>'+g+
    (side?`<text class="b" transform="translate(14 ${T+(ph-T-B)/2}) rotate(-90)" text-anchor="middle" style="font-size:${fs}px"><tspan font-style="italic">f</tspan> / |<tspan font-style="italic">C</tspan>| (GeV)</text><text class="b" x="${w}" y="${h-5}" text-anchor="end" style="font-size:${fs}px">Axion mass (eV)</text>`
      :`<text class="b" x="0" y="${h-5}" style="font-size:${fs}px">Across: mass (eV). Up: <tspan font-style="italic">f</tspan> / |<tspan font-style="italic">C</tspan>| (GeV)</text>`);
  el._x=px=>{const col=Math.min(cols-1,Math.max(0,(px-L+gap/2)/(cw+gap)|0));return Math.min(1,Math.max(0,(px-L-col*(cw+gap))/cw))};
}
let arun=0;
function go(n,jump){
  if(n===step&&!jump)return; step=n;[...$('steps').querySelectorAll('button')].forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
  const id=++arun,f=[...u],to=[n>0?1:0,n>1?1:0],t0=performance.now();
  if(jump===true||still.matches){u=to;plot();return}
  const tick=t=>{if(id!==arun)return;const k=Math.min(1,Math.max(0,(t-t0)/1000));u=f.map((x,i)=>x+(to[i]-x)*k);plot();if(k<1)requestAnimationFrame(tick)};requestAnimationFrame(tick);
}
const story=$('limits'),pinned=()=>getComputedStyle(document.querySelector('.stick')).position==='sticky';
const along=()=>{if(!pinned())return;const b=story.getBoundingClientRect(),k=-b.top/(b.height-innerHeight);go(k<.3?0:k<.66?1:2)};
addEventListener('scroll',along,{passive:true});
const showStep=(i,jump)=>{played=1;const bh=still.matches?'auto':'smooth';if(pinned()){const r=story.getBoundingClientRect();scrollTo({top:scrollY+r.top+(r.height-innerHeight)*[.05,.48,.9][i],behavior:bh})}else{go(i);if(jump)story.scrollIntoView({behavior:bh})}};
window.showLimits=(i=2)=>showStep(i,true);
$('steps').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;showStep([...$('steps').querySelectorAll('button')].indexOf(b))});
// on small screens nothing is pinned, so the three steps play once when the chart comes into view
let played=0;
const seen=new IntersectionObserver(q=>{if(!q[0].isIntersecting||played||pinned()||still.matches)return;played=1;go(0,true);setTimeout(()=>{if(step===0)go(1)},900);setTimeout(()=>{if(step===1)go(2)},2900)},{threshold:.35});seen.observe($('pbox'));
go(2,true);along();
const near=e=>{const r=$('plot').getBoundingClientRect(),v=$('plot')._x(e.clientX-r.left)*5-3;let b=0;M.forEach((m,i)=>{if(Math.abs(Math.log10(m)-v)<Math.abs(Math.log10(M[b])-v))b=i});if(b!==hov){hov=b;plot()}};
$('plot').addEventListener('pointermove',e=>{if(e.pointerType!=='touch'&&u[0]===1)near(e)});
$('plot').addEventListener('pointerdown',e=>{if(u[0]!==1)return;if(e.pointerType==='touch'){const p=hov;near(e);if(hov===p){hov=-1;plot()}}else near(e)});
$('plot').addEventListener('pointerleave',()=>{if(hov>=0){hov=-1;plot()}});
document.addEventListener('pointerdown',e=>{if(hov>=0&&!$('plot').contains(e.target)){hov=-1;plot()}});
window.onaxion=a=>{yours=a&&{m:+a.m,f:a.f};plot()};
$('tab').innerHTML=`<table><thead><tr><th scope="col">Mass (eV)</th>${S.map(s=>`<th scope="col">${s.n} (GeV)</th>`).join('')}</tr></thead><tbody>`+[.001,.01,.1,.12,...M.slice(3)].map(m=>`<tr><th scope="row">${m}</th>${S.map(s=>{const q=s.p.find(q=>q[0]===m),n=q&&sci(q[1]);return`<td>${q?`${n[0]} × 10<sup>${n[1]}</sup>`:s.p[0][0]===.12?'none':'–'}</td>`}).join('')}</tr>`).join('')+`<tr><th scope="row">Mass ignored</th>${S.map(s=>{const n=s.d&&sci(s.d);return`<td>${n?`${n[0]} × 10<sup>${n[1]}</sup>`:'below 10<sup>4</sup>'}</td>`}).join('')}</tr></tbody></table>`;
let pw='';const plotRO=new ResizeObserver(()=>{const k=$('pbox').clientWidth+'/'+(pinned()?$('pbox').clientHeight:0);if(k!==pw){pw=k;plot()}});plotRO.observe($('pbox'));document.fonts?.ready.then(()=>plot());

$('cite').addEventListener('click',async()=>{
  const b=$('bib'),open=b.hidden;b.hidden=!open;$('cite').setAttribute('aria-expanded',String(open));
  if(!open){$('cited').textContent=say(LAB.cite_closed);return}
  $('cited').textContent=say(LAB.cite_open);
  try{await navigator.clipboard.writeText(b.textContent);$('cited').textContent=say(LAB.cite_copied)}catch{}
});
