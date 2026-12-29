/* The opening sky, the axion controls and the strips of sky further down.
   The words are in _data/text.yml, the numbers in numbers.js. */

const $=i=>document.getElementById(i);
// every sentence comes from _data/text.yml; {names} in it are filled in here
const words_=JSON.parse($('words').textContent), clean=s=>String(s??'').trim().replace(/[ \t\r\n]+/g,' ').replace(/ µK/g,'\u00a0µK');
const say=(s,o={})=>clean(s).replace(/\{(\w+)\}/g,(m,k)=>k in o?o[k]:m), CAP=words_.captions, LAB=words_.labels;
/* ---------- the sky ---------- */
const lx=l=>Math.log(l/2)/Math.log(1250), xl=x=>2*Math.exp(x*Math.log(1250));
const Dl=l=>{ if(l<=2)return DL[0][1]; if(l>=2500)return 0; let a=0,b=DL.length-1; while(b-a>1){const m=a+b>>1; DL[m][0]<=l?a=m:b=m}
  const u=i=>Math.log(DL[i][0]), y=i=>DL[i][1], h=u(b)-u(a), t=(Math.log(l)-u(a))/h, s=i=>i<1||i>DL.length-2?(y(b)-y(a))/h:(y(i+1)-y(i-1))/(u(i+1)-u(i-1));
  return (1+2*t)*(1-t)**2*y(a)+t*(1-t)**2*h*s(a)+t*t*(3-2*t)*y(b)+t*t*(t-1)*h*s(b) };
$('deg').innerHTML=[10,3,1,.3,.1].map(d=>`<i style="left:${(lx(180/d)*100).toFixed(2)}%">${d}°</i>`).join('');
const DEG=32, KX=256, KY=128, dl=360/DEG;           // patch is 32 by 16 degrees
let seed=7, re0,im0,lk;
const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function modes(){
  re0=new Float32Array(4*KX*KY); im0=new Float32Array(4*KX*KY); lk=new Float32Array(4*KX*KY);
  const area=(DEG*Math.PI/180)**2/2;
  for(let j=-KY;j<KY;j++)for(let i=-KX;i<KX;i++){
    const l=Math.hypot(i*dl,2*j*dl), n=(j+KY)*2*KX+i+KX; lk[n]=l;
    const r=Math.sqrt(-2*Math.log(1-rnd())), p=2*Math.PI*rnd();
    if(l<2||l>2499)continue;
    const s=Math.sqrt(2*Math.PI*Dl(l)/(l*(l+1))/area); re0[n]=s*r*Math.cos(p); im0[n]=s*r*Math.sin(p);
  }
}
const tw={};
function fft(re,im,o,st,n){
  const T=tw[n]||(tw[n]=(()=>{const c=new Float32Array(n/2),s=new Float32Array(n/2);for(let i=0;i<n/2;i++){c[i]=Math.cos(2*Math.PI*i/n);s[i]=Math.sin(2*Math.PI*i/n)}return[c,s]})());
  for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){const a=o+i*st,c=o+j*st;let t=re[a];re[a]=re[c];re[c]=t;t=im[a];im[a]=im[c];im[c]=t}}
  for(let len=2;len<=n;len<<=1){const h=len>>1,q=n/len;for(let i=0;i<n;i+=len)for(let k=0;k<h;k++){
    const c=T[0][k*q],s=T[1][k*q],a=o+(i+k)*st,b=o+(i+k+h)*st,x=re[b]*c-im[b]*s,y=re[b]*s+im[b]*c;re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y}}
}
// cold to hot, after the colour scale of the published Planck maps
const stops=[[-1,0,24,150],[-.62,0,88,214],[-.28,84,178,235],[0,255,237,217],[.3,255,180,40],[.62,250,82,10],[1,112,0,8]];
const lut=new Uint8ClampedArray(1024); for(let i=0;i<256;i++){const v=i/127.5-1;let k=0;while(k<stops.length-2&&stops[k+1][0]<v)k++;const a=stops[k],b=stops[k+1],t=(v-a[0])/(b[0]-a[0]);for(let c=1;c<4;c++)lut[i*4+c-1]=a[c]+t*(b[c]-a[c]);lut[i*4+3]=255}
const main=document.createElement('canvas');
// weight(l) selects angular scales; mu is the temperature at the ends of the colour scale
function paint(weight,mu,big,tile=main){
  const W=big?1024:512,H=W/2,re=new Float32Array(W*H),im=new Float32Array(W*H);
  for(let j=-KY;j<KY;j++)for(let i=-KX;i<KX;i++){const n=(j+KY)*2*KX+i+KX;if(!re0[n]&&!im0[n])continue;const w=weight(lk[n]);if(w<.002)continue;const m=(j+H)%H*W+(i+W)%W;re[m]=re0[n]*w;im[m]=im0[n]*w}
  for(let y=0;y<H;y++)if(y<KY||y>=H-KY)fft(re,im,y*W,1,W);
  for(let x=0;x<W;x++)fft(re,im,x,W,H);
  if(!mu){let s=0;for(let i=0;i<W*H;i+=7)s+=re[i]*re[i];mu=2.5*Math.sqrt(s/(W*H/7))}
  tile.width=W;tile.height=H;const g=tile.getContext('2d'),d=g.createImageData(W,H),p=new Uint32Array(d.data.buffer),q=new Uint32Array(lut.buffer);
  for(let i=0;i<W*H;i++){let v=re[i]/mu*127.5+127.5|0;p[i]=q[v<0?0:v>255?255:v]}
  g.putImageData(d,0,0);
}
/* ---------- the axion ---------- */
const N=2501, grid=k=>{const a=new Float32Array(N),v=XD[k];for(let l=2,i=0;l<N;l++){while(i<XL.length-2&&XL[i+1]<l)i++;a[l]=v[i]+(v[i+1]-v[i])*(l-XL[i])/(XL[i+1]-XL[i])}return a};
let ax=null, gain=10, shift=new Float32Array(N), vis=0;       // shift is what is drawn, vis fades the data in
const at0=(a,l)=>{l=Math.min(2499.99,Math.max(2,l));const i=l|0;return a[i]+(a[i+1]-a[i])*(l-i)};
const Rl=l=>Math.max(0,Dl(l)+at0(shift,l));
const tall=Math.max(...PP.map(([l,v,e])=>Dl(l)+10*(v+e)));
const cv=$('sky'),box=$('open'); let band=null, fill='#fff';
function ridge(g,w,h,top,f=Rl){ g.beginPath(); for(let x=0;x<=w;x++){const y=h-top*f(xl(x/w))/5731; x?g.lineTo(x,y):g.moveTo(x,y)} }
// the highest peak that keeps the hills clear of the name and introduction
function peak(w,h){
  let top=(h-66)*5731/tall; const o=box.getBoundingClientRect();
  for(const e of document.querySelectorAll('.who h1,.who p')){
    const g=document.createRange();g.selectNodeContents(e);const q=g.getBoundingClientRect(),x=Math.min(w,q.right-o.left+28),free=h-(q.bottom-o.top)-28;
    let m=0;for(let i=0;i<=x;i+=4)m=Math.max(m,Dl(xl(i/w)));for(const[l,v,e]of PP)if(lx(l)*w<=x)m=Math.max(m,Dl(l)+10*(v+e));
    top=Math.min(top,free*5731/m);
  }
  return Math.max(top,h*.3);
}
function draw(){
  const w=box.clientWidth,h=box.clientHeight,r=Math.min(devicePixelRatio||1,2),top=peak(w,h);
  if(cv.width!==Math.round(w*r)||cv.height!==Math.round(h*r)){cv.width=Math.round(w*r);cv.height=Math.round(h*r)}
  const g=cv.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);
  g.save();ridge(g,w,h,top);g.lineTo(w,h);g.lineTo(0,h);g.closePath();g.clip();
  const tw=Math.max(w,2*top,900);g.imageSmoothingQuality='high';g.drawImage(main,(w-tw)/2,h-tw/2,tw,tw/2);g.restore();
  if(vis>0){
    const ink=getComputedStyle(box).color,bg=getComputedStyle(box).backgroundColor;g.globalAlpha=vis;g.lineJoin='round';
    ridge(g,w,h,top,Dl);g.setLineDash([]);g.strokeStyle=bg;g.lineWidth=5;g.stroke();
    ridge(g,w,h,top,Dl);g.setLineDash([8,6]);g.strokeStyle=ink;g.lineWidth=2.2;g.stroke();g.setLineDash([]);
    const dot=w<700?2:2.8;
    for(const pass of[0,1])for(const[l,v,e]of PP){const x=lx(l)*w,y=h-top*(Dl(l)+gk*v)/5731,b=top*gk*e/5731,o=pass?0:2.2;
      g.strokeStyle=g.fillStyle=pass?ink:bg;g.lineWidth=1.3+o*1.6;g.beginPath();g.moveTo(x,y-b-o/2);g.lineTo(x,y+b+o/2);g.stroke();g.beginPath();g.arc(x,y,dot+o*.7,0,7);g.fill()}
    g.globalAlpha=1;
  }
  if(band){const x=lx(band)*w,y=h-top*Rl(band)/5731,ink=getComputedStyle(box).color;
    g.strokeStyle=ink;g.lineWidth=2;g.beginPath();g.moveTo(x,h);g.lineTo(x,y-26);g.stroke();
    g.fillStyle=getComputedStyle(box).getPropertyValue('--accent');g.beginPath();g.arc(x,y,7,0,7);g.fill();g.stroke();
    const s=180/band, t=(s>=1?s.toFixed(s<10?1:0):s.toFixed(2))+'°';
    g.font='700 20px "Alegreya Sans", sans-serif';g.fillStyle=ink;const m=g.measureText(t).width;g.strokeStyle=getComputedStyle(box).backgroundColor;g.lineWidth=6;g.lineJoin='round';g.strokeText(t,Math.min(Math.max(x-m/2,8),w-m-8),y-34);g.fillText(t,Math.min(Math.max(x-m/2,8),w-m-8),y-34)}
}
const win=l0=>l=>Math.exp(-(Math.log(l/l0)**2)/(2*.2*.2));
let job=0,settle=0,run=0,gk=10;
const tint=l=>{if(!ax&&!vis)return 1;const d=Dl(l);return d>0?Math.sqrt(Rl(l)/d):1};
function show(now){
  cancelAnimationFrame(job);clearTimeout(settle);
  const q=band?win(band):()=>1,mu=band?120:300,rt=new Float32Array(N+1);for(let l=2;l<N;l++)rt[l]=q(l)*tint(l);const f=l=>rt[l+.5|0];
  if(now){paint(f,mu,false);draw();return}
  job=requestAnimationFrame(()=>{paint(f,mu,false);draw()});
  settle=setTimeout(()=>{paint(f,mu,true);draw()},180);
}
function pickBand(x){
  run++; const l=Math.min(2000,Math.max(14,xl(x))); band=l; $('ell').value=Math.round(lx(l)*1000);
  const s=180/l, t=s>=1?s.toFixed(s<10?1:0):s.toFixed(2);
  $('ell').setAttribute('aria-valuetext','about '+t+' degrees');$('ell').className='';
  $('lit').style.left=lx(l*Math.exp(-.26))*100+'%';$('lit').style.width=.52/Math.log(1250)*100+'%';
  words();show();
}
$('ell').addEventListener('input',e=>pickBand(e.target.value/1000));
let held=false; const at=e=>pickBand((e.clientX-box.getBoundingClientRect().left)/box.clientWidth);
cv.addEventListener('pointerdown',e=>{held=true;cv.setPointerCapture(e.pointerId);at(e)});
cv.addEventListener('pointermove',e=>{if(held)at(e)});
for(const k of['pointerup','pointercancel'])cv.addEventListener(k,()=>held=false);
function whole(){run++;band=null;$('ell').setAttribute('aria-valuetext','every scale');$('ell').className='every';$('lit').style.left='0';$('lit').style.width='100%';words();show()}
const pow=n=>`10<sup>${n}</sup>`;
function words(){
  $('all').hidden=!band;$('all2').hidden=!band||!ax;
  const s=band&&180/band,t=band&&(s>=1?s.toFixed(s<10?1:0):s.toFixed(2))+'°';
  if(ax){
    const c=at0(grid(ax.m+'_'+ax.f),band||220),n=Math.abs(c).toFixed(Math.abs(c)<10?1:0);
    $('read').textContent=band?say(CAP.axion_one_scale_title,{scale:t}):say(CAP.axion_title,{mass:ax.m});
    $('hint').textContent=band?say(c<0?CAP.axion_lowers:CAP.axion_raises,{change:n,height:Math.round(Dl(band))}):say(gain>1?CAP.axion_enlarged:CAP.axion_true_size)+' ';
    if(!band){const a=document.createElement('a');a.href='#limits';a.textContent=say(CAP.axion_link);a.addEventListener('click',e=>{if(window.showLimits){e.preventDefault();window.showLimits(2)}});$('hint').append(a,'.'+(ax.m==='0.1'?'':' '+say(CAP.axion_crossed_out)))}
  }else if(band){
    $('read').textContent=say(CAP.one_scale_title,{scale:t,multipole:Math.round(band)});
    $('hint').textContent=say(CAP.one_scale);
  }else{$('read').textContent=say(CAP.every_scale_title);$('hint').textContent=say(CAP.every_scale)}
}
let mrun=0;
function morph(){
  const id=++mrun,from=shift.slice(),to=ax?grid(ax.m+'_'+ax.f):new Float32Array(N),v0=vis,v1=ax?1:0,g0=gk,g1=gain,t0=performance.now();
  run++;
  const at=u=>{const e=1-(1-u)**3;gk=g0+(g1-g0)*e;vis=v0+(v1-v0)*e;shift=from.map((x,l)=>x+(to[l]*gain-x)*e)};
  if(still.matches||document.hidden){at(1);show();return}
  const step=t=>{if(id!==mrun)return;const u=Math.min(1,Math.max(0,(t-t0)/800));at(u);if(u>=1){show();return}show(true);requestAnimationFrame(step)};
  requestAnimationFrame(step);
}
function setAxion(a){
  ax=a;$('acts').hidden=!!a;$('mix').hidden=$('key').hidden=!a;
  if(a){
    const ok=f=>XD[a.m+'_'+f];
    $('ms').innerHTML=['0.1','1','10'].map(m=>`<button type="button" data-m="${m}" aria-pressed="${m===a.m}">${m}</button>`).join('');
    $('fs').innerHTML=[5,6,7,8,9].map(f=>`<button type="button" data-f="${f}" aria-pressed="${f===a.f}"${ok(f)?'':' disabled'}>${pow(f)}</button>`).join('');
  }
  $('gain').textContent=say(gain>1?LAB.see_true_size:LAB.enlarge);
  $('kx').textContent=say(gain>1?LAB.key_axion_enlarged:LAB.key_axion_true_size);
  $('kp').textContent=say(gain>1?LAB.key_planck_enlarged:LAB.key_planck_true_size);
  words();morph();
  if(window.onaxion)window.onaxion(a);
}
$('add').addEventListener('click',()=>{gain=10;setAxion({m:'1',f:7});$('ms').querySelector('[aria-pressed=true]').focus({preventScroll:true,focusVisible:false})});
$('off').addEventListener('click',()=>{setAxion(null);$('add').focus({preventScroll:true,focusVisible:false})});
$('gain').addEventListener('click',()=>{gain=gain>1?1:10;setAxion(ax)});
$('all2').addEventListener('click',whole);
$('mix').addEventListener('click',e=>{const b=e.target.closest('.seg button');if(!b||b.disabled)return;const m=b.dataset.m||ax.m;let f=+(b.dataset.f||ax.f);while(!XD[m+'_'+f])f++;
  const k=b.dataset.m?`[data-m="${m}"]`:`[data-f="${f}"]`;setAxion({m,f});$('mix').querySelector(k).focus({preventScroll:true,focusVisible:false})});
$('all').addEventListener('click',whole);
$('new').addEventListener('click',()=>{seed=Math.random()*2**31|0;modes();(band||ax)?show():focusIn();setTimeout(cuts,still.matches?0:2400)});
// one authored moment: the sky sharpens from its broadest spots to its finest
const still=matchMedia('(prefers-reduced-motion:reduce)');
function focusIn(){
  const id=++run; if(still.matches||document.hidden){show();return}
  const t0=performance.now();
  const step=t=>{ if(id!==run)return; const u=Math.min(1,(t-t0)/2200), cut=25*Math.exp((1-(1-u)**3)*Math.log(120));
    if(u>=1){show();return}
    paint(l=>1/(1+(l/cut)**6),300-150*(1-u),false);draw();requestAnimationFrame(step) };
  requestAnimationFrame(step);
}
modes();paint(()=>1,300,true);draw();focusIn();
const skyRO=new ResizeObserver(()=>{$('dial').style.setProperty('--oh',box.clientHeight+'px');draw();cutw!==innerWidth&&cuts(true)});
/* ---------- the same sky further down: the ridge in three pieces, then whole ---------- */
const pieces=[...document.querySelectorAll('.cut')].map(c=>({c,a:+c.dataset.a,b:+c.dataset.b,l:+c.dataset.l,t:document.createElement('canvas')}));let cutw=0;
function cuts(keep){
  cutw=innerWidth;
  for(const p of pieces){
    const {c,a,b,l,t}=p,w=c.clientWidth,h=c.clientHeight,r=Math.min(devicePixelRatio||1,2),whole=!l;
    if(!w)continue; if(keep!==true||!p.done){paint(l?win(l):()=>1,l?0:300,true,t);p.done=1}
    c.width=Math.round(w*r);c.height=Math.round(h*r);const g=c.getContext('2d');g.scale(r,r);
    const L=x=>a*Math.exp(x*Math.log(b/a));let m=0;for(let i=0;i<=200;i++)m=Math.max(m,Dl(L(i/200)));
    const head=whole?6:46,Y=l=>h-(h-head)*Dl(l)/m;
    g.beginPath();for(let x=0;x<=w;x++)g.lineTo(x,Y(L(x/w)));g.lineTo(w,h);g.lineTo(0,h);g.closePath();g.save();g.clip();
    const tw=Math.max(w,2*h,900);g.imageSmoothingQuality='high';g.drawImage(t,(w-tw)/2,h-tw/2,tw,tw/2);g.restore();
    if(whole)continue;
    const x=Math.log(l/a)/Math.log(b/a)*w,y=Y(l),ink=getComputedStyle(document.body).color,s=180/l;
    g.strokeStyle=ink;g.lineWidth=2;g.beginPath();g.moveTo(x,h);g.lineTo(x,y-14);g.stroke();
    g.fillStyle=getComputedStyle(document.body).getPropertyValue('--accent');g.beginPath();g.arc(x,y,6,0,7);g.fill();g.stroke();
    g.font='700 19px "Alegreya Sans", sans-serif';g.fillStyle=ink;g.textAlign='center';g.fillText((s>=1?s.toFixed(0):s.toFixed(1))+'°',x,y-21);
  }
}
skyRO.observe(box);(window.requestIdleCallback||setTimeout)(()=>cuts());
const redo=()=>{draw();cuts(true)};const theme=new MutationObserver(redo);document.fonts?.ready.then(redo);theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-palette']});
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',redo);
