/* The net globe for the lab pages: flat canvas drawing, no libraries.
   Every ring is a real circle on a unit sphere. Spin about the vertical axis, tilt toward the viewer,
   orthographic projection. Back half painted first, then the front half, so crossings stay clean.
   Colors, ring angles, tilt and spin are NOT here: they come from window.GLOBE_CONFIG, served by the
   site from src/lib/globe/config.json (load ../lib/globe-config.js before this file). */
(function (root) {
  'use strict';
  var C = root.GLOBE_CONFIG;
  if (!C) throw new Error('Load ../lib/globe-config.js before globe3d.js');
  var TAU = Math.PI * 2, D2R = Math.PI / 180;
  var PALETTE = { y: C.palette.yellow, b: C.palette.blue, r: C.palette.red, g: C.palette.green, ink: C.palette.ink, cream: C.palette.cream };
  var PRESETS = C.presets;
  function presetFor(px) { return px <= C.iconSizes.tinyMax ? 'tiny' : px <= C.iconSizes.smallMax ? 'small' : 'full'; }

  function ringPoints(kind, angleDeg, spin, tilt, steps) {
    var pts = [], cs = Math.cos(spin), sn = Math.sin(spin), ct = Math.cos(tilt), st = Math.sin(tilt);
    var a0 = angleDeg * D2R, ca0 = Math.cos(a0), sa0 = Math.sin(a0);
    for (var i = 0; i < steps; i++) {
      var a = i / steps * TAU, ca = Math.cos(a), sa = Math.sin(a), x, y, z;
      if (kind === 'lat') { x = ca0 * ca; y = sa0; z = ca0 * sa; }
      else { x = ca * ca0; y = sa; z = ca * sa0; }
      var x1 = x * cs + z * sn, z1 = -x * sn + z * cs;
      var y2 = y * ct - z1 * st, z2 = y * st + z1 * ct;
      pts.push({ x: x1, y: -y2, z: z2 });
    }
    return pts;
  }

  /* arcs: every ring cut into runs on the back or front half, back runs first. cfg: {lats, lons, steps, colors:{lat,lon}} */
  function arcs(cfg, spin, tilt) {
    var rings = [], out = [], c = cfg.colors || {};
    cfg.lats.forEach(function (d, i) { rings.push({ kind: 'lat', d: d, color: (c.lat || [])[i] || PALETTE.ink }); });
    cfg.lons.forEach(function (d, i) { rings.push({ kind: 'lon', d: d, color: (c.lon || [])[i] || PALETTE.ink }); });
    rings.forEach(function (rg, ri) {
      var pts = ringPoints(rg.kind, rg.d, spin, tilt, cfg.steps), n = pts.length, front = [], i, start = -1;
      for (i = 0; i < n; i++) front.push((pts[i].z + pts[(i + 1) % n].z) / 2 >= 0);
      for (i = 0; i < n; i++) if (front[i] !== front[(i + n - 1) % n]) { start = i; break; }
      if (start < 0) { out.push({ ring: ri, color: rg.color, closed: true, front: front[0], pts: pts }); return; }
      var run = [], rf = front[start];
      for (var k = 0; k < n; k++) {
        i = (start + k) % n;
        if (front[i] !== rf) { run.push(pts[i]); out.push({ ring: ri, color: rg.color, closed: false, front: rf, pts: run }); run = []; rf = front[i]; }
        run.push(pts[i]);
      }
      run.push(pts[start]); out.push({ ring: ri, color: rg.color, closed: false, front: rf, pts: run });
    });
    out.sort(function (a, b) { return (a.front ? 1 : 0) - (b.front ? 1 : 0) || a.ring - b.ring; });
    return out;
  }

  /* drawGlobe: ctx, centre, radius of the ring centrelines, opts {spin, tilt, colors, lats, lons, lw, steps}; lw is a fraction of R. */
  function drawGlobe(ctx, cx, cy, R, o) {
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = o.lw * R;
    arcs({ lats: o.lats, lons: o.lons, steps: o.steps, colors: o.colors }, o.spin, o.tilt).forEach(function (a) {
      ctx.beginPath();
      a.pts.forEach(function (q, i) { var x = cx + q.x * R, y = cy + q.y * R; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      if (a.closed) ctx.closePath();
      ctx.strokeStyle = a.color; ctx.stroke();
    });
  }

  function merged(opts, name) {
    var p = PRESETS[name], o = {};
    for (var k in p) o[k] = p[k];
    for (var k2 in opts) o[k2] = opts[k2];
    /* The simplified globes carry their own explicit colors; only the full net takes colors from the caller. */
    if (name !== 'full') o.colors = p.colors;
    return o;
  }

  /* drawFavicon: clears to bg and fills 94% of a square canvas (outer edge of the strokes). */
  function drawFavicon(ctx, size, opts, preset) {
    var name = preset || presetFor(size), o = merged(opts, name), R = size * 0.94 / 2 / (1 + o.lw / 2);
    ctx.fillStyle = o.bg; ctx.fillRect(0, 0, size, size);
    drawGlobe(ctx, size / 2, size / 2, R, o);
  }

  /* toSvg: the same globe as an SVG string. opts {bg, spin, tilt, colors}. */
  function toSvg(size, preset, opts) {
    var name = preset || presetFor(size), o = merged(opts || {}, name), R = size * 0.94 / 2 / (1 + o.lw / 2), c = size / 2;
    function f(n) { return Math.round(n * 100) / 100; }
    var body = arcs({ lats: o.lats, lons: o.lons, steps: o.steps, colors: o.colors }, o.spin, o.tilt).map(function (a) {
      return '<path d="' + a.pts.map(function (q, i) { return (i ? 'L' : 'M') + f(c + q.x * R) + ' ' + f(c + q.y * R); }).join('') + (a.closed ? 'Z' : '') + '" stroke="' + a.color + '"/>';
    }).join('');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '"><rect width="' + size + '" height="' + size + '" fill="' + o.bg + '"/><g fill="none" stroke-width="' + f(o.lw * R) + '" stroke-linecap="round" stroke-linejoin="round">' + body + '</g></svg>';
  }

  function onInk(c) { function m(a) { return a.map(function (h) { return h === PALETTE.ink ? PALETTE.cream : h; }); } return { lat: m(c.lat), lon: m(c.lon) }; }

  var MASTER = { bg: PALETTE.cream, colors: PRESETS.full.colors, spin: C.spin, tilt: C.tilt };
  var BRAND = MASTER;
  root.Globe3D = { onInk: onInk, MASTER: MASTER, BRAND: BRAND, PALETTE: PALETTE, PRESETS: PRESETS, presetFor: presetFor, arcs: arcs, drawGlobe: drawGlobe, drawFavicon: drawFavicon, toSvg: toSvg, TAU: TAU, SLOW: C.slowSpinPerMs };
})(typeof window !== 'undefined' ? window : this);
