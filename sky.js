// film/sky.js — sky dome, stars, aurora curtains, three mountain ranges, far forest.
// Sets window.SkyPart = { build(ctx), update(t, k) }. All colours linear, below 1.
(function () {
  "use strict";
  var T, scene, rd, MATS = [], CURT = [];
  var cls = 5;

  function ss(a, b, x) { var t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }

  function mkN(seed) {
    function h(ix, iy) { var n = (Math.imul(ix, 374761393) + Math.imul(iy, 668261593) + seed) >>> 0; n = Math.imul(n ^ (n >>> 13), 1274126127) >>> 0; n ^= n >>> 16; return (n >>> 0) / 4294967296; }
    function vn(x, y) { var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy; fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy); var a = h(ix, iy), b = h(ix + 1, iy), c = h(ix, iy + 1), d = h(ix + 1, iy + 1); return a + (b - a) * fx + ((c + (d - c) * fx) - a - (b - a) * fx) * fy; }
    var sa = 0.58, m = sa; for (var i = 1; i < 5; i++) { sa *= 0.52; m += sa; }
    return {
      v: vn,
      fbm: function (x, y) { var s = 0, a = 0.5, f = 1; for (var i = 0; i < 4; i++) { s += a * vn(x * f, y * f); f *= 2.07; a *= 0.5; } return s / 0.9375; },
      ridge: function (x, y) { var s = 0, a = 0.58, f = 1; for (var i = 0; i < 5; i++) { var n = vn(x * f, y * f); s += a * (1 - Math.abs(n * 2 - 1)); f *= 2.05; a *= 0.52; } return s / m; }
    };
  }

  var GLN = "float h21(vec2 p){vec2 q=mod(p,vec2(211.0,211.0));return fract(sin((q.x*211.0+q.y)*73.156+0.71923)*43758.5453);}\n" +
    "float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}\n" +
    "float fbm2(vec2 p){float s=0.0,a=0.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.07+vec2(1.7,9.2);a*=0.5;}return s;}\n";

  // ---------- sky dome ----------
  var DOME_FS = GLN + "varying vec3 vD;uniform float uT;void main(){\n" +
    " float el=asin(clamp(vD.y,-1.0,1.0));float az=atan(vD.x,-vD.z);\n" +
    " float t=clamp(el/1.2,0.0,1.0);\n" +
    " vec3 c=mix(vec3(0.012,0.035,0.070),vec3(0.0040,0.0100,0.030),pow(t,0.62));\n" +
    " c+=vec3(0.010,0.022,0.024)*exp(-(el/0.070)*(el/0.070));\n" +
    " c+=vec3(0.002,0.005,0.008)*exp(-((el+0.11)/0.13)*((el+0.11)/0.13));\n" +
    " float w=exp(-((el-0.055)/0.040)*(el-0.055)/0.040);\n" +
    " float m1=0.5+0.5*fbm2(vec2(az*1.7+uT*0.045,3.1));\n" +
    " float m2=smoothstep(0.38,0.74,fbm2(vec2(az*2.3-3.0,8.7)));\n" +
    " c+=vec3(0.006,0.021,0.009)*w*(0.40+0.60*m1);\n" +
    " c+=vec3(0.014,0.005,0.023)*exp(-((el-0.35)/0.17)*(el-0.35)/0.17)*(0.30+0.70*m2);\n" +
    " gl_FragColor=vec4(c,1.0);}";

  var DOME_VS = "varying vec3 vD;void main(){vec4 wp=modelMatrix*vec4(position,1.0);vD=normalize(wp.xyz-cameraPosition);gl_Position=projectionMatrix*viewMatrix*wp;}";

  // ---------- stars ----------
  var STAR_VS = "attribute float aSize;attribute float aPh;attribute float aBr;varying float vA;uniform float uT,uH;\n" +
    "void main(){float tw=0.66+0.34*sin(uT*(0.8+aPh*1.3)+aPh*21.0);vA=aBr*tw;\n" +
    " gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_PointSize=aSize*(uH/540.0);}";
  var STAR_FS = "varying float vA;void main(){float d=length(gl_PointCoord-0.5);float a=exp(-d*d*26.0)*vA;if(a<0.003)discard;gl_FragColor=vec4(vec3(0.72,0.80,1.0)*a,1.0);}";

  // ---------- aurora curtain ----------
  var CURT_VS = "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
  var CURT_FS = GLN + "varying vec2 vUv;uniform float uT,uEdge,uAmp,uRise,uThin,uVio,uDim,uDrift,uPhase,uI;\n" +
    "void main(){float x=vUv.x,y=vUv.y;float X=(x-0.5)*1.55+0.5;float d=uT*uDrift;\n" +
    " float b=0.80;\n" +
    " b=mix(b,0.62,smoothstep(0.000,0.385,x));\n" +
    " b=mix(b,0.40,smoothstep(0.385,0.517,x));\n" +
    " b=mix(b,0.36,smoothstep(0.517,0.593,x));\n" +
    " b=mix(b,0.37,smoothstep(0.593,0.670,x));\n" +
    " b=mix(b,0.58,smoothstep(0.670,0.800,x));\n" +
    " b=mix(b,0.72,smoothstep(0.800,1.000,x));\n" +
    " float base=b+0.07*uRise;\n" +
    " float fold=0.45*sin(X*18.85+uPhase+d)+0.25*sin(X*30.5-uPhase+0.7+d*0.6)+0.55*(fbm2(vec2(X*2.4+uT*0.030,7.3+uPhase))-0.5);\n" +
    " float e=clamp(base+uAmp*fold,0.30,0.93);\n" +
    " float dy=y-e;\n" +
    " float w1=fbm2(vec2(X*2.15+uT*0.016,5.5));\n" +
    " float px=X+(w1-0.5)*0.11;\n" +
    " float n1=fbm2(vec2(px*12.5-uT*0.008,6.7));\n" +
    " float n2=vn(vec2(px*43.0-uT*0.014,3.4));\n" +
    " float ray=smoothstep(0.29,0.68,n1)*smoothstep(0.20,0.72,n2);\n" +
    " float g1=fbm2(vec2(X*10.5+1.4+uT*0.012,4.2));\n" +
    " float g2=fbm2(vec2(px*25.0+5.7,9.1-uT*0.010));\n" +
    " float hh=0.12+0.30*clamp(g1*1.25,0.0,1.0)+0.14*clamp(n2*1.30,0.0,1.0);\n" +
    " float bri=0.15+0.85*pow(clamp(ray*1.35,0.0,1.0),1.3);\n" +
    " float cut=1.0+0.55*(fbm2(vec2(X*8.6-uT*0.008,1.7))-0.5);\n" +
    " float up=exp(-1.70*max(0.0,dy)/hh)*smoothstep(1.95*cut,0.55*cut,dy/hh);\n" +
    " float soft=smoothstep(-0.024,-0.005,dy);\n" +
    " float a=bri*up*soft;\n" +
    " float xe=smoothstep(0.0,0.10,x)*smoothstep(0.0,0.10,1.0-x);\n" +
    " float dx=(x-0.593)/0.11;a=a*xe*(1.0-uDim*exp(-dx*dx))*uI;\n" +
    " if(a<0.0025)discard;a=clamp(a,0.0,1.0);\n" +
    " float vm=clamp(dy/(0.30*hh),0.0,1.0)*(0.55+0.45*g2);\n" +
    " vec3 col=mix(vec3(0.05,0.55,0.28),vec3(0.30,0.08,0.45),clamp(vm*uVio,0.0,1.0));\n" +
    " gl_FragColor=vec4(col*a,1.0);}";

  // ---------- mountains / shore ----------
  var MNT_VS = "attribute float aSnow;varying vec3 vN;varying float vS;void main(){vN=normal;vS=aSnow;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
  var MNT_FS = "varying vec3 vN;varying float vS;uniform vec3 uMist,uSnow,uRock;uniform float uMistF,uT;\n" +
    "void main(){vec3 N=normalize(vN);vec3 L=normalize(vec3(0.45,0.55,0.70));\n" +
    " float ndl=max(0.0,dot(N,L));float up=clamp(N.y,0.0,1.0);\n" +
    " vec3 base=mix(uRock,uSnow,clamp(vS,0.0,1.0));\n" +
    " float lit=pow(ndl,1.30);\n" +
    " vec3 M=vec3(0.100,0.108,0.125)+(vec3(1.0,1.0,1.0)-vec3(0.100,0.108,0.125))*lit;\n" +
    " vec3 aur=vec3(0.008,0.020,0.008)*(0.20+0.80*up)*(0.85+0.15*sin(uT*0.5+0.7));\n" +
    " vec3 c=base*M+aur*clamp(vS,0.0,1.0)*0.55;\n" +
    " c=mix(c,uMist,uMistF);gl_FragColor=vec4(c,1.0);}";

  function mntMat(mistC, mistF, snow, rock) {
    var m = new T.ShaderMaterial({
      fog: false, vertexShader: MNT_VS, fragmentShader: MNT_FS,
      uniforms: { uMist: { value: new T.Vector3(mistC[0], mistC[1], mistC[2]) }, uMistF: { value: mistF }, uSnow: { value: new T.Vector3(snow[0], snow[1], snow[2]) }, uRock: { value: new T.Vector3(rock[0], rock[1], rock[2]) }, uT: { value: 0 } }
    });
    MATS.push(m); return m;
  }

  function sheet(R, y0, y1, th0, thL, su, sv) {
    var su1 = su + 1, sv1 = sv + 1, pos = new Float32Array(su1 * sv1 * 3), uv = new Float32Array(su1 * sv1 * 2), idx = [], k = 0;
    for (var j = 0; j <= sv; j++) { var v = j / sv, y = y0 + v * (y1 - y0);
      for (var i = 0; i <= su; i++) { var u = i / su, th = th0 + u * thL;
        pos[k * 3] = R * Math.sin(th); pos[k * 3 + 1] = y; pos[k * 3 + 2] = R * Math.cos(th); uv[k * 2] = u; uv[k * 2 + 1] = v; k++; } }
    for (var j2 = 0; j2 < sv; j2++) for (var i2 = 0; i2 < su; i2++) { var a = j2 * su1 + i2, b = a + 1, c = a + su1, d = c + 1; idx.push(a, c, b, b, c, d); }
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeBoundingSphere(); return g;
  }

  function field(nx, nz, xs, xe, z0, z1, hf, N) {
    var pos = new Float32Array(nx * nz * 3), idx = [];
    for (var j = 0; j < nz; j++) for (var i = 0; i < nx; i++) {
      var x = xs + (xe - xs) * i / (nx - 1), z = z0 + (z1 - z0) * j / (nz - 1);
      pos[(j * nx + i) * 3] = x; pos[(j * nx + i) * 3 + 1] = hf(x, z, N); pos[(j * nx + i) * 3 + 2] = z;
    }
    for (var j3 = 0; j3 < nz - 1; j3++) for (var i3 = 0; i3 < nx - 1; i3++) { var a = j3 * nx + i3; idx.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }

  function bakeSnow(g, nx, nz, hmax, N) {
    var p = g.attributes.position, n = g.attributes.normal, c = p.count, s = new Float32Array(c);
    for (var i = 0; i < c; i++) {
      var y = p.getY(i), flat = Math.max(0, Math.min(1, n.getY(i)));
      var nb = (N.v(p.getX(i) * 0.055, p.getZ(i) * 0.055) - 0.5) * 0.24;
      s[i] = Math.min(1, ss(0.45, 0.80, flat + nb) * 0.58 + ss(hmax * 0.42, hmax * 0.88, y) * 0.42);
    }
    g.setAttribute("aSnow", new T.BufferAttribute(s, 1));
  }

  function ridgeRange(xs, xe, zf, zn, nx, nz, hmax, N, seedOff) {
    var fade = 26;
    var g = field(nx, nz, xs, xe, zf, zn, function (x, z, Nn) {
      var e = 0.10 + 0.90 * ss(70, 215, Math.abs(x));
      var big = Nn.ridge(x * 0.0048 + seedOff, z * 0.0048 + seedOff);
      var fine = Nn.ridge(x * 0.0140 + seedOff * 2, z * 0.0140 + seedOff) * 0.55;
      var cut = Nn.ridge(x * 0.0390 + seedOff * 3, z * 0.0390 + seedOff) * 0.28;
      var rb = ss(70, 105, x) * (1 - ss(165, 205, x));
      var h = Math.max(0.0, hmax * (big * 0.80 + fine + cut) * e + hmax * 0.66 * rb * (0.45 + 0.55 * big));
      return 0.10 + h * ss(zn - 2, zn - fade, z);
    }, N);
    bakeSnow(g, nx, nz, hmax, N);
    return g;
  }

  function firGeo(rnd) {
    var V = [], C = [], IX = [], seg = 10, st = 5;
    var GR = [0.008, 0.014, 0.018], SN = [0.068, 0.084, 0.116];
    var k = 0;
    for (var s = 0; s < st; s++) {
      var yb = -0.04 + s * 0.185, hs = 0.34 - s * 0.030, R0 = 0.30 - s * 0.056, ap = yb + hs;
      var b0 = k;
      for (var i = 0; i <= seg; i++) {
        var a = i / seg * 6.2832, jr = R0 * (0.74 + 0.46 * rnd());
        V.push(Math.cos(a) * jr, yb, Math.sin(a) * jr); C.push(GR[0], GR[1], GR[2]); k++;
        V.push(Math.cos(a) * jr * 0.42, yb + hs * 0.62, Math.sin(a) * jr * 0.42);
        var w = ss(0.45, 1.0, rnd() * 0.4 + s / (st - 1) * 0.85);
        C.push(GR[0] + (SN[0] - GR[0]) * w, GR[1] + (SN[1] - GR[1]) * w, GR[2] + (SN[2] - GR[2]) * w); k++;
      }
      V.push(0, ap, 0); C.push(SN[0] * 0.8, SN[1] * 0.85, SN[2] * 0.9); k++;
      var tip = k - 1;
      for (var i2 = 0; i2 < seg; i2++) {
        var r0i = b0 + i2 * 2, r1i = b0 + (i2 + 1) * 2;
        IX.push(r0i, r1i, r0i + 1, r1i, r1i + 1, r0i + 1, r0i + 1, r1i + 1, tip);
      }
    }
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(V, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(C, 3));
    g.setIndex(IX); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }

  function build(ctx) {
    T = ctx.THREE; scene = ctx.scene; rd = ctx.renderer; var rnd = ctx.rnd;
    cls = typeof ctx.cls === "number" ? ctx.cls : 5;
    // a second build starts from nothing: the old lists would only grow
    MATS = []; CURT = [];
    var N = mkN(20261222);

    // sky dome
    var dome = new T.Mesh(new T.SphereGeometry(480, 24, 16), new T.ShaderMaterial({
      side: T.BackSide, depthTest: false, depthWrite: false, fog: false,
      vertexShader: DOME_VS, fragmentShader: DOME_FS, uniforms: { uT: { value: 0 } }
    }));
    dome.renderOrder = -1000; scene.add(dome); MATS.push(dome.material);

    // stars
    var sn = 500, sp = new Float32Array(sn * 3), sz = new Float32Array(sn), sph = new Float32Array(sn), sbr = new Float32Array(sn);
    for (var i = 0; i < sn; i++) {
      var az = rnd() * 6.2832, el = 0.04 + rnd() * 1.32, r = 460;
      sp[i * 3] = Math.sin(az) * Math.cos(el) * r; sp[i * 3 + 1] = Math.sin(el) * r; sp[i * 3 + 2] = -Math.cos(az) * Math.cos(el) * r;
      sz[i] = 1.1 + rnd() * 2.3; sph[i] = rnd() * 6.2832; sbr[i] = 0.10 + rnd() * rnd() * 0.38;
    }
    var sg = new T.BufferGeometry();
    sg.setAttribute("position", new T.BufferAttribute(sp, 3)); sg.setAttribute("aSize", new T.BufferAttribute(sz, 1));
    sg.setAttribute("aPh", new T.BufferAttribute(sph, 1)); sg.setAttribute("aBr", new T.BufferAttribute(sbr, 1));
    sg.boundingSphere = new T.Sphere(new T.Vector3(0, 0, 0), 470);
    var stM = new T.ShaderMaterial({ transparent: false, depthWrite: false, fog: false, blending: T.AdditiveBlending, vertexShader: STAR_VS, fragmentShader: STAR_FS, uniforms: { uT: { value: 0 }, uH: { value: 540 } } });
    var stars = new T.Points(sg, stM); stars.renderOrder = -900; stars.frustumCulled = false; scene.add(stars); MATS.push(stM);

    // aurora curtains
    var L = [
      { R: 330, y0: -30, y1: 200, th: 2.62, e: 0.30, a: 0.060, rs: 0.0, th2: 0.010, vi: 1.60, dim: 0.35, dr: 0.060, ph: 0.4, i: 0.58 },
      { R: 384, y0: -30, y1: 200, th: 2.62, e: 0.46, a: 0.075, rs: 1.0, th2: 0.014, vi: 1.90, dim: 0.35, dr: 0.038, ph: 2.6, i: 0.37 },
      // class 6 only: a fainter curtain behind the first, reaching over the
      // empty part of the sky; the shape of the two above stays
      { R: 430, y0: -30, y1: 200, th: 3.50, e: 0.55, a: 0.070, rs: 1.3, th2: 0.012, vi: 1.70, dim: 0.30, dr: 0.030, ph: 4.9, i: 0.22 },
      // class 6 only: one more curtain that hangs lower, its bottom edge just
      // above the far wood, at 45 % of the main one, moving slowly
      { R: 430, y0: -30, y1: 150, th: 2.90, e: 0.38, a: 0.070, rs: 0.0, th2: 0.012, vi: 1.50, dim: 0.30, dr: 0.020, ph: 7.2, i: 0.26 }
    ];
    for (var li = 0; li < L.length; li++) {
      if (li >= 2 && cls < 6) continue;
      var c = L[li], th0 = Math.PI - c.th / 2;
      var m = new T.ShaderMaterial({
        transparent: false, depthWrite: false, fog: false, side: T.DoubleSide, blending: T.AdditiveBlending,
        vertexShader: CURT_VS, fragmentShader: CURT_FS,
        uniforms: { uT: { value: 0 }, uEdge: { value: c.e }, uAmp: { value: c.a }, uRise: { value: c.rs }, uThin: { value: c.th2 }, uVio: { value: c.vi }, uDim: { value: c.dim }, uDrift: { value: c.dr }, uPhase: { value: c.ph }, uI: { value: c.i * 0.5 } }
      });
      var mesh = new T.Mesh(sheet(c.R, c.y0, c.y1, th0, c.th, 150, 26), m);
      mesh.renderOrder = -850; mesh.frustumCulled = false; scene.add(mesh);
      CURT.push({ m: m, base: c.i });
    }

    // mountains: far, middle, near
    var ranges = [
      { z0: -205, z1: -158, nx: 141, nz: 24, hm: 62, mist: [0.024, 0.038, 0.060], mf: 0.58, snow: [0.080, 0.110, 0.234], rock: [0.018, 0.026, 0.045], off: 4.0 },
      { z0: -172, z1: -118, nx: 171, nz: 30, hm: 60, mist: [0.019, 0.031, 0.051], mf: 0.34, snow: [0.110, 0.150, 0.312], rock: [0.018, 0.026, 0.045], off: 12.0 },
      { z0: -140, z1: -86, nx: 191, nz: 32, hm: 52, mist: [0.015, 0.025, 0.042], mf: 0.15, snow: [0.140, 0.190, 0.390], rock: [0.018, 0.026, 0.045], off: 21.0 }
    ];
    for (var ri = 0; ri < ranges.length; ri++) {
      var rg = ranges[ri];
      var g = ridgeRange(-420, 420, rg.z0, rg.z1, rg.nx, rg.nz, rg.hm, N, rg.off);
      scene.add(new T.Mesh(g, mntMat(rg.mist, rg.mf, rg.snow, rg.rock)));
    }

    // far shore (closes the gap between the ice and the mountains)
    var shore = field(121, 30, -300, 300, -42, -150, function (x, z) {
    var e = 1.0 - ss(-118, -148, z) * 0.4;
    return 0.02 + (0.10 + 0.60 * N.fbm(x * 0.018, z * 0.022)) * e * ss(-43, -54, z) + 1.1 * ss(-62, -142, z);
  }, N);
    bakeSnow(shore, 121, 30, 1.6, N);
    scene.add(new T.Mesh(shore, mntMat([0.013, 0.022, 0.037], 0.30, [0.040, 0.055, 0.085], [0.005, 0.008, 0.014])));

    // far forest on the other shore
    var fg = firGeo(rnd), fm = new T.MeshBasicMaterial({ vertexColors: true, fog: false });
    var bands = [{ z0: -49, z1: -58, n: 1020, h: [2.2, 4.0], y: 0.05, t: 0.60 }, { z0: -58, z1: -70, n: 900, h: [2.6, 5.4], y: 0.30, t: 0.42 }];
    for (var bi = 0; bi < bands.length; bi++) {
      var b = bands[bi], im = new T.InstancedMesh(fg, fm, b.n), M4 = new T.Matrix4(), p = new T.Vector3(), q = new T.Quaternion(), v3 = new T.Vector3();
      im.frustumCulled = false;
      for (var i4 = 0; i4 < b.n; i4++) {
        var x = (rnd() - 0.5) * 340, z = b.z0 + rnd() * (b.z1 - b.z0), s = b.h[0] + rnd() * (b.h[1] - b.h[0]);
        var tint = b.t * (0.78 + rnd() * 0.34);
        M4.compose(p.set(x, b.y, z), q.setFromEuler(new T.Euler(0, rnd() * 6.2832, 0)), v3.set(s, s, s));
        im.setMatrixAt(i4, M4); im.setColorAt(i4, new T.Color(tint, tint * 0.97, tint * 1.10));
      }
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      scene.add(im);
    }
  }

  function update(t, k) {
    var w = rd && rd.domElement ? rd.domElement.clientHeight : 540;
    var h = Math.max(200, w);
    var g = 0.5 + 0.5 * (t <= 0 ? 0 : t >= 4 ? 1 : (function (u) { return u * u * (3 - 2 * u); })(t / 4));
    var dk = 1 - 0.06 * (k || 0);
    // class 5 and 6: the aurora gets brighter with k and moves a little faster;
    // own time, growing smoothly, so nothing ever jumps
    var au = cls >= 5 ? 1 + (cls === 6 ? 0.45 : 0.28) * (k || 0) : 1.0;
    var at = cls >= 5 ? t + 0.6 * (k || 0) * t : t;
    for (var i = 0; i < MATS.length; i++) {
      var u = MATS[i].uniforms;
      if (u.uT) u.uT.value = t;
      if (u.uH) u.uH.value = h;
    }
    for (var j = 0; j < CURT.length; j++) {
      CURT[j].m.uniforms.uT.value = at;
      CURT[j].m.uniforms.uI.value = CURT[j].base * g * dk * au;
    }
  }

  window.SkyPart = { build: build, update: update };
})();
