(()=>{const c=document.getElementById('ilha'),g=c.getContext('webgl2',{antialias:false,powerPreference:'low-power'});if(!g)return;
const V=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`,
F=`#version 300 es
precision highp float;uniform vec2 r,m;uniform float t,k,d;out vec4 o;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(.8,.6,-.6,.8)*p*2.03;a*=.48;}return s;}
float H(vec2 p){vec2 c=r.x>r.y*1.05?vec2(.56*r.x/r.y,.09):vec2(.10,.42);vec2 q=p-c;float s=r.x>r.y*1.05?clamp(r.x/r.y/1.72,.68,1.):.62;q/=s;q=mat2(.985,-.17,.17,.985)*q;
float e=1.-length(q/vec2(1.08,.47));float b=fb(q*2.3+vec2(3.1,7.7+t*.012));float rd=exp(-pow((q.y-.05+.10*sin(q.x*3.))/.17,2.))*exp(-q.x*q.x*1.3);
float u=e*.62+(b-.47)*.85+rd*.34*smoothstep(-.2,.6,e);vec2 w=(p-m);return u+k*.42*exp(-dot(w,w)/.032);}
void main(){vec2 p=(gl_FragCoord.xy*2.-r)/r.y;float h=H(p),N=13.,x=h*N,f=fwidth(x),l=floor(x);
vec3 sea=vec3(.047,.176,.208),s2=vec3(.063,.216,.250),c1=vec3(.071,.302,.255),c2=vec3(.149,.420,.302),c3=vec3(.33,.55,.38),c4=vec3(.46,.51,.93),c5=vec3(.80,.82,1.);
float z=l/N;vec3 c=h<0.?mix(sea,s2,clamp(1.+z*1.6,0.,1.)):z<.30?mix(c1,c2,z/.30):z<.58?mix(c2,c3,(z-.30)/.28):z<.78?mix(c3,c4,smoothstep(.58,.70,z)):mix(c4,c5,clamp((z-.78)/.25,0.,1.));
float g1=min(fract(x),1.-fract(x))/max(f,1e-4),ln=1.-smoothstep(.35*d,.35*d+1.,g1);float ix=mod(floor(x+.5),5.)<.5?.75:.34;
c=mix(c,h<0.?vec3(.40,.68,.70):vec3(.93,.96,.94),ln*ix*(h<0.?.42:.8));float co=abs(h)*N/max(f,1e-4);c=mix(c,vec3(.95,.97,.95),(1.-smoothstep(.8*d,.8*d+1.,co))*.95);o=vec4(c,1);}`;
const sh=(y,s)=>{const x=g.createShader(y);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw g.getShaderInfoLog(x);return x},P=g.createProgram();
g.attachShader(P,sh(g.VERTEX_SHADER,V));g.attachShader(P,sh(g.FRAGMENT_SHADER,F));g.linkProgram(P);g.useProgram(P);const u=n=>g.getUniformLocation(P,n),U={r:u('r'),m:u('m'),t:u('t'),k:u('k'),d:u('d')};
const still=matchMedia('(prefers-reduced-motion:reduce)');let D=1,vis=true,raf=0,mx=9,my=9,tx=9,ty=9,k=0,tk=0;
const size=()=>{D=Math.min(devicePixelRatio||1,1.5)*q;const b=c.getBoundingClientRect();c.width=Math.round(b.width*D);c.height=Math.round(b.height*D);g.viewport(0,0,c.width,c.height);draw(performance.now())};
let q=1,slow=0,last=0;function draw(now){g.uniform2f(U.r,c.width,c.height);g.uniform2f(U.m,mx,my);g.uniform1f(U.t,0);g.uniform1f(U.k,k);g.uniform1f(U.d,D);g.drawArrays(g.TRIANGLES,0,3)}
function loop(now){raf=0;if(!vis)return;const dt=now-last;last=now;if(dt>45&&dt<400){if(++slow>8&&q>.5){q*=.75;slow=0;size()}}else if(dt<30&&slow)slow--;mx+=(tx-mx)*.12;my+=(ty-my)*.12;k+=(tk-k)*.06;draw(now);if(Math.abs(tk-k)>.004||Math.abs(tx-mx)>.002||Math.abs(ty-my)>.002)raf=requestAnimationFrame(loop)}
const go=()=>{if(!raf&&vis)raf=requestAnimationFrame(loop)};
const hero=c.parentElement,mv=e=>{const b=c.getBoundingClientRect();tx=((e.clientX-b.left)*2-b.width)/b.height;ty=(b.height-(e.clientY-b.top)*2)/b.height;if(k<.02){mx=tx;my=ty}tk=1;go()};
hero.addEventListener('pointermove',mv);hero.addEventListener('pointerdown',mv);hero.addEventListener('pointerleave',()=>{tk=0;go()});hero.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse'){tk=0;go()}});
new IntersectionObserver(e=>{vis=e[0].isIntersecting;go()}).observe(c);new ResizeObserver(size).observe(c);c.classList.add('ok');go()})();
(()=>{const R=matchMedia('(prefers-reduced-motion:reduce)').matches,o=new IntersectionObserver(l=>l.forEach(e=>{const v=e.target;if(v.dataset.stop)return;e.isIntersecting?v.play().catch(()=>{}):v.pause()}),{threshold:.25});
document.querySelectorAll('video').forEach(v=>{const b=v.parentElement.querySelector('button'),s=()=>{b.textContent=v.paused?b.dataset.play:b.dataset.pause};b.hidden=false;v.addEventListener('play',s);v.addEventListener('pause',s);b.onclick=()=>{if(v.paused){delete v.dataset.stop;v.play()}else{v.dataset.stop=1;v.pause()}};if(R)v.dataset.stop=1;s();o.observe(v)})})();
