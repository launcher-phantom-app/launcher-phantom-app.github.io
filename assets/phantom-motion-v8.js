(()=>{'use strict';
const period=12000,reduced=matchMedia('(prefers-reduced-motion: reduce)');
async function mount(root){
 const emblem=root.querySelector('.phantom-emblem'),images=[...emblem.querySelectorAll('.crystal-texture')];
 await Promise.all(images.map(i=>i.decode()));
 const canvas=document.createElement('canvas');canvas.className='motion-subpixel';canvas.setAttribute('aria-hidden','true');root.append(canvas);
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:false,depth:false,stencil:false,powerPreference:'high-performance'});
 if(!gl){canvas.remove();return}
 function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const prog=gl.createProgram();
 gl.attachShader(prog,shader(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'));
 gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,'precision highp float;varying vec2 uv;uniform float phase;uniform sampler2D upper,leftSide,rightSide,core;vec4 over(vec4 a,vec4 b){return b+a*(1.-b.a);}void main(){vec2 q=(uv-.5)/.85+.5;vec4 a=texture2D(upper,q+vec2(0.,.04*phase));vec4 b=texture2D(leftSide,q+vec2(.045*phase,0.));vec4 c=texture2D(rightSide,q-vec2(.045*phase,0.));vec4 d=texture2D(core,q);gl_FragColor=over(over(over(a,b),c),d);}'));
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const pos=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 for(const [i,name] of ['upper','leftSide','rightSide','core'].entries()){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,images[i]);gl.uniform1i(gl.getUniformLocation(prog,name),i)}
 const phaseLoc=gl.getUniformLocation(prog,'phase'),syncAnimations=[...root.querySelectorAll('.motion-ring,.motion-halo,.motion-caption')].flatMap(e=>e.getAnimations());
 let raf=0,elapsed=0,last=null,visible=true,failed=false,observer,size=0;
 function render(t){gl.uniform1f(phaseLoc,(1-Math.cos(t/period*2*Math.PI))/2);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
 function resize(){const n=Math.min(4096,Math.round(root.clientWidth*Math.max(1,devicePixelRatio)));if(n<32||n===size)return;canvas.width=canvas.height=size=n;gl.viewport(0,0,n,n);render(elapsed);const p=new Uint8Array(4);gl.readPixels(n>>1,Math.floor(n*.48),1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);if(p[3]<100||gl.getError()!==gl.NO_ERROR)throw Error('Invisible WebGL logo');root.classList.add('subpixel-ready')}
 function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=null}
 let monitor=new URLSearchParams(location.search).has('motion-debug'),samples=[],reportAt=0,debug;
 if(monitor){debug=document.createElement('output');debug.className='motion-local-stats';root.append(debug)}
 function tick(now){raf=0;if(!visible||document.hidden||failed||reduced.matches){stop();return}if(last!==null){const dt=now-last;elapsed=(elapsed+dt)%period;if(monitor){samples.push(dt);if(now-reportAt>=1000){const sorted=samples.slice().sort((a,b)=>a-b),avg=samples.reduce((a,b)=>a+b,0)/samples.length;debug.textContent='WebGL · '+(1000/avg).toFixed(1)+' FPS · p95 '+sorted[Math.floor(sorted.length*.95)].toFixed(1)+' ms';samples=[];reportAt=now}}}last=now;render(elapsed);raf=requestAnimationFrame(tick)}
 function sync(){stop();if(failed)return;if(reduced.matches){elapsed=0;render(0)}else if(visible&&!document.hidden)raf=requestAnimationFrame(tick)}
 function fallback(){failed=true;stop();root.classList.remove('subpixel-ready');canvas.remove();debug?.remove();observer?.disconnect()}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
 try{resize();observer=new ResizeObserver(()=>{try{resize()}catch{fallback()}});observer.observe(root);new IntersectionObserver(es=>{visible=es[0].isIntersecting;sync()}).observe(root);document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);sync()}catch(e){fallback()}
}
for(const r of document.querySelectorAll('.phantom-motion'))mount(r).catch(()=>{r.classList.remove('subpixel-ready');r.querySelector('.motion-subpixel')?.remove()});
})();