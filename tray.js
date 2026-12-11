// The developing tray (signature). One WebGL quad: a print lies under developer in a tray under the red safelight.
// Scroll develops it (shadows first, like real paper), then the light comes on and it is in colour.
// Touch or move over the liquid to rock it. makeTray(canvas, imgUrl, layout) -> { set(dev, lit) }
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}';
const FS = `precision highp float;
uniform vec2 res;uniform vec4 tray;uniform sampler2D img;uniform float ia,dev,lit,t,s;uniform vec4 rip[8];
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,r=0.;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<4;i++){r+=a*n(p);p=m*p*2.02;a*=.5;}return r;}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float wave(vec2 p){ // liquid height, p in css px from the tray centre
  float w=sin(p.x*.012+t*.6)*.18+sin(p.y*.019-t*.45+p.x*.005)*.14+(fbm(p*.008+vec2(t*.04,-t*.03))-.5)*.5;
  for(int i=0;i<8;i++){vec4 r=rip[i];float age=t-r.z;if(age>0.&&age<5.){float d=length(p-r.xy),k=d-age*170.;
    w+=r.w*3.5*sin(k*.07)*exp(-k*k*.00025)*exp(-age*.9)/(1.+d*.006);}}
  return w;}
void main(){
  vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/s; // css px, top-left origin
  vec2 c=tray.xy+tray.zw*.5,p=px-c,hb=tray.zw*.5;
  float out_=box(p,hb,22.),inn=box(p,hb-14.,12.);
  vec3 L=mix(vec3(.95,.33,.2),vec3(1.,.97,.92),lit);       // safelight red -> room light
  if(out_>0.){float sh=exp(-out_*.045)*.55;gl_FragColor=vec4(0,0,0,sh);return;} // soft shadow on the page
  float g=0.;
  if(inn>0.){ // the tray wall: black plastic, lit rim
    float e=1.-smoothstep(0.,14.,inn),top=smoothstep(-hb.y,hb.y,-p.y);
    vec3 col=vec3(.05,.048,.046)+L*(.05+.18*e*e+.08*top)*mix(.55,.7,lit);
    gl_FragColor=vec4(col+g*.02,1.);return;}
  // liquid surface normal from the height field
  float e=2.,h0=wave(p),hx=wave(p+vec2(e,0)),hy=wave(p+vec2(0,e));
  vec2 nrm=vec2(h0-hx,h0-hy)/e;
  vec2 q=p+nrm*9.; // refraction through a shallow tray: gentle (26 notched the silhouettes on phones)
  // the print: rotated, white border
  float an=-.045,ca=cos(an),sa=sin(an);vec2 r=mat2(ca,-sa,sa,ca)*q;
  vec2 ib=hb-14.;float pw=min(ib.x*.86,ib.y*.86*ia),ph=pw/ia;pw=ph*ia;
  vec2 bd=vec2(pw,ph)+vec2(min(pw,ph)*.07);
  float paper=box(r,bd,1.5);
  // tray floor with ribs, and the print's shadow on it
  float rib=smoothstep(.75,1.,abs(sin(q.x*.11)));
  vec3 flo=(vec3(.06,.058,.055)+vec3(.03)*rib)*(1.-.3*exp(-max(paper,0.)*.08));
  // the print (sampled outside any branch so mipmaps stay valid)
  vec2 uv=r/vec2(pw,ph)*.5+.5;
  vec3 im=texture2D(img,clamp(uv,0.,1.)).rgb;float lum=dot(im,vec3(.3,.59,.11));
  float den=pow(1.-lum,.85);                                         // density the print will reach
  float loc=dev*1.5+(fbm(r*.012+3.)-.5)*.22-.2;                      // uneven developer front
  float em=smoothstep(0.,1.,clamp((loc-(1.-den)*.8)/.5,0.,1.));      // shadows come up first
  vec3 base=vec3(.95,.935,.9);
  float inImg=box(r,vec2(pw,ph),0.);
  vec3 pc=mix(mix(base*(1.-den*em*.96),im,smoothstep(0.,1.,lit)),base,smoothstep(-.7,.7,inImg));
  pc*=.92+.08*smoothstep(-3.,0.,-paper);                             // paper edge
  vec3 col=mix(pc,flo,smoothstep(-.8,.8,paper));                     // soft edge, no stair steps
  col*=L*mix(.5,1.,lit);
  col=mix(col,col*vec3(.98,.95,.86),.25);                  // developer has a faint yellow
  // reflections on the liquid: the lamp, plus soft sheen from the ripples
  vec2 rv=p/hb+nrm*2.6;
  float lamp=exp(-dot(rv-vec2(.42,-.48),(rv-vec2(.42,-.48))*vec2(3.,9.))*3.);
  col+=L*lamp*.32*mix(1.,.35,lit)+L*clamp(dot(nrm,vec2(.6,.8))*2.2,0.,1.)*.13;
  float men=exp(inn*.55);col+=L*men*.22;                   // meniscus along the wall
  gl_FragColor=vec4(col+g*.03,1.);}`;

export function makeTray(cv, url, layout) {
  const opt = { antialias: false, premultipliedAlpha: false, alpha: true }, g = cv.getContext('webgl2', opt) || cv.getContext('webgl', opt); if (!g) throw Error('no webgl');
  const mip = typeof WebGL2RenderingContext !== 'undefined' && g instanceof WebGL2RenderingContext; // NPOT mipmaps: smooth edges when the print is small
  const sh = (k, s) => { const o = g.createShader(k); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(o)); return o; };
  const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
  const U = {}; ['res', 'tray', 'img', 'ia', 'dev', 'lit', 't', 's', 'rip'].forEach(k => U[k] = g.getUniformLocation(p, k));
  const rip = new Float32Array(32), still = false; // full motion always (user rule, 30 Nov)
  let ri = 0, dev = 0, lit = 0, box = [0, 0, 1, 1], visible = false, dirty = true, t0 = performance.now(), tFrozen = 3;
  const now = () => still ? tFrozen : (performance.now() - t0) / 1000;
  function ripple(x, y, a) { const k = ri++ % 8; rip.set([x - box[0] - box[2] / 2, y - box[1] - box[3] / 2, now(), a], k * 4); if (still) { tFrozen += .6; } dirty = true; }
  function size() { const d = Math.min(devicePixelRatio, 1.5), r = cv.getBoundingClientRect(); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); g.viewport(0, 0, cv.width, cv.height); box = layout(r.width, r.height); dirty = true; return d; }
  let dpr = 1;
  return new Promise((ok, no) => {
    const im = new Image(); im.crossOrigin = 'anonymous'; im.onerror = no;
    im.onload = () => {
      const tx = g.createTexture(); g.bindTexture(g.TEXTURE_2D, tx);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, im);
      [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]].forEach(([k, v]) => g.texParameteri(g.TEXTURE_2D, k, v));
      if (mip) g.generateMipmap(g.TEXTURE_2D); g.uniform1i(U.img, 0); g.uniform1f(U.ia, im.width / im.height);
      dpr = size(); addEventListener('resize', () => dpr = size());
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; dirty = true; }).observe(cv);
      // rock the liquid: pointer moves on a laptop, taps and drags on a phone (the page still scrolls)
      let last = 0;
      cv.addEventListener('pointermove', e => { const t = performance.now(); if (t - last < 110) return; last = t; const r = cv.getBoundingClientRect(); ripple(e.clientX - r.left, e.clientY - r.top, e.pointerType === 'mouse' ? .55 : .9); }, { passive: true });
      cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); ripple(e.clientX - r.left, e.clientY - r.top, 1.5); }, { passive: true });
      (function frame() {
        requestAnimationFrame(frame);
        if (!visible || document.hidden || (still && !dirty)) return; dirty = false;
        g.uniform2f(U.res, cv.width, cv.height); g.uniform4f(U.tray, ...box); g.uniform1f(U.s, dpr);
        g.uniform1f(U.dev, dev); g.uniform1f(U.lit, lit); g.uniform1f(U.t, now()); g.uniform4fv(U.rip, rip);
        g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3);
      })();
      ok({ set(d, l) { if (d !== dev || l !== lit) { dev = d; lit = l; dirty = true; } }, ripple });
    };
    im.src = url;
  });
}
