// Scroll-driven film: real photos morph into each other on the GPU, one transition per trade.
// The first <img> stays underneath, so the page works without WebGL or with reduced motion.
(() => {
  const film = document.querySelector('.film');
  if (!film) return;
  const canvas = film.querySelector('canvas'), chapters = [...film.querySelectorAll('.chap')], open = film.querySelector('.open');
  const urls = JSON.parse(film.dataset.photos), mode = { planks: 0, light: 1, drive: 2, cool: 3, arch: 4, ripple: 5, strands: 6, sand: 7 }[film.dataset.fx];
  const gl = still ? null : canvas.getContext('webgl', { antialias: false });
  if (!gl) { film.classList.add('plain'); return; }

  const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0,1);}';
  const FRAG = `precision highp float;varying vec2 v;
uniform sampler2D A,B;uniform vec2 res,sa,sb,mouse;uniform float t,time,mode,zoom,push;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.55+n(p*2.1)*.28+n(p*4.3)*.17;}
vec2 cover(vec2 u,vec2 s){float r=res.x/res.y,q=s.x/s.y;vec2 k=r>q?vec2(1,q/r):vec2(r/q,1);return (u-.5)*k/zoom+.5;}
vec3 a(vec2 u){return texture2D(A,cover(u,sa)).rgb;}
vec3 b(vec2 u){return texture2D(B,cover(u,sb)).rgb;}
void main(){
  vec2 u=v,asp=vec2(res.x/res.y,1);float mid=sin(3.14159*t);vec3 c;
  vec2 d=(u-mouse)*asp;float l=exp(-dot(d,d)*14.)*push;u-=normalize(d+1e-4)/asp*l*.035*sin(length(d)*38.-time*5.);
  if(mode<.5){float k=floor(asp.x*7.),i=floor(u.x*k),s=mod(i,2.)*2.-1.,q=smoothstep(0.,1.,clamp(t*1.7-i/k*.7,0.,1.));
    float y=s>0.?u.y:1.-u.y;float e=q*1.02-y;c=e>0.?b(u+vec2(0,(1.-q)*.25*s)):a(u-vec2(0,q*.25*s));
    float x=fract(u.x*k);c*=1.-.35*mid*(smoothstep(.06,0.,x)+smoothstep(.94,1.,x));c*=1.-.45*smoothstep(.05,0.,abs(e))*mid;}
  else if(mode<1.5){float s=t*1.7-.35;float beam=smoothstep(.42,0.,abs(u.x+(.5-u.y)*.25-s));
    vec3 off=mix(a(u),b(u),smoothstep(.1,-.1,u.x+(.5-u.y)*.25-s));c=off*(1.-.88*mid)+off*beam*mid*vec3(1.1,.95,.76)+vec3(1.,.66,.34)*beam*mid*.07;}
  else if(mode<2.5){float w=mid*.2;vec3 x=vec3(0),y=vec3(0);float j=h(u*res);for(int i=0;i<22;i++){float o=((float(i)+j)/22.-.5)*w;vec2 z=vec2(o*(1.+abs(u.y-.45)*1.5),0);x+=a(u+z+vec2(t*.12,0));y+=b(u+z-vec2((1.-t)*.12,0));}
    c=mix(x,y,smoothstep(.35,.65,t+(u.x-.5)*.25))/22.;}
  else if(mode<3.5){float heat=1.-smoothstep(0.,.8,t);vec2 z=vec2(n(vec2(u.x*9.,u.y*14.-time*1.6))-.5,n(vec2(u.x*7.+4.,u.y*12.-time*1.3))-.5)*(.006*heat+.016*mid);
    float e=smoothstep(-.1,.1,t*1.3-.15-u.y+(fbm(u*4.+time*.1)-.5)*.35);c=mix(a(u+z),b(u+z*.4),e);c+=vec3(.55,.8,1.)*mid*exp(-abs(t*1.3-.15-u.y)*9.)*.35;}
  else if(mode<4.5){vec2 q=(u-vec2(.5,.0))*asp;float r=t*t*2.1*max(asp.x,1.)*.62+.0001,top=r*1.25;float s=q.y>top-r?length(q-vec2(0,top-r))-r:abs(q.x)-r;
    if(t<.001)s=1.;float e=smoothstep(.003,-.003,s);c=mix(a(u)*(1.-.4*t),b((u-.5)*(1.+.22*(1.-t))+.5),e);c+=vec3(.95,.66,.3)*smoothstep(.012,0.,abs(s-.006))*mid;}
  else if(mode<5.5){float r=length((u-.5)*asp),w=t*1.5;float k=exp(-abs(r-w)*7.)*mid;vec2 z=normalize(u-.5+1e-4)*sin((r-w)*42.)*k*.05;c=mix(a(u+z),b(u+z),smoothstep(.12,-.12,r-w+.1));c+=k*.12;}
  else if(mode<6.5){float s=n(vec2(u.x*90.,1.))*.6+n(vec2(u.x*260.,2.))*.4;float wave=sin(u.y*5.+time*.8+s*5.)*.0035+sin(u.y*9.-time*1.1+u.x*6.)*.002;
    float fall=smoothstep(0.,1.,clamp(t*1.8-s*.8,0.,1.));vec2 z=vec2(wave*(1.+mid*7.),0);c=mix(a(u+z+vec2(0,fall*.35)),b(u+z-vec2(0,(1.-fall)*.35)),smoothstep(.35,.65,fall));}
  else{vec2 w=vec2(n(vec2(u.x*8.-time*.4,u.y*18.-time))-.5,0)*.0035;float f=fbm(vec2(u.x*3.-time*.05,u.y*6.))*.55+u.x*.45;float e=t*1.25-.1-f;vec2 z=vec2(.16*mid*smoothstep(-.25,.05,e)*(n(u*vec2(24.,150.))-.2),0);
    c=mix(a(u+w-z),b(u+w),smoothstep(-.02,.05,e));c=mix(c,vec3(.94,.68,.38),smoothstep(.16,0.,abs(e))*mid*(.35+.65*n(u*vec2(60.,340.)+vec2(-time*9.,0))));}
  gl_FragColor=vec4(c,1);}`;

  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['A', 'B', 'res', 'sa', 'sb', 'mouse', 't', 'time', 'mode', 'zoom', 'push'].map(k => [k, gl.getUniformLocation(prog, k)]));
  gl.uniform1i(U.B, 1); gl.uniform1f(U.mode, mode);

  const texture = img => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]].forEach(([k, val]) => gl.texParameteri(gl.TEXTURE_2D, k, val));
    return { t, size: [img.width, img.height] };
  };
  const load = src => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => no(new Error('photo ' + src)); i.src = src; });

  let shots = [], p = 0, shown = 0, seen = true, raf = 0, start = 0, mouse = [.5, .5], aim = [.5, .5], push = 0;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 1.6); canvas.width = canvas.clientWidth * d; canvas.height = canvas.clientHeight * d; gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(U.res, canvas.width, canvas.height); };
  function frame(now) {
    start = start || now;
    shown += (p - shown) * .12;                    // a little inertia, like a camera
    mouse = mouse.map((m, i) => m + (aim[i] - m) * .1); push *= .965;
    const x = shown * (shots.length - 1), i = Math.min(shots.length - 2, Math.floor(x)), f = clamp((x - i - .3) / .4);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shots[i].t); gl.uniform2fv(U.sa, shots[i].size);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shots[i + 1].t); gl.uniform2fv(U.sb, shots[i + 1].size);
    gl.uniform1f(U.t, ease(f)); gl.uniform1f(U.time, (now - start) / 1000 % 600);
    gl.uniform1f(U.zoom, 1.04 + .22 * (1 - ease(clamp((now - start) / 2200))) + shown * .06);
    gl.uniform2fv(U.mouse, mouse); gl.uniform1f(U.push, push);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = seen ? requestAnimationFrame(frame) : 0;
  }
  const play = () => { if (seen && !raf && shots.length) raf = requestAnimationFrame(frame); };
  onProgress(film, v => {
    p = v;
    const x = v * chapters.length, show = (el, o) => { el.style.opacity = o; el.style.visibility = o > .01 ? 'visible' : 'hidden'; };
    show(open, 1 - clamp((x - .32) / .16));
    chapters.forEach((c, i) => { const y = x - i, last = i === chapters.length - 1; show(c, Math.min(clamp((y - .5) / .18), last ? 1 : 1 - clamp((y - 1.2) / .2))); c.style.transform = `translateY(${(1 - clamp((y - .55) / .35)) * 40}px)`; });
  });
  Promise.all(urls.map(load)).then(list => { shots = list.map(texture); size(); canvas.classList.add('on'); play(); }).catch(() => film.classList.add('plain'));
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; play(); }).observe(film);
  addEventListener('resize', size);
  film.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); aim = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]; push = Math.min(1, push + .06); });
})();
