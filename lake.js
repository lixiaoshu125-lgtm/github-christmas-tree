// film/lake.js — ice with a real mirror picture, snow island, banks, near snow pines.
// Sets window.LakePart = { build(ctx), update(t, k) }. Own shaders write linear colour below 1.
(function () {
  "use strict";
  var T, scene, rd, rnd, cam, ice, iceMat, island, snowMat, banks = [], pineMeshes = [], snowMesh, pineMat, snowPMat, rt, mCam, S1, M1, vn, gG = 1, dsW = 0, dsH = 0;
  var wantW = 0, wantH = 0;   // the wish of setMirror, when it comes before build
  var GA = 2.399, V = [], C = [];
  function ss(a, b, x) { var t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }

  function mkN(seed) {
    function h(ix, iy) { var n = (Math.imul(ix, 374761393) + Math.imul(iy, 668261593) + seed) >>> 0; n = Math.imul(n ^ (n >>> 13), 1274126127) >>> 0; n ^= n >>> 16; return (n >>> 0) / 4294967296; }
    return function (x, y) { var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy; fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy); var a = h(ix, iy), b = h(ix + 1, iy), c = h(ix, iy + 1), d = h(ix + 1, iy + 1); return a + (b - a) * fx + ((c + (d - c) * fx) - a - (b - a) * fx) * fy; };
  }
  function bankH(x, z) {
    var sd = x > 0 ? 1 : -1, s = (18.0 - z) / 60.0;
    if (s < 0 || s > 1) return 0;
    var xin = sd * (8.3 + 1.0 * s + 4.2 * Math.pow(Math.max(0, s - 0.38), 1.15) + 0.5 * Math.sin(s * 3.0 + 0.4));
    var xout = sd * 44.0;
    var u = Math.min(1, Math.max(0, (Math.abs(x) - Math.abs(xin)) / (Math.abs(xout) - Math.abs(xin))));
    var rid = vn(x * 0.24 + sd * 3.0, z * 0.18 + 5.0) * 0.60 + vn(x * 0.62, z * 0.52 + sd * 2.0) * 0.40;
    var base = 0.20 + 0.80 * Math.pow(ss(0, 0.72, u), 1.3);
    var dr = 0.50 * Math.exp(-Math.pow((u - 0.30 - 0.34 * rid) / 0.17, 2)) + 0.36 * Math.exp(-Math.pow((u - 0.68 + 0.20 * rid) / 0.22, 2));
    var hh = (base + dr) * (0.70 + 0.50 * rid) * (0.86 + 0.16 * Math.sin(z * 0.15 + sd * 1.3 + rid * 3.0));
    return Math.max(0, hh * ss(0, 0.08, u));
  }

  var GLN = "float h21(vec2 p){vec2 q=p*vec2(127.1,311.7)+vec2(0.13,0.37);return fract(sin(q.x*q.y*95.43+q.x*11.13+q.y*7.31)*43758.5453);}\n" +
    "float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}\n" +
    "float fbm2(vec2 p){float s=0.0,a=0.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.07+vec2(1.7,9.2);a*=0.5;}return s;}\n";

  var ICE_VS = "varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
  var ICE_FS = GLN + "varying vec3 vW;uniform sampler2D uM;uniform vec2 uRes;uniform float uT,uK,uRaw;\n" +
    "float crk(vec2 p){float c=0.0;for(int i=0;i<5;i++){float fi=float(i);\n" +
    " vec2 dv=normalize(vec2(cos(fi*2.31+0.7),sin(fi*2.31+0.7)));vec2 n=vec2(-dv.y,dv.x);\n" +
    " vec2 q=p-dv*(vn(vec2(fi*3.3,2.1)-0.5)*9.0)-n*(vn(vec2(fi*5.7,1.3)-0.5)*16.0);\n" +
    " float a=dot(q,dv),b=dot(q,n);\n" +
    " b+=0.32*vn(vec2(a*0.45+fi*3.1,fi*7.7))-0.16;\n" +
    " float w=(0.012+0.020*vn(vec2(a*0.22+fi*7.0,fi*4.7)))*(1.0+1.6*vn(vec2(a*0.60+fi*1.4,fi*8.3)));\n" +
    " float fin=smoothstep(-24.0,-18.0,a)*smoothstep(24.0,18.0,a);\n" +
    " c=max(c,smoothstep(w,w*0.25,abs(b))*fin);}return c;}\n" +
    "void main(){vec2 p=vW.xz;float d=length(p-cameraPosition.xz);\n" +
    " vec3 V=cameraPosition-vW;float vl=length(V);V=vl>0.0001?V/vl:vec3(0.0,1.0,0.0);\n" +
    " float ndv=clamp(V.y,0.0,1.0);float fres=pow(1.0-ndv,3.2);\n" +
    " vec2 uv=gl_FragCoord.xy/max(uRes,vec2(1.0));\n" +
    " float sp=0.0012+0.028*d*d/(d*d+26.0);\n" +
    " float far=smoothstep(4.0,26.0,d),vsy=sp*(1.0+1.6*far);\n" +
    " vec3 ref=vec3(0.0);float acc=0.0;\n" +
    " for(int i=0;i<13;i++){float fi=float(i);\n" +
    "  vec2 o=vec2(sin(fi*2.31)*0.42,(fi-6.0)/6.0)*vec2(sp*0.55,vsy);\n" +
    "  vec2 nz=vec2(vn(p*0.9+vec2(fi*1.31,fi*0.77)),vn(p*0.9+vec2(fi*0.31+9.0,fi*1.9)));\n" +
    "  o+=(nz-0.5)*vec2(sp*0.9,vsy*0.7);o.y-=vsy*0.45*far;\n" +
    "  float wgt=1.0-abs(fi-6.0)/8.0;\n" +
    "  ref+=texture2D(uM,clamp(vec2(uv.x,1.0-uv.y)+o,vec2(0.002,0.002),vec2(0.998,0.998))).rgb*wgt;acc+=wgt;}\n" +
    " ref/=max(acc,0.001);\n" +
    " if(uRaw>0.5){gl_FragColor=vec4(min(ref*2.5,vec3(1.0)),1.0);return;}\n" +
    " vec3 base=vec3(0.003,0.007,0.014)+vec3(0.0015,0.003,0.005)*fbm2(p*0.33+vec2(2.1,5.0));\n" +
    " base+=vec3(0.002,0.007,0.004)*(0.40+0.60*fbm2(p*0.085+vec2(-3.2,8.1)))*smoothstep(18.0,46.0,d);\n" +
    " float sn=smoothstep(0.75,0.92,fbm2(p*0.160+vec2(7.7,-2.3)))*smoothstep(0.40,0.62,fbm2(p*0.50+vec2(1.1,4.4)));\n" +
    " vec3 c=mix(base,vec3(0.022,0.032,0.050),sn*0.35);\n" +
    " c=mix(c,vec3(0.06,0.08,0.12),crk(p)*0.35);\n" +
    " c+=ref*0.78*(0.85+0.15*fres);\n" +
    " gl_FragColor=vec4(min(c,vec3(0.96)),1.0);}";

  var SNOW_VS = "varying vec3 vW,vN;void main(){vW=(modelMatrix*vec4(position,1.0)).xyz;vN=normalize((modelMatrix*vec4(normal,0.0)).xyz);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
  var SNOW_FS = GLN + "varying vec3 vW,vN;uniform float uT,uK,uWarmR,uG;uniform vec3 uAlb;\n" +
    "void main(){vec3 N=normalize(vN);\n" +
    " vec3 L=normalize(vec3(-7.5,7.0,7.0));vec3 V=normalize(cameraPosition-vW);\n" +
    " float ndl=max(dot(N,L),0.0);float ndv=max(dot(N,V),0.0);\n" +
    " vec3 al=uAlb*(0.80+0.40*fbm2(vW.xz*0.30+vec2(3.3,-1.7)));\n" +
    " vec3 c=al*(ndl*1.0+0.10);\n" +
    " c+=vec3(0.03,0.05,0.09)*pow(1.0-ndv,3.0);\n" +
    " c=min(c,vec3(0.10,0.15,0.28));\n" +
    " float w=max(0.0,1.0-length(vW.xz)/max(uWarmR,0.001)); w=w*w*uK;\n" +
    " c+=vec3(0.30,0.19,0.10)*w*(0.55+0.45*ndl)*uG;\n" +
    " gl_FragColor=vec4(min(c,vec3(0.80)),1.0);}";

  var IVS = "attribute float aS;attribute vec3 color;varying vec3 vW,vN,vC;varying float vS;\n" +
    "void main(){vec4 wp=instanceMatrix*vec4(position,1.0);vW=wp.xyz;\n" +
    " vN=normalize((instanceMatrix*vec4(normal,0.0)).xyz);vS=aS;vC=color;\n" +
    " gl_Position=projectionMatrix*modelViewMatrix*wp;}";
  var PINE_FS = GLN + "varying vec3 vW,vN,vC;varying float vS;uniform float uT,uK,uD,uG;\n" +
    "void main(){vec3 N=normalize(vN);\n" +
    " vec3 L=normalize(vec3(-7.5,7.0,7.0));vec3 V=normalize(cameraPosition-vW);\n" +
    " float ndl=max(dot(N,L),0.0);float ndv=max(dot(N,V),0.0);\n" +
    " vec3 c=vC*(0.45+uD)*(ndl*1.05+0.09);\n" +
    " c+=vec3(0.028,0.045,0.090)*pow(1.0-ndv,2.6);\n" +
    " c+=vec3(0.10,0.05,0.02)*uK*uG*exp(-length(vW.xz)/5.5)*0.45;\n" +
    " gl_FragColor=vec4(min(c,vec3(0.55)),1.0);}";
  var PSNOW_FS = GLN + "varying vec3 vW,vN,vC;varying float vS;uniform float uT,uK,uG;\n" +
    "void main(){vec3 N=normalize(vN);\n" +
    " vec3 L=normalize(vec3(-7.5,7.0,7.0));vec3 V=normalize(cameraPosition-vW);\n" +
    " float ndl=max(dot(N,L),0.0);float ndv=max(dot(N,V),0.0);\n" +
    " vec3 al=vec3(0.150,0.210,0.340)*(0.85+0.30*vn(vW.xz*2.2+vW.y*3.0+vec2(4.4,1.2)));\n" +
    " al*=0.70; // 25 % darker and bluer\n" +
    " vec3 c=al*(ndl*0.67+0.33); // shaded sides about (0.05,0.08,0.15)\n" +
    " c+=vec3(0.03,0.05,0.10)*pow(1.0-ndv,2.4);\n" +
    " c+=vec3(0.12,0.06,0.03)*uK*uG*exp(-length(vW.xz)/5.5)*0.4;\n" +
    " gl_FragColor=vec4(min(c,vec3(0.62)),1.0);}";

  // needle tuft: thin cones as needles around a twig (own names of the tree's makeBough/addCone)
  var NEAR = [0x12272b, 0x173236, 0x1c3a3e], TIP = 0x22454a;
  var PINE_DEBUG = location.search.indexOf("pdbg=1") >= 0 ? 0.55 : 0;
  function addConeN(pos, dir, len, wid, col) {
    var e1 = new T.Vector3(), e2 = new T.Vector3(), dl = dir.lengthSq();
    if (dl < 1e-12 || !isFinite(dl)) dir = new T.Vector3(0, 1, 0);
    else if (Math.abs(dl - 1) > 1e-4) dir = dir.clone().multiplyScalar(1 / Math.sqrt(dl));
    if (Math.abs(dir.y) < 0.9) { e1.crossVectors(dir, new T.Vector3(0, 1, 0)); var el = e1.lengthSq(); e1 = el < 1e-12 ? new T.Vector3(1, 0, 0) : e1.multiplyScalar(1 / Math.sqrt(el)); } else e1.set(1, 0, 0);
    e2.crossVectors(dir, e1); var e2l = e2.lengthSq(); if (e2l > 1e-12) e2.multiplyScalar(1 / Math.sqrt(e2l)); else e2.set(0, 0, 1);
    var tip = pos.clone().addScaledVector(dir, len), n = 4, c = new T.Color(col);
    for (var i = 0; i < n; i++) {
      var a0 = i / n * 6.283, a1 = (i + 1) / n * 6.283;
      var v0 = pos.clone().addScaledVector(e1, Math.cos(a0) * wid).addScaledVector(e2, Math.sin(a0) * wid);
      var v1 = pos.clone().addScaledVector(e1, Math.cos(a1) * wid).addScaledVector(e2, Math.sin(a1) * wid);
      var nn = new T.Vector3().crossVectors(v1.clone().sub(v0), tip.clone().sub(v0));
      var nl = nn.lengthSq(); nn = nl > 1e-12 ? nn.multiplyScalar(1 / Math.sqrt(nl)) : new T.Vector3(0, 1, 0);
      var mid = v0.clone().add(v1).add(tip).multiplyScalar(1 / 3), inw = pos.clone().add(tip).multiplyScalar(0.5);
      var flip = nn.dot(mid.clone().sub(inw)) < 0; var tri = flip ? [v0, tip, v1] : [v0, v1, tip]; if (flip) nn.negate();
      for (var k = 0; k < 3; k++) { V.push(tri[k].x, tri[k].y, tri[k].z); C.push(nn.x, nn.y, nn.z, c.r, c.g, c.b); }
    }
  }
  function makeTuft(seed, kind, L) {
    var r = (function () { var s = seed; return function () { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; }; })();
    V = []; C = [];
    var sd = new T.Vector3(1, 0.10, 0).normalize(), needles = 26 + kind * 3, droop = 0.40 + kind * 0.045;
    for (var j = 0; j < needles; j++) {
      var s = j / (needles - 1), phi = j * 2.399 + r() * 0.5;
      var base = new T.Vector3(0.04, 0.015, 0).addScaledVector(sd, s * L);
      var rad = new T.Vector3().crossVectors(sd, new T.Vector3(Math.cos(phi) * 0.2, Math.sin(phi), Math.cos(phi) * 0.4));
      var rl = rad.lengthSq(); rad = rl > 1e-12 ? rad.multiplyScalar(1 / Math.sqrt(rl)) : new T.Vector3(0, 0, 1);
      var dir = new T.Vector3().addScaledVector(sd, 0.72).addScaledVector(rad, 0.66);
      dir.y -= droop * (1 - s * 0.40); dir.y += 0.35 * Math.max(0, s - 0.72);
      var dl = dir.lengthSq(); dir = dl > 1e-12 ? dir.multiplyScalar(1 / Math.sqrt(dl)) : sd.clone();
      var len = (0.28 + r() * 0.06) * (1 - s * 0.55) + 0.05;
      var col = s > 0.82 ? TIP : (r() > 0.6 ? NEAR[2] : (r() > 0.4 ? NEAR[1] : NEAR[0]));
      addConeN(base, dir, len, 0.024 + r() * 0.005, col);
    }
    var g = new T.BufferGeometry(), nv = C.length / 6, N = new Float32Array(nv * 3), CC = new Float32Array(nv * 3), AS = new Float32Array(nv);
    for (var i = 0; i < nv; i++) {
      N[i * 3] = C[i * 6]; N[i * 3 + 1] = C[i * 6 + 1]; N[i * 3 + 2] = C[i * 6 + 2];
      CC[i * 3] = C[i * 6 + 3]; CC[i * 3 + 1] = C[i * 6 + 4]; CC[i * 3 + 2] = C[i * 6 + 5]; AS[i] = 0;
    }
    g.setAttribute("position", new T.Float32BufferAttribute(V, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(CC, 3));
    g.setAttribute("aS", new T.Float32BufferAttribute(AS, 1));
    return g;
  }
  // snow cushion: flattened sphere, length 0.55, height 0.16, width 0.34, 8 by 6, bent a little by noise
  function makeCushion() {
    var g = new T.SphereGeometry(1, 8, 6), p = g.attributes.position.array, n = p.length / 3, rng = mkN(99);
    for (var i = 0; i < n; i++) {
      var x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
      var b = (rng(x * 5.0 + 2.0, z * 5.0 + y * 3.0) - 0.5) * 0.10;
      p[i * 3] = x * 0.275; p[i * 3 + 1] = y * 0.08 + b; p[i * 3 + 2] = z * 0.17;
    }
    g.setAttribute("position", new T.BufferAttribute(p, 3)); g.computeVertexNormals();
    var nv = p.length / 3, cc = new Float32Array(nv * 3), as = new Float32Array(nv);
    for (var i2 = 0; i2 < nv; i2++) { cc[i2 * 3] = 0.15; cc[i2 * 3 + 1] = 0.21; cc[i2 * 3 + 2] = 0.34; as[i2] = 1; }
    g.setAttribute("color", new T.BufferAttribute(cc, 3)); g.setAttribute("aS", new T.BufferAttribute(as, 1));
    return g;
  }

  function build(ctx) {
    T = ctx.THREE; scene = ctx.scene; rd = ctx.renderer; rnd = ctx.rnd; cam = ctx.camera;
    // a second build starts from nothing: old banks and pines would stay
    banks = []; pineMeshes = [];
    if (rt) { rt.dispose(); rt = null; }
    var GV = [0, 0.18, 0.34, 0.52, 0.74, 1.0, 1.25];      // glow of the class: only the warm self light follows it
    gG = GV[ctx.cls && ctx.cls >= 1 && ctx.cls <= 6 ? ctx.cls : 5];
    vn = mkN(20261222);
    iceMat = new T.ShaderMaterial({ vertexShader: ICE_VS, fragmentShader: ICE_FS, fog: false,
      uniforms: { uM: { value: null }, uRes: { value: new T.Vector2(1, 1) }, uT: { value: 0 }, uK: { value: 0 }, uRaw: { value: 0 } } });
    // far past the frame on every side: no rim of the plane visible in the corners
    ice = new T.Mesh(new T.PlaneGeometry(140, 240, 1, 1), iceMat);
    ice.rotation.x = -Math.PI / 2; ice.position.set(0, 0, -60.0); scene.add(ice);
    if (dsW && dsH) iceMat.uniforms.uRes.value.set(dsW, dsH);
    // snow island: hand's breadth wider than the gifts ring, warm light near the gifts
    var R = 42, SG = 120, pos = [], idx = [];
    function edge(th) { return 1 + 0.22 * vn(Math.cos(th) * 1.7 + 3.1, Math.sin(th) * 1.7 + 7.4) - 0.11; }
    for (var i = 0; i <= R; i++) {
      var r = i / R;
      for (var j = 0; j <= SG; j++) {
        var th = j / SG * 6.283185;
        var rad = edge(th) * r, x = Math.cos(th) * rad * 3.37, z = Math.sin(th) * rad * 2.75;
        var hh = 0.35 * Math.pow(Math.max(0, 1 - r * r), 1.35);
        hh += 0.070 * (vn(x * 0.30 + 5.0, z * 0.30 + 2.0) - 0.5) * (1 - r * r);
        if (i === 0) hh = 0.52;
        pos.push(x, Math.max(0, hh), z);
      }
    }
    for (var i2 = 0; i2 < R; i2++) for (var j2 = 0; j2 < SG; j2++) {
      var a = i2 * (SG + 1) + j2, b = a + SG + 1; idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    var ig = new T.BufferGeometry();
    ig.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
    ig.setIndex(idx); ig.computeVertexNormals();
    snowMat = new T.ShaderMaterial({ vertexShader: SNOW_VS, fragmentShader: SNOW_FS, fog: false, side: T.DoubleSide,
      uniforms: { uT: { value: 0 }, uK: { value: 0 }, uWarmR: { value: 3.5 }, uG: { value: gG }, uAlb: { value: new T.Vector3(0.060, 0.088, 0.150) } } });
    island = new T.Mesh(ig, snowMat); scene.add(island);
    // banks: drifting snow ridges, inner edge x=+-9 in front, +-14 at the back
    for (var sd = -1; sd <= 1; sd += 2) {
      var BP = [], BI = [], BRC = 52, BBC = 16;
      for (var i = 0; i <= BRC; i++) {
        var s = i / BRC, z = 18.0 - 60.0 * s;
        // soft bend: nearest about +-8.5 in front, receding outward with depth (right bank holds the pines)
        var xin = sd * (8.3 + 1.0 * s + 4.2 * Math.pow(Math.max(0, s - 0.38), 1.15) + 0.5 * Math.sin(s * 3.0 + 0.4));
        var xout = sd * 44.0; // far beyond the frame: no outer rim line
        for (var j = 0; j <= BBC; j++) {
          var u = j / BBC, x = xin + (xout - xin) * u;
          var rid = vn(x * 0.24 + sd * 3.0, z * 0.18 + 5.0) * 0.60 + vn(x * 0.62, z * 0.52 + sd * 2.0) * 0.40;
          var base = 0.20 + 0.80 * Math.pow(ss(0.0, 0.72, u), 1.3);
          var dr = 0.50 * Math.exp(-Math.pow((u - 0.30 - 0.34 * rid) / 0.17, 2)) + 0.36 * Math.exp(-Math.pow((u - 0.68 + 0.20 * rid) / 0.22, 2));
          var hh = (base + dr) * (0.70 + 0.50 * rid) * (0.86 + 0.16 * Math.sin(z * 0.15 + sd * 1.3 + rid * 3.0));
          hh *= ss(0.0, 0.08, u);
          BP.push(x, Math.max(0, Math.min(1.40, hh)), z);
        }
      }
      for (var i3 = 0; i3 < BRC; i3++) for (var j3 = 0; j3 < BBC; j3++) {
        var a3 = i3 * (BBC + 1) + j3, b3 = a3 + BBC + 1; BI.push(a3, b3, a3 + 1, b3, b3 + 1, a3 + 1);
      }
      var bge = new T.BufferGeometry();
      bge.setAttribute("position", new T.BufferAttribute(new Float32Array(BP), 3));
      bge.setIndex(BI); bge.computeVertexNormals();
      var bm = snowMat.clone();
      bm.uniforms.uAlb.value = new T.Vector3(0.072, 0.108, 0.190);
      bm.uniforms.uWarmR.value = 0.0001;
      var bmsh = new T.Mesh(bge, bm); scene.add(bmsh); banks.push(bmsh);
    }
    buildPines();
    // mirror target + camera
    var mw = wantW && wantH ? wantW : 1024, mh = wantW && wantH ? wantH : 576;
    rt = new T.WebGLRenderTarget(mw, mh, {
      type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter,
      wrapS: T.ClampToEdgeWrapping, wrapT: T.ClampToEdgeWrapping, depthBuffer: true, stencilBuffer: false
    });
    rt.texture.colorSpace = T.NoColorSpace; rt.texture.generateMipmaps = false;
    iceMat.uniforms.uM.value = rt.texture;
    mCam = new T.PerspectiveCamera(38, mw / mh, 0.1, 600); mCam.matrixAutoUpdate = false;
    S1 = new T.Matrix4().makeScale(1, -1, 1); M1 = new T.Matrix4();
  }

  function setMirror(w, h) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    wantW = w; wantH = h;
    if (rt && (rt.width !== w || rt.height !== h)) { rt.setSize(w, h); }
    if (mCam) mCam.aspect = w / h;
  }
  function mirrorHeight() { return rt ? rt.height : (wantH || 576); }

  var M4, Q4, V3, SV, SD0;
  function buildPines() {
    M4 = new T.Matrix4(); Q4 = new T.Quaternion(); V3 = new T.Vector3(); SV = new T.Vector3(); SD0 = new T.Vector3(1, 0.10, 0).normalize();
    var KINDS = 4, LENS = [0.98, 0.94, 0.90, 0.86], CAP = 900, idx = [0, 0, 0, 0];
    pineMat = new T.ShaderMaterial({ vertexShader: IVS, fragmentShader: PINE_FS, fog: false, side: T.DoubleSide,
      uniforms: { uT: { value: 0 }, uK: { value: 0 }, uD: { value: PINE_DEBUG ? 2.6 : 0 }, uG: { value: gG } } });
    for (var k = 0; k < KINDS; k++) {
      var im = new T.InstancedMesh(makeTuft(701 + k * 13, k, LENS[k]), pineMat, CAP);
      im.frustumCulled = false; pineMeshes.push(im); scene.add(im);
    }
    snowPMat = new T.ShaderMaterial({ vertexShader: IVS, fragmentShader: PSNOW_FS, fog: false, side: T.DoubleSide,
      uniforms: { uT: { value: 0 }, uK: { value: 0 }, uG: { value: gG } } });
    snowMesh = new T.InstancedMesh(makeCushion(), snowPMat, 2600);
    snowMesh.frustumCulled = false; scene.add(snowMesh);
    var sIdx = 0, q1 = new T.Quaternion(), q2 = new T.Quaternion(), axis = new T.Vector3();
    // x about -13 / +13, z about -6: never cover more than the outer 17 % at any t
    var PINS = [[-13.0, -6.0, 5.5, 420], [9.8, -8.0, 4.6, 420], [-15.2, -10.0, 3.6, 160], [11.2, -11.0, 3.4, 160],
      [-16.5, -14.0, 3.0, 160], [12.6, -15.0, 2.8, 160], [-17.5, -18.0, 2.4, 160], [14.0, -19.0, 2.2, 160]];
    for (var pi = 0; pi < PINS.length; pi++) {
      var px = PINS[pi][0], pz = PINS[pi][1], Hp = PINS[pi][2], tot = PINS[pi][3], sc0 = Hp / 5.5, NL = 11;
      var yb0 = bankH(px, pz);
      var wsum = 0, ws = [];
      for (var li = 0; li < NL; li++) { var w = 0.34 + 0.66 * (1 - li / (NL - 1)); ws.push(w); wsum += w; }
      for (var li2 = 0; li2 < NL; li2++) {
        var f = li2 / (NL - 1), y = yb0 + 0.10 + f * (Hp - 0.28);
        var tr = (1.72 * Math.pow(1 - f, 1.12) + 0.05) * sc0 * (1 + (vn(px * 0.5 + li2, pz * 0.5) - 0.5) * 0.16);
        var m = Math.max(5, Math.round(tot * ws[li2] / wsum)), off = pi * 3.1 + li2 * 1.7;
        for (var j = 0; j < m; j++) {
          var ang = j * GA + off + (rnd() - 0.5) * 0.16;
          var Lc = (0.40 + 0.58 * (1 - f)) * (0.88 + rnd() * 0.26) * sc0;
          var rB = Math.max(0.04, tr - Lc * 0.55), ca = Math.cos(ang), sa = Math.sin(ang);
          var sc = Lc / 0.98;
          var cp = V3.set(px + ca * rB, y, pz + sa * rB);
          axis.set(ca, -(0.34 + rnd() * 0.16), sa).normalize(); // outwards, hanging 20..30 degrees
          q1.setFromUnitVectors(SD0, axis); q2.setFromAxisAngle(axis, rnd() * 6.283);
          var gy = bankH(cp.x, cp.z) + 0.05;
          if (cp.y < gy) cp.y = gy;
          var ki = (li2 + j + pi) % KINDS;
          if (idx[ki] >= CAP) continue;
          pineMeshes[ki].setMatrixAt(idx[ki], M4.compose(cp, q1.multiply(q2), SV.set(sc, sc, sc)));
          pineMeshes[ki].count = idx[ki] + 1; idx[ki]++;
          if (rnd() < 0.60 && sIdx < 2600) { // snow cushion on 60 % of the clusters
            var sp2 = cp.clone().addScaledVector(axis, Lc * 0.42).addScaledVector(new T.Vector3(0, 1, 0), Lc * 0.11);
            var q3 = q1.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), rnd() * 6.283));
            var ks = rnd() < 0.33 ? 0.72 : 1.0; // a third of them a little smaller
            snowMesh.setMatrixAt(sIdx, M4.compose(sp2, q3, SV.set(sc * ks, sc * ks, sc * ks))); sIdx++;
          }
        }
      }
    }
    for (var k2 = 0; k2 < KINDS; k2++) pineMeshes[k2].instanceMatrix.needsUpdate = true;
    snowMesh.count = sIdx; snowMesh.instanceMatrix.needsUpdate = true;
  }

  function mirror() {
    cam.updateMatrixWorld(true);
    M1.copy(S1).multiply(cam.matrixWorld).multiply(S1);
    mCam.matrix.copy(M1); mCam.matrixWorld.copy(M1); mCam.matrixWorldInverse.copy(M1).invert();
    mCam.projectionMatrix.copy(cam.projectionMatrix);
    // a picture moved up or down (phones) must be moved the other way in the mirror
    mCam.projectionMatrix.elements[9] = -mCam.projectionMatrix.elements[9];
    mCam.projectionMatrixInverse.copy(mCam.projectionMatrix).invert();
    var prevT = rd.toneMapping, prevE = rd.toneMappingExposure, prevRT = rd.getRenderTarget();
    rd.toneMapping = T.NoToneMapping; rd.toneMappingExposure = 1;
    // the shooting stars never belong in the mirror: hide them by their object,
    // so it works with any mirror size
    var mp = window.MagicPart;
    if (mp && mp.inMirror) mp.inMirror(true);
    var hid = [ice, island]; // banks stay in the mirror: their hidden silhouette made a hard line on the ice
    for (var i = 0; i < hid.length; i++) hid[i].visible = false;
    rd.setRenderTarget(rt); rd.clear();
    rd.render(scene, mCam);
    for (var i = 0; i < hid.length; i++) hid[i].visible = true;
    if (mp && mp.inMirror) mp.inMirror(false);
    rd.setRenderTarget(prevRT); rd.toneMapping = prevT; rd.toneMappingExposure = prevE;
  }

  function update(t, k) {
    var d = rd.domElement;
    iceMat.uniforms.uT.value = t; iceMat.uniforms.uK.value = k;
    iceMat.uniforms.uRes.value.set(dsW || Math.max(1, d.width), dsH || Math.max(1, d.height));
    iceMat.uniforms.uRaw.value = location.search.indexOf("raw=1") >= 0 ? 1 : 0;
    snowMat.uniforms.uT.value = t; snowMat.uniforms.uK.value = k;
    pineMat.uniforms.uT.value = t; pineMat.uniforms.uK.value = k;
    pineMat.uniforms.uD.value = location.search.indexOf("pdbg=1") >= 0 ? 2.6 : 0;
    snowPMat.uniforms.uT.value = t; snowPMat.uniforms.uK.value = k;
    mirror();
  }

  window.LakePart = { build: build, update: update, setMirror: setMirror, mirrorHeight: mirrorHeight };
  function drawSize(w, h) {
    dsW = w > 0 ? Math.max(1, w) : 0; dsH = h > 0 ? Math.max(1, h) : 0;
    if (iceMat && dsW && dsH) iceMat.uniforms.uRes.value.set(dsW, dsH);
  }
  window.LakePart.drawSize = drawSize;
})();
