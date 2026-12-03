/* dcldev net globe: true-3D hollow wireframe, no libraries.
   Every ring is a real circle on a unit sphere. Spin about the vertical axis, tilt toward the viewer,
   orthographic projection. All rings stay inside one circular silhouette.
   Depth: every ring is cut into short segments. The back hemisphere is painted first, then the front one.
   Two lines on the same hemisphere only ever cross where they are at the same depth, so no per-pixel depth
   sorting is needed and the crossings never flicker. Lines touch and overlap: no gaps, no halos. */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2, D2R = Math.PI / 180;

  var PALETTE = { y: '#f5c518', b: '#0066ff', r: '#e10600', g: '#00a651', ink: '#0a0a0a', cream: '#f6f3ec' };

  /* Presets. lw and halo are fractions of the globe radius.
     'small' and 'tiny' are the simplified versions for 32px and 16px: fewer, thicker lines. */
  var PRESETS = {
    full:  { lats: [-60, -30, 0, 30, 60], lons: [0, 45, 90, 135], lw: 0.060, halo: 0, steps: 180 },
    small: { lats: [-45, 0, 45],          lons: [0, 60, 120],     lw: 0.150, halo: 0, steps: 96 },
    tiny:  { lats: [-50, 0, 50],          lons: [30, 120],        lw: 0.220, halo: 0, steps: 72 }
  };
  function presetFor(px) { return px <= 20 ? 'tiny' : px <= 48 ? 'small' : 'full'; }

  /* Project one ring. kind 'lat' (angle = latitude deg) or 'lon' (angle = meridian azimuth deg).
     Returns points {x, y, z}: x right, y DOWN (canvas), z toward viewer (bigger = nearer), unit sphere. */
  function ringPoints(kind, angleDeg, spin, tilt, steps) {
    var pts = [], cs = Math.cos(spin), sn = Math.sin(spin), ct = Math.cos(tilt), st = Math.sin(tilt);
    var a0 = angleDeg * D2R, ca0 = Math.cos(a0), sa0 = Math.sin(a0);
    for (var i = 0; i < steps; i++) {
      var a = i / steps * TAU, ca = Math.cos(a), sa = Math.sin(a), x, y, z;
      if (kind === 'lat') { x = ca0 * ca; y = sa0; z = ca0 * sa; }
      else { x = ca * ca0; y = sa; z = ca * sa0; }
      var x1 = x * cs + z * sn, z1 = -x * sn + z * cs;   // spin about vertical axis
      var y2 = y * ct - z1 * st, z2 = y * st + z1 * ct;  // tilt: north pole leans toward viewer
      pts.push({ x: x1, y: -y2, z: z2 });
    }
    return pts;
  }

  /* globeRings: every ring of the config, projected. config: {lats, lons, steps, colors:{lat:[], lon:[]}} */
  function globeRings(cfg, spin, tilt) {
    var rings = [], c = cfg.colors || {};
    cfg.lats.forEach(function (d, i) { rings.push({ kind: 'lat', id: i, color: (c.lat || [])[i] || PALETTE.ink, pts: ringPoints('lat', d, spin, tilt, cfg.steps) }); });
    cfg.lons.forEach(function (d, i) { rings.push({ kind: 'lon', id: i, color: (c.lon || [])[i] || PALETTE.ink, pts: ringPoints('lon', d, spin, tilt, cfg.steps) }); });
    return rings;
  }

  /* drawGlobe: ctx, centre, radius (of the ring centrelines), then
     opts {spin, tilt, bg, colors, lats, lons, lw, steps}; lw is a fraction of R. */
  function drawGlobe(ctx, cx, cy, R, opts) {
    var cfg = {
      lats: opts.lats, lons: opts.lons, steps: opts.steps, colors: opts.colors
    };
    var rings = globeRings(cfg, opts.spin, opts.tilt);
    var lw = opts.lw * R, segs = [];
    rings.forEach(function (rg, ri) {
      var n = rg.pts.length;
      for (var i = 0; i < n; i++) {
        var p = rg.pts[i], q = rg.pts[(i + 1) % n], d = (p.z + q.z) / 2;
        segs.push({ p: p, q: q, front: d >= 0 ? 1 : 0, ri: ri, i: i, color: rg.color });
      }
    });
    segs.sort(function (a, b) { return a.front - b.front || a.ri - b.ri || a.i - b.i; });
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = lw;
    for (var k = 0; k < segs.length; k++) {
      var s = segs[k];
      ctx.beginPath(); ctx.moveTo(cx + s.p.x * R, cy + s.p.y * R); ctx.lineTo(cx + s.q.x * R, cy + s.q.y * R);
      ctx.strokeStyle = s.color; ctx.stroke();
    }
  }

  /* The small presets have fewer rings, so taking the first few colors would drop some (the green went missing at
     32px). Instead hand out every distinct color of the full globe first, in order, then repeat. */
  function coverColors(c, nLat, nLon) {
    var seen = {}, all = [];
    (c.lat || []).concat(c.lon || []).forEach(function (h) { if (!seen[h]) { seen[h] = 1; all.push(h); } });
    var lat = [], lon = [], i = 0;
    for (var a = 0; a < nLat; a++) lat.push(all[i++ % all.length]);
    for (var b = 0; b < nLon; b++) lon.push(all[i++ % all.length]);
    return { lat: lat, lon: lon };
  }

  /* drawFavicon: clears to bg and fills 94% of a square canvas (outer edge of the strokes). */
  function drawFavicon(ctx, size, opts, preset) {
    var name = preset || presetFor(size), p = PRESETS[name], o = {};
    for (var k in p) o[k] = p[k];
    for (var k2 in opts) o[k2] = opts[k2];
    if (name !== 'full' && o.colors) o.colors = coverColors(o.colors, p.lats.length, p.lons.length);
    var fill = 0.94, R = size * fill / 2 / (1 + o.lw / 2);   // R + lw/2 = half the filled width
    ctx.fillStyle = o.bg; ctx.fillRect(0, 0, size, size);
    drawGlobe(ctx, size / 2, size / 2, R, o);
  }

  /* Seeded random for repeatable variants. */
  function rng(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* Random ring colors. Rules: neighbouring latitudes differ, neighbouring meridians differ (including
     the wrap from last back to first), and as few latitude/meridian pairs as possible share a color.
     (Every latitude crosses every meridian, so with 5 colors a few shared pairs are unavoidable;
     the crossings stay readable because lines overlap cleanly.) */
  function randomColors(rand, dark) {
    var neutral = dark ? PALETTE.cream : PALETTE.ink, pal = [PALETTE.y, PALETTE.b, PALETTE.r, PALETTE.g, neutral];
    var best = null, bestScore = 1e9;
    for (var t = 0; t < 400; t++) {
      var lat = [], lon = [], ok = true, i;
      for (i = 0; i < 5; i++) lat.push(pal[rand() * 5 | 0]);
      for (i = 0; i < 4; i++) lon.push(pal[rand() * 5 | 0]);
      for (i = 1; i < 5; i++) if (lat[i] === lat[i - 1]) ok = false;
      for (i = 0; i < 4; i++) if (lon[i] === lon[(i + 1) % 4]) ok = false;
      if (!ok) continue;
      var used = {}; lat.concat(lon).forEach(function (c) { used[c] = 1; });
      if (Object.keys(used).length < 4) continue;
      var score = 0;
      lat.forEach(function (a) { lon.forEach(function (b) { if (a === b) score++; }); });
      score += rand() * 0.5;   // random tie-break
      if (score < bestScore) { bestScore = score; best = { lat: lat, lon: lon }; }
    }
    return best;
  }

  /* makeVariants: n variants, repeatable. Variants listed in darkIdx sit on ink, the rest on cream. */
  function makeVariants(n, seed, darkIdx) {
    var rand = rng(seed || 7), out = [];
    for (var i = 0; i < n; i++) {
      var dark = darkIdx.indexOf(i) >= 0;
      out.push({
        bg: dark ? PALETTE.ink : PALETTE.cream,
        dark: dark,
        spin: rand() * TAU,
        tilt: (17 + rand() * 13) * D2R,
        colors: randomColors(rand, dark)
      });
    }
    return out;
  }

  /* The master look: colors of variant 8, the vertical tilt of variant 1, the spin (rotation) of variant 2. */
  var _mv = makeVariants(8, 7, [2, 5]);
  var MASTER = { bg: PALETTE.cream, colors: _mv[7].colors, spin: _mv[1].spin, tilt: _mv[0].tilt };

  /* BRAND is the master look under its older name, so every piece follows the one globe. */
  var BRAND = { bg: MASTER.bg, tilt: MASTER.tilt, spin: MASTER.spin, colors: MASTER.colors };
  /* The same colors for a dark background: ink rings turn cream. */
  function onInk(c) { function m(a) { return a.map(function (h) { return h === PALETTE.ink ? PALETTE.cream : h; }); } return { lat: m(c.lat), lon: m(c.lon) }; }

  root.Globe3D = { onInk: onInk, MASTER: MASTER, PALETTE: PALETTE, PRESETS: PRESETS, presetFor: presetFor, globeRings: globeRings, drawGlobe: drawGlobe, drawFavicon: drawFavicon, makeVariants: makeVariants, BRAND: BRAND, TAU: TAU };
})(typeof window !== 'undefined' ? window : this);
