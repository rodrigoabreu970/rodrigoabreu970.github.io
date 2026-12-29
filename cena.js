// Cena da marca: relevo pré-calculado (normais, profundidade, oclusão, sombras) iluminado em tempo real,
// com o monograma RA extrudido por ray marching sobre um campo de distâncias.

const VERT = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;

const FRAG = `#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D tn,td,ts,tl,tf;
uniform vec2 res,ptr;uniform float time,intro,scr;
uniform vec4 cam;   // largura do relevo (em alturas de ecrã), centro x, horizonte y, luz do ponteiro
uniform vec4 logo;  // centro x, centro y, escala, presença
uniform vec3 skyT,skyH,key,amb,fog,city,met,glow,sea;
uniform vec4 fx;    // lado da luz, estrelas, lua, fitas
uniform vec3 fy;    // feixe, exposição, reflexo do metal
out vec4 o;
const float HZ=.70;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}

vec3 ribbons(vec2 p){ // véus de luz: uma borda fina que se desfaz para cima
  vec3 c=vec3(0);
  for(int i=0;i<4;i++){float f=float(i);
    float x=p.x*(.9+.17*f)+f*1.7,y=.20+.075*f+.15*sin(x*1.25+time*.09+f*2.1)+.045*sin(x*3.3-time*.13+f*4.);
    float sl=.19*cos(x*1.25+time*.09+f*2.1),d=(p.y-y)/sqrt(1.+sl*sl*3.);
    float tw=.5+.5*sin(x*1.9+f*2.3+time*.10),w=mix(.05,.24,tw);
    float body=smoothstep(-.004,.004,d)*exp(-max(d,0.)/w*2.6);
    float fio=.80+.20*sin((d/w)*9.+x*3.+f*5.)*ns(vec2(x*2.,f));
    c+=mix(glow,vec3(.45,.66,1.05),.16*f)*(body*fio*.26*(.35+.65*tw)+exp(-abs(d)/.0022)*.34*(.3+.7*tw)+exp(-abs(d)/.02)*.10);}
  return c*smoothstep(1.1,.2,p.y);}

vec3 sky(vec2 p){ // p: x centrado, y acima do horizonte, em alturas de ecrã
  float y=max(p.y,0.);
  vec3 c=mix(skyH,skyT,1.-exp(-y*3.4));
  c+=skyH*.55*exp(-y*9.)*exp(-p.x*p.x*1.1);
  if(fx.y>.01){vec2 g=p*vec2(95.);vec2 id=floor(g);float r=h1(id);if(r>.93){vec2 q=fract(g)-.5-.3*(vec2(h1(id+3.),h1(id+8.))-.5);
    float tw=.65+.35*sin(time*(.6+r)+r*90.);c+=fx.y*tw*vec3(.8,.88,1.)*exp(-dot(q,q)*(70.+500.*h1(id+5.)))*smoothstep(.02,.22,y)*(r-.93)*14.;}}
  if(fx.z>.01){vec2 m=p-vec2(.585,.385);float R=.128,l=length(m);
    if(l<R){vec3 n=vec3(m/R,sqrt(max(0.,1.-l*l/R/R)));float df=clamp(dot(n,normalize(vec3(-.72,.62,.10))),0.,1.);
      float cr=ns(n.xy*5.+3.)*.6+ns(n.xy*13.)*.4;vec3 mc=vec3(.80,.86,1.)*smoothstep(0.,.9,df)*(.50+.60*cr);c=mix(c,skyT*.35+mc*.62,smoothstep(R,R-.004,l)*fx.z);}
    c+=fx.z*vec3(.40,.52,.85)*.16*exp(-max(l-R,0.)*13.)*smoothstep(R-.002,R+.002,l);}
  if(fx.w>.01)c+=ribbons(p)*fx.w;
  if(fy.x>.01){float x=abs(p.x-logo.x);c+=fy.x*glow*(exp(-x*420.)*1.1+exp(-x*34.)*.13+exp(-x*5.)*.05)*(.55+.45*exp(-y*1.4));}
  return c;}

vec3 land(vec2 uv,vec2 p,float m){
  vec3 n=normalize(texture(tn,uv).xyz*2.-1.),D=texture(td,uv).xyz;vec2 S=texture(ts,uv).xy;
  float d=D.x,ao=D.y*D.y;
  vec3 kl=normalize(vec3(mix(-.80,.75,fx.x),.40,-.25));
  float df=clamp(dot(n,kl),0.,1.)*mix(S.x,S.y,fx.x);
  float rock=.80+.36*ns(uv*vec2(420.,300.))*ns(uv*vec2(140.,170.));
  vec3 c=key*df*rock+amb*(ao*(.45+.55*n.y));
  c+=glow*.05*pow(clamp(1.+n.z,0.,1.),2.)*ao;
  // luz do ponteiro: uma lanterna sobre as encostas
  vec2 q=p-ptr;float r2=dot(q,q);c+=cam.w*mix(glow,vec3(1),.35)*clamp(dot(n,normalize(vec3(-q*1.5,-.16))),0.,1.)*exp(-r2*9.)*.85*ao;
  c=mix(c,fog,1.-exp(-d*d*2.6));
  c=mix(c,fog,.55*exp(-max(p.y,0.)*22.)*smoothstep(.15,.7,d));
  c+=city*texture(tl,uv).r*(1.9+.4*sin(time*1.3+uv.x*900.));
  return c;}

float map(vec3 q){vec2 u=q.xy/vec2(2.9,1.45)+.5;float a=texture(tf,u).r,b=abs(q.z)-.135;
  return max(max(a,b),(a+b+.040)*.7071);}
vec3 env(vec3 r){
  vec3 c=mix(skyH*.8,skyT*1.5,smoothstep(-.1,.8,r.y));c=mix(c,sea*.6,smoothstep(.0,-.35,r.y));
  float sd=mix(-1.,1.,fx.x);
  c+=met*(1.35*smoothstep(.10,.0,abs(r.y-.42-.25*r.x*sd))*smoothstep(-.7,.5,r.x*sd)+.40*smoothstep(.35,.95,r.y)+.16*smoothstep(.2,1.,-r.x*sd));
  c+=glow*(1.1*smoothstep(.16,.0,abs(r.y+.18))*smoothstep(.95,.2,abs(r.x))+.35*smoothstep(.55,1.,abs(r.x)));
  vec2 l=ptr*vec2(1.1,1.5);vec2 k=r.xy-l;c+=met*cam.w*1.1*exp(-dot(k,k)*7.);
  c*=fy.z;float sw=(intro*2.6-1.3);c+=met*2.2*exp(-pow((r.x+r.y*.35-sw)*4.5,2.))*step(intro,.999)*(1.-intro);
  return c;}
vec4 mark(vec2 p){
  vec2 q=(p-logo.xy)/logo.z;if(abs(q.x)>1.75||abs(q.y)>1.)return vec4(0);
  float yaw=ptr.x*.30*cam.w+.10*sin(time*.32)-.16*(1.-intro)*2.,pit=-ptr.y*.16*cam.w+.035*sin(time*.41+1.);
  mat2 A=rot(yaw),B=rot(pit);
  vec3 ro=vec3(0,0,-5.2),rd=normalize(vec3(q,5.2));ro.yz=ro.yz*B;rd.yz=rd.yz*B;ro.xz=ro.xz*A;rd.xz=rd.xz*A;
  vec3 iv=1./rd,a=(-vec3(1.32,.62,.15)-ro)*iv,b=(vec3(1.32,.62,.15)-ro)*iv,mi=min(a,b),ma=max(a,b);
  float t=max(max(mi.x,mi.y),mi.z),e=min(min(ma.x,ma.y),ma.z);if(t>e)return vec4(0);
  float d=1.,cl=1.,tc=t,px=1.5/(res.y*logo.z);
  for(int i=0;i<36;i++){d=map(ro+rd*t);if(d<cl){cl=d;tc=t;}if(d<.0012||t>e)break;t+=d*.92;}
  float al=1.;if(t>e){al=1.-smoothstep(0.,px,cl);if(al<=0.)return vec4(0);t=tc;}
  vec3 h=ro+rd*t;vec2 k=vec2(.007,0);
  vec3 n=normalize(vec3(map(h+k.xyy)-map(h-k.xyy),map(h+k.yxy)-map(h-k.yxy),map(h+k.yyx)-map(h-k.yyx)));
  vec3 r=reflect(rd,n);r.xz=A*r.xz;r.yz=B*r.yz;vec3 nw=n;nw.xz=A*nw.xz;nw.yz=B*nw.yz;
  float fr=.55+.45*pow(1.-abs(dot(n,rd)),4.);
  float br=ns(h.xy*vec2(5.,160.))*.05;
  r.y+=br-.02;vec3 c=env(r)*fr;
  c+=met*.42*fy.z*clamp(dot(nw,normalize(vec3(mix(-.6,.6,fx.x),.7,-.6))),0.,1.);
  float face=smoothstep(.9,.99,-n.z);c+=met*.12*face*smoothstep(-.7,.7,h.y+h.x*.25);
  return vec4(c,logo.w*al);}

vec3 scene(vec2 p){ // p relativo ao horizonte, y para cima
  float dep=0.;vec2 uv=vec2((p.x-cam.y)/cam.x+.5,HZ-p.y*2./cam.x);
  vec2 off=ptr*vec2(-.010,.004)*cam.w;
  bool in_=uv.x>.001&&uv.x<.999&&uv.y>.001;
  vec3 c=sky(p);
  if(in_){float d0=texture(td,uv).x;vec2 u2=clamp(uv+off*(1.-d0),.001,.999);float m=texture(ts,u2).z;float a=1.-smoothstep(.12,.40,m);
    if(a>.001)c=mix(c,land(u2,p,m),a);}
  vec4 L=mark(p);c=mix(c,L.rgb,L.a);
  vec2 g=(p-logo.xy)/logo.z;c+=glow*.085*exp(-dot(g*vec2(.9,1.6),g*vec2(.9,1.6))*1.5)*logo.w*(1.-L.a)*(1.+fy.x);
  return c;}

void main(){
  vec2 f=vec2(gl_FragCoord.x-.5*res.x,gl_FragCoord.y)/res.y;
  vec2 p=vec2(f.x,f.y-(1.-cam.z));
  vec2 uv=vec2((p.x-cam.y)/cam.x+.5,HZ-p.y*2./cam.x);
  float w=0.;
  if(p.y<0.){vec2 u=clamp(uv+ptr*vec2(-.010,.004)*cam.w*(1.-texture(td,clamp(uv,.001,.999)).x),.001,.999);w=(uv.y>.995||uv.x<.001||uv.x>.999)?1.:smoothstep(.15,.40,texture(ts,u).z);}
  vec3 c;
  if(w>.5){
    float z=1./max(-p.y,.004);
    vec2 wv=vec2(p.x*z*2.4,z*3.);
    float r=ns(wv+vec2(time*.10,time*.55))+.5*ns(wv*2.3-vec2(time*.2,time*.8))-.75;
    float am=smoothstep(.0,.25,-p.y);
    vec2 q=vec2(p.x+r*.006*(.5+am*2.),-p.y*(1.+.10*am)+r*.020*am+(h1(gl_FragCoord.xy)-.5)*.007*am);
    c=scene(q);
    float fr=mix(.82,.16,smoothstep(0.,.36,-p.y));
    c=mix(sea,c,fr);c+=glow*.05*max(r,0.)*exp(p.y*7.);
  }else c=scene(p);
  c*=fy.y*mix(.45,1.,smoothstep(0.,.55,intro));
  c=c*(1.+c*.12)/(1.+c*.42);c=mix(c,c*c*(3.-2.*c),.18);
  vec2 v=gl_FragCoord.xy/res-.5;c*=1.-dot(v,v)*.42;
  c=pow(max(c,0.),vec3(.4545));
  c+=(h1(gl_FragCoord.xy+fract(time)*61.)-.5)/170.;
  o=vec4(c,1);}`;

// Cada ambiente é o mesmo lugar a outra hora. Cores em espaço linear.
export const TEMAS = {
  escuro:  {skyT:[.0006,.0009,.0022],skyH:[.0085,.013,.030],key:[.56,.68,1.00],amb:[.0085,.012,.025],fog:[.0095,.015,.036],city:[0,0,0],met:[1.0,1.06,1.22],glow:[.08,.24,1.0],sea:[.0006,.0010,.0028],fx:[1,.6,1,0],fy:[0,1.10,1.15]},
  claro:   {skyT:[.44,.55,.74],skyH:[.90,.93,.98],key:[1.15,1.10,1.02],amb:[.34,.41,.54],fog:[.83,.88,.96],city:[0,0,0],met:[.62,.68,.80],glow:[.10,.26,.90],sea:[.40,.52,.68],fx:[0,0,0,0],fy:[0,1.26,.085]},
  suave:   {skyT:[.030,.027,.062],skyH:[.46,.225,.185],key:[1.00,.50,.34],amb:[.044,.040,.074],fog:[.235,.130,.145],city:[.45,.24,.09],met:[1.02,.90,.86],glow:[.70,.30,.38],sea:[.020,.017,.034],fx:[0,.05,0,0],fy:[0,1.0,.80]},
  noturno: {skyT:[.0005,.0007,.0018],skyH:[.0040,.0058,.0150],key:[.040,.056,.105],amb:[.0034,.0048,.0100],fog:[.0034,.0052,.0125],city:[1.9,.80,.22],met:[.50,.56,.70],glow:[.16,.20,.42],sea:[.0005,.0008,.0021],fx:[0,1,0,0],fy:[0,1.15,1.]},
  aurora:  {skyT:[.0008,.0014,.0060],skyH:[.0050,.0140,.055],key:[.11,.28,1.0],amb:[.0065,.0150,.044],fog:[.0055,.0155,.060],city:[.50,.28,.14],met:[.92,1.02,1.30],glow:[.07,.27,1.25],sea:[.0006,.0015,.0068],fx:[1,.7,0,1],fy:[.7,1.12,1.10]},
};
const VETORES = ['skyT','skyH','key','amb','fog','city','met','glow','sea','fx','fy'];

// Campo de distâncias do monograma, calculado uma vez a partir do traçado vetorial.
function campo(W = 384, H = 192) {
  const s = 2.5 / 1398.6, pt = (x, y) => [(x - 699.3) * s, (290 - y) * s];
  const arco = (cx, cy, r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return pt(cx + r * Math.sin(t), cy - r * Math.cos(t)); });
  const P = Math.PI, formas = [
    [pt(0, 0), ...arco(490, 180, 180, 0, P, 28), pt(443, 360), pt(706, 580), pt(493, 580), pt(175, 265), ...arco(490, 180, 85, P, 0, 20), pt(92, 95)],
    [[1000, 0], [1398.6, 580], [1276, 580], [1000, 178.5], [758, 530], [675, 473]].map(p => pt(...p)),
    [[985, 475], [1109, 475], [1181, 580], [1057, 580]].map(p => pt(...p)),
  ];
  const d = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = ((i + .5) / W - .5) * 2.9, y = ((j + .5) / H - .5) * 1.45; let m = 9, dentro = false;
    for (const f of formas) { let c = false;
      for (let a = 0, b = f.length - 1; a < f.length; b = a++) {
        const [ax, ay] = f[a], [bx, by] = f[b], ex = bx - ax, ey = by - ay, l = ex * ex + ey * ey; if (l < 1e-12) continue;
        const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / l)); m = Math.min(m, Math.hypot(x - ax - t * ex, y - ay - t * ey));
        if ((ay > y) !== (by > y) && x < ex * (y - ay) / ey + ax) c = !c; }
      if (c) dentro = true; }
    d[j * W + i] = dentro ? -m : m; }
  return { d, W, H };
}

export async function criarCena(canvas, { base = '/media/', preservar = false } = {}) {
  const g = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: preservar });
  if (!g) return null;
  const img = n => new Promise((r, x) => { const i = new Image(); i.onload = () => r(i); i.onerror = x; i.decoding = 'async'; i.src = base + n; });
  const mapas = await Promise.all(['relevo-n.webp', 'relevo-d.webp', 'relevo-s.webp', 'relevo-l.webp'].map(img));
  const prog = g.createProgram();
  for (const [t, s] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); g.attachShader(prog, h); if (preservar && !g.getShaderParameter(h, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(h)); }
  g.linkProgram(prog); if (!g.getProgramParameter(prog, g.LINK_STATUS)) return null;
  g.useProgram(prog);
  const U = new Proxy({}, { get: (c, k) => c[k] ??= g.getUniformLocation(prog, k) });
  const tex = (i, nome, f) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); f(); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); g.uniform1i(U[nome], i); };
  g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE);
  ['tn', 'td', 'ts', 'tl'].forEach((n, i) => tex(i, n, () => g.texImage2D(g.TEXTURE_2D, 0, g.RGB8, g.RGB, g.UNSIGNED_BYTE, mapas[i])));
  const c = campo(); tex(4, 'tf', () => g.texImage2D(g.TEXTURE_2D, 0, g.R16F, c.W, c.H, 0, g.RED, g.FLOAT, c.d));
  const cor = {}; const usar = t => { for (const k of VETORES) cor[k] = [...t[k]]; };
  usar(TEMAS.escuro);
  return { gl: g, cor, usar,
    misturar(a, b, t) { for (const k of VETORES) cor[k] = a[k].map((v, i) => v + (b[k][i] - v) * t); },
    desenhar({ w, h, time = 0, ptr = [0, 0], cam, logo, intro = 1, scr = 0 }) {
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } g.viewport(0, 0, w, h);
      g.uniform2f(U.res, w, h); g.uniform2f(U.ptr, ...ptr); g.uniform1f(U.time, time); g.uniform1f(U.intro, intro); g.uniform1f(U.scr, scr);
      g.uniform4f(U.cam, ...cam); g.uniform4f(U.logo, ...logo);
      for (const k of VETORES) g['uniform' + cor[k].length + 'f'](U[k], ...cor[k]);
      g.drawArrays(g.TRIANGLES, 0, 3); } };
}
