(() => {
'use strict';
const PERIOD = 12000, TAU = Math.PI * 2;
const debug = new URLSearchParams(location.search).get('motion-debug') === '1';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const makeCanvas = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
async function mount(root) {
  const layers = ['upper','left','right','core'].map(n => root.querySelector('.part-' + n));
  if (layers.some(el => !el)) return;
  await Promise.all(layers.map(el => el.decode()));
  const canvas = makeCanvas(1), ctx = canvas.getContext('2d', {alpha:true});
  if (!ctx) return;
  canvas.className = 'phantom-live-canvas'; canvas.setAttribute('aria-hidden','true');
  root.append(canvas);
  const badge = document.createElement('output');
  if (debug) { badge.className = 'phantom-motion-debug'; root.append(badge); }
  let size = 0, textures = [], halo, rings = [], caption, raf = 0, elapsed = 0, last = null, visible = true;
  let frames = 0, intervalSum = 0, missed = 0, worst = 0, renderSum = 0, lastReport = 0;
  function cacheRing(radius, dashed) {
    const c = makeCanvas(size), x = c.getContext('2d');
    x.strokeStyle = dashed ? '#242424' : '#252525'; x.lineWidth = Math.max(1,size/root.clientWidth);
    if (dashed) x.setLineDash([3*x.lineWidth,3*x.lineWidth]);
    x.beginPath(); x.arc(size/2,size/2,size*radius,0,TAU); x.stroke(); return c;
  }
  function resize() {
    const css = root.getBoundingClientRect().width;
    if (css < 1) return;
    const n = Math.min(4096,Math.max(1,Math.round(css*devicePixelRatio)));
    if (n === size) return;
    size = n; canvas.width = canvas.height = size;
    const textureSize = Math.ceil(size*.85);
    textures = layers.map(img => {const c=makeCanvas(textureSize); c.getContext('2d').drawImage(img,0,0,textureSize,textureSize); return c;});
    halo = makeCanvas(size); const h=halo.getContext('2d');
    const g=h.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2); g.addColorStop(0,'#1d1d1d');g.addColorStop(.60,'#0a0a0a');g.addColorStop(1,'#0000');h.fillStyle=g;h.fillRect(0,0,size,size);
    rings=[cacheRing(.455,false),cacheRing(.36,true)];
    caption=makeCanvas(size);const t=caption.getContext('2d'),dpr=size/css;
    const font=Math.min(15,Math.max(10,innerWidth*.01))*dpr, spacing=font*.30;
    t.font='600 '+font+'px Inter, "Segoe UI", Arial, sans-serif';t.textBaseline='middle';
    const chars=[...'PHANTOM APP'];let px=(size-chars.reduce((sum,c)=>sum+t.measureText(c).width+spacing,0)+spacing)/2;
    chars.forEach((c,i)=>{t.fillStyle=i>=8?'#777':'#fff';t.fillText(c,px,size*.927);px+=t.measureText(c).width+spacing;});
    render(elapsed);
    root.classList.add('phantom-live-ready');
  }
  function centered(img,scale,opacity){const w=size*scale;ctx.globalAlpha=opacity;ctx.drawImage(img,(size-w)/2,(size-w)/2,w,w);}
  function render(time){
    if(!size||!textures.length)return;
    const p=(1-Math.cos(TAU*((time%PERIOD)/PERIOD)))*.5, w=size*.85, x=(size-w)/2;
    ctx.clearRect(0,0,size,size);
    centered(halo,.97+.055*p,.75+.25*p);
    centered(rings[0],1+.05*p,.55+.37*p);centered(rings[1],1+.035*p,.45+.27*p);
    ctx.globalAlpha=1;
    ctx.drawImage(textures[0],x,x-w*.04*p,w,w);
    ctx.drawImage(textures[1],x-w*.045*p,x,w,w);
    ctx.drawImage(textures[2],x+w*.045*p,x,w,w);
    ctx.drawImage(textures[3],x,x,w,w);
    ctx.drawImage(caption,0,size*.0173*p,size,size);
  }
  function tick(now){
    raf=0;if(document.hidden||!visible||reduced.matches)return;
    const delta=last===null?0:Math.max(0,now-last);last=now;elapsed=(elapsed+delta)%PERIOD;
    const start=performance.now();render(elapsed);const cost=performance.now()-start;
    if(debug&&delta>0){frames++;intervalSum+=delta;renderSum+=cost;worst=Math.max(worst,delta);if(delta>25)missed++;
      if(now-lastReport>=1000){const fps=frames*1000/intervalSum;badge.textContent=fps.toFixed(1)+' FPS · '+(renderSum/frames).toFixed(2)+' ms draw · '+missed+' slow frames · '+size+'² px';badge.dataset.fps=String(fps);badge.dataset.frames=String(frames);badge.dataset.maxInterval=String(worst);badge.dataset.drawMs=String(renderSum/frames);badge.dataset.phase=String(elapsed);frames=intervalSum=renderSum=missed=worst=0;lastReport=now;}}
    raf=requestAnimationFrame(tick);
  }
  function sync(){if(raf)cancelAnimationFrame(raf);raf=0;last=null;if(reduced.matches){elapsed=0;render(0);return;}if(!document.hidden&&visible)raf=requestAnimationFrame(tick);}
  new ResizeObserver(resize).observe(root);new IntersectionObserver(es=>{visible=es[0].isIntersecting;sync();}).observe(root);
  document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);resize();sync();
}
for(const root of document.querySelectorAll('.phantom-motion'))mount(root).catch(()=>{/* Original vector fallback stays visible. */});
})();
