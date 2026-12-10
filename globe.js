/* Routes: a slowly turning night-side globe with tankers under way on the
   main sea lanes. Land is drawn as a field of dots, ports as warm lights,
   lanes as faint lines and vessels as moving green points with a wake.
   Canvas 2D only. Drag to turn. Renders a single still frame when the
   visitor prefers reduced motion. */
(function () {
  var el = document.querySelector('.globe');
  if (!el) return;
  var canvas = el.querySelector('canvas');
  var ctx = canvas && canvas.getContext && canvas.getContext('2d');
  if (!ctx) return;
  var readout = el.querySelector('.globe-pos');

  var RAD = Math.PI / 180;
  var LAND_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json'; // Natural Earth, public domain
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── Sea lanes: waypoints as [lon, lat], all at sea ─────────────────────
  var LANES = [
    // Arabian Gulf → Hormuz → Malacca → Far East
    [[49.5, 28.2], [52.5, 26.5], [56.5, 26.4], [58.5, 24.5], [62, 21], [70, 13], [77, 7], [80.5, 5.5], [90, 6], [95.5, 6.1],
     [98.5, 4.2], [101.2, 2.6], [103.8, 1.15], [105.5, 3], [109, 8], [113, 14], [117, 19.5], [119.4, 24.3], [122.8, 29.8]],
    // Arabian Gulf → Suez → North-West Europe
    [[56.5, 26.4], [58.5, 24.5], [60, 20], [55, 15], [51.5, 13], [45.5, 12], [43.3, 12.5], [41.5, 16], [38, 21], [35, 26],
     [33.3, 28.5], [32.55, 29.9], [32.35, 31.4], [28, 33.5], [20, 35], [14, 36.3], [11, 37.6], [5, 37.6], [-2, 36.2],
     [-5.6, 35.95], [-9.5, 36.5], [-10, 40], [-9.8, 43.8], [-6, 47.5], [-2, 49.6], [1.5, 51], [3.6, 52]],
    // Arabian Gulf → Cape of Good Hope → Atlantic → Europe
    [[58.5, 24.5], [60, 20], [58, 12], [52, 2], [46, -8], [42.5, -15], [40, -22], [36, -29], [30, -33.5], [22, -36],
     [17, -35], [10, -27], [2, -15], [-8, -3], [-18, 8], [-20, 18], [-19, 28], [-12, 35.5], [-10, 40]],
    // West Africa → Cape → Indian Ocean → Singapore
    [[6, 3.2], [7, -5], [11, -18], [15.5, -30], [18, -35.5], [22, -36.2], [32, -34], [45, -30], [60, -20], [75, -8],
     [88, 0], [94.5, 5.8], [98.5, 4.2], [101.2, 2.6], [103.8, 1.15]],
    // US Gulf → North Atlantic → Europe
    [[-95, 28.5], [-90, 26.5], [-84.5, 24.3], [-80.3, 24.6], [-79.5, 27.5], [-76, 32], [-68, 37], [-55, 41.5], [-40, 45],
     [-25, 47.5], [-12, 49], [-5.5, 49.3], [-2, 49.6], [1.5, 51], [3.6, 52]],
    // Far East → North Pacific → US West Coast
    [[122.8, 29.8], [128, 30.5], [135, 32.5], [141.5, 34.5], [150, 38], [165, 43], [180, 46], [-165, 47], [-150, 46],
     [-135, 42], [-125, 37], [-120.5, 34], [-118.5, 33.6]],
    // US Gulf → Panama → Pacific → Far East
    [[-90, 26.5], [-85.7, 21.8], [-82, 16], [-80, 10], [-79.6, 8.5], [-82, 6], [-95, 8], [-120, 14], [-150, 20],
     [180, 24], [150, 26], [130, 27], [123.5, 29]]
  ];

  // ── Port lights: [lon, lat] ────────────────────────────────────────────
  var LIGHTS = [
    [4.3, 51.9], [0, 51.5], [10, 53.5], [5.4, 43.3], [23.6, 37.9], [29, 41], [29.9, 31.2], [39.2, 21.5], [47.8, 30.5],
    [48, 29.4], [50.2, 26.6], [51.5, 25.3], [55.3, 25.2], [56.4, 25.1], [67, 24.9], [72.8, 19], [69.7, 22.4], [76.3, 9.9],
    [80.3, 13.1], [79.9, 6.9], [91.8, 22.3], [103.8, 1.3], [106.8, -6.1], [100.5, 13.7], [106.7, 10.8], [114.2, 22.3],
    [120.3, 22.6], [121.5, 31.2], [121.6, 29.9], [120.3, 36.1], [121.6, 38.9], [129, 35.1], [139.6, 35.4], [135.4, 34.7],
    [121, 14.6], [151.2, -33.9], [115.8, -32], [31, -29.9], [18.4, -33.9], [39.7, -4], [3.4, 6.4], [13.2, -8.8],
    [-17.4, 14.7], [3, 36.8], [-9.1, 38.7], [-74, 40.7], [-95.3, 29.7], [-90, 30], [-118.2, 33.7], [-123.1, 49.3],
    [-79.5, 9], [-75.5, 10.4], [-46.3, -24], [-43.2, -22.9], [-58.4, -34.6], [-71.6, -33], [-77.1, -12], [30.3, 59.9],
    [37.8, 44.7], [131.9, 43.1], [-157.9, 21.3], [144.9, -37.8], [174.8, -36.8], [-66.9, 10.6], [-99.9, 16.8]
  ];

  function vec(lon, lat) {
    var c = Math.cos(lat * RAD);
    return [c * Math.cos(lon * RAD), c * Math.sin(lon * RAD), Math.sin(lat * RAD)];
  }
  function flat(list) {
    var out = new Float32Array(list.length * 3);
    list.forEach(function (p, i) { var v = vec(p[0], p[1]); out[i * 3] = v[0]; out[i * 3 + 1] = v[1]; out[i * 3 + 2] = v[2]; });
    return out;
  }

  // Resample a lane along great circles so vessels move at an even speed.
  function lane(points) {
    var STEP = 0.9 * RAD, out = [];
    for (var i = 0; i < points.length - 1; i++) {
      var a = vec(points[i][0], points[i][1]), b = vec(points[i + 1][0], points[i + 1][1]);
      var dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
      var ang = Math.acos(dot), n = Math.max(1, Math.ceil(ang / STEP)), s = Math.sin(ang) || 1;
      for (var k = 0; k < n; k++) {
        var t = k / n, wa = Math.sin((1 - t) * ang) / s, wb = Math.sin(t * ang) / s;
        out.push(a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb, a[2] * wa + b[2] * wb);
      }
      if (i === points.length - 2) out.push(b[0], b[1], b[2]);
    }
    return new Float32Array(out);
  }

  var lanes = LANES.map(function (pts, li) {
    var p = lane(pts), n = p.length / 3, count = Math.max(2, Math.round(n / 34)), ships = [];
    for (var i = 0; i < count; i++) {
      // laden one way, in ballast the other
      ships.push({ at: ((i + (li * 0.37) % 1) / count) * n, dir: i % 2 ? -1 : 1 });
    }
    return { p: p, n: n, ships: ships };
  });
  var lights = flat(LIGHTS);
  var land = null; // Float32Array of unit vectors, filled once the outlines arrive

  // ── Land dots from TopoJSON outlines ───────────────────────────────────
  function decode(topo) {
    var tr = topo.transform;
    var arcs = topo.arcs.map(function (arc) {
      var x = 0, y = 0;
      return arc.map(function (pt) {
        if (!tr) return pt;
        x += pt[0]; y += pt[1];
        return [x * tr.scale[0] + tr.translate[0], y * tr.scale[1] + tr.translate[1]];
      });
    });
    var rings = [];
    function ring(ids) {
      var out = [];
      ids.forEach(function (id) {
        var a = id < 0 ? arcs[~id].slice().reverse() : arcs[id];
        for (var k = out.length ? 1 : 0; k < a.length; k++) out.push(a[k]);
      });
      var x0 = 180, x1 = -180, y0 = 90, y1 = -90;
      out.forEach(function (p) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; });
      rings.push({ pts: out, box: [x0, y0, x1, y1] });
    }
    (function walk(g) {
      if (g.type === 'GeometryCollection') g.geometries.forEach(walk);
      else if (g.type === 'Polygon') g.arcs.forEach(ring);
      else if (g.type === 'MultiPolygon') g.arcs.forEach(function (poly) { poly.forEach(ring); });
    })(topo.objects.land);
    return rings;
  }
  function onLand(rings, lon, lat) {
    var inside = false;
    for (var r = 0; r < rings.length; r++) {
      var b = rings[r].box;
      if (lon < b[0] || lon > b[2] || lat < b[1] || lat > b[3]) continue;
      var pts = rings[r].pts;
      for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        var yi = pts[i][1], yj = pts[j][1];
        if ((yi > lat) !== (yj > lat) && lon < (pts[j][0] - pts[i][0]) * (lat - yi) / (yj - yi) + pts[i][0]) inside = !inside;
      }
    }
    return inside;
  }
  function buildLand(topo) {
    var rings = decode(topo), out = [], STEP = 1.55;
    for (var lat = -84; lat <= 84; lat += STEP) {
      var n = Math.max(1, Math.round(360 * Math.cos(lat * RAD) / STEP));
      for (var i = 0; i < n; i++) {
        var lon = -180 + (i + 0.5) * 360 / n;
        if (onLand(rings, lon, lat)) { var v = vec(lon, lat); out.push(v[0], v[1], v[2]); }
      }
    }
    land = new Float32Array(out);
    draw(lastT);
  }
  if (window.fetch) {
    fetch(LAND_URL).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (topo) { if (topo) (window.requestIdleCallback || setTimeout)(function () { buildLand(topo); }); })
      .catch(function () {}); // without it the globe still shows lanes, lights and graticule
  }

  // ── View ───────────────────────────────────────────────────────────────
  var lon0 = 62, lat0 = 16;       // centre of view, degrees
  var size = 0, dpr = 1, R = 0, cx = 0, cy = 0;
  var sinL, cosL, sinP, cosP, px, py, pz;

  function project(x, y, z) {     // unit vector → screen; pz > 0 is the near side
    var t = x * cosL + y * sinL;
    px = cx + R * (y * cosL - x * sinL);
    py = cy - R * (z * cosP - t * sinP);
    pz = z * sinP + t * cosP;
  }

  function resize() {
    var w = el.clientWidth;
    if (!w) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    size = Math.round(w * dpr);
    canvas.width = size; canvas.height = size;
    cx = cy = size / 2;
    R = size * 0.43;
    draw(lastT);
  }

  var lastT = 0;
  function draw(t) {
    if (!size) return;
    var i, k, a, L, n, s, j;
    sinL = Math.sin(lon0 * RAD); cosL = Math.cos(lon0 * RAD);
    sinP = Math.sin(lat0 * RAD); cosP = Math.cos(lat0 * RAD);
    ctx.clearRect(0, 0, size, size);

    // atmosphere
    var g = ctx.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.16);
    g.addColorStop(0, 'rgba(120,180,255,.34)');
    g.addColorStop(0.35, 'rgba(101,134,234,.12)');
    g.addColorStop(1, 'rgba(101,134,234,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.16, 0, 6.2832); ctx.fill();

    // night-side ocean
    g = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.05, cx, cy, R);
    g.addColorStop(0, '#16386b');
    g.addColorStop(0.55, '#0c2146');
    g.addColorStop(1, '#050d1f');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.fill();

    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.clip();

    // graticule
    ctx.strokeStyle = 'rgba(159,208,255,.08)';
    ctx.lineWidth = dpr;
    ctx.beginPath();
    var pen;
    for (var mer = -180; mer < 180; mer += 30) {
      pen = false;
      for (a = -90; a <= 90; a += 4) {
        var v = vec(mer, a); project(v[0], v[1], v[2]);
        if (pz > 0) { if (pen) ctx.lineTo(px, py); else ctx.moveTo(px, py); pen = true; } else pen = false;
      }
    }
    for (var par = -60; par <= 60; par += 30) {
      pen = false;
      for (a = -180; a <= 180; a += 4) {
        var u = vec(a, par); project(u[0], u[1], u[2]);
        if (pz > 0) { if (pen) ctx.lineTo(px, py); else ctx.moveTo(px, py); pen = true; } else pen = false;
      }
    }
    ctx.stroke();

    // land, in three depth bands so the limb fades
    if (land) {
      var d = Math.max(1.3, size / 400), bands = [[], [], []];
      for (i = 0; i < land.length; i += 3) {
        project(land[i], land[i + 1], land[i + 2]);
        if (pz <= 0.02) continue;
        bands[pz > 0.62 ? 0 : pz > 0.3 ? 1 : 2].push(px, py);
      }
      var alpha = [0.92, 0.62, 0.3];
      for (k = 0; k < 3; k++) {
        ctx.fillStyle = 'rgba(159,208,255,' + alpha[k] + ')';
        ctx.beginPath();
        var b = bands[k], dd = d * (k === 2 ? 0.8 : 1);
        for (i = 0; i < b.length; i += 2) ctx.rect(b[i] - dd / 2, b[i + 1] - dd / 2, dd, dd);
        ctx.fill();
      }
    }

    // sea lanes
    ctx.lineWidth = Math.max(1, dpr * 0.9);
    ctx.strokeStyle = 'rgba(159,208,255,.34)';
    ctx.beginPath();
    for (L = 0; L < lanes.length; L++) {
      var p = lanes[L].p; pen = false;
      for (i = 0; i < p.length; i += 3) {
        project(p[i], p[i + 1], p[i + 2]);
        if (pz > 0) { if (pen) ctx.lineTo(px, py); else ctx.moveTo(px, py); pen = true; } else pen = false;
      }
    }
    ctx.stroke();

    // port lights
    var lr = Math.max(1.3, size / 430);
    for (i = 0; i < lights.length; i += 3) {
      project(lights[i], lights[i + 1], lights[i + 2]);
      if (pz <= 0.05) continue;
      ctx.fillStyle = 'rgba(255,196,120,' + (0.16 * pz) + ')';
      ctx.beginPath(); ctx.arc(px, py, lr * 3.2, 0, 6.2832); ctx.fill();
      ctx.fillStyle = 'rgba(255,224,170,' + (0.35 + 0.6 * pz) + ')';
      ctx.beginPath(); ctx.arc(px, py, lr * 0.9, 0, 6.2832); ctx.fill();
    }

    // vessels under way, each trailing a short wake
    var sr = Math.max(1.7, size / 300), TAIL = 13;
    for (L = 0; L < lanes.length; L++) {
      var ln = lanes[L]; n = ln.n;
      for (s = 0; s < ln.ships.length; s++) {
        var ship = ln.ships[s];
        // out and back along the lane
        var span = (n - 1) * 2, q = ((ship.at + ship.dir * t * 4.2) % span + span) % span;
        var pos = q < n - 1 ? q : span - q, heading = q < n - 1 ? 1 : -1;
        for (j = TAIL; j >= 0; j--) {
          var idx = pos - heading * j * 0.75;
          if (idx < 0 || idx > n - 1) continue;
          var i0 = Math.floor(idx), f = idx - i0, i1 = Math.min(n - 1, i0 + 1);
          project(ln.p[i0 * 3] + (ln.p[i1 * 3] - ln.p[i0 * 3]) * f,
                  ln.p[i0 * 3 + 1] + (ln.p[i1 * 3 + 1] - ln.p[i0 * 3 + 1]) * f,
                  ln.p[i0 * 3 + 2] + (ln.p[i1 * 3 + 2] - ln.p[i0 * 3 + 2]) * f);
          if (pz <= 0.03) continue;
          var fade = Math.min(1, pz * 3);
          if (j === 0) {
            ctx.fillStyle = 'rgba(124,224,124,' + (0.22 * fade) + ')';
            ctx.beginPath(); ctx.arc(px, py, sr * 3.4, 0, 6.2832); ctx.fill();
            ctx.fillStyle = 'rgba(190,255,190,' + fade + ')';
            ctx.beginPath(); ctx.arc(px, py, sr, 0, 6.2832); ctx.fill();
          } else {
            ctx.fillStyle = 'rgba(124,224,124,' + (0.5 * (1 - j / TAIL) * fade) + ')';
            ctx.beginPath(); ctx.arc(px, py, sr * (0.8 - 0.45 * j / TAIL), 0, 6.2832); ctx.fill();
          }
        }
      }
    }

    // shade the limb so it reads as a sphere
    g = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.3, R * 0.35, cx, cy, R);
    g.addColorStop(0, 'rgba(3,8,20,0)');
    g.addColorStop(0.72, 'rgba(3,8,20,.12)');
    g.addColorStop(1, 'rgba(3,8,20,.72)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    ctx.restore();

    // rim light
    ctx.strokeStyle = 'rgba(159,208,255,.38)';
    ctx.lineWidth = dpr;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.stroke();

    if (readout) {
      var lo = ((lon0 + 180) % 360 + 360) % 360 - 180;
      var txt = ('00' + Math.abs(Math.round(lo))).slice(-3) + '°' + (lo < 0 ? 'W' : 'E') + '  ' +
                ('0' + Math.abs(Math.round(lat0))).slice(-2) + '°' + (lat0 < 0 ? 'S' : 'N');
      if (readout.textContent !== txt) readout.textContent = txt;
    }
  }

  // ── Motion ─────────────────────────────────────────────────────────────
  var visible = false, dragging = false, raf = 0, prev = 0, clock = 0;
  var SPIN = 4.2; // degrees of longitude per second
  function frame(now) {
    raf = 0;
    var dt = prev ? Math.min(0.1, (now - prev) / 1000) : 0;
    prev = now;
    clock += dt;
    if (!dragging) lon0 += SPIN * dt;
    lastT = clock;
    draw(clock);
    if (visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function wake() {
    if (reduce) { draw(lastT); return; }
    if (!raf && visible && !document.hidden) { prev = 0; raf = requestAnimationFrame(frame); }
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; wake(); }, { rootMargin: '120px' }).observe(el);
  } else { visible = true; }
  document.addEventListener('visibilitychange', wake);

  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(el);
  else window.addEventListener('resize', resize);
  resize();
  wake();

  // drag to turn
  var sx = 0, sy = 0, slon = 0, slat = 0;
  canvas.addEventListener('pointerdown', function (e) {
    dragging = true; sx = e.clientX; sy = e.clientY; slon = lon0; slat = lat0;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    el.classList.add('dragging');
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var k = 180 / (Math.PI * (R / dpr || 1));
    lon0 = slon - (e.clientX - sx) * k;
    lat0 = Math.max(-55, Math.min(55, slat + (e.clientY - sy) * k));
    if (reduce || !raf) draw(lastT);
  });
  function release() { dragging = false; el.classList.remove('dragging'); wake(); }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
})();
