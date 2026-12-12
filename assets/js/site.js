/* ym. portfolio v2 — rendering + motion.
   Everything is readable without JS, without WebGL and with reduced motion. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var G = window.gsap, ST = window.ScrollTrigger;
  var MOTION = !RM && !!G && !!ST;

  /* ================= always-on UI ================= */
  // IST clock
  var clock = $('#clock');
  function tick() {
    try {
      clock.textContent = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()) + ' IST';
    } catch (e) { clock.textContent = 'IST'; }
  }
  if (clock) { tick(); setInterval(tick, 20000); }

  // mobile menu
  var menuBtn = $('.dock-menu'), menu = $('#menu');
  function setMenu(open) {
    if (!menuBtn) return;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menu.hidden = !open;
    $('span', menuBtn).textContent = open ? 'Close' : 'Menu';
    if (open) { var f = $('a', menu); f && f.focus(); }
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () { setMenu(menu.hidden); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
  }

  // copy email
  var toast = $('#toast'), tt;
  function say(m) { toast.textContent = m; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove('show'); }, 2400); }
  function legacyCopy(t) {
    var a = d.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0';
    d.body.appendChild(a); a.select(); var ok = false; try { ok = d.execCommand('copy'); } catch (e) {} d.body.removeChild(a); return ok;
  }
  $$('button[data-email]').forEach(function (b) {
    var label = $('.copy-label', b);
    function done(ok) {
      if (!ok) { say('Couldn’t copy. Opening your mail app.'); location.href = 'mailto:' + b.dataset.email; return; }
      say('Copied ' + b.dataset.email);
      if (MOTION && G.plugins && window.ScrambleTextPlugin) {
        G.killTweensOf(label);
        G.to(label, { duration: 0.5, overwrite: true, scrambleText: { text: 'Copied', chars: '01', speed: 0.6 } });
        G.to(label, { duration: 0.5, delay: 1.8, scrambleText: { text: 'Copy', chars: '01', speed: 0.6 } });
      } else { label.textContent = 'Copied'; setTimeout(function () { label.textContent = 'Copy'; }, 1800); }
    }
    b.addEventListener('click', function () {
      var t = b.dataset.email;
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(function () { done(true); }, function () { done(legacyCopy(t)); });
      else done(legacyCopy(t));
    });
  });

  /* ================= player: "My song" (Spotify-style mini player) ================= */
  var song = $('#song'), songBtn = $('#songBtn'), player = $('#player');
  if (song && songBtn && player) {
    var seek = $('#plSeek'), cur = $('#plCur'), dur = $('#plDur');
    var START = +song.dataset.start || 0;   // first play starts here (data-start, seconds) and the loop returns here
    var started = false, missing = false, dragging = false, wantPlay = false;
    var fmt = function (s) { if (!isFinite(s)) return '-:--'; s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); };
    var known = function () { return isFinite(song.duration) && song.duration > 0; };
    var setPlaying = function (on) {
      songBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      songBtn.setAttribute('aria-label', (on ? 'Pause' : 'Play') + ' my song');
      player.classList.toggle('playing', on);
    };
    var paint = function (time) {
      var d = known() ? song.duration : 0;
      cur.textContent = fmt(time);
      if (d) {
        seek.value = Math.floor(time);
        seek.style.setProperty('--p', (time / d * 100).toFixed(2) + '%');
        seek.setAttribute('aria-valuetext', fmt(time) + ' of ' + fmt(d));
      }
    };
    var toStart = function () { if (known() && START < song.duration) { try { song.currentTime = START; } catch (e) {} } };
    song.volume = 0.6;
    var onLength = function () {
      missing = false; player.classList.remove('missing');
      if (known()) { seek.max = Math.floor(song.duration); seek.disabled = false; }
      else seek.disabled = true;          // length unknown (streamed): no seeking, no bogus times
      dur.textContent = fmt(song.duration);
      if (!started) toStart();
      paint(song.currentTime);
    };
    song.addEventListener('loadedmetadata', onLength);
    song.addEventListener('durationchange', function () { if (song.readyState >= 1) onLength(); });
    song.addEventListener('loadeddata', onLength);
    song.addEventListener('canplay', function () { if (known() && seek.disabled && !missing) onLength(); });
    song.addEventListener('timeupdate', function () {
      if (known() && seek.disabled && !missing) onLength();   // length arrived late: fill in total time + enable seeking
      if (!dragging) paint(song.currentTime);
    });
    song.addEventListener('play', function () { setPlaying(true); });
    song.addEventListener('pause', function () { setPlaying(false); });
    song.addEventListener('playing', function () { started = true; });
    song.addEventListener('ended', function () { toStart(); var p = song.play(); if (p && p.catch) p.catch(function () {}); });
    song.addEventListener('error', function () {
      missing = true; setPlaying(false); player.classList.add('missing');
      seek.disabled = true; dur.textContent = '-:--';
      if (wantPlay) say('Song file not found: add assets/audio/my-song.mp3');
    });
    songBtn.addEventListener('click', function () {
      if (missing) { say('Song file not found: add assets/audio/my-song.mp3'); return; }
      if (song.paused) {
        wantPlay = true;
        if (!started && song.readyState >= 1) toStart();
        var p = song.play(); if (p && p.catch) p.catch(function () { setPlaying(false); });
      } else song.pause();
    });
    // the audio may have loaded (or failed) before this script ran: catch up now
    if (song.error) { missing = true; player.classList.add('missing'); seek.disabled = true; dur.textContent = '-:--'; }
    else if (song.readyState >= 1) onLength();
    // seeking: drag, click or arrow keys on the bar
    seek.addEventListener('input', function () {
      dragging = true; started = true;
      var v = +seek.value; cur.textContent = fmt(v);
      seek.style.setProperty('--p', (v / (known() ? song.duration : 1) * 100).toFixed(2) + '%');
    });
    seek.addEventListener('change', function () {
      dragging = false;
      try { song.currentTime = +seek.value; } catch (e) {}
      paint(+seek.value);
    });
  }

  /* ================= dithered art (static, generated once) ================= */
  function bayer4(x, y) { var m = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; return (m[(y & 3) * 4 + (x & 3)] + 0.5) / 16; }
  function hex(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  var PAL = {
    sun:  ['#eef9f2', '#c4efd3', '#6bf0a8', '#2fd69a'],
    rise: ['#0a1613', '#134531', '#2fd69a', '#6bf0a8'],
    mint: ['#0f201b', '#18503b', '#2fd69a', '#6bf0a8'],
    gold: ['#0f201b', '#4d4216', '#d9a92a', '#ffce3a'],
    pink: ['#0f201b', '#4f2038', '#d6538f', '#ff6fae'],
    teal: ['#0f201b', '#154645', '#2bb3a6', '#7fe8dc']
  };
  var SCENES = {
    sun:  { pal: 'sun',  blobs: [[0.5, 0.5, 0.36, 1]], streak: 0.5 },
    rise: { pal: 'rise', blobs: [[0.5, 1.05, 0.55, 1.1]], streak: 0 },
    mint: { pal: 'mint', blobs: [[0.3, 0.4, 0.35, 1], [0.78, 0.72, 0.3, 0.8]], streak: 0.35 },
    sun2: { pal: 'gold', blobs: [[0.62, 0.38, 0.4, 1], [0.2, 0.85, 0.25, 0.6]], streak: 0.35 },
    pink: { pal: 'pink', blobs: [[0.4, 0.6, 0.38, 1], [0.85, 0.2, 0.22, 0.7]], streak: 0.35 },
    teal: { pal: 'teal', blobs: [[0.7, 0.5, 0.42, 1], [0.15, 0.2, 0.2, 0.6]], streak: 0.35 },
    mix:  { pal: 'mint', blobs: [[0.25, 0.5, 0.3, 1], [0.6, 0.5, 0.3, 0.9], [0.92, 0.5, 0.25, 0.8]], streak: 0.5 }
  };
  function ditherArt(cv) {
    var key = cv.dataset.dither; if (key === 'sun' && cv.closest('.panel')) key = 'sun2';
    var sc = SCENES[key] || SCENES.mint, pal = PAL[sc.pal].map(hex);
    var W = 120, H = cv.classList.contains('rise') ? 40 : 80;
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d'), img = ctx.createImageData(W, H), px = img.data;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var u = x / W, v = y / H, val = 0;
      sc.blobs.forEach(function (b) { var dx = (u - b[0]) * (W / H), dy = v - b[1]; val += b[3] * Math.exp(-(dx * dx + dy * dy) / (b[2] * b[2])); });
      // horizontal streaks, like a long exposure through a scanner
      if (sc.streak) val *= 1 - sc.streak * 0.5 * (0.5 + 0.5 * Math.sin(y * 0.9 + Math.sin(y * 0.13) * 3));
      val = Math.min(1, val);
      var lvl = Math.min(3, Math.floor(val * 3 + bayer4(x, y)));
      var c = pal[lvl], i = (y * W + x) * 4;
      px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  $$('canvas[data-dither]').forEach(ditherArt);

  /* ================= LED raster numerals ================= */
  // Render text in Tiny5, find its design-pixel unit, and redraw it as a lit cell matrix.
  var glyphCache = {};
  function bitmap(text) {
    if (glyphCache[text]) return glyphCache[text];
    var F = 96, c = d.createElement('canvas'), x = c.getContext('2d');
    x.font = F + 'px Tiny5'; var w = Math.ceil(x.measureText(text).width) + 8;
    c.width = w; c.height = Math.ceil(F * 1.3);
    x.font = F + 'px Tiny5'; x.textBaseline = 'top'; x.fillStyle = '#000'; x.fillText(text, 4, 4);
    var data = x.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height;
    var on = function (i, j) { return data[(j * W + i) * 4 + 3] > 128; };
    // smallest horizontal run = one design pixel
    var unit = 999;
    for (var j = 0; j < H; j += 3) { var run = 0; for (var i = 0; i < W; i++) { if (on(i, j)) run++; else { if (run > 2 && run < unit) unit = run; run = 0; } } }
    if (unit === 999) unit = F / 8;
    var minX = W, minY = H, maxX = 0, maxY = 0;
    for (j = 0; j < H; j++) for (i = 0; i < W; i++) if (on(i, j)) { if (i < minX) minX = i; if (i > maxX) maxX = i; if (j < minY) minY = j; if (j > maxY) maxY = j; }
    var cols = Math.round((maxX - minX + 1) / unit), rows = Math.round((maxY - minY + 1) / unit), grid = [];
    for (var r = 0; r < rows; r++) { grid[r] = []; for (var q = 0; q < cols; q++) grid[r][q] = on(Math.min(W - 1, Math.floor(minX + (q + 0.5) * unit)), Math.min(H - 1, Math.floor(minY + (r + 0.5) * unit))); }
    return (glyphCache[text] = { cols: cols, rows: rows, grid: grid });
  }
  function drawRaster(cv, text) {
    var bm = bitmap(text), color = cv.dataset.color || '#6bf0a8';
    var cell = +cv.dataset.cell || 0;
    if (!cell) {
      var avail = cv.parentElement.clientWidth || 300;
      if (cv.dataset.fit) {
        var gut = parseFloat(getComputedStyle(root).getPropertyValue('--gut')) || 40;
        if (cv.parentElement === d.body || cv.parentElement.tagName === 'FOOTER') avail -= gut * 2;
        cell = Math.floor(Math.min(avail / (bm.cols + 2), window.innerHeight * 0.42 / (bm.rows + 2)));
      } else cell = Math.max(6, Math.min(24, Math.floor(avail * 0.9 / (bm.cols + 1))));
      if (cv.closest('.g-num')) cell = Math.max(6, Math.min(cell, window.innerWidth < 820 ? 14 : 22));
    }
    var pad = 1, dpr = Math.min(2, window.devicePixelRatio || 1);
    var cw = (bm.cols + pad * 2) * cell, ch = (bm.rows + pad * 2) * cell;
    if (cv.dataset.w != cw || cv.dataset.h != ch) {
      cv.width = cw * dpr; cv.height = ch * dpr; cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
      cv.dataset.w = cw; cv.dataset.h = ch;
    }
    var x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, cw, ch);
    var gap = Math.max(1, Math.round(cell * 0.16)), s = cell - gap;
    for (var r = 0; r < bm.rows; r++) for (var q = 0; q < bm.cols; q++) {
      x.globalAlpha = bm.grid[r][q] ? 1 : 0.07; x.fillStyle = color;
      x.fillRect((q + pad) * cell, (r + pad) * cell, s, s);
    }
    x.globalAlpha = 1;
  }
  var rasters = $$('canvas[data-raster]');
  function drawAll() { rasters.forEach(function (cv) { drawRaster(cv, cv.dataset.raster); }); }
  // roll digits like an odometer, then settle on the real value
  function rollRaster(cv, dur) {
    var final = cv.dataset.raster, steps = Math.round((dur || 1.2) * 18), n = 0;
    var pool = /\d/.test(final) ? '0123456789' : 'ABCDEFGHKMNPRSTWXYZ';
    clearInterval(cv._roll);
    var iv = cv._roll = setInterval(function () {
      n++;
      var settled = Math.floor((n / steps) * final.length);
      var t = final.split('').map(function (ch, i) { return i < settled || !/[0-9A-Z]/.test(ch) ? ch : pool[Math.floor(Math.random() * pool.length)]; }).join('');
      drawRaster(cv, n >= steps ? final : t);
      if (n >= steps) clearInterval(iv);
    }, 1000 / 18);
  }
  var fontsReady = d.fonts && d.fonts.load ? Promise.all([d.fonts.load('96px Tiny5'), d.fonts.ready]) : Promise.resolve();
  fontsReady.then(drawAll);
  var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { glyphCache = {}; drawAll(); }, 150); });

  /* ================= hero: dithered WebGL field ================= */
  var field = $('#field'), fieldState = { visible: true, mx: 0.7, my: 0.4, tx: 0.7, ty: 0.4 };
  (function initField() {
    if (!field) return;
    var gl = field.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
    if (!gl) return; // CSS gradient stays as the fallback
    var vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    var fs = [
      'precision mediump float;',
      'uniform vec2 R;uniform float T;uniform vec2 M;',
      'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
      'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}',
      'float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}',
      'float b4(vec2 a){return b2(.5*a)*.25+b2(a);}',
      'void main(){',
      ' vec2 uv=gl_FragCoord.xy/R; float asp=R.x/R.y; float v=0.;',
      ' float hz=.58;',
      ' if(uv.y<hz){',
      '  float dep=.22/(hz-uv.y);',
      '  vec2 w=vec2((uv.x-.5)*asp*dep*1.6, dep+T*.12);',
      '  float hgt=fbm(w*1.3);',
      '  float rows=smoothstep(.9,1.,fract(w.y*3.))*.35;',
      '  float fog=exp(-dep*.55);',
      '  v=(pow(hgt,1.6)*1.5+rows)*fog;',
      ' } else {',
      '  v=fbm(vec2(uv.x*asp*2.,uv.y*3.)+T*.02)*.18;',
      ' }',
      ' v+=exp(-abs(uv.y-hz)*28.)*.55;',
      ' float sx=fract(T*.045)*1.4-.2; v+=exp(-pow((uv.x-sx)*asp*9.,2.))*.45*smoothstep(.0,.6,1.-uv.y);',
      ' vec2 m=(uv-M)*vec2(asp,1.); v+=exp(-dot(m,m)*7.)*.5;',
      ' v*=mix(.35,1.,smoothstep(.15,.75,uv.x)*.6+smoothstep(.95,.35,uv.y)*.4+(1.-uv.y)*.2);',
      ' v=clamp(v,0.,1.);',
      ' float q=floor(v*3.+b4(gl_FragCoord.xy)-.15); q=clamp(q,0.,3.);',
      ' vec3 c0=vec3(.039,.086,.075),c1=vec3(.07,.24,.18),c2=vec3(.18,.84,.6),c3=vec3(.42,.94,.66);',
      ' vec3 c=q<.5?c0:q<1.5?c1:q<2.5?c2:c3;',
      ' c*=mod(gl_FragCoord.x,2.)<1.?1.:.72;',
      ' gl_FragColor=vec4(c,1.);',
      '}'].join('\n');
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; }
    var v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs); if (!v || !f) return;
    var pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uR = gl.getUniformLocation(pr, 'R'), uT = gl.getUniformLocation(pr, 'T'), uM = gl.getUniformLocation(pr, 'M');
    var SCALE = 3; // one dither cell = 3 CSS px, upscaled crisp
    field.style.imageRendering = 'pixelated';
    function size() {
      var w = Math.ceil(field.clientWidth / SCALE), hh = Math.ceil(field.clientHeight / SCALE);
      if (field.width !== w || field.height !== hh) { field.width = w; field.height = hh; gl.viewport(0, 0, w, hh); }
    }
    size(); window.addEventListener('resize', size);
    var t0 = performance.now(), last = 0;
    function frame(now) {
      if (fieldState.visible && !d.hidden && now - last > 33) {
        last = now;
        fieldState.mx += (fieldState.tx - fieldState.mx) * 0.08; fieldState.my += (fieldState.ty - fieldState.my) * 0.08;
        gl.uniform2f(uR, field.width, field.height);
        gl.uniform1f(uT, RM ? 8 : (now - t0) / 1000);
        gl.uniform2f(uM, fieldState.mx, fieldState.my);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (!RM) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    if (!RM) {
      var hero = $('.hero');
      hero.addEventListener('pointermove', function (e) {
        var r = hero.getBoundingClientRect();
        fieldState.tx = (e.clientX - r.left) / r.width; fieldState.ty = 1 - (e.clientY - r.top) / r.height;
      });
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { fieldState.visible = es[0].isIntersecting; }).observe(hero);
    }
  })();

  /* ================= hero: glitching pixel robot (original design) ================= */
  (function initRobot() {
    var cv = $('#robot'); if (!cv) return;
    var W = 34, H = 40, ctx = cv.getContext('2d');
    var COL = { lit: '#6bf0a8', mid: '#2fd69a', dim: '#17573e', deep: '#0d2a20', visor: '#050c0a', sun: '#ffce3a', pink: '#ff6fae' };
    var st = { lookX: 0, lookY: 0, tx: 0, ty: 0, blink: 0, nextBlink: 2.5, glitch: 0, nextGlitch: 1.8, bands: [], noise: [], shift: 0 };
    // body cell shade: light comes from top-left, Bayer-dithered between tones
    function shade(x, y, x0, x1, y0, y1) {
      var u = (x - x0) / Math.max(1, x1 - x0), v = (y - y0) / Math.max(1, y1 - y0);
      var lvl = 1 - (u * 0.65 + v * 0.35);
      var b = bayer4(x, y);
      return lvl + b * 0.35 > 0.95 ? COL.lit : lvl + b * 0.35 > 0.55 ? COL.mid : lvl + b * 0.35 > 0.3 ? COL.dim : COL.deep;
    }
    function build(t) {
      var g = []; for (var y = 0; y < H; y++) { g[y] = []; for (var x = 0; x < W; x++) g[y][x] = null; }
      function rect(x0, y0, x1, y1, f) { for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) if (g[y]) g[y][x] = typeof f === 'function' ? f(x, y) : f; }
      function box(x0, y0, x1, y1) { rect(x0, y0, x1, y1, function (x, y) { return shade(x, y, x0, x1, y0, y1); }); }
      // antenna
      var pulse = 0.5 + 0.5 * Math.sin(t * 3);
      rect(16, 3, 17, 6, COL.dim);
      rect(15, 0, 18, 2, pulse > 0.5 ? COL.sun : '#b8901f');
      // head + ears
      box(6, 7, 27, 21);
      rect(3, 11, 5, 17, COL.dim); rect(28, 11, 30, 17, COL.dim);
      rect(4, 12, 4, 16, COL.mid); rect(29, 12, 29, 16, COL.mid);
      // visor
      rect(8, 10, 25, 16, COL.visor);
      // eyes (follow pointer, blink)
      var ex = Math.round(st.lookX * 2), ey = Math.round(st.lookY * 1);
      var eh = st.blink > 0 ? 0 : 2;
      [[11, 'L'], [20, 'R']].forEach(function (e) {
        var x0 = e[0] + ex, y0 = 12 + ey;
        if (eh) rect(x0, y0, x0 + 2, y0 + eh, COL.lit); else rect(x0, y0 + 1, x0 + 2, y0 + 1, COL.mid);
      });
      // mouth grille
      for (var x = 12; x <= 21; x += 2) rect(x, 19, x, 19, COL.visor);
      // neck
      rect(14, 22, 19, 23, COL.deep); rect(15, 22, 18, 22, COL.dim);
      // torso + arms
      box(7, 24, 26, 37);
      box(2, 25, 5, 34); box(28, 25, 31, 34);
      rect(2, 35, 5, 36, COL.dim); rect(28, 35, 31, 36, COL.dim);
      // chest panel with status lights
      rect(10, 27, 23, 33, COL.visor);
      var lights = [COL.pink, COL.sun, COL.lit, COL.mid];
      for (var i = 0; i < 4; i++) { var on = Math.floor(t * 2 + i * 1.7) % 3 !== 0; rect(12 + i * 3, 29, 13 + i * 3, 30, on ? lights[i] : COL.deep); }
      // waist + legs stub
      rect(10, 38, 23, 39, COL.dim); rect(12, 38, 21, 38, COL.mid);
      // dark one-cell outline so the robot reads against the bright field
      var o = []; for (var yy = 0; yy < H; yy++) { o[yy] = g[yy].slice(); }
      for (var y2 = 0; y2 < H; y2++) for (var x2 = 0; x2 < W; x2++) {
        if (g[y2][x2]) continue;
        for (var k = 0; k < 4; k++) {
          var nx = x2 + [1, -1, 0, 0][k], ny = y2 + [0, 0, 1, -1][k];
          if (g[ny] && g[ny][nx] && g[ny][nx] !== 'edge') { o[y2][x2] = COL.visor; break; }
        }
      }
      return o;
    }
    var dpr = Math.min(2, window.devicePixelRatio || 1), cell = 10;
    function size() {
      var h = cv.clientHeight || 400; cell = h / H;
      cv.width = Math.round(W * cell * dpr); cv.height = Math.round(H * cell * dpr);
    }
    size(); window.addEventListener('resize', size);
    function draw(t) {
      var g = build(t), c = cell * dpr, gap = Math.max(1, Math.round(c * 0.14)), s = c - gap;
      ctx.clearRect(0, 0, cv.width, cv.height);
      var bob = RM ? 0 : Math.round(Math.sin(t * 1.4) * 0.6);
      // row tear offsets while glitching
      var off = []; for (var y = 0; y < H; y++) off[y] = 0;
      if (st.glitch > 0) st.bands.forEach(function (b) { for (var y = b.y; y < b.y + b.h && y < H; y++) off[y] = b.dx; });
      function plot(color, dx, alpha) {
        ctx.globalAlpha = alpha;
        for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
          var col = g[y][x]; if (!col) continue;
          var X = x + off[y] + dx, Y = y + bob;
          if (X < 0 || X >= W || Y < 0 || Y >= H) continue;
          ctx.fillStyle = color || col; ctx.fillRect(X * c, Y * c, s, s);
        }
      }
      if (st.glitch > 0) { plot(COL.pink, -1, 0.55); plot(COL.sun, 1, 0.35); }
      plot(null, 0, 1);
      // scan line sweeping down the robot
      var sy = Math.floor((t * 9) % (H + 10)) - 5;
      ctx.globalAlpha = 0.35; ctx.fillStyle = COL.lit;
      for (var x = 0; x < W; x++) if (sy >= 0 && sy < H && g[sy][x]) ctx.fillRect(x * c, (sy + bob) * c, s, s);
      // noise blocks
      if (st.glitch > 0) st.noise.forEach(function (n) { ctx.globalAlpha = 0.8; ctx.fillStyle = n.c; ctx.fillRect(n.x * c, n.y * c, n.w * c - gap, s); });
      ctx.globalAlpha = 1;
    }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function startGlitch(keep) {
      if (!keep) st.glitch = rnd(0.18, 0.45);
      st.bands = []; var n = Math.floor(rnd(2, 5));
      for (var i = 0; i < n; i++) st.bands.push({ y: Math.floor(rnd(0, H - 3)), h: Math.floor(rnd(1, 5)), dx: Math.round(rnd(-4, 4)) || 2 });
      st.noise = []; var m = Math.floor(rnd(2, 6));
      for (var j = 0; j < m; j++) st.noise.push({ x: Math.floor(rnd(0, W - 6)), y: Math.floor(rnd(0, H)), w: Math.floor(rnd(2, 7)), c: [COL.lit, COL.pink, COL.sun][j % 3] });
    }
    if (RM) { if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { draw(0); }); draw(0); return; }
    var hero = $('.hero');
    hero.addEventListener('pointermove', function (e) {
      var r = cv.getBoundingClientRect();
      st.tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * 1.5)));
      st.ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.3)) / (r.height * 1.2)));
    });
    hero.addEventListener('pointerleave', function () { st.tx = 0; st.ty = 0; });
    var last = 0, t0 = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      if (!fieldState.visible || d.hidden || now - last < 40) return;
      var dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
      var t = (now - t0) / 1000;
      st.lookX += (st.tx - st.lookX) * 0.15; st.lookY += (st.ty - st.lookY) * 0.15;
      st.nextBlink -= dt; if (st.nextBlink <= 0) { st.blink = 0.12; st.nextBlink = rnd(2.2, 5); }
      if (st.blink > 0) st.blink -= dt;
      st.nextGlitch -= dt;
      if (st.nextGlitch <= 0) { startGlitch(); st.nextGlitch = rnd(2.2, 4.8); }
      if (st.glitch > 0) { st.glitch -= dt; if (st.glitch > 0 && Math.random() < 0.35) startGlitch(true); }
      draw(t);
    }
    draw(0); requestAnimationFrame(frame);
    window.__robot = st;
  })();

  /* ================= calm path ================= */
  if (!MOTION) {
    var b = $('#boot'); if (b) b.remove();
    return;
  }

  /* ================= motion path (GSAP) ================= */
  G.registerPlugin(ST);
  if (window.SplitText) G.registerPlugin(window.SplitText);
  if (window.ScrambleTextPlugin) G.registerPlugin(window.ScrambleTextPlugin);
  G.defaults({ ease: 'expo.out', duration: 1 });

  // smooth scroll, driven by GSAP's ticker so ScrollTrigger stays in sync
  var lenis = null;
  if (window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ST.update);
    G.ticker.add(function (t) { lenis.raf(t * 1000); });
    G.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href'); if (id.length < 2) return;
      var target = $(id); if (!target) return;
      e.preventDefault();
      if (menu && !menu.hidden) setMenu(false);
      if (lenis) lenis.scrollTo(target, { duration: 1.4, easing: function (x) { return 1 - Math.pow(1 - x, 4); } });
      else target.scrollIntoView();
      history.replaceState(null, '', id);
      var focusTarget = target.querySelector('h1, h2') || target;
      focusTarget.setAttribute('tabindex', '-1'); setTimeout(function () { focusTarget.focus({ preventScroll: true }); }, 900);
    });
  });

  // ---------- boot sequence ----------
  var boot = $('#boot'), booted = root.classList.contains('booted');
  var heroTL = G.timeline({ paused: true });
  var titleSplit = window.SplitText ? new window.SplitText('.hero-title .ht-line', { type: 'lines', mask: 'lines' }) : null;
  heroTL
    .from('#field', { opacity: 0, duration: 1.6, ease: 'power2.out' }, 0)
    .from('#robot', { opacity: 0, y: 30, duration: 1.4 }, 0.35)
    .from(titleSplit ? titleSplit.lines : '.ht-line', { yPercent: 110, duration: 1.2, stagger: 0.1 }, 0.1)
    .from('.hero .hero-lead, .hero .hero-cta', { y: 18, opacity: 0, duration: 0.9, stagger: 0.1 }, 0.45)
    .from('.hero-facts li', { x: -16, opacity: 0, duration: 0.8, stagger: 0.06 }, 0.6)
    .from('.tabs', { yPercent: -100, duration: 0.9 }, 0.2)
    .from('.dock', { y: 90, duration: 1.1 }, 0.5);

  if (!booted && boot) {
    var log = $('#bootLog'), bar = $('#bootBar');
    var lines = ['ym.portfolio', '> fonts ........... ok', '> raster ........... ok', '> shader ........... ok', '> hello, world.'];
    G.set(boot, { animation: 'none' });
    var btl = G.timeline();
    lines.forEach(function (l, i) { btl.add(function () { log.textContent += (i ? '\n' : '') + l; }, i * 0.16); });
    btl.to(bar, { scaleX: 0.85, duration: 0.8, ease: 'power2.inOut' }, 0);
    Promise.all([fontsReady, new Promise(function (r) { setTimeout(r, 900); })]).then(function () {
      G.timeline()
        .to(bar, { scaleX: 1, duration: 0.25, ease: 'power2.out' })
        .to(boot, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'expo.inOut' }, '+=0.05')
        .add(function () { heroTL.play(); }, '-=0.45')
        .add(function () { boot.remove(); });
      try { sessionStorage.setItem('ym-boot', '1'); } catch (e) {}
    });
  } else { if (boot) boot.remove(); heroTL.play(); }

  // ---------- tabs + dock: active section ----------
  var tabs = $$('.tabs-list a'), ink = $('.tabs-ink'), list = $('.tabs-list');
  var dockLinks = $$('.dock-links a');
  function activate(id) {
    tabs.forEach(function (a) {
      var on = a.dataset.tab === id; a.classList.toggle('on', on);
      if (on) {
        G.to(ink, { x: a.offsetLeft, width: a.offsetWidth, duration: 0.5, ease: 'expo.out', overwrite: true });
        if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: a.offsetLeft - 16, behavior: 'smooth' });
        a.setAttribute('aria-current', 'location');
      } else a.removeAttribute('aria-current');
    });
    var map = { about: 'about', grades: 'about', stack: 'stack', work: 'work' };
    dockLinks.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + map[id]); });
  }
  $$('main > section').forEach(function (sec) {
    ST.create({ trigger: sec, start: 'top 45%', end: 'bottom 45%', onToggle: function (s) { if (s.isActive) activate(sec.id); } });
  });
  activate('index');

  // ---------- hero: field recedes as you leave ----------
  G.to('#field', { scale: 1.12, opacity: 0.35, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });


  // ---------- about: letters converge, words light as you read ----------
  $$('.spread span').forEach(function (s, i) {
    G.fromTo(s, { xPercent: (i % 2 ? 1 : -1) * (60 + (i * 37) % 80), yPercent: ((i * 53) % 60) - 30 },
      { xPercent: 0, yPercent: 0, ease: 'none', scrollTrigger: { trigger: s.parentElement, start: 'top bottom', end: 'top 30%', scrub: 1 } });
  });
  var aboutText = $('#aboutText');
  if (aboutText && window.SplitText) {
    var ws = new window.SplitText(aboutText, { type: 'words', wordsClass: 'w' }).words, lit = -1;
    ST.create({ trigger: aboutText, start: 'top 75%', end: 'bottom 40%', scrub: true, onUpdate: function (s) {
      var k = Math.round(s.progress * ws.length); if (k === lit) return; lit = k;
      ws.forEach(function (w, i) { w.classList.toggle('on', i < k); });
    } });
  }
  G.from('.hello-card', { rotate: -8, yPercent: 30, opacity: 0, duration: 1.2, scrollTrigger: { trigger: '.hello-card', start: 'top 85%', once: true } });

  // ---------- grades: numerals roll in when seen ----------
  $$('.g-card').forEach(function (card, i) {
    ST.create({ trigger: card, start: 'top 80%', once: true, onEnter: function () {
      var cv = $('canvas[data-raster]', card); fontsReady.then(function () { setTimeout(function () { rollRaster(cv, 1.3); }, i * 140); });
    } });
  });
  G.from('.g-card', { y: 50, opacity: 0, duration: 1.1, stagger: 0.1, scrollTrigger: { trigger: '.bento', start: 'top 80%', once: true } });
  G.from('.g-light .dither-art', { scale: 0.6, opacity: 0, duration: 1.4, scrollTrigger: { trigger: '.bento', start: 'top 75%', once: true } });
  G.from('.g-tall .rise', { yPercent: 100, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: '.g-tall', start: 'top 70%', once: true } });
  G.to('.orbits', { rotate: 30, ease: 'none', scrollTrigger: { trigger: '.g-tall', start: 'top bottom', end: 'bottom top', scrub: true } });

  // ---------- skills: each panel settles back as the next one stacks on it ----------
  var panels = $$('.panel');
  panels.forEach(function (p, i) {
    var next = panels[i + 1]; if (!next) return;
    G.to(p, { scale: 0.95, ease: 'none', scrollTrigger: { trigger: next, start: 'top 85%', end: 'top 35%', scrub: true } });
    G.to($('.panel-body', p), { opacity: 0.35, ease: 'none', scrollTrigger: { trigger: next, start: 'top 75%', end: 'top 35%', scrub: true } });
  });

  // ---------- notewise: the pipeline runs with the scroll ----------
  if (window.SplitText) {
    var nt = new window.SplitText('.nw-title', { type: 'chars', mask: 'chars' });
    G.from(nt.chars, { yPercent: 110, duration: 1.1, stagger: 0.04, scrollTrigger: { trigger: '.nw-title', start: 'top 80%', once: true } });
  }
  var steps = $$('.step');
  ST.create({ trigger: '#steps', start: 'top 70%', end: 'bottom 45%', scrub: true, onUpdate: function (s) {
    var k = Math.floor(s.progress * (steps.length + 0.999));
    steps.forEach(function (st, i) { st.classList.toggle('lit', i < k); });
  } });

  // ---------- work: marks re-roll on hover ----------
  $$('.case').forEach(function (c) {
    var cv = $('canvas[data-raster]', c);
    ST.create({ trigger: c, start: 'top 85%', once: true, onEnter: function () { fontsReady.then(function () { rollRaster(cv, 0.9); }); } });
    c.addEventListener('pointerenter', function () { rollRaster(cv, 0.5); });
  });

  // ---------- contact ----------
  if (window.SplitText) {
    var ct = new window.SplitText('.contact-title', { type: 'chars', mask: 'chars' });
    G.from(ct.chars, { yPercent: 110, duration: 1.1, stagger: 0.035, scrollTrigger: { trigger: '.contact-title', start: 'top 80%', once: true } });
  }
  ST.create({ trigger: '.foot', start: 'top 90%', once: true, onEnter: function () { fontsReady.then(function () { rollRaster($('.foot-mark'), 0.8); }); } });

  fontsReady.then(function () { ST.refresh(); });
})();
