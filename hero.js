/* Hero: makes the still photograph read as a ship under way.
   The sea is redrawn every frame so its texture streams astern past the hull,
   while the ship itself stays put, as it would in a tracking aerial shot.
   Technique: two copies of the image offset along the flow direction and
   cross-faded half a cycle apart; a feathered mask keeps the hull untouched.
   Falls back to the plain <img> without WebGL or with reduced motion. */
(function () {
  var wrap = document.querySelector('.hero-bg');
  if (!wrap) return;
  var img = wrap.querySelector('img');
  var canvas = wrap.querySelector('canvas');
  if (!img || !canvas) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Ship outline in pixels of the 2000 x 1200 desktop image (hero-2000.jpg).
  var SHIP = [
    [150, 322], [158, 300], [225, 268], [232, 240], [262, 232], [264, 198], [292, 198], [296, 228],
    [340, 218], [343, 160], [372, 160], [375, 205], [440, 196], [462, 206], [462, 244], [490, 258],
    [490, 278], [700, 290], [918, 316], [920, 266], [940, 266], [942, 319], [1150, 344], [1328, 356],
    [1330, 316], [1344, 316], [1346, 358], [1500, 384], [1640, 400], [1742, 424], [1760, 440],
    [1758, 464], [1738, 492], [1700, 520], [1620, 538], [1540, 545], [1400, 533], [1200, 510],
    [1000, 486], [800, 458], [600, 428], [400, 398], [300, 382], [200, 350], [160, 334]
  ];
  // hero-1100.jpg is the right-hand 55% of the same frame.
  var MOBILE_X0 = 0.45, MOBILE_W = 0.55;

  var CYCLE = 5.5;        // seconds for the sea to travel one full offset
  var AMP = 0.05;         // that offset, as a fraction of image width
  var ASTERN = [-0.995, -0.1]; // which way the water runs, in image pixels (x right, y down)

  var gl;
  try { gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); } catch (e) {}
  if (!gl) return;

  var VS = 'attribute vec2 p; varying vec2 uv; void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
  var FS = [
    'precision mediump float;',
    'uniform sampler2D img, mask; uniform float t, amp; uniform vec2 dir; varying vec2 uv;',
    'vec2 fold(vec2 c){ return 1. - abs(1. - abs(c)); }', // mirror at the edges instead of smearing
    'void main(){',
    '  float m = texture2D(mask, uv).r;',
    '  float s = amp * (1. - smoothstep(.03, .5, m));',
    '  float p0 = fract(t), p1 = fract(t + .5);',
    '  vec3 a = texture2D(img, fold(uv - dir * s * (p0 - .5))).rgb;',
    '  vec3 b = texture2D(img, fold(uv - dir * s * (p1 - .5))).rgb;',
    '  gl_FragColor = vec4(mix(a, b, abs(1. - 2. * p0)), 1.);',
    '}'
  ].join('\n');

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  }
  function texture(unit, source) {
    var tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    return tex;
  }

  function shipMask(w, h, mobile) {
    var c = document.createElement('canvas');
    c.width = 512; c.height = Math.max(2, Math.round(512 * h / w));
    var m = c.getContext('2d');
    m.fillStyle = '#000';
    m.fillRect(0, 0, c.width, c.height);
    m.beginPath();
    SHIP.forEach(function (pt, i) {
      var u = pt[0] / 2000, v = pt[1] / 1200;
      if (mobile) u = (u - MOBILE_X0) / MOBILE_W;
      if (i) m.lineTo(u * c.width, v * c.height); else m.moveTo(u * c.width, v * c.height);
    });
    m.closePath();
    // Soft halo around the hull: the sea is held still close to the ship so
    // no hull pixels are ever dragged into the water.
    m.fillStyle = '#fff';
    m.shadowColor = '#fff';
    m.shadowBlur = c.width * (mobile ? 0.13 : 0.075);
    m.fill(); m.fill(); m.fill();
    m.shadowBlur = 0;
    m.fill();
    return c;
  }

  var started = false;
  function start() {
    if (started || !img.naturalWidth) return;
    started = true;
    var mobile = /hero-1100/.test(img.currentSrc || img.src);
    var w = img.naturalWidth, h = img.naturalHeight;
    var k = Math.min(1, 1600 / w);
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);

    var vs = shader(gl.VERTEX_SHADER, VS), fs = shader(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    try {
      texture(0, img);
      texture(1, shipMask(w, h, mobile));
    } catch (e) { return; }
    gl.uniform1i(gl.getUniformLocation(prog, 'img'), 0);
    gl.uniform1i(gl.getUniformLocation(prog, 'mask'), 1);
    // The mobile image is a narrower slice at the same scale, so the same
    // travel in pixels is a larger fraction of its width.
    gl.uniform1f(gl.getUniformLocation(prog, 'amp'), mobile ? AMP / MOBILE_W : AMP);
    // image pixels (y down) -> texture coordinates (y up), keeping the angle true
    gl.uniform2f(gl.getUniformLocation(prog, 'dir'), ASTERN[0], -ASTERN[1] * w / h);
    var uT = gl.getUniformLocation(prog, 't');
    gl.viewport(0, 0, canvas.width, canvas.height);

    var visible = true, raf = 0;
    function frame(now) {
      raf = 0;
      gl.uniform1f(uT, (now / 1000) / CYCLE);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!canvas.classList.contains('on')) canvas.classList.add('on');
      if (visible && !document.hidden) raf = requestAnimationFrame(frame);
    }
    function wake() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        wake();
      }).observe(wrap);
    }
    document.addEventListener('visibilitychange', wake);
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); canvas.classList.remove('on'); visible = false; });
    wake();
  }

  if (img.complete && img.naturalWidth) start();
  else img.addEventListener('load', start);
})();
