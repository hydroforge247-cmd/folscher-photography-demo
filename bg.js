// Living darkroom: one fixed WebGL layer behind the page. Dark sections get slow safelight leaks (no grain),
// paper sections get fibre-paper texture with a deckled edge where they meet. Night mode turns paper red-black.
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}';
const FS = `precision highp float;
uniform vec2 res;uniform float t,night,scroll,top,vh;uniform float ys[9];uniform float ms[9];
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;mat2 r=mat2(.8,.6,-.6,.8);for(int i=0;i<4;i++){s+=a*n(p);p=r*p*2.03;a*=.5;}return s;}
void main(){vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);vec2 pg=vec2(px.x,px.y+top);vec2 uv=pg/vh;  // px: canvas, pg: page. (11 Dec, user: smoke looked off on phones) the smoke is painted on the page and drifts by itself, so a phone's scroll never drags it out of step
  float mood=ms[0];
  for(int i=1;i<9;i++){if(px.y>ys[i])mood=ms[i];}  // straight cut: the film perforations in CSS draw the edge
  float g=0.;
  // darkroom: deep brown-black with drifting safelight
  vec2 q=uv*1.6+vec2(t*.012,0.);float l=fbm(q+fbm(q*1.3+t*.02));
  vec3 dark=vec3(.083,.066,.055)+vec3(.30,.07,.03)*pow(smoothstep(.45,.85,l),2.)*.55;
  dark+=g*.035;
  // paper: warm fibre base with long fibres and faint light leak
  vec3 paper=vec3(.949,.922,.874)-vec3(.02)*fbm(pg*.004)+g*.022;
  vec3 red=vec3(.11,.045,.035)+vec3(.22,.04,.02)*smoothstep(.4,.9,l)+g*.03;
  // day (11 Dec, user: day was far too dark): the darkroom becomes a sunlit studio wall; night is unchanged
  vec3 day=vec3(.985,.972,.948)+vec3(.012,.008,-.004)*smoothstep(.35,.9,l)-vec3(.018,.02,.022)*fbm(uv*3.)+g*.012;
  vec3 col=mood<.5?mix(day,dark,night):mix(paper,red,night);
  gl_FragColor=vec4(col,1.);}`;

export function makeBg(cv, sections) {
  const g = cv.getContext('webgl', { antialias: false, alpha: false }); if (!g) throw Error('no webgl');
  const sh = (k, s) => { const o = g.createShader(k); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(o)); return o; };
  const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const u = k => g.getUniformLocation(p, k), U = { res: u('res'), t: u('t'), night: u('night'), scroll: u('scroll'), top: u('top'), vh: u('vh'), ys: u('ys'), ms: u('ms') };
  const ms = new Float32Array(9), ys = new Float32Array(9); let night = 0, want = 0;
  const S = .5; // render at half size: grain and leaks are soft anyway
  // (11 Dec, user: the fill jolted over the film lines) the canvas scrolls with the page and is only moved when it would run out,
  // so section boundaries are drawn in page coordinates and stay glued to the CSS perforations; M = spare canvas above and below the screen
  const M = .35; let T = -1, H = 0, VH = 0; // VH: steady height, the phone's address bar changes innerHeight while scrolling
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    VH = Math.max(VH, innerHeight); const vh = VH, end = sections[sections.length - 1].getBoundingClientRect().bottom + scrollY;
    const nh = Math.min(Math.round(vh * (1 + 2 * M)), Math.floor(end));
    if (nh !== H) { H = nh; cv.style.height = H + 'px'; T = -1; }
    if (T < 0 || scrollY < T || scrollY + vh > T + H) { T = Math.round(Math.max(0, Math.min(scrollY - vh * M, end - H))); cv.style.transform = `translateY(${T}px)`; }
    const w = Math.round(innerWidth * S), h = Math.round(H * S);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; g.viewport(0, 0, w, h); }
    ys.fill(1e5); ms.fill(0);
    sections.forEach((s, i) => { if (i < 9) { ys[i] = i ? (s.getBoundingClientRect().top + scrollY - T) * S : -1e5; ms[i] = s.classList.contains('paper') ? 1 : 0; } });
    want = document.documentElement.classList.contains('safe') ? 1 : 0; night += (want - night) * .12;
    g.uniform2f(U.res, w, h); g.uniform1f(U.t, (now / 1000) % 3600); g.uniform1f(U.night, night); g.uniform1f(U.scroll, scrollY * S); g.uniform1f(U.top, T * S); g.uniform1f(U.vh, vh * S);
    g.uniform1fv(U.ys, ys); g.uniform1fv(U.ms, ms); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  requestAnimationFrame(frame);
}
