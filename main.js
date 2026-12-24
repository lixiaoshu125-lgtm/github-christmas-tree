window.READY = false;
window.DURATION = 15;
(function () {
  "use strict";
  var T = window.THREE;
  var qs = new URLSearchParams(location.search);
  var ONLY_T = qs.has("t") ? parseFloat(qs.get("t")) : null;
  var SHOW_LINE = qs.get("line") !== "0";
  var tDataStart = performance.now();       // how long GitHub takes to answer
  var LEVELS = [                            // best first: a level is a whole picture, chosen once,
                                            // never changed again while the film runs
    { name: "full", q: 1, samples: 4, bloom: true, mw: 1024, mh: 576, every: 1 },
    { name: "light85", q: 0.85, samples: 4, bloom: true, mw: 640, mh: 360, every: 2 },
    { name: "light72", q: 0.72, samples: 4, bloom: true, mw: 640, mh: 360, every: 2 },
    { name: "light60", q: 0.6, samples: 4, bloom: true, mw: 640, mh: 360, every: 2 },
    { name: "small", q: 0.6, samples: 2, bloom: true, mw: 640, mh: 360, every: 3 },
    { name: "soft", q: 0.4, samples: 0, bloom: false, mw: 320, mh: 180, every: 12 },
  ];
  var LV = "full", Q = 1, MIRROR_EVERY = 1, frameNo = 0;   // the level in force, and what it means
  var CHOSEN = "", mirrorNow = false;                      // the level once chosen; mirrorNow: the next frame must draw it
  var curW = 0, curH = 0, UH = [];          // size in force, and every material that uses uH
  var BOOT = 0;                              // one number for every start: a late step of an older start does nothing
  var RUN = 0, atRest = false, restT = 15;   // one running number for every loop; the time at rest
  var oldMats = [];                          // materials of the tree that just was: gone after the first new draw
  var STILL = ONLY_T !== null && isFinite(ONLY_T);   // an address with t=: the approved picture, dot for dot
  var FULL = qs.get("quality") === "full";   // recordings: whole window times dpr, 4 samples, no measuring
  var SAMPLES = 0;                           // samples the composer buffers really have, for window._live
  var H = 6.4;                       // tree height; star tip at 7.0
  var rnd = makeRnd();               // every random number of the tree, from this seed
  function makeRnd() { var s = 20261222; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  var GA = 6.283185307 * 0.6180339887, BASE_R = 2.98;
  var U = [];                        // shader materials that need uT / uH
  var sky = null, lake = null, magic = null, env;
  var renderer = new T.WebGLRenderer({ canvas: document.getElementById("cv"), antialias: STILL || FULL, preserveDrawingBuffer: STILL || FULL, powerPreference: "high-performance" });
  // a lamp that does not reach a point adds nothing, but three.js still runs the whole
  // direct lighting maths for it: in the live page RE_Direct_Physical leaves at once
  // when the irradiance is exactly zero. The still picture keeps the original shader.
  if (!STILL) {
    var lpp = T.ShaderChunk.lights_physical_pars_fragment;
    var lpl = "\tvec3 irradiance = dotNL * directLight.color;";
    if (lpp.indexOf(lpl) >= 0) T.ShaderChunk.lights_physical_pars_fragment = lpp.replace(lpl, lpl + "\n\tif (irradiance.x == 0.0 && irradiance.y == 0.0 && irradiance.z == 0.0) return;");
    // one real loop for the lamps: take away only the first unroll pragmas, so the
    // point light loop is written once instead of once per lamp; the other loops
    // keep theirs. A lamp that cannot reach the point is skipped before the maths.
    var lfb = T.ShaderChunk.lights_fragment_begin;
    var lfm = "#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )";
    var lps = "pointLight = pointLights[ i ];";
    var lfs = "#pragma unroll_loop_start";
    var lfe = "#pragma unroll_loop_end";
    var lf0 = lfb.indexOf(lfm);
    if (lf0 >= 0) {
      var lft = lfb.slice(lf0);
      var lp0 = lft.indexOf(lps), ls0 = lft.indexOf(lfs), le0 = lft.indexOf(lfe);
      if (lp0 >= 0 && ls0 >= 0 && le0 >= 0) {
        lft = lft.replace(lfs, "").replace(lfe, "");
        lft = lft.replace(lps, lps + "\n\t\tvec3 plVec = geometryPosition - pointLight.position;\n\t\tif ( dot( plVec, plVec ) > pointLight.distance * pointLight.distance ) continue;");
        T.ShaderChunk.lights_fragment_begin = lfb.slice(0, lf0) + lft;
      }
    }
  }
  renderer.setPixelRatio(1);
  // when we draw smaller than the window, the browser has to make the picture bigger
  // smoothly, never in blocks: image-rendering stays auto (nothing else may set it)
  var cvEl = document.getElementById("cv");
  if (cvEl && cvEl.style) cvEl.style.imageRendering = "auto";
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  var scene = new T.Scene();
  scene.fog = new T.Fog(0x0a1731, 60, 260);
  var cam = new T.PerspectiveCamera(38, 16 / 9, 0.1, 600);
  function glow(vs, fs, extra) {
    var u = { uT: { value: 0 }, uH: { value: 900 } }; if (extra) for (var k in extra) u[k] = extra[k];
    var m = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending, uniforms: u, vertexShader: vs, fragmentShader: fs }); U.push(m); return m;
  }
  function smoothstep(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / Math.max(1e-9, b - a))); return t * t * (3 - 2 * t); }
  function outlineR(y) { return Math.max(0.05, BASE_R * (1 - y / H)); }
  var oR = new Float32Array(16), BANDS = 14;
  function needleR(y) {                        // real outer radius of the needles at height y
    var f = Math.max(0, Math.min(H, y)) * BANDS / H, i0 = Math.floor(f), w = f - i0;
    var a = Math.max(0.15, oR[Math.min(BANDS, i0)]), b = Math.max(0.15, oR[Math.min(BANDS, i0 + 1)]); return Math.max(0.15, a + (b - a) * w);
  }
  function groundY(x, z) {
    var r = Math.sqrt(x * x + z * z), edge = 1.0 - smoothstep(4.3, 5.6, r + 0.30 * Math.sin(Math.atan2(z, x) * 3.1));
    return -0.02 + (0.40 * Math.exp(-r * r / 12.0) + 0.03 * Math.sin(x * 1.7) * Math.cos(z * 1.3)) * edge;
  }
  function makeEnv() {
    var g = new T.Scene();
    var cards = [[0xffd27a, 0, 2.9, 3.3, 1.2], [0xffe8b0, -3.3, 2.0, 1.2, 1.0], [0xffa94a, 2.8, -1.1, 1.5, 0.8],
      [0x7fa8e0, -3.1, -2.3, -2.5, 1.0], [0x101c2e, 0.5, -4.6, 0.0, 2.0], [0xfff6da, 0, 5.3, 0, 2.0], [0x080f1a, 1.6, 0.6, -3.2, 1.6]];
    cards.forEach(function (c) { var m = new T.Mesh(new T.PlaneGeometry(2.6, 2.6), new T.MeshBasicMaterial({ color: c[0], side: T.DoubleSide })); m.position.set(c[1], c[2], c[3]); m.lookAt(0, 0, 0); m.scale.setScalar(c[4]); g.add(m); });
    var pm = new T.PMREMGenerator(renderer); var e = pm.fromScene(g, 0.05).texture; pm.dispose();
    g.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    return e;
  }
  var NEAR = [0x1b4a3e, 0x22584a, 0x2a6a58], TIP = 0x3d7f6e, V = [], C = [];
  function addCone(pos, dir, len, wid, col) {
    var e1 = new T.Vector3(), e2 = new T.Vector3(), dl = dir.lengthSq();
    if (dl < 1e-12 || !isFinite(dl)) dir = new T.Vector3(0, 1, 0); else if (Math.abs(dl - 1) > 1e-4) dir = dir.clone().multiplyScalar(1 / Math.sqrt(dl));
    if (Math.abs(dir.y) < 0.9) { e1.crossVectors(dir, new T.Vector3(0, 1, 0)); var el = e1.lengthSq(); e1 = el < 1e-12 ? new T.Vector3(1, 0, 0) : e1.multiplyScalar(1 / Math.sqrt(el)); } else e1.set(1, 0, 0);
    e2.crossVectors(dir, e1); var e2l = e2.lengthSq(); if (e2l > 1e-12) e2.multiplyScalar(1 / Math.sqrt(e2l)); else e2.set(0, 0, 1);
    var tip = pos.clone().addScaledVector(dir, len), n = 4, c = new T.Color(col);
    for (var i = 0; i < n; i++) {
      var a0 = i / n * 6.283, a1 = (i + 1) / n * 6.283;
      var v0 = pos.clone().addScaledVector(e1, Math.cos(a0) * wid).addScaledVector(e2, Math.sin(a0) * wid);
      var v1 = pos.clone().addScaledVector(e1, Math.cos(a1) * wid).addScaledVector(e2, Math.sin(a1) * wid);
      var nn = new T.Vector3().crossVectors(v1.clone().sub(v0), tip.clone().sub(v0)), nl = nn.lengthSq(); nn = nl > 1e-12 ? nn.multiplyScalar(1 / Math.sqrt(nl)) : new T.Vector3(0, 1, 0);
      var mid = v0.clone().add(v1).add(tip).multiplyScalar(1 / 3), inw = pos.clone().add(tip).multiplyScalar(0.5), flip = nn.dot(mid.clone().sub(inw)) < 0;
      var tri = flip ? [v0, tip, v1] : [v0, v1, tip]; if (flip) nn.negate();
      for (var k = 0; k < 3; k++) { V.push(tri[k].x, tri[k].y, tri[k].z); C.push(nn.x, nn.y, nn.z, c.r, c.g, c.b); }
    }
  }
  function makeBough(seed, kind, L, snowy) {
    var r = (function () { var s = seed; return function () { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; }; })();
    V = []; C = [];
    var sd = new T.Vector3(1, 0.10, 0).normalize(), needles = 28 + kind * 4, droop = 0.30 - kind * 0.045;
    for (var j = 0; j < needles; j++) {
      var s = j / (needles - 1), phi = j * 2.399 + r() * 0.5;
      var base = new T.Vector3(0.05, 0.02, 0).addScaledVector(sd, s * L);
      var rad = new T.Vector3().crossVectors(sd, new T.Vector3(Math.cos(phi) * 0.2, Math.sin(phi), Math.cos(phi) * 0.4)), rl = rad.lengthSq(); rad = rl > 1e-12 ? rad.multiplyScalar(1 / Math.sqrt(rl)) : new T.Vector3(0, 0, 1);
      var dir = new T.Vector3().addScaledVector(sd, 0.72).addScaledVector(rad, 0.70); dir.y -= droop * (1 - s * 0.45); dir.y += 0.42 * Math.max(0, s - 0.70);
      var dl = dir.lengthSq(); dir = dl > 1e-12 ? dir.multiplyScalar(1 / Math.sqrt(dl)) : sd.clone();
      var len = (0.30 + r() * 0.07) * (1 - s * 0.60) + 0.05;
      var col = s > 0.80 ? TIP : (r() > 0.6 ? NEAR[2] : (r() > 0.4 ? NEAR[1] : NEAR[0]));
      addCone(base, dir, len, 0.026 + r() * 0.006, col);
    }
    addCone(new T.Vector3(0.04, 0.02, 0).addScaledVector(sd, L), new T.Vector3().addScaledVector(sd, 0.6).add(new T.Vector3(0, 0.50, 0)).normalize(), 0.26, 0.032, TIP);
    if (snowy) for (var k = 0; k < 4; k++) {
      var ss = 0.12 + k * 0.24;
      addCone(new T.Vector3(0.05, 0.02, 0).addScaledVector(sd, ss * L).add(new T.Vector3(0, 0.06 + r() * 0.02, (r() - 0.5) * 0.10)),
        new T.Vector3(0.10, 1, 0).normalize(), 0.085, 0.022, 0xa8bcd9);
    }
    var g = new T.BufferGeometry(), nv = C.length / 6, N = new Float32Array(nv * 3), CC = new Float32Array(nv * 3);
    for (var i = 0; i < nv; i++) { N[i * 3] = C[i * 6]; N[i * 3 + 1] = C[i * 6 + 1]; N[i * 3 + 2] = C[i * 6 + 2]; CC[i * 3] = C[i * 6 + 3]; CC[i * 3 + 1] = C[i * 6 + 4]; CC[i * 3 + 2] = C[i * 6 + 5]; }
    g.setAttribute("position", new T.Float32BufferAttribute(V, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("color", new T.Float32BufferAttribute(CC, 3)); return g;
  }
  var boughMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.90, metalness: 0.0, envMap: env, envMapIntensity: 0.35, side: T.DoubleSide });
  var KINDS = 4, boughMeshes = [], boughData = [], M4 = new T.Matrix4(), Q4 = new T.Quaternion(), V3 = new T.Vector3();
  var bulbs, pts = [], topStar, starHalo, rays, topLight, balls, pres, sparkTail, sparkCore, sparkHalo, sparkLight, warm, moon, gift;
  var strPts = [], strN = 0, strMaxY = null, starMesh, starN = 40, GCNT = 0, stPos = [], stSz = [], stQu = [], stT = null, shine = null, dust = null, dustPos = null, dustA = null, dustVel = [];
  var cls = 5, GLOW = 1, PL_STR = 1, haloS = 1;             // class 1..6 and its numbers, from classOf
  var poolMat = null, hemi = null;
  function classOf(stars) {                                 // 1..6, needed before sky, lake and effects
    cls = stars < 10 ? 1 : stars < 100 ? 2 : stars < 1000 ? 3 : stars < 10000 ? 4 : stars < 100000 ? 5 : 6;
    return cls;
  }
  function build() {
    // six classes of ornaments, decided by the total number of stars; at the
    // reference numbers (commits 470, stars 14611, followers 1191) class 5
    // is today's picture exactly: every factor below is 1 there.
    var CL = [0, [2, 3, 5, 4, 2.0, 0.18, 0.40, 1.7], [3, 8, 12, 15, 1.65, 0.34, 0.52, 1.95],
      [4, 15, 22, 35, 1.4, 0.52, 0.65, 2.25], [5, 26, 37, 60, 1.2, 0.74, 0.82, 2.55],
      [6, 40, 55, 92, 1.0, 1.0, 1.0, 2.9], [8, 60, 80, 150, 0.92, 1.25, 1.1, 2.9]];   // turns, stars, balls, lamps, lamp distance, glow, light strength, light reach
    var UC = [0, 5, 60, 150, 300, 470, 2000], UF = [0, 3, 20, 80, 400, 1191, 20000];   // usual commits / followers per class
    function fin(v, usual) { return 1 + 0.10 * Math.max(-1, Math.min(1, Math.log10((1 + v) / (1 + usual)))); }
    var ct = CL[cls], turns = ct[0], nStars = ct[1], nScatter = ct[3];
    var fC = fin(data.commits, UC[cls]), fF = fin(data.followers, UF[cls]);
    var nBalls = Math.round(ct[2] * fF);                 // balls follow the followers
    nScatter = Math.round(nScatter * fC);                // more commits: more scattered lamps
    var gapF = ct[4] / fC;                               // more commits: lamps closer together
    var GLOW2 = ct[5], PL_STR2 = ct[6], PL_REACH = ct[7];
    GLOW = GLOW2; PL_STR = PL_STR2;
    var haloF = cls === 6 ? 1.4 : 1, haloS2 = cls === 6 ? 1.25 : 1;   // class 6: a bigger, brighter crown
    haloS = haloS2;
    var NL = 10, RING = [0.26, 0.60, 1.00], RW = [0.34, 0.32, 0.34];
    var perLayer = [80, 86, 92, 96, 100, 100, 92, 96, 104, 112], LENS = [0.98, 0.94, 0.90, 0.86, 0.82, 0.76, 0.70, 0.64, 0.56, 0.46];
    var CAP = 900, idx = [0, 0, 0, 0];
    for (var k = 0; k < KINDS; k++) {
      var im = new T.InstancedMesh(makeBough(99 + k * 7, k, LENS[k], k % 2 === 0), boughMat, CAP);
      im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(CAP * 3).fill(1), 3);
      im.frustumCulled = false; boughMeshes.push(im); scene.add(im);
    }
    var sd0 = new T.Vector3(1, 0.10, 0).normalize(), axis = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), outPos = [];
    for (var li = 0; li < NL; li++) {
      var ty = 0.42 + li * 5.62 / (NL - 1), tr = outlineR(ty);
      for (var ri = 0; ri < 3; ri++) {
        var m = Math.max(4, Math.round(perLayer[li] * RW[ri])), off = li * 1.7 + ri * 2.1;
        for (var j = 0; j < m; j++) {
          var ang = j * GA + off + (rnd() - 0.5) * 0.14;
          var sc = (1.05 - li * 0.055) * (0.86 + rnd() * 0.24) * (li === 0 ? 0.80 : 1.0);   // lowest branches 20 % shorter
          var rB = Math.max(0.03, RING[ri] * tr - sc * 0.42), ca = Math.cos(ang), sa = Math.sin(ang), x = ca * rB, z = sa * rB;
          var ki = (li + ri + j) % KINDS;
          var limR = outlineR(Math.max(0.05, Math.min(H - 0.1, ty)));   // clusters stay inside the outline
          if (rB + sc * LENS[ki] * 0.78 > limR + 0.12) rB = Math.max(0.03, limR + 0.12 - sc * LENS[ki] * 0.78);
          var y = ty + (rnd() - 0.5) * 0.28, gy = groundY(x, z) + 0.12;
          if (y < gy) y = gy; if (y > H - 0.55) continue;
          axis.set(ca, -0.14 - rnd() * 0.10, sa).normalize();
          q1.setFromUnitVectors(sd0, axis); q2.setFromAxisAngle(axis, rnd() * 6.283);
          boughMeshes[ki].setMatrixAt(idx[ki], M4.compose(V3.set(x, y, z), q1.multiply(q2), new T.Vector3(sc, sc, sc)));
          boughData.push({ k: ki, i: idx[ki], pos: V3.clone() }); idx[ki]++;
          var bi2 = Math.min(BANDS, Math.round(y * BANDS / H)), reach = rB + sc * LENS[ki] * 0.82;
          if (reach > oR[bi2]) oR[bi2] = reach;          // measured outline, used by balls and lamps
          if (ri === 2) outPos.push(new T.Vector3(x, y, z));
        }
      }
    }
    for (var k2 = 0; k2 < KINDS; k2++) { boughMeshes[k2].count = Math.min(CAP, idx[k2]); boughMeshes[k2].instanceMatrix.needsUpdate = true; }
    // hidden needles still paint their colour: in the live page every bough gets a twin
    // that writes only depth, so the needles behind are thrown away before the shading.
    // renderOrder -800: before all opaque things of the tree, after the sky (-1000 to -850).
    if (!STILL) {
      var depthMat = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide });
      for (var k3 = 0; k3 < KINDS; k3++) {
        var bm3 = boughMeshes[k3], dm = new T.InstancedMesh(bm3.geometry, depthMat, bm3.count);
        dm.instanceMatrix = bm3.instanceMatrix; dm.count = bm3.count; dm.frustumCulled = false;
        dm.renderOrder = -800; scene.add(dm);
      }
    }
    for (var bi = BANDS - 1; bi >= 0; bi--) oR[bi] = Math.max(oR[bi], Math.max(0.15, oR[bi + 1] * 0.72));
    var body = new T.Mesh(new T.ConeGeometry(0.45 * BASE_R, H - 0.1, 24, 1), new T.MeshStandardMaterial({ color: 0x0c2718, roughness: 1 }));
    body.position.y = (H - 0.1) / 2 - 0.05; scene.add(body);
    var trk = new T.Mesh(new T.CylinderGeometry(0.17, 0.34, 2.3, 14), new T.MeshStandardMaterial({ color: 0x3a2718, roughness: 1 })); trk.position.y = 0.65; scene.add(trk);
    var YS = [0.30, 1.22, 2.16, 3.08, 4.02, 4.98, 5.86], TILT = [0.30, 0.19, 0.26, 0.16, 0.24, 0.14];
    var lampMax = 1200, bp = new Float32Array(lampMax * 3), bs = new Float32Array(lampMax), bph = new Float32Array(lampMax),
      bsz = new Float32Array(lampMax), bc = new Float32Array(lampMax * 3), samples = [], nb = 0, STEP = 0.13;
    var GC = [1.0, 0.68, 0.25];                              // warm gold of every lamp
    var sStep = STEP * gapF;                                // lamps sStep apart along the string
    function ysAt(a) {                                        // height of the string at total turn number a
      var f = Math.max(0, Math.min(6, a * 6 / turns)), i0 = Math.floor(f), w = f - i0;
      return YS[i0] + (YS[Math.min(6, i0 + 1)] - YS[i0]) * w;
    }
    strPts = [];                                             // string path, foot to tip, in lamp order
    for (var r0i = 0; r0i < turns; r0i++) {                 // one clear line: lamps sStep apart along each turn
      var fr = Math.min(1, turns - r0i);                    // a last round that is not complete simply ends
      var h0 = ysAt(r0i), h1 = ysAt(r0i + fr);
      var len = Math.sqrt((h1 - h0) * (h1 - h0) + 6.283 * 6.283 * 1.6 * 1.6 * fr * fr), nP = Math.max(8, Math.round(len / sStep));
      for (var q = 0; q < nP && nb < lampMax; q++) {
        var v = q / nP * fr, a = r0i + v, y = ysAt(a), th = 1.9 + a * 6.283;
        var r0 = needleR(y) * 0.97;                          // in front of the needles, on the real outline
        var x = Math.sin(th) * r0, z = Math.cos(th) * r0;
        var hang = v * 9, sag = 0.06 * (1 - Math.cos(6.283185 * (hang - Math.floor(hang)))) * (0.65 + 0.35 * r0 / BASE_R);
        y += TILT[Math.min(5, Math.floor(a * 6 / turns))] * (x / BASE_R) - sag;
        var i9 = nb++; bp[i9 * 3] = x; bp[i9 * 3 + 1] = y; bp[i9 * 3 + 2] = z;
        bph[i9] = rnd() * 6.283; bsz[i9] = 24.7;             // equal size, 1.3 times as large
        bc[i9 * 3] = GC[0]; bc[i9 * 3 + 1] = GC[1]; bc[i9 * 3 + 2] = GC[2];
        strPts.push(new T.Vector3(x, y, z));
        if (q % 3 === 0) samples.push(new T.Vector3(x, y, z));
      }
    }
    strN = strPts.length;                                  // C1: lamp i of N on the string lights up at p = (i + 1) / N
    for (var s9 = 0; s9 < strN; s9++) bs[s9] = progT((s9 + 1) / strN);
    strMaxY = new Float32Array(strN);                      // running top height of the string, for the scattered lamps
    for (var s9b = 0; s9b < strN; s9b++) strMaxY[s9b] = Math.max(s9b ? strMaxY[s9b - 1] : 0, strPts[s9b].y);
    function strPAtY(y) {                                    // p when the string has reached this height
      var lo = 0, hi = strN - 1;
      while (lo < hi) { var m = (lo + hi) >> 1; if (strMaxY[m] >= y) hi = m; else lo = m + 1; }
      return (lo + 1) / strN;
    }
    var step = Math.max(1, Math.ceil(outPos.length / 220)), sc2 = 0;                    // walk always with the approved film's step
    var walkN = Math.min(nScatter >= 92 ? nScatter : 92, Math.ceil(outPos.length / step));
    for (var n8 = 0; n8 < walkN && sc2 < nScatter && nb < lampMax; n8++) {
      if (nScatter < 92 && Math.floor((n8 + 1) * nScatter / 92) === Math.floor(n8 * nScatter / 92)) continue;   // left out of the spread: no random calls
      var po = outPos[n8 * step], rad = Math.sqrt(po.x * po.x + po.z * po.z), k3 = rad > 0.05 ? Math.min(0.88, 0.50 + rnd() * 0.44) : 1.0, i10 = nb++;
      var rr6 = needleR(po.y) * k3;
      bp[i10 * 3] = (po.x / rad) * rr6 + (rnd() - 0.5) * 0.10; bp[i10 * 3 + 1] = po.y + (rnd() - 0.5) * 0.16; bp[i10 * 3 + 2] = (po.z / rad) * rr6 + (rnd() - 0.5) * 0.10;
      bs[i10] = progT(strPAtY(po.y));                        // C1: scattered lamps go on with the string at their height
      bph[i10] = rnd() * 6.283; bsz[i10] = 10.0;
      bc[i10 * 3] = GC[0]; bc[i10 * 3 + 1] = GC[1]; bc[i10 * 3 + 2] = GC[2]; sc2++;
    }
    var lampTotal = nb;
    var bg = new T.BufferGeometry();
    bg.setAttribute("position", new T.BufferAttribute(bp, 3)); bg.setAttribute("aStart", new T.BufferAttribute(bs, 1)); bg.setAttribute("aPhase", new T.BufferAttribute(bph, 1));
    bg.setAttribute("aSize", new T.BufferAttribute(bsz, 1)); bg.setAttribute("aCol", new T.BufferAttribute(bc, 3)); bg.setDrawRange(0, lampTotal); bg.boundingSphere = new T.Sphere(new T.Vector3(0, H / 2, 0), H);
    bulbs = new T.Points(bg, glow(
      "attribute float aStart,aPhase,aSize;attribute vec3 aCol;varying vec3 vC;varying float vL;uniform float uT,uH;void main(){float d=uT-aStart;float ps=d<=0.0?0.0:d<0.18?1.25*(d/0.18):d<0.35?1.25-0.25*((d-0.18)/0.17):1.0;float flash=(d>0.0&&d<0.3)?2.0:1.0;float tw=0.86+0.14*sin(uT*2.9+aPhase);vC=aCol;vL=ps*tw*flash;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=aSize*(uH/900.0)*ps*(15.0/max(1.0,length((modelViewMatrix*vec4(position,1.)).xyz)));}",
      "varying vec3 vC;varying float vL;void main(){float d=length(gl_PointCoord-0.5);float core=exp(-d*d*240.0);float halo=exp(-d*d*16.0);float g=min(1.0,core*1.10+halo*0.34)*vL;if(g<0.004)discard;gl_FragColor=vec4(mix(vec3(1.0,0.32,0.05),vec3(1.0,0.55,0.12),core)*g*1.8,g);}"
    )); bulbs.frustumCulled = false; scene.add(bulbs);
    var plN = Math.min(30, samples.length);
    for (var i2 = 0; i2 < plN; i2++) {
      var s = samples[Math.floor(i2 * samples.length / plN)], l = new T.PointLight(0xffb266, 0, PL_REACH, 1.7);
      l.color.setHex(0xffb340);
      var rad2 = Math.sqrt(s.x * s.x + s.z * s.z), k4 = rad2 > 0.05 ? 0.82 : 1.0;   // inside the outer branches
      var yy2 = Math.max(1.55, s.y + 0.14);                    // never beside a gift: no burning spot
      l.position.set(s.x * k4, yy2, s.z * k4); scene.add(l); pts.push({ l: l, y: yy2 });
    }
    for (var b2 = 0; b2 < boughData.length; b2++) {
      var p3 = boughData[b2].pos, best = 100;
      for (var s2 = 0; s2 < samples.length; s2 += 2) { var d2 = p3.distanceTo(samples[s2]); if (d2 < best) best = d2; }
      var w3 = Math.min(1.65, 1.00 + Math.max(0, 1 - best / 1.15) * 0.62);
      w3 = 1.00 + Math.min(0.65, (w3 - 1.00) * GLOW);   // the part above 1.00 follows the glow
      boughMeshes[boughData[b2].k].instanceColor.setXYZ(boughData[b2].i, w3 * 0.88, w3 * 0.97, w3 * 1.04);
    }
    boughMeshes.forEach(function (mm) { mm.instanceColor.needsUpdate = true; });
    var ballN = nBalls;
    balls = new T.InstancedMesh(new T.SphereGeometry(1, 20, 14), new T.MeshStandardMaterial({ color: 0xffffff, metalness: 0.92, roughness: 0.16, envMap: env, envMapIntensity: 1.15 }), ballN);
    balls.frustumCulled = false;
    balls.userData.s = new Float32Array(ballN); balls.userData.sz = new Float32Array(ballN); balls.userData.pos = [];
    var PAL = [0xe82b36, 0xffd257, 0xd8a64a, 0x177d46], Wt = [0.42, 0.34, 0.12, 0.12], used = [];
    var camAng = 1.5708 - 0.2443;                           // ornament angle facing the camera at 13 s
    var visB = Math.ceil(ballN * 0.75), visS = Math.ceil(nStars * 0.75);   // at least three of four on the seen side
    var few = cls <= 3;                                   // classes 1 to 3: spread over the whole seen side, low to tip
    var big6 = cls === 6;                                 // class 6: smaller, 1.6 ball widths apart
    function gs(i, o) { var v = i * 0.618 + o; return v - Math.floor(v); }  // golden section, only the part after the comma
    function faceAng(i) {                                   // seen side from -0.95 to +0.95, in golden section order; the rest behind
      var j = i % 3; return camAng + (few && i < visB ? -0.95 + gs(i, 0) * 1.90 : j === 0 ? -0.88 : j === 1 ? 0.95 : Math.PI + Math.sin(i * 1.9) * 0.9);
    }
    function starAng(i) {                                   // same rule for the stars, shifted by 0.31, no random calls
      var j = i % 3, v = 0.425 + 0.175 * Math.sin(i * 1.9);                             // 0.25 to 0.6, wobbles with the index
      return camAng + (few && i < visS ? -0.95 + gs(i, 0.31) * 1.90 : j === 0 ? v : j === 1 ? -v : Math.PI + Math.sin(i * 1.9) * 0.4);
    }
    for (var n2 = 0; n2 < ballN; n2++) {
      var u = (n2 + 0.5) / ballN, y = few ? 0.95 + u * 4.55 : 0.66 + u * 5.28, sz = (big6 ? 0.92 : 1) * (0.150 - 0.060 * u), ang = ballN < 30 ? faceAng(n2) : n2 * GA + 0.4;
      var rr5 = needleR(y) * 0.95 - sz * 0.10, bestD = -1, pick = null;
      for (var tryi = 0; tryi < 9; tryi++) {
        var a2 = ang + tryi * 0.62, yy = y + (tryi % 3 === 1 ? 0.14 : tryi % 3 === 2 ? -0.13 : 0);
        var cr = Math.max(0.10, needleR(yy) * 0.95 - sz * 0.10);
        var cand = new T.Vector3(Math.cos(a2) * cr, yy - 0.08, Math.sin(a2) * cr);
        var mind = 99; for (var q2 = 0; q2 < used.length; q2++) { var dd = cand.distanceTo(used[q2]); if (dd < mind) mind = dd; }
        if (mind > bestD) { bestD = mind; pick = cand; }
        if (mind > sz * (big6 ? 3.2 : 2.05) + 0.02) break;   // class 6: 1.6 ball widths apart
      }
      if (!pick) pick = new T.Vector3(Math.cos(ang) * rr5, y - 0.08, Math.sin(ang) * rr5);
      var pk = rnd(), si = 0; for (var s3 = 0; s3 < 4; s3++) { pk -= Wt[s3]; if (pk <= 0) { si = s3; break; } }
      balls.setColorAt(n2, new T.Color(PAL[si]));
      used.push(pick); balls.userData.pos.push(pick); balls.userData.sz[n2] = sz;
    }
    var bo = []; for (var ob = 0; ob < ballN; ob++) bo.push(ob);                        // C3: ball i of 55, sorted by height, appears at p = (i + 1) / 55
    bo.sort(function (a, b) { return balls.userData.pos[a].y - balls.userData.pos[b].y; });
    for (var rb = 0; rb < ballN; rb++) balls.userData.s[bo[rb]] = progT((rb + 1) / ballN);
    balls.instanceColor.needsUpdate = true; scene.add(balls);
    // C4: NEW REPOS = big gifts on the snow in front of the tree. As many as
    // new repos, at most 7, none when it is 0. Gift j lands when floor(G * p)
    // reaches j + 1, so the last one lands exactly at p = 1.
    pres = new T.Group();
    GCNT = Math.min(7, Math.max(0, data.newRepos || 0));
    var GCOL = [0xd62530, 0xf5c94f, 0xd62530, 0xf5c94f, 0xd62530, 0xd62530, 0xf5c94f];
    var GAN = [-0.38, -0.07, 0.24, 0.55, 0.86, -0.62, 1.10];         // flat bow centred at +0.24, where the camera stands at 13 s
    var GRAD = [3.02, 2.90, 2.86, 2.90, 3.02, 3.30, 3.30];
    var rib = new T.MeshStandardMaterial({ color: 0xf6d160, metalness: 0.45, roughness: 0.28, envMap: env, envMapIntensity: 0.9 });
    var rib2 = new T.MeshStandardMaterial({ color: 0xffe2a0, metalness: 0.35, roughness: 0.35, envMap: env, envMapIntensity: 0.7 });
    for (var n4 = 0; n4 < GCNT; n4++) {
      var w4 = 0.72 + (n4 % 3) * 0.045 - (n4 === 1 ? 0.03 : 0), hh = 0.58 - (n4 % 2) * 0.045, d = 0.62 - (n4 % 3) * 0.035;
      var ang3 = GAN[n4] + (rnd() - 0.5) * 0.05, rr3 = GRAD[n4] + (rnd() - 0.5) * 0.06;   // in front of the tree, well apart
      var gx = Math.sin(ang3) * rr3, gz = Math.cos(ang3) * rr3, gy = groundY(gx, gz), g2 = new T.Group();
      g2.add(new T.Mesh(new T.BoxGeometry(w4, hh, d), new T.MeshStandardMaterial({ color: GCOL[n4], roughness: 0.50, metalness: 0.06, envMap: env, envMapIntensity: 0.45 })));
      var r1 = new T.Mesh(new T.BoxGeometry(w4 + 0.03, hh + 0.03, 0.15), rib); r1.rotation.y = (rnd() - 0.5) * 0.25; g2.add(r1);
      var r2 = new T.Mesh(new T.BoxGeometry(0.15, hh + 0.03, d + 0.03), rib); r2.rotation.y = (rnd() - 0.5) * 0.25; g2.add(r2);
      var bow = new T.Group();
      for (var lb = 0; lb < 2; lb++) { var loop = new T.Mesh(new T.TorusGeometry(0.115, 0.042, 8, 16), rib2); loop.position.set(lb ? 0.098 : -0.098, 0.055, 0); loop.rotation.set(0, lb ? -0.55 : 0.55, lb ? -0.7 : 0.7); bow.add(loop); }
      var knot = new T.Mesh(new T.SphereGeometry(0.058, 10, 8), rib2); knot.position.y = 0.026; knot.scale.set(1.2, 0.8, 1.0); bow.add(knot);
      bow.position.y = hh / 2 + 0.05; bow.scale.setScalar(0.92 + rnd() * 0.22); g2.add(bow);
      g2.position.set(gx, gy + hh / 2, gz); g2.rotation.y = ang3 + Math.PI + (rnd() - 0.5) * 0.5;
      g2.userData = { y: hh / 2, base: gy, land: GCNT ? progT((n4 + 1) / GCNT) : 12 };
      pres.add(g2);
    }
    scene.add(pres);
    starN = nStars;
    // C2: golden star ornaments on the outer needles, turned outwards,
    // sorted by height; star i of n appears at p = (i + 1) / n.
    starMesh = new T.InstancedMesh(starGeo(1, 0.28),
      new T.MeshStandardMaterial({ color: 0xffc76a, vertexColors: true, metalness: 0.95, roughness: 0.14, envMap: env, envMapIntensity: 1.5, emissive: new T.Color(0.35, 0.18, 0.03) }), starN);
    starMesh.frustumCulled = false;
    for (var s4 = 0; s4 < starN; s4++) {
      var u4 = (s4 + 0.5) / starN, y4 = few ? 1.20 + u4 * 4.00 : 0.56 + u4 * 5.56, sz4 = (big6 ? 0.92 : 1) * (0.150 - 0.050 * u4), ang4 = starN < 30 ? starAng(s4) : s4 * GA + 1.1;
      var pick4 = null, best4 = -1;
      for (var t4 = 0; t4 < 10; t4++) {
        var a4 = ang4 + t4 * 0.62, yy4 = Math.max(0.4, Math.min(H - 0.3, y4 + (t4 % 3 === 1 ? 0.16 : t4 % 3 === 2 ? -0.15 : 0)));
        var out4 = new T.Vector3(Math.cos(a4), 0, Math.sin(a4)), r4 = needleR(yy4) + 0.02;
        var cand = new T.Vector3(out4.x * r4, yy4, out4.z * r4), mind = 99;
        for (var b3 = 0; b3 < balls.userData.pos.length; b3++) { var d4 = cand.distanceTo(balls.userData.pos[b3]); if (d4 < mind) mind = d4; }
        for (var s5 = 0; s5 < stPos.length; s5++) { var d5 = cand.distanceTo(stPos[s5]); if (d5 < mind) mind = d5; }
        if (mind > best4) { best4 = mind; pick4 = cand; }
        if (mind > sz4 * 3.2 + 0.04) break;                 // at least 1.6 ball widths apart
      }
      if (!pick4) pick4 = new T.Vector3(Math.cos(ang4) * (needleR(y4) + 0.02), y4, Math.sin(ang4) * (needleR(y4) + 0.02));
      var dir4 = new T.Vector3(pick4.x, 0.35, pick4.z).normalize();   // turned outwards and a little up
      var da4 = Math.atan2(pick4.z, pick4.x) - camAng;                // horizontal angle from the camera at 13 s
      if (da4 > Math.PI) da4 -= 2 * Math.PI; else if (da4 < -Math.PI) da4 += 2 * Math.PI;
      var ad4 = Math.abs(da4) * 57.2958;                              // edge-on stars mirror white: turn, not move, to 55 deg
      if (ad4 > 55 && ad4 < 125) { var na4 = camAng + (da4 < 0 ? -1 : 1) * 0.95993; dir4 = new T.Vector3(Math.cos(na4), 0.35, Math.sin(na4)).normalize(); }
      var q4 = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), dir4);
      var q5 = new T.Quaternion().setFromAxisAngle(dir4, (rnd() - 0.5) * 0.9);
      stPos.push(pick4); stSz.push(sz4); stQu.push(q4.multiply(q5));
    }
    scene.add(starMesh);
    // the shine: one Points object for every ornament, a soft golden point that
    // glows for 0.4 s when it appears; 2.5 % of the picture height at most
    var shN = ballN + starN + GCNT, shp = new Float32Array(shN * 3), sht = new Float32Array(shN), k9 = 0;   // lamps get no shine point: their 2x flash is enough
    function shAdd(x, y, z, st) { shp[k9 * 3] = x; shp[k9 * 3 + 1] = y; shp[k9 * 3 + 2] = z; sht[k9] = st; k9++; }
    for (var b9 = 0; b9 < ballN; b9++) shAdd(balls.userData.pos[b9].x, balls.userData.pos[b9].y, balls.userData.pos[b9].z, balls.userData.s[b9]);
    var starT = new Float32Array(starN);
    for (var s9c = 0; s9c < starN; s9c++) { var st4 = progT((s9c + 1) / starN); shAdd(stPos[s9c].x, stPos[s9c].y, stPos[s9c].z, st4); starT[s9c] = st4; }
    for (var g9 = 0; g9 < GCNT; g9++) shAdd(pres.children[g9].position.x, pres.children[g9].position.y, pres.children[g9].position.z, pres.children[g9].userData.land);
    stT = starT;                                   // star ornament times, for the render loop
    var shg = new T.BufferGeometry();
    shg.setAttribute("position", new T.BufferAttribute(shp, 3)); shg.setAttribute("aStart", new T.BufferAttribute(sht, 1));
    shg.boundingSphere = new T.Sphere(new T.Vector3(0, H / 2, 0), H + 2);
    shine = new T.Points(shg, glow(
      "attribute float aStart;uniform float uT,uH;varying float vA;void main(){float d=uT-aStart;vA=d<=0.0||d>0.4?0.0:(d<0.12?d/0.12:(0.4-d)/0.28);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=22.5*(uH/900.0);}",
      "varying float vA;void main(){float d=length(gl_PointCoord-0.5);float a=exp(-d*d*34.0)*vA;if(a<0.004)discard;gl_FragColor=vec4(vec3(1.0,0.72,0.30)*a*0.35,a*0.35);}"
    ));
    shine.frustumCulled = false; scene.add(shine);
    // gold dust out of the big star at exactly 12.0 s
    var DN = 180, dp = new Float32Array(DN * 3), da = new Float32Array(DN);
    dustVel = [];
    for (var d9 = 0; d9 < DN; d9++) {
      var th9 = rnd() * 6.283, el9 = (rnd() - 0.15) * 3.14, sp9 = 0.5 + rnd() * 1.7;
      dustVel.push(new T.Vector3(Math.cos(th9) * Math.cos(el9) * sp9, Math.abs(Math.sin(el9)) * sp9 * 0.9 + 0.35, Math.sin(th9) * Math.cos(el9) * sp9));
      dp[d9 * 3] = 0; dp[d9 * 3 + 1] = 6.48; dp[d9 * 3 + 2] = 0;
    }
    var dg = new T.BufferGeometry();
    dustPos = new T.BufferAttribute(dp, 3); dustA = new T.BufferAttribute(da, 1);
    dg.setAttribute("position", dustPos); dg.setAttribute("aA", dustA);
    dg.boundingSphere = new T.Sphere(new T.Vector3(0, 7.4, 0), 4);
    dust = new T.Points(dg, glow(
      "attribute float aA;uniform float uH;varying float vA;void main(){vA=aA;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=6.3*(uH/900.0);}",
      "varying float vA;void main(){float d=length(gl_PointCoord-0.5);float a=exp(-d*d*42.0)*vA;if(a<0.003)discard;gl_FragColor=vec4(vec3(1.0,0.75,0.32)*a*1.3,a);}"
    ));
    dust.frustumCulled = false; scene.add(dust);
    topStar = new T.Mesh(starGeo(0.52, 0.108), new T.ShaderMaterial({
      fog: false, uniforms: { uB: { value: 0 } },
      vertexShader: "attribute float aB;attribute vec3 aN;varying float vB;varying vec3 vN2;varying vec3 vV;varying vec2 vP;void main(){vB=aB;vP=position.xy;float nl=length(aN);vN2=nl>0.0001?aN/nl:vec3(0.0,0.0,1.0);vec4 wp=modelMatrix*vec4(position,1.0);vV=normalize(cameraPosition-wp.xyz);gl_Position=projectionMatrix*viewMatrix*wp;}",
      fragmentShader: "varying float vB;varying vec3 vN2;varying vec3 vV;varying vec2 vP;uniform float uB;void main(){vec3 n=normalize(vN2);vec3 v=normalize(vV);float e=uB*(0.30+0.85*vB)*(0.45+0.55*max(0.0,dot(n,v)));float m=1.0-min(1.0,length(vP)/0.52);vec3 c=mix(vec3(0.85,0.30,0.03),vec3(1.0,0.50,0.08),m);gl_FragColor=vec4(c*min(1.4,e*1.4),1.0);}"
    }));
    topStar.position.y = 6.48; topStar.rotation.y = 0.35; topStar.scale.setScalar(0.001); scene.add(topStar);
    starHalo = new T.Mesh(new T.PlaneGeometry(1, 1), glow(
      "varying vec2 vU;void main(){vU=uv-0.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      "varying vec2 vU;uniform float uI;void main(){float r=length(vU);float a=exp(-r*r*11.0)*pow(max(0.0,1.0-r*2.0),2.0);gl_FragColor=vec4(vec3(1.0,0.42,0.08)*a*0.30*uI,a*uI*0.85);}", { uI: { value: 0 } }));
    starHalo.position.y = 6.48; starHalo.scale.set(2.6 * haloF, 2.6 * haloF, 1); scene.add(starHalo);
    rays = new T.Mesh(new T.PlaneGeometry(1, 1), glow(
      "varying vec2 vU;void main(){vU=uv-0.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      "varying vec2 vU;uniform float uI;void main(){float r=length(vU);float a=exp(-r*r*24.0);float ray=pow(max(0.0,abs(cos(atan(vU.y,vU.x)*5.0))),46.0)*exp(-r*9.0);gl_FragColor=vec4(vec3(1.0,0.85,0.50)*(a*0.14+ray*0.26)*uI,(a+ray*0.5)*uI);}", { uI: { value: 0 } }));
    rays.position.y = 6.48; rays.scale.set(2.3 * haloF, 2.3 * haloF, 1); scene.add(rays);
    topLight = new T.PointLight(0xffc46a, 0, 5.5, 2); topLight.position.y = 6.48; scene.add(topLight);
    if (!lake) {
      var gp = new T.CircleGeometry(5.6, 64), gpa = gp.attributes.position;
      for (var i4 = 0; i4 < gpa.count; i4++) gpa.setZ(i4, Math.max(0.0, groundY(gpa.getX(i4), gpa.getY(i4))));
      gp.computeVertexNormals();
      var mound = new T.Mesh(gp, new T.MeshStandardMaterial({ color: 0xbad4ef, roughness: 0.85, envMap: env, envMapIntensity: 0.18 }));
      mound.rotation.x = -Math.PI / 2; mound.position.y = -0.03; scene.add(mound);
      var pool = new T.Mesh(new T.CircleGeometry(4.6, 40), glow(
        "varying vec2 vU;void main(){vU=uv-0.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        "varying vec2 vU;uniform float uI;void main(){float r=length(vU)*2.0;float a=pow(max(0.0,1.0-r),2.4)*uI;gl_FragColor=vec4(vec3(0.98,0.66,0.30)*a*0.80,a);}", { uI: { value: 0 } }));
      pool.rotation.x = -Math.PI / 2; pool.position.y = 0.06; scene.add(pool); poolMat = pool.material;
    }
    var sn = 1150, sp = new Float32Array(sn * 3), sv = new Float32Array(sn);
    for (var n5 = 0; n5 < sn; n5++) { var f5 = n5 < sn / 4;
      sp[n5 * 3] = (rnd() - 0.5) * (f5 ? 12 : 24); sp[n5 * 3 + 1] = rnd() * 9; sp[n5 * 3 + 2] = f5 ? 6.0 + rnd() * 8.0 : -8 + rnd() * 16; sv[n5] = f5 ? 2.0 + rnd() * 1.4 : 0.8 + rnd() * 0.9; }
    var sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(sp, 3)); sg.setAttribute("aSize", new T.BufferAttribute(sv, 1));
    sg.boundingSphere = new T.Sphere(new T.Vector3(0, 4.5, 0), 22);
    scene.add((function () {
      var m = new T.Points(sg, glow(
        "attribute float aSize;uniform float uT,uH;varying float vA;varying float vS;void main(){vec3 p=position;p.y=mod(p.y-uT*(0.42+aSize*0.055),9.0);p.x+=sin(uT*0.45+p.y*0.6)*0.45;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);vA=0.28+0.55*clamp(p.y/6.0,0.0,1.0);vS=aSize;gl_PointSize=aSize*(uH/900.0)*(10.0/max(1.0,length((modelViewMatrix*vec4(p,1.)).xyz)));}",
        "varying float vA;varying float vS;void main(){float d=length(gl_PointCoord-0.5);float k=mix(52.0,16.0,clamp((vS-1.4)/3.0,0.0,1.0));float a=exp(-d*d*k)*vA*0.55;gl_FragColor=vec4(vec3(0.78,0.83,0.98)*a,a);}"
      )); m.frustumCulled = false; return m;
    })());
    var tp = new Float32Array(60 * 3), ta = new Float32Array(60), tsz = new Float32Array(60), tg = new T.BufferGeometry();
    tg.setAttribute("position", new T.BufferAttribute(tp, 3)); tg.setAttribute("aA", new T.BufferAttribute(ta, 1)); tg.setAttribute("aSize", new T.BufferAttribute(tsz, 1)); tg.boundingSphere = new T.Sphere(new T.Vector3(0, H, 0), 16);
    sparkTail = new T.Points(tg, glow("attribute float aA,aSize;uniform float uT,uH;varying float vA;void main(){vA=aA;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=aSize*(uH/1080.0);}",
      "varying float vA;void main(){float d=length(gl_PointCoord-0.5);float a=exp(-d*d*90.)*vA;if(a<0.004)discard;gl_FragColor=vec4(vec3(1.0,0.76,0.34)*a*1.05,a);}"));
    sparkTail.frustumCulled = false; scene.add(sparkTail);
    sparkCore = new T.Points(onePt(), glow("uniform float uH,uS;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=uS*(uH/1080.0);}",
      "uniform float uI;void main(){float d=length(gl_PointCoord-0.5);float a=exp(-d*d*260.0)*uI;gl_FragColor=vec4(vec3(1.0,0.90,0.64)*a*0.80,a);}", { uS: { value: 11 }, uI: { value: 0 } }));
    sparkHalo = new T.Points(onePt(), glow("uniform float uH,uS;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=uS*(uH/1080.0);}",
      "uniform float uI;void main(){float d=length(gl_PointCoord-0.5);float a=exp(-d*d*18.0)*uI;gl_FragColor=vec4(vec3(1.0,0.74,0.36)*a*0.30,a);}", { uS: { value: 34 }, uI: { value: 0 } }));
    sparkCore.frustumCulled = false; sparkHalo.frustumCulled = false; scene.add(sparkCore); scene.add(sparkHalo);
    sparkLight = new T.PointLight(0xffb060, 0, 1.6, 2.0); scene.add(sparkLight);
    // classes 1 to 3: with the extra cold light they looked teal, not green:
    // the moon light halfway to a neutral warm white, the sky of the hemisphere
    // light to a muted green grey; same brightness, classes 4 to 6 unchanged
    var coldC = cls <= 3 ? 0xcedbf0 : 0x9cc4ff, hemiC = cls <= 3 ? 0x334238 : 0x223a5c;
    moon = new T.DirectionalLight(coldC, 1.50); moon.position.set(-7.5, 7.0, 7.0); scene.add(moon);
    hemi = new T.HemisphereLight(hemiC, 0x060a13, 0.23); scene.add(hemi);
    warm = new T.PointLight(0xffb340, 0, 4.6, 2.2); warm.position.set(0, 1.8, 3.8); scene.add(warm);
    gift = new T.PointLight(0xffb340, 0, 7.0, 2.2); gift.position.set(0, 1.5, 0.2); scene.add(gift);
    var composer = new T.EffectComposer(renderer); composer.addPass(new T.RenderPass(scene, cam));
    var bloom = new T.UnrealBloomPass(new T.Vector2(960, 540), 0.32, 0.34, 1.0); composer.addPass(bloom); composer.addPass(new T.OutputPass());
    // the buffers of the composer have no samples, so the antialias of the canvas does
    // nothing: live gets 4 of them, on both buffers, before the shaders are compiled and
    // before the first draw. The still picture keeps exactly what the film was made with.
    if (!STILL) { composer.renderTarget1.samples = 4; composer.renderTarget2.samples = 4; SAMPLES = 4; }
    window._composer = composer; window._bloom = bloom;
    window._info = { bulbs: lampTotal, boughs: boughData.length, balls: ballN, gifts: pres.children.length };
    // one loop sets uH for all of them: ours and the sky's
    UH = [];
    scene.traverse(function (o) {
      var m = o.material; if (!m) return;
      var ms = Array.isArray(m) ? m : [m];
      for (var mi = 0; mi < ms.length; mi++) { var mm = ms[mi]; if (mm.uniforms && mm.uniforms.uH && UH.indexOf(mm) < 0) UH.push(mm); }
    });
  }
  function onePt() { var g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array([0, 0, 0]), 3)); g.boundingSphere = new T.Sphere(new T.Vector3(0, 0, 0), 60); return g; }
  function starGeo(s, th) {
    var P = [], N = [], B = [], CC = [], i, a, r, pt = [];
    for (i = 0; i < 10; i++) { r = (i % 2 === 0 ? 1 : 0.40) * s; a = i / 10 * 6.283 + Math.PI / 2; pt.push([Math.cos(a) * r, Math.sin(a) * r]); }
    var br = [1.0, 0.52, 0.88, 0.40, 0.74, 0.60, 0.96, 0.46, 0.68, 0.32];
    function tri(p0, p1, p2, nn, b, cc) {
      P.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
      for (var k = 0; k < 3; k++) { N.push(nn[0], nn[1], nn[2]); B.push(b); CC.push(cc, cc, cc); }
    }
    for (i = 0; i < 10; i++) {
      var j = (i + 1) % 10, na = Math.cos(a), nb2 = Math.sin(a), b2 = (br[i] + br[j]) * 0.5;
      tri([0, 0, th / 2], pt[i].concat([th / 2]), pt[j].concat([th / 2]), [0, 0, 1], br[i], 1);
      tri([0, 0, -th / 2], pt[j].concat([-th / 2]), pt[i].concat([-th / 2]), [0, 0, -1], br[i] * 0.42, 1);
      // narrow sides dark bronze: seen from the side they are not white sticks
      tri(pt[i].concat([th / 2]), pt[j].concat([th / 2]), pt[j].concat([-th / 2]), [na * 0.6, nb2 * 0.6, 0.6], b2 * 0.85, 0.16);
      tri(pt[i].concat([th / 2]), pt[j].concat([-th / 2]), pt[i].concat([-th / 2]), [na * 0.6, nb2 * 0.6, 0.6], b2 * 0.62, 0.16);
    }
    var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("aB", new T.Float32BufferAttribute(B, 1)); g.setAttribute("aN", new T.Float32BufferAttribute(N, 3)); g.setAttribute("color", new T.Float32BufferAttribute(CC, 3)); return g;
  }
  function ease(u) { return u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u); }
  // A. one progress p(t) for everything: 0 until 0.8 s, straight lines through
  // (0.8,0) (4,0.20) (7,0.50) (10,0.80) (12,1), then 1. And its inverse progT(p).
  var PT = [0.8, 4, 7, 10, 12], PP = [0, 0.20, 0.50, 0.80, 1];
  function prog(t) {
    if (t <= PT[0]) return 0; if (t >= PT[4]) return 1;
    for (var i = 0; i < 4; i++) if (t <= PT[i + 1]) { var u = (t - PT[i]) / (PT[i + 1] - PT[i]); return PP[i] + (PP[i + 1] - PP[i]) * u; }
    return 1;
  }
  function progT(p) {
    p = Math.max(0, Math.min(1, p));
    if (p <= 0) return PT[0]; if (p >= 1) return PT[4];
    for (var i = 0; i < 4; i++) if (p <= PP[i + 1]) { var u = (p - PP[i]) / (PP[i + 1] - PP[i]); return PT[i] + (PT[i + 1] - PT[i]) * u; }
    return PT[4];
  }
  // every ornament: size 0 -> 1.25 in 0.18 s, back to 1.0 in 0.17 s
  function popS(t, st) { var d = t - st; if (d <= 0) return 0; if (d < 0.18) return 1.25 * (d / 0.18); if (d < 0.35) return 1.25 - 0.25 * ((d - 0.18) / 0.17); return 1; }
  function sparkPos(t) {
    var q;
    if (t < 0.8) {                                   // D: spiral in from upper right to the foot of the string, like the first film
      var u = Math.min(1, t / 0.8);
      var f0 = strPts.length ? strPts[0] : new T.Vector3(0, 0.45, 2.9);
      var rf = Math.sqrt(f0.x * f0.x + f0.z * f0.z), sp = 5.2 * (1 - ease(u));
      var af = Math.atan2(f0.z, f0.x) - 6.283, a1 = 0.9 + (af - 0.9) * u;   // about one and a fourth turn, landing on the foot angle
      var rz = rf + sp, qz = new T.Vector3(Math.cos(a1) * rz, 7.6 - u * 7.4, Math.sin(a1) * rz);
      var w0 = smoothstep(0.9, 1.0, u);             // take over the sag and tilt of the very first lamp
      q = new T.Vector3(qz.x + (f0.x - qz.x) * w0, qz.y + (f0.y - qz.y) * w0, qz.z + (f0.z - qz.z) * w0);
    } else if (t < 11.6) {                           // runs along the string: its place is the point of the string at p, 0.25 out
      var p = prog(t), idx = p * (strN - 1), i0 = Math.floor(idx), w = idx - i0;
      var a5 = strPts[Math.min(strN - 1, i0)], b5 = strPts[Math.min(strN - 1, i0 + 1)];
      q = new T.Vector3(a5.x + (b5.x - a5.x) * w, a5.y + (b5.y - a5.y) * w, a5.z + (b5.z - a5.z) * w);
      var rl = Math.sqrt(q.x * q.x + q.z * q.z);
      if (rl > 0.05) q.x += (q.x / rl) * 0.25, q.z += (q.z / rl) * 0.25;
    } else if (t < 12.0) {                           // leaves the string and rises to the big star
      var u3 = ease((t - 11.6) / 0.4);
      q = strPts[strN - 1].clone().lerp(new T.Vector3(0, 6.48, 0), u3);
    } else q = new T.Vector3(0, 6.48, 0);            // goes out at the star
    var dd = q.distanceTo(cam.position);
    if (dd < 6) { var off = q.clone().sub(cam.position), ol = off.length(); if (ol > 1e-9) q.add(off.multiplyScalar((6 - dd) / ol)); }
    return q;
  }
  function pop(t, st) { var f = (t - st) / 0.5; if (f <= 0) return 0; return f < 1 ? f * (1 + 0.3 * Math.sin(f * Math.PI)) : 1 + 0.015 * Math.sin((t - st) * 1.7); }
  function restSize() {                           // the canvas at rest: the window times devicePixelRatio,
    // the longer side at most 2560, never smaller than the window times Q; the soft level:
    // the window times 0.6; the browser makes the picture bigger smoothly
    var d = window.devicePixelRatio || 1;
    var w = Math.max(1, Math.round(innerWidth * d)), h = Math.max(1, Math.round(innerHeight * d));
    var long = Math.max(w, h), s = long > 2560 ? 2560 / long : 1;
    var ww = Math.max(1, Math.round(w * s)), hh = Math.max(1, Math.round(h * s));
    if (LV === "soft") return { w: Math.max(1, Math.round(innerWidth * 0.6)), h: Math.max(1, Math.round(innerHeight * 0.6)) };
    var mn = Q;                                   // never below the level's own size
    return { w: Math.max(ww, Math.max(1, Math.round(innerWidth * mn))),
             h: Math.max(hh, Math.max(1, Math.round(innerHeight * mn))) };
  }
  function liveSize() {                           // the film: window size times q, rounded
    return { w: Math.max(1, Math.round(innerWidth * Q)), h: Math.max(1, Math.round(innerHeight * Q)) };
  }
  function fitCamera(w, h) {                      // an upright phone: the whole tree, never squeezed
    var a = w / Math.max(1, h);                   // only fov and aspect change, the picture keeps its shape
    cam.aspect = a;
    cam.fov = a >= 1 ? 38 : Math.max(38, 2 * Math.atan(0.25 / a) * 180 / Math.PI);
    cam.updateProjectionMatrix();
  }
  function liveInfo(ms, frames) {                 // what the checking page reads: also the real size,
    return { q: ASK ? curW / Math.max(1, innerWidth) : Q, frames: frames, ms: ms, w: curW, h: curH,   // and rest: true at rest
      samples: SAMPLES, level: LV, rest: atRest };
  }
  function renderAt(t) {
    // only the still picture is cut at 15 s; in the live page t may go on, so snow,
    // stars and aurora keep moving - every other thing is finished at 15 s anyway
    t = STILL ? Math.max(0, Math.min(15, t)) : Math.max(0, t);
    // the canvas fills the window by CSS; we draw at the size of this mode, rounded
    var sz = liveSize();
    var w = sz.w, h = sz.h;
    if (w !== curW || h !== curH) {                 // the size changes only when this mode's size changes
      curW = w; curH = h;
      renderer.setSize(w, h, false); window._composer.setSize(w, h);
      fitCamera(w, h);                            // without it every window that is not 16:9 squeezes the tree
    }
    frameNo++;
    var cu = ease(Math.min(1, t / 11.8));                       // at rest from 11.8 s
    var az = (-14 + 28 * cu) * 0.0174533, rad = 15.9 + 0.5 * cu, yy = 2.05 + 0.03 * cu;
    cam.position.set(Math.sin(az) * rad, yy, Math.cos(az) * rad);
    cam.lookAt(0, 3.12 + 0.02 * cu, 0);
    if (ASK) {                                 // the start page: shift the view sideways,
      if (innerHeight > innerWidth)              // upright: no shift to the right, the picture goes down
        cam.setViewOffset(innerWidth, innerHeight, 0, -0.12 * innerHeight, innerWidth, innerHeight);
      else cam.setViewOffset(innerWidth, innerHeight, -0.22 * innerWidth, 0, innerWidth, innerHeight);   // the whole picture, only shifted, never
    }                                        // cropped, so the tree keeps its shape
    if (ASK) fitCamera(w, h);                    // with the new view the fov fits the window again
    else if (!STILL && innerWidth > innerHeight && innerHeight < 520)   // a phone sideways: the tree a little higher, clear of the numbers
      cam.setViewOffset(innerWidth, innerHeight, 0, 0.09 * innerHeight, innerWidth, innerHeight);
    else if (cam.view && cam.view.enabled) cam.clearViewOffset();   // the film: no shift, even after a start page
    var k = prog(t);                                      // A: one progress for everything, sky and lake too
    if (sky && sky.update) sky.update(t, k);
    var on = Math.min(1, t / 0.35) * Math.min(1, Math.max(0, 1 - (t - 11.9) / 0.15));   // D: out at the big star
    var pa = sparkTail.geometry.attributes.position, aa = sparkTail.geometry.attributes.aA, sa = sparkTail.geometry.attributes.aSize;
    var dts = t < 1.1 ? 0.012 : 0.026;                    // closer tail points while it flies fast
    for (var i = 0; i < 60; i++) {
      var q = sparkPos(t - i * dts); pa.setXYZ(i, q.x, q.y, q.z);
      var fall = 1 - ease((q.y - 6.2) / 0.6);              // dims only near the tip, like in the first film
      aa.setX(i, Math.max(0, Math.min(1, fall)) * (dts < 0.02 ? (i < 24 ? Math.pow(1 - i / 24, 1.9) * 0.36 : 0) : Math.pow(1 - i / 60, 1.8)) * 0.85 * on);   // short dense comet tail while flying, no brighter than before
      sa.setX(i, i === 0 ? 0 : 13.0 + 8.0 * Math.pow(1 - i / 60, 1.2));
    }
    pa.needsUpdate = true; aa.needsUpdate = true; sa.needsUpdate = true;
    var hp = sparkPos(t);
    sparkCore.geometry.attributes.position.setXYZ(0, hp.x, hp.y, hp.z); sparkCore.geometry.attributes.position.needsUpdate = true;
    sparkHalo.geometry.attributes.position.setXYZ(0, hp.x, hp.y, hp.z); sparkHalo.geometry.attributes.position.needsUpdate = true;
    sparkCore.material.uniforms.uI.value = on;                 // core 1 % of the height
    sparkHalo.material.uniforms.uI.value = on * 0.50;          // halo 6 %, half bright: no white blob in the ice
    sparkLight.position.copy(hp); sparkLight.intensity = on * 0.10;
    for (var kk = 0; kk < U.length; kk++) U[kk].uniforms.uT.value = t;
    for (var kh = 0; kh < UH.length; kh++) UH[kh].uniforms.uH.value = h;   // after the sky: ours win
    var topOn = smoothstep(11.85, 12.1, t);               // E: the big star lights up at the very end
    topStar.material.uniforms.uB.value = topOn * 0.90;
    topStar.scale.setScalar(Math.max(0.001, smoothstep(11.85, 12.15, t)));
    topStar.rotation.z = Math.sin(t * 0.6) * 0.05;
    starHalo.material.uniforms.uI.value = topOn * 1.4 * haloS;
    rays.material.uniforms.uI.value = topOn * (0.85 + 0.15 * Math.sin(t * 2.2)) * haloS;
    rays.rotation.z = t * 0.08;
    topLight.intensity = smoothstep(11.85, 12.1, t) * 0.90;
    var lit = prog(t);                                    // C: needle point lights rise with p, bottom to top
    var lit0 = PL_STR;                                    // the class decides how strong they are
    pts.forEach(function (p) { var f = Math.max(0, Math.min(1, (p.y - 0.2) / (H - 0.6))); var a = Math.max(0, lit * 1.35 - f); p.l.intensity = 0.77 * lit0 * Math.min(1, a / 0.35) * (0.85 + 0.15 * Math.sin(t * 2.6 + p.y * 2)); });
    var wl = prog(t), gr = Math.min(1, GLOW), cold = 1 - gr;   // the whole warm glow rises with p
    warm.intensity = 1.4 * wl * GLOW; gift.intensity = 1.7 * wl * GLOW;
    // the moon light is tied to progress times glow (at most 1); with a small
    // glow the tree gets a lot more cold light from the front, never black
    var cadd = cls <= 3 ? 1 : cls === 4 ? 0.33 : 0;        // class 4: at most a third of it
    moon.intensity = 0.75 + 1.50 * cold * cadd - 0.33 * wl * gr;
    if (hemi) hemi.intensity = 0.23 + 0.90 * cold * cadd;  // sky and ground light the same way
    if (poolMat) poolMat.uniforms.uI.value = wl * 0.85 * GLOW;
    var bm = balls.userData;                              // C: every ornament pops 0 -> 1.25 -> 1.0
    for (var n = 0; n < bm.s.length; n++) { var s = popS(t, bm.s[n]); if (s < 0.001) s = 0.0001; var z = bm.sz[n]; balls.setMatrixAt(n, M4.compose(bm.pos[n], Q4.set(0, 0, 0, 1), V3.set(z * s, z * s, z * s))); }
    balls.instanceMatrix.needsUpdate = true;
    for (var sn2 = 0; sn2 < starN; sn2++) {              // star ornaments: turned outwards, same pop
      var s2 = popS(t, stT[sn2]); if (s2 < 0.001) s2 = 0.0001;
      starMesh.setMatrixAt(sn2, M4.compose(stPos[sn2], stQu[sn2], V3.set(stSz[sn2] * s2, stSz[sn2] * s2, stSz[sn2] * s2)));
    }
    starMesh.instanceMatrix.needsUpdate = true;
    var gs = pres.children;
    for (var gn = 0; gn < gs.length; gn++) {             // C4: falls from 1.3 above during the last 0.35 s, squashes 10 %
      var g5 = gs[gn], lt = g5.userData.land, d5 = t - lt;
      if (d5 < -0.35) { g5.scale.setScalar(0.0001); }
      else if (d5 < 0) { var fu = (d5 + 0.35) / 0.35, e5 = fu * fu; g5.scale.setScalar(Math.min(1, fu / 0.4)); g5.position.y = g5.userData.base + g5.userData.y + 1.3 * (1 - e5); }
      else { var sq = d5 < 0.25 ? 1 - 0.10 * (1 - d5 / 0.25) : 1; g5.scale.set(1 + 0.05 * (1 - sq), sq, 1 + 0.05 * (1 - sq)); g5.position.y = g5.userData.base + g5.userData.y; }
    }
    var dt = t - 12.0;                                    // E: gold dust out of the big star, gone by 14.3 s
    for (var dn = 0; dn < dustVel.length; dn++) {
      var v5 = dustVel[dn];
      if (dt <= 0) { dustPos.setXYZ(dn, 0, 6.48, 0); dustA.setX(dn, 0); }
      else { var e6 = 1 - Math.exp(-dt / 0.28); dustPos.setXYZ(dn, v5.x * e6, 6.48 + v5.y * e6 - 0.28 * dt * dt, v5.z * e6); dustA.setX(dn, Math.max(0, 1 - dt / 2.3)); }
    }
    dustPos.needsUpdate = true; dustA.needsUpdate = true;
    window._bloom.strength = 0.22 + 0.03 * Math.min(1, (t - 3) / 7) + 0.06 * topOn;
    if (magic && magic.update) magic.update(t, k);
    if (lake && lake.update) {
      var mH = window.LakePart && window.LakePart.mirrorHeight ? window.LakePart.mirrorHeight() : 576;   // the ice knows its own picture
      for (var kk2 = 0; kk2 < U.length; kk2++) U[kk2].uniforms.uH.value = mH;
      lake.update(t, k);
      for (var kk3 = 0; kk3 < U.length; kk3++) U[kk3].uniforms.uH.value = h;
    }
    window._composer.render();
    if (oldMats.length) {                      // the new tree has been drawn once: now the old materials may go,
      for (var om = 0; om < oldMats.length; om++) oldMats[om].dispose();   // so the programs are used again
      oldMats = [];
    }
    var el = document.getElementById("line"), sh = document.getElementById("shade");
    var lineOn = SHOW_LINE && !ASK;                 // the start page: no numbers, no band, no address
    sh.style.opacity = lineOn ? "1" : "0";             // B: the dark gradient and the numbers are there from frame 0
    if (!lineOn) { el.style.opacity = "0"; return; }
    el.style.opacity = "1";
    var p = prog(t);
    document.getElementById("n1").textContent = fmt(Math.floor(data.commits * p));
    document.getElementById("n2").textContent = fmt(Math.floor(data.stars * p));
    document.getElementById("n3").textContent = fmt(Math.floor(data.newRepos * p));
    document.getElementById("n4").textContent = fmt(Math.floor(data.followers * p));
  }
  function hasRest() {                            // the picture at rest that still lives: only with rest.js
    return !!window.RestPart && !!window.RestPart.build && !!window.RestPart.step && !!window.RestPart.draw;
  }
  function beginRest(t, done, paint) {            // the big picture, strip by strip, one step per frame
    var my = ++RUN;                               // a new start ends every old loop
    atRest = true; restT = t;
    if (window.LakePart && window.LakePart.setMirror) {   // the ice gets a fresh mirror picture
      try { window.LakePart.setMirror(1024, 576); mirrorNow = true; } catch (e) { console.log("mirror size failed", e.message); }
    }
    renderAt(t);                                  // once more the whole film picture, at this size
    var sz = restSize();
    var sharp = (window.devicePixelRatio || 1) >= 2 ? 1 : LV === "full" ? 1.5 : LV === "soft" ? 1 : 1.25;   // the level says how sharp the still is
    var live = Math.min(1, (innerWidth * Q) / Math.max(1, sz.w));  // the moving glows stay at the film size
    try {
      window.RestPart.build({ THREE: T, renderer: renderer, scene: scene, camera: cam, bloom: window._bloom,
        width: sz.w, height: sz.h, sharp: sharp, live: live, strips: 8 });
    } catch (e) {                                   // no big picture: the film picture is the rest
      console.log("rest build failed", e.message);
      atRest = false;                               // nothing at rest: the film picture stays
      if (window.LakePart && window.LakePart.drawSize) window.LakePart.drawSize(0, 0);
      if (done) done();
      return;
    }
    var rs = window.RestPart.size || sz;          // the ice is measured in the big picture
    var draw = window.LakePart && window.LakePart.drawSize;
    var go = function () {
      if (my !== RUN) return;                     // a new start took over: this picture is not wanted
      var fin = false;
      if (draw) draw(rs.width, rs.height);        // the ice at the big size only while the strip is built
      try { fin = window.RestPart.step(); } catch (e) { console.log("rest step failed", e.message); fin = true; }
      if (draw) draw(0, 0);                       // the ice at the screen again: paint draws the film picture
      if (paint) paint();                         // until it is finished the caller shows what it showed
      if (fin) {
        if (done) done();
        return;
      }
      requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  }
  function restFrame(t) {                         // one frame at rest: the still picture, the glows on it
    var sz = restSize(), w = sz.w, h = sz.h;     // no ornaments, no mirror, no composer
    if (w !== curW || h !== curH) {
      curW = w; curH = h;
      renderer.setSize(w, h, false);
      fitCamera(w, h);
    }
    if (sky && sky.update) sky.update(t, 1);      // the sky: snow, stars and aurora go on
    if (magic && magic.update) magic.update(t, 1);
    for (var kk = 0; kk < U.length; kk++) U[kk].uniforms.uT.value = t;
    starHalo.material.uniforms.uI.value = 1.4 * haloS * (1 + 0.10 * Math.sin(1.3 * t));   // the crown breathes
    rays.material.uniforms.uI.value = (0.85 + 0.15 * Math.sin(t * 2.2)) * haloS;          // the rays as in renderAt
    rays.rotation.z = t * 0.08;
    window.RestPart.draw();
  }
  function restLoop(t0) {                         // for ever: one frame every animation frame
    var my = ++RUN, last = performance.now(), prevT = t0, frames = 0;
    var run = function () {
      if (my !== RUN) return;                     // a new start ended this loop
      var now = performance.now(), d = now - last; last = now;
      // at most 0.1 s at a time: a tab that was hidden never jumps; requestAnimationFrame
      // stops by itself there, so nothing is wasted
      if (d > 0 && d < 1000) prevT = prevT + Math.min(0.1, d / 1000);
      restT = prevT; frames++;
      restFrame(restT);
      window._live = liveInfo(0, frames);         // at rest: the size of the big picture
      requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  }
  function sizeLine() {                                  // B: fixed width per group, wide enough for the final value
    var el = document.getElementById("line");
    el.style.opacity = SHOW_LINE ? "1" : "0";
    var sh = document.getElementById("shade"); sh.style.opacity = el.style.opacity;
    var vals = [data.commits, data.stars, data.newRepos, data.followers];
    var idn = ["n1", "n2", "n3", "n4"];
    for (var i = 0; i < 4; i++) {
      var nd = document.getElementById(idn[i]);
      var tmp = document.createElement("div"); tmp.className = "n"; tmp.textContent = fmt(vals[i]);
      el.appendChild(tmp); var wpx = tmp.offsetWidth + 4; el.removeChild(tmp);
      nd.style.width = wpx + "px";
    }
  }
  var data = { commits: 0, newRepos: 0, stars: 0, followers: 0, url: "" };
  var ASK = false;                          // the start page: tree shifted to the right half
  function fmt(v) { return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function setup() {                              // the heavy building, done once
    var tb = performance.now();
    if (!env) env = makeEnv();
    var ctx = { THREE: T, scene: scene, camera: cam, renderer: renderer, env: env, H: H, rnd: rnd, cls: classOf(data.stars), glow: glow };
    if (window.SkyPart && window.SkyPart.build) { try { sky = window.SkyPart; window.SkyPart.build(ctx); } catch (e) { console.log("sky failed", e.message); } }
    if (window.LakePart && window.LakePart.build) {
      try {
        var lp = window.LakePart; lp.build(ctx);
        var up = lp.update;
        // the very last step: the mirror picture of the ice only every MIRROR_EVERY-th frame,
        // and always on the frame right after a level was set (its mirror buffer has a new size)
        lake = { build: lp.build, update: function (t, k) {
          if (mirrorNow || frameNo % MIRROR_EVERY === 0) { up(t, k); mirrorNow = false; }
        } };
      } catch (e) { console.log("lake failed", e.message); }
    }
    if (window.MagicPart && window.MagicPart.build) { try { magic = window.MagicPart; window.MagicPart.build(ctx); } catch (e) { console.log("magic failed", e.message); } }
    build();
    sizeLine();
    return performance.now() - tb;
  }
  function measure13() {                          // three real draws at 13 s, each waited for with readPixels; the smaller of the last two
    var gl = renderer.getContext(), px = new Uint8Array(4), ts = [];
    for (var i = 0; i < 3; i++) {
      var a = performance.now();
      renderAt(13);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);   // wait for the picture to be really done
      ts.push(performance.now() - a);
    }
    return Math.min(ts[1], ts[2]);
  }
  function setLevel(name) {                       // everything a level means, at once
    var lv = null;
    for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].name === name) lv = LEVELS[i];
    if (!lv) return;
    LV = name;
    Q = lv.q; MIRROR_EVERY = lv.every; mirrorNow = true;   // the next frame draws the mirror
    var rt1 = window._composer && window._composer.renderTarget1, rt2 = window._composer && window._composer.renderTarget2;
    if (rt1 && rt2 && rt1.samples !== lv.samples) {        // only when the number really changes the buffers are made again
      rt1.samples = lv.samples; rt2.samples = lv.samples;
      rt1.dispose(); rt2.dispose();
    }
    SAMPLES = lv.samples;
    if (window._bloom) window._bloom.enabled = lv.bloom;
    if (window.LakePart && window.LakePart.setMirror) {    // the ice: its own mirror picture, at the level's size
      try { window.LakePart.setMirror(lv.mw, lv.mh); } catch (e) { console.log("mirror size failed", e.message); }
    }
  }
  function cardName() {                           // the graphics card as the driver calls it
    var gl = renderer.getContext(), ext = gl.getExtension("WEBGL_debug_renderer_info"), name = "";
    if (ext) name = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "");
    else name = String(gl.getParameter(gl.RENDERER) || "");
    return name;
  }
  function chooseLevel() {                        // one level for the whole film: measured once, never again
    if (CHOSEN) { setLevel(CHOSEN); return; }     // already chosen: only set it again, measure nothing
    var start = performance.now(), ms = 0, picked = "small";
    if (FULL) picked = "full";                    // recordings: whole window times dpr, no measuring
    else if (/SwiftShader|Basic Render|llvmpipe|Software/i.test(cardName())) picked = "soft";   // no real card: the soft picture, no measuring
    else {
      setLevel("full");
      ms = measure13();
      if (ms < 11) picked = "full";               // today's picture, exactly
      else {
        var down = ["light85", "light72", "light60"];
        for (var i = 0; i < down.length && performance.now() - start < 700; i++) {   // more than 700 ms over: small at once
          setLevel(down[i]); ms = measure13();
          if (ms < 13) { picked = down[i]; break; }   // the first one quick enough
        }
      }
    }
    CHOSEN = picked;
    setLevel(CHOSEN);
    if (FULL) Q = window.devicePixelRatio || 1;   // whole window times dpr
    window._live = liveInfo(Math.round(ms), 0);
  }
  function raiseMirror() {                        // during the film the size never changes: only the mirror comes less often
    if (FULL) return;                             // quality=full keeps today's picture
    if (MIRROR_EVERY < 4) MIRROR_EVERY++;         // at most every fourth frame
  }
  var askTimer = null;                             // the quiet 200 ms for a resize on the start page
  function play() {
    if (window.TreeSound && window.TreeSound.start) window.TreeSound.start();   // the music starts with the film
    var de = document.documentElement;            // the film starts: the hint fades away
    if (de.classList) { de.classList.remove("pending"); de.classList.add("gone"); }
    var my = ++RUN;                               // a new start ends this loop
    var t0 = performance.now(), last = t0, times = [], waitUntil = 0, frames = 0, avg = 0;
    var run = function () {
      if (my !== RUN) return;                     // a new start took over: this loop is over
      var now = performance.now(), d = now - last; last = now;   // the real clock: a slow computer skips pictures
      if (d > 0 && d < 1000) { times.push(d); if (times.length > 12) times.shift(); }
      frames++;
      if (times.length === 12 && now > waitUntil) {
        var s = 0; for (var i = 0; i < 12; i++) s += times[i]; avg = s / 12;
        if (avg > 41) { raiseMirror(); waitUntil = now + 1000; }    // judge again after 1 s
      }
      var t = (now - t0) / 1000;
      renderAt(t);                                // t goes on: at rest snow, stars and aurora keep moving
      window._live = liveInfo(Math.round(avg * 10) / 10, frames);   // after the draw: the size really used
      if (t < 15) { requestAnimationFrame(run); return; }
      if (!qs.has("t")) {                          // after the film: one small link, nothing else to click
        var a = document.createElement("a");
        a.id = "again";
        a.href = location.pathname + (FULL ? "?quality=full" : "");   // the switch stays in the address
        a.textContent = "Grow another tree";
        document.body.appendChild(a);
        requestAnimationFrame(function () { a.style.opacity = "1"; });
      }
      if (hasRest()) {                             // the living picture takes over: this loop ends here
        var tRest = t;                             // the present time: the rest clock starts from it
        beginRest(tRest, function () {
          restLoop((performance.now() - t0) / 1000);   // the clock goes on from this moment, not from the strips
        },
          function () { renderAt((performance.now() - t0) / 1000); });   // the film picture while the strips come
      }
    };
    requestAnimationFrame(run);
  }
  function resetWorld() {                         // everything build and setup filled, back to its first values
    RUN++;                                       // ends every old loop
    atRest = false;
    if (window.RestPart && window.RestPart.dispose) window.RestPart.dispose();
    // the old materials live until the new tree has been drawn once: then the
    // programs are used again and nothing is compiled anew
    scene.traverse(function (o) {
      var m = o.material; if (!m) return;
      var ms = Array.isArray(m) ? m : [m];
      for (var i = 0; i < ms.length; i++) if (oldMats.indexOf(ms[i]) < 0) oldMats.push(ms[i]);
    });
    var oc = window._composer;                   // its buffers go now, the programs stay
    if (oc) { if (oc.renderTarget1) oc.renderTarget1.dispose(); if (oc.renderTarget2) oc.renderTarget2.dispose(); }
    scene.clear();
    U = []; UH = []; pts = []; boughMeshes = []; boughData = []; strPts = [];
    strN = 0; strMaxY = null; stPos = []; stSz = []; stQu = []; stT = null; dustVel = [];
    oR.fill(0);
    sky = null; lake = null; magic = null; poolMat = null; hemi = null;
    rnd = makeRnd();                             // the tree is the same as after a fresh loading
    frameNo = 0; curW = 0; curH = 0;             // the sizes are set again
    // the renderer, env, CHOSEN and the compiled programs stay
  }
  function boot(d) {
    data = { commits: d.commits || 0, newRepos: d.newRepos || 0, stars: d.stars || 0, followers: d.followers || 0, url: d.url || "", savedOn: d.savedOn || "" };
    var tData = performance.now() - tDataStart;
    var ul = document.getElementById("url");
    if (ul) {
      var m = data.url.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^\/]+)\/?$/);
      var line = m ? "github.com/" + m[1] : (data.url || "");
      if (data.savedOn) line += " · numbers of " + data.savedOn;   // the saved tree says when
      ul.textContent = line;
      if (ul.style.setProperty) ul.style.setProperty("--len", String(line.length));   // so the line never leaves the window
    }
    window.renderAt = renderAt;
    if (ONLY_T !== null && isFinite(ONLY_T)) {    // stills: full size, no hint, no adaptation
      console.info("film: github data " + Math.round(tData) + " ms");
      console.info("film: building " + Math.round(setup()) + " ms");
      var tf = performance.now(); renderAt(ONLY_T);
      console.info("film: first picture " + Math.round(performance.now() - tf) + " ms");
      window.READY = true;
      return;
    }
    var mine = ++BOOT;
    window._live = { q: Q, frames: 0, ms: 0, w: 0, h: 0, samples: SAMPLES, level: LV };
    // the heavy building starts only after the hint has really been painted
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (mine !== BOOT) return;                             // the visitor was quicker: a newer start has begun
        var tBuild = setup();
        var tc = performance.now(), tCompile = 0;
        var go = function () {
          if (mine !== BOOT) return;
          tCompile = performance.now() - tc;
          var tm = performance.now();
          chooseLevel();                                        // chooseLevel already draws at 13 s;
                                                                // the start page and quality=full never measure
          var tMeasure = performance.now() - tm;
          var tf = performance.now();
          renderAt(ASK ? 13 : 6);                               // the one first picture, at the chosen size; for the film: the warm-up at 6 s
          var tFirst = performance.now() - tf;
          var tw = performance.now();
          if (!ASK) renderAt(13);                               // and once at 13 s: nothing is made for the first time during the film
          var tWarm = performance.now() - tw;
          if (ASK) {                                            // the start page: one still picture at 13 s,
            if (hasRest()) {                                    // the big picture first, strip by strip
              beginRest(15, function () {
                restFrame(15);                                  // the still picture with the moving glows
                document.documentElement.classList.add("ready");
                window.READY = true;
                window._live = liveInfo(0, 0);                  // the size of that one picture
                restLoop(15);                                   // and it breathes, for ever
              });
            } else {                                            // no rest.js: the film picture at 15 s
              renderAt(15);
              document.documentElement.classList.add("ready");  // the picture fades in, nothing moves
              window.READY = true;
              window._live = liveInfo(0, 0);                    // the size of that one picture
            }
            return;
          }
          console.info("film: github data " + Math.round(tData) + " ms");
          console.info("film: building " + Math.round(tBuild) + " ms");
          console.info("film: shaders (not blocking) " + Math.round(tCompile) + " ms");
          console.info("film: choosing the level " + Math.round(tMeasure) + " ms");
          console.info("film: first picture " + Math.round(tFirst) + " ms");
          if (!ASK) console.info("film: warm-up at 13 s " + Math.round(tWarm) + " ms");
          var longs = [["github data", tData], ["building", tBuild], ["first picture", tFirst]];
          for (var li = 0; li < longs.length; li++) if (longs[li][1] > longs[0][1]) longs[0] = longs[li];
          console.info("film: the longest is " + longs[0][0] + ", " + Math.round(longs[0][1]) + " ms");
          window.READY = true;
          renderAt(0);                                          // the first frame of the film, and wait until the card has
          var gl0 = renderer.getContext();                      // done all the warm-up draws: no pause after the start
          gl0.readPixels(0, 0, 1, 1, gl0.RGBA, gl0.UNSIGNED_BYTE, new Uint8Array(4));
          var de = document.documentElement;                    // the dark first frame is shown a moment before the clock starts,
          de.classList.remove("pending"); de.classList.add("gone");   // so the browser's work for it falls into the still moment
          setTimeout(function () { if (mine === BOOT) requestAnimationFrame(function () { if (mine === BOOT) play(); }); }, 150);
        };
        // The programs are chosen by the render target that is current when they
        // are built: with null (the screen) three.js uses the renderer's tone
        // mapping and output colour space, with any other target it uses no tone
        // mapping and the working linear colour space. So compiling while the
        // renderer points at the screen makes one set of programs nothing ever
        // uses, and the first composer frame builds the real set again, blocking.
        // The RenderPass writes into this buffer, so compile for exactly that:
        var buf = window._composer && (window._composer.writeBuffer || window._composer.renderTarget1);
        var prevRT = renderer.getRenderTarget();
        if (buf) renderer.setRenderTarget(buf);
        var p = renderer.compileAsync ? renderer.compileAsync(scene, cam) : Promise.resolve(scene);
        if (buf) renderer.setRenderTarget(prevRT);              // back to the screen
        // The ice has its own buffer, but it is not an XR target, so the programs
        // it needs are the very same ones - a second compile pass would build nothing.
        Promise.all([p]).then(go, go);
      });
    });
  }
  // --- what to show: the start page, or the film ----------------------------
  var user = qs.get("user"), sample = qs.get("sample") || "big";
  var edge0 = window.GitHubData ? window.GitHubData.sample("edge0")
                                : { commits: 470, newRepos: 5, stars: 14611, followers: 1191 };
  function sayAbout(err, name) {                  // one sentence, the same as on the field
    var kind = err && err.kind ? err.kind : "";
    if (kind === "notfound") return "No GitHub account called " + name + ". Check the spelling and try again.";
    if (kind === "ratelimit") return err && err.message ? String(err.message) : "GitHub's rate limit was hit — try again in a minute.";
    if (kind === "network") return "GitHub did not answer. Check your connection and try again.";
    return "GitHub sent something unexpected. Please try again in a minute.";
  }
  function startWith(message, name, kind) {       // the start page instead of a film
    ASK = true;
    if (window.StartPage) window.StartPage.show(message, name, kind);
    boot(edge0);                                // the finished tree stands behind the field
  }
  window.TreeFilm = {
    grow: function (d) {                          // the button was pressed: grow here, no new page
      ASK = false;                                // from now on the film
      var de = document.documentElement;          // the start page leaves, the hint comes; portrait stays
      de.className = de.className.split(/\s+/).filter(function (c) { return !/^(ask|ready|gone|still)$/.test(c); }).join(" ");
      if (de.className.indexOf("pending") < 0) de.className = de.className ? de.className + " pending" : "pending";
      var f = document.getElementById("gname");   // a phone closes its keyboard
      if (f && f.blur) f.blur();
      if (!d || d.source !== "saved") {           // the saved tree keeps its address
        var name = d && d.username ? d.username : "";
        var full = /[?&]quality=full(&|$)/.test(location.search) ? "&quality=full" : "";   // the switch stays
        try {                                     // a page opened by double click may refuse it
          history.replaceState(null, "", location.pathname + "?user=" + encodeURIComponent(name) + full);
        } catch (e) { }
      }
      var ag = document.getElementById("again");  // the old link of the finished film
      if (ag && ag.parentNode) ag.parentNode.removeChild(ag);
      resetWorld();
      boot(d);
    }
  };
  if (!qs.has("t") && !user && !qs.has("sample")) {
    startWith("", "");                            // nothing in the address: the start page
  } else if (window.GitHubData) {
    (user ? window.GitHubData.fetchProfile(user) : Promise.resolve(window.GitHubData.sample(sample)))
      .then(boot).catch(function (err) {
        if (user && !qs.has("t") && window.StartPage) startWith(sayAbout(err, user), user, err && err.kind ? err.kind : "");
        else boot(window.GitHubData.sample("big"));
      });
  } else boot({ commits: 0, newRepos: 0, stars: 0, followers: 0 });
  // the picture at rest must follow the window: while the film runs it does it by itself
  window.addEventListener("resize", function () {
    if (!atRest) return;                          // renderAt follows the size every frame on its own
    // the big picture is too much work for every moment of the dragging: wait until the
    // window has been quiet for 200 ms, then draw once
    if (askTimer) clearTimeout(askTimer);
    askTimer = setTimeout(function () {
      askTimer = null;
      if (!window.READY || !atRest) return;       // only at rest it begins again
      beginRest(restT, function () { restLoop(restT); });   // the big picture at the new size
    }, 200);
  });
})();
