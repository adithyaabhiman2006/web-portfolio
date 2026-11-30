/* REXER hero field: slow topographic contour lines drawn on the GPU, lit orange around the cursor.
   Purely decorative. Skipped for reduced motion, Save-Data and devices without WebGL (the CSS glow stays). */
(function () {
  'use strict';
  var cv = document.querySelector('[data-hero-gl]');
  if (!cv) return;
  var root = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (navigator.connection && navigator.connection.saveData) return;

  var opts = { alpha: true, antialias: false, premultipliedAlpha: true, depth: false, stencil: false, powerPreference: 'low-power' };
  var gl = cv.getContext('webgl2', opts), v2 = !!gl;
  if (!gl) {
    gl = cv.getContext('webgl', opts) || cv.getContext('experimental-webgl', opts);
    if (!gl || !gl.getExtension('OES_standard_derivatives')) return;
  }

  var head = v2 ? '#version 300 es\nprecision highp float;\nout vec4 o;\n' : '#extension GL_OES_standard_derivatives : enable\nprecision highp float;\n';
  var vsrc = v2 ? '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}' : 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var fsrc = head + [
    'uniform vec2 uRes;uniform float uTime;uniform vec2 uMouse;uniform float uFade;uniform float uSpot;',
    'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);',
    ' return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<4;i++){v+=a*noise(p);p=m*p;a*=.5;}return v;}',
    'void main(){',
    ' vec2 px=gl_FragCoord.xy;',
    ' vec2 uv=px/uRes.y;',
    ' vec2 dm=(px-uMouse)/uRes.y;',
    ' float md=length(dm);',
    ' float spot=exp(-md*md*13.)*uSpot;',
    ' uv-=dm*spot*.22;',                                   /* the cursor gently lenses the terrain */
    ' float t=uTime*.03;',
    ' vec2 q=vec2(fbm(uv*1.25+vec2(0.,t)),fbm(uv*1.25+vec2(3.7,-t*.8)));',
    ' float h=fbm(uv*1.1+q*1.3+vec2(t*.5,0.));',
    ' float lv=h*15.;',
    ' float f=fract(lv);float d=min(f,1.-f);',
    ' float w=fwidth(lv);',
    ' float line=1.-smoothstep(w*.45,w*1.45,d);',
    ' float major=1.-step(.5,mod(floor(lv+.5),5.));',      /* every fifth line is an index contour */
    ' vec2 n=px/uRes;',
    ' float amb=smoothstep(.05,1.,n.y)*(.25+.75*smoothstep(.15,1.,n.x));',
    ' float a=line*(.03+.085*amb+.36*spot)*mix(1.,1.85,major)*uFade;',
    ' vec3 col=mix(vec3(.93,.93,.9),vec3(1.,.47,.28),clamp(spot*1.5+amb*.25,0.,1.));',
    v2 ? ' o=vec4(col*a,a);}' : ' gl_FragColor=vec4(col*a,a);}'
  ].join('\n');

  var compile = function (type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  };
  var prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsrc));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsrc));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
  } catch (e) { if (window.console) console.warn('[REXER] hero field off:', e.message); return; }
  gl.useProgram(prog);
  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {};
  ['uRes', 'uTime', 'uMouse', 'uFade', 'uSpot'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
  gl.clearColor(0, 0, 0, 0);

  var hero = cv.parentElement;
  var touch = !matchMedia('(hover: hover) and (pointer: fine)').matches;
  var dpr = 1, W = 0, H = 0, cap = 1.5;
  var size = function () {
    dpr = Math.min(window.devicePixelRatio || 1, cap);
    var w = Math.max(1, Math.round(cv.clientWidth * dpr)), h = Math.max(1, Math.round(cv.clientHeight * dpr));
    if (w === W && h === H) return;
    W = cv.width = w; H = cv.height = h;
    gl.viewport(0, 0, W, H);
  };

  /* pointer (CSS px inside the hero), eased; touch devices get a slow drifting light instead */
  var tx = 0.78, ty = 0.3, mx = tx, my = ty, spot = 0, spotT = touch ? 0.75 : 0.4, over = false;
  if (!touch) {
    hero.addEventListener('pointermove', function (e) {
      var r = cv.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; over = true; spotT = 1;
    });
    hero.addEventListener('pointerleave', function () { over = false; spotT = 0.35; });
  }

  var running = false, visible = true, t0 = performance.now(), last = 0, fade = 0, started = false, raf = 0;
  var n = 0, sum = 0;
  var frame = function (now) {
    raf = 0;
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (touch && now - last < 31) return;             /* ~30 fps on phones: the field moves slowly anyway */
    /* adaptive quality: if this device can't keep up, drop to 1x pixels once */
    var dt = now - last;
    if (last && dt < 100) { n++; sum += dt; }
    if (n === 90) { if (cap > 1 && sum / n > (touch ? 45 : 22)) { cap = 1; W = 0; } n = 0; sum = 0; }
    last = now;
    size();
    var t = (now - t0) / 1000;
    if (touch || !over) { tx = 0.62 + Math.sin(t * 0.13) * 0.26; ty = 0.34 + Math.cos(t * 0.17) * 0.18; }
    mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
    spot += (spotT - spot) * 0.04;
    fade = Math.min(1, fade + 0.012);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.uRes, W, H);
    gl.uniform1f(U.uTime, t);
    gl.uniform2f(U.uMouse, mx * W, (1 - my) * H);
    gl.uniform1f(U.uFade, fade * fade);
    gl.uniform1f(U.uSpot, spot);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  var setRun = function () {
    var on = started && visible && !document.hidden;
    if (on === running) return;
    running = on;
    if (on && !raf) { t0 = t0 || performance.now(); raf = requestAnimationFrame(frame); }
  };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; setRun(); }, { rootMargin: '80px' }).observe(hero);
  }
  document.addEventListener('visibilitychange', setRun);
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); running = false; cv.classList.remove('is-on'); });

  var start = function () {
    if (started) return;
    started = true;
    size();
    cv.classList.add('is-on');
    root.classList.add('gl-on');
    setRun();
  };
  /* wait for the splash to open, so the GPU isn't busy behind it */
  if (root.classList.contains('intro-run')) {
    window.addEventListener('rexer:intro-out', start, { once: true });
    setTimeout(start, 15000);
  } else if (document.readyState === 'complete') start();
  else {
    window.addEventListener('load', start, { once: true });
    setTimeout(start, 3500);   /* slow connections: images can hold 'load' back for a long time */
  }
})();
