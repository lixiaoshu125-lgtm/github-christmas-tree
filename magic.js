// film/magic.js — light effects of the background for the two highest classes.
// Sets window.MagicPart = { build(ctx), update(t, k) }. Plain script, no modules,
// everything a pure function of t, own fixed seed, never ctx.rnd. Below class 5
// build and update do nothing at all: the night stays quiet.
(function () {
  "use strict";
  var T, scene, cam, glow, cls = 5;
  var flMat = null, plMat = null, ringMat = null, wallMat = null, spkMat = null, shMat = null;
  var shPts = null, shA = null, shS = null, shPA = null, SHN = 160;

  function ss(a, b, x) { var t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function own(seed) { var s = seed; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  // the same ground noise as lake.js uses, so the lamps sit on the real bank
  var vn;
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
  // never over the numbers at the bottom: fade out towards the viewer
  var BOT = "uniform float uH;\nfloat botf(float lo,float hi){return smoothstep(lo,hi,gl_FragCoord.y/max(uH,1.0));}\n";

  // ---------- floating golden lights ----------
  var FL_VS = "attribute float aPh,aSpan,aGate,aSz,aSo;uniform float uT,uH,uK;varying float vA,vS;\n" +
    "void main(){float on=smoothstep(aGate-0.05,aGate+0.12,uK);\n" +
    " float h=mod(aPh*7.31+uT*0.25,aSpan);vec3 p=position;p.y+=h;\n" +
    " p.x+=sin(uT*0.33+aPh*6.13)*0.42;p.z+=cos(uT*0.29+aPh*4.71)*0.34;\n" +
    " float tw=0.70+0.30*sin(uT*(1.05+aPh*1.5)+aPh*19.0);\n" +
    " vA=on*smoothstep(0.0,0.95,h)*smoothstep(0.0,1.20,aSpan-h)*tw;vS=aSo;\n" +
    " vec4 mv=modelViewMatrix*vec4(p,1.0);float d=length(mv.xyz);\n" +
    // the square of a point is its whole size: 16 px at 26, 42 at 16, 80 at 7
    " float ps=16.0+26.0*smoothstep(26.0,16.0,d)+38.0*smoothstep(16.0,7.0,d);\n" +
    // the foreground lights: aSo is 1 and aSz then already is their size in px
    " gl_PointSize=mix(ps,aSz,aSo)*(uH/1080.0);\n" +
    " gl_Position=projectionMatrix*mv;}";
  var FL_FS = BOT + "varying float vA,vS;\n" +
    "void main(){float d=length(gl_PointCoord-0.5);\n" +
    " float core=exp(-d*d*45.0),halo=exp(-d*d*9.0),disc=exp(-d*d*5.5)*smoothstep(0.5,0.42,d);\n" +
    // the soft foreground disc: no core at all, 0.22 in the middle
    " float cw=1.30*core*(1.0-vS)+0.22*disc*vS,hw=0.16*halo*(1.0-vS),b=botf(0.20,0.33),g=(cw+hw)*vA*b;\n" +
    " if(g<0.004)discard;\n" +
    " vec3 col=(vec3(1.0,0.74,0.32)*cw+vec3(1.0,0.56,0.16)*hw)*vA*b;\n" +
    " gl_FragColor=vec4(col,g);}";

  // ---------- small lamps on the bank pines ----------
  var PL_VS = "attribute float aSt,aDu,aHt,aPh,aSz;uniform float uT,uH,uK;varying float vA;\n" +
    "void main(){float u=(uK-aSt)/max(aDu,0.0001);\n" +
    " float on=smoothstep(aHt-0.04,aHt+0.14,u);\n" +
    " vA=on*(0.84+0.16*sin(uT*2.1+aPh*13.0));\n" +
    " gl_PointSize=aSz*(uH/1080.0);\n" +
    " gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
  var PL_FS = "varying float vA;\n" +
    "void main(){float d=length(gl_PointCoord-0.5);\n" +
    " float core=exp(-d*d*45.0),halo=exp(-d*d*9.0);\n" +
    // about a third of the brightness of the lamps on the main tree
    " float cw=1.00*core,hw=0.14*halo,g=(cw+hw)*vA;\n" +
    " if(g<0.004)discard;\n" +
    " vec3 col=(vec3(1.0,0.74,0.32)*cw+vec3(1.0,0.56,0.16)*hw)*vA;\n" +
    " gl_FragColor=vec4(col,g);}";

  // ---------- the ring of light over the ice at 12 s ----------
  var RN_VS = "varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
  var RN_FS = GLN + BOT + "varying vec3 vW;uniform float uR,uA;\n" +
    "void main(){float r=length(vW.xz);float d=uR-r;\n" +
    // soft front 1.8 wide, weaker trail of 4 behind, never a hard line
    " float head=smoothstep(-1.80,0.0,d);\n" +
    " float tail=min(1.0,pow(max(0.0,1.0-d/4.0),1.7));\n" +
    " float a=head*tail;\n" +
    // behind the front the golden veil is twice as strong
    " a*=1.0+smoothstep(-0.10,0.40,d);\n" +
    // broken a little by fine noise, like light on ice
    " float n1=fbm2(vW.xz*0.80+vec2(2.7,5.3)),n2=vn(vW.xz*2.7+vec2(8.1,1.4));\n" +
    " a*=0.34+0.66*(0.55*n1+0.45*n2);\n" +
    // the bright front line itself: a soft band 0.7 wide, strength 0.5
    " a+=0.5*exp(-(d*d)/0.1225);\n" +
    // snow banks and island only touched weakly
    " float sb=clamp((18.0-vW.z)/60.0,0.0,1.0);\n" +
    " float bi=8.3+1.0*sb+4.2*pow(max(0.0,sb-0.38),1.15)+0.5*sin(sb*3.0+0.4);\n" +
    " float bank=smoothstep(bi-0.8,bi+1.4,abs(vW.x))*smoothstep(19.5,17.0,vW.z);\n" +
    " float isl=smoothstep(2.6,4.1,length(vW.xz/vec2(3.4,2.8)));\n" +
    " a*=1.0-0.70*max(bank,isl*0.75);\n" +
    // may reach 70 % of the picture height downwards, fades out below
    " a*=botf(0.205,0.245)*uA;\n" +
    " if(a<0.003)discard;\n" +
    " gl_FragColor=vec4(vec3(1.0,0.56,0.16)*(0.86+0.14*n1)*a*0.38,1.0);}";

  // ---------- the wall of light on the ring: open cylinder, no lids ----------
  var RW_VS = "varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vW=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
  var RW_FS = GLN + BOT + "varying vec2 vUv;varying vec3 vW;uniform float uA;\n" +
    "void main(){float h=clamp(vUv.y,0.0,1.0);\n" +
    // strongest at the bottom, nothing at the top
    " float g=pow(1.0-h,1.4);\n" +
    // small vertical streaks by noise
    " float th=atan(vW.x,vW.z);\n" +
    " float s1=fbm2(vec2(th*2.3,vW.y*0.30+3.7)),s2=vn(vec2(th*7.5,vW.y*0.85+1.2));\n" +
    " float st=0.55+0.45*(0.60*s1+0.40*s2);\n" +
    // nearer than 7 units to the camera it fades to nothing
    " float cf=smoothstep(7.0,10.0,length(vW-cameraPosition));\n" +
    // the left and right ends fade to nothing: n from the axis to the point and
    // v from the point to the camera, both flat on the ice, of length 1
    " vec2 nn=vW.xz/max(length(vW.xz),1e-4);\n" +
    " vec2 vv=vec2(cameraPosition.x-vW.x,cameraPosition.z-vW.z);\n" +
    " vv/=max(length(vv),1e-4);\n" +
    " float ef=smoothstep(0.05,0.55,abs(dot(nn,vv)));\n" +
    // and never over the numbers, the lower 20 %
    " float a=0.42*g*st*cf*ef*botf(0.205,0.245)*uA;\n" +
    " if(a<0.003)discard;\n" +
    " gl_FragColor=vec4(vec3(1.0,0.56,0.16)*a,1.0);}";

  // ---------- the ice sparkles where the ring passed ----------
  var SK_VS = "attribute float aR,aPh,aSz;uniform float uT,uH,uR,uA;varying float vA;\n" +
    "void main(){float e=uR-aR;\n" +
    " float a=smoothstep(0.0,0.30,e)*smoothstep(2.30,0.70,e)*uA;\n" +
    " vA=a*(0.30+0.70*(0.5+0.5*sin(uT*5.6+aPh*31.0)));\n" +
    " gl_PointSize=aSz*(uH/1080.0);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
  var SK_FS = BOT + "varying float vA;\n" +
    "void main(){float d=length(gl_PointCoord-0.5);\n" +
    " float core=exp(-d*d*45.0),halo=exp(-d*d*9.0);\n" +
    " float cw=1.10*core,hw=0.16*halo,b=botf(0.24,0.32),g=(cw+hw)*vA*b;\n" +
    " if(g<0.004)discard;\n" +
    " vec3 col=(vec3(1.0,0.78,0.40)*cw+vec3(1.0,0.56,0.18)*hw)*vA*b;\n" +
    " gl_FragColor=vec4(col,g);}";

  // ---------- class 6: shooting stars ----------
  var SH_VS = "attribute float aA,aSz;uniform float uH;varying float vA;\n" +
    "void main(){vA=aA;gl_PointSize=aSz*(uH/1080.0);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
  var SH_FS = "varying float vA;\n" +
    "uniform float uH;\n" +
    "void main(){if(uH>575.5&&uH<576.5)discard;float d=length(gl_PointCoord-0.5);\n" +
    " float core=exp(-d*d*60.0),halo=exp(-d*d*9.0);\n" +
    " float cw=1.20*core,hw=0.18*halo,g=(cw+hw)*vA;\n" +
    " if(g<0.003)discard;\n" +
    " vec3 col=(vec3(1.0,0.90,0.70)*cw+vec3(1.0,0.72,0.42)*hw)*vA;\n" +
    " gl_FragColor=vec4(col,g);}";

  // where the near pines stand and how high they are (from lake.js)
  // the first two are the near pines: they get the most lamps
  var PINS = [[-13.0, -6.0, 5.5], [9.8, -8.0, 4.6], [-15.2, -10.0, 3.6], [11.2, -11.0, 3.4],
    [-16.5, -14.0, 3.0], [12.6, -15.0, 2.8], [-17.5, -18.0, 2.4], [14.0, -19.0, 2.2]];

  // camera sweep: 14 deg either side, radius 15.9..16.4, y about 2.05
  var AZW = 0.25, CRAD = 16.3, CY = 2.10;
  function minCam(x, z, ylo, yhi) {
    var r = Math.sqrt(x * x + z * z), th = Math.atan2(x, z);
    var dth = th > AZW ? AZW : th < -AZW ? -AZW : th;
    var d2 = r * r + CRAD * CRAD - 2 * r * CRAD * Math.cos(dth);
    var dy = ylo > CY ? ylo - CY : (yhi < CY ? CY - yhi : 0);
    return Math.sqrt(d2 + dy * dy);
  }

  function build(ctx) {
    T = ctx.THREE; scene = ctx.scene; cam = ctx.camera; glow = ctx.glow;
    cls = typeof ctx.cls === "number" ? ctx.cls : 5;
    // a second build starts from nothing: no old materials, points or globals
    flMat = plMat = ringMat = wallMat = spkMat = shMat = null;
    shPts = shA = shS = null;
    delete window._magicWall; delete window._magicStars;
    if (cls < 5) return;
    vn = mkN(20261222);
    var rnd = own(135791357);

    // 1. floating golden lights: three groups. Far behind the tree, middle
    //    beside it, and a few big soft discs right in front of the camera.
    var N = cls === 6 ? 360 : 180, FGN = cls === 6 ? 22 : 14;
    var rest = N - FGN, FAR = Math.round(rest * 0.45), MID = rest - FAR;
    var fp = new Float32Array(N * 3), fph = new Float32Array(N), fsp = new Float32Array(N),
      fg = new Float32Array(N), fsz = new Float32Array(N), fso = new Float32Array(N);
    var i = 0;
    // far: wide behind the tree, small as before, more low than high
    for (var k = 0; k < FAR; k++, i++) {
      fp[i * 3] = -20.0 + rnd() * 40.0; fp[i * 3 + 1] = 0.2 + 5.8 * rnd() * rnd();
      fp[i * 3 + 2] = -4.0 - rnd() * 14.0;
      fph[i] = rnd(); fsp[i] = 1.25 + rnd() * 2.15; fg[i] = i / N;
      fsz[i] = 0.85 + rnd() * 0.30; fso[i] = 0.0;
    }
    // middle: the same number on the left and on the right, beside the tree
    for (var k = 0; k < MID; k++, i++) {
      fp[i * 3] = (k & 1 ? 1 : -1) * (3.5 + rnd() * 6.5); fp[i * 3 + 1] = 0.1 + 4.9 * rnd();
      fp[i * 3 + 2] = -3.0 + rnd() * 11.0;
      fph[i] = rnd(); fsp[i] = 1.25 + rnd() * 2.15; fg[i] = i / N;
      fsz[i] = 0.85 + rnd() * 0.30; fso[i] = 0.0;
    }
    // foreground: 4 to 7 units before the camera, only in the outer 28 % of
    // the picture, big soft golden discs; aSz there is the size in px
    for (var k = 0; k < FGN; k++, i++) {
      var dd = 4.0 + rnd() * 3.0, hw = 13.0 * dd / 16.3;   // half picture width at that depth
      fp[i * 3] = (k & 1 ? 1 : -1) * (hw * (0.72 + rnd() * 0.28));
      fp[i * 3 + 1] = 1.2 + rnd() * 3.3; fp[i * 3 + 2] = 16.3 - dd;
      fph[i] = rnd(); fsp[i] = 1.25 + rnd() * 2.15; fg[i] = i / N;
      fsz[i] = 130.0 + rnd() * 70.0; fso[i] = 1.0;
    }
    var fg2 = new T.BufferGeometry();
    fg2.setAttribute("position", new T.BufferAttribute(fp, 3));
    fg2.setAttribute("aPh", new T.BufferAttribute(fph, 1));
    fg2.setAttribute("aSpan", new T.BufferAttribute(fsp, 1));
    fg2.setAttribute("aGate", new T.BufferAttribute(fg, 1));
    fg2.setAttribute("aSz", new T.BufferAttribute(fsz, 1));
    fg2.setAttribute("aSo", new T.BufferAttribute(fso, 1));
    fg2.boundingSphere = new T.Sphere(new T.Vector3(0, 5, 0), 26);
    flMat = glow(FL_VS, FL_FS, { uK: { value: 0 } });
    var flPts = new T.Points(fg2, flMat); flPts.frustumCulled = false; scene.add(flPts);

    // 2. small lamps on the pines, one tree after the other, bottom to top
    var ord = PINS.map(function (p, i) { return { i: i, d: Math.hypot(p[0], p[1] - 16.0) }; })
      .sort(function (a, b) { return a.d - b.d; });
    var per = ord.map(function (o, oi) { return oi < 2 ? 30 : 16; });
    var tot = per.reduce(function (a, b) { return a + b; }, 0);
    var pp = new Float32Array(tot * 3), pst = new Float32Array(tot), pdu = new Float32Array(tot),
      pht = new Float32Array(tot), pph = new Float32Array(tot), psz = new Float32Array(tot), n = 0;
    for (var ti = 0; ti < ord.length; ti++) {
      var pi = ord[ti].i, px = PINS[pi][0], pz = PINS[pi][1], Hp = PINS[pi][2], sc0 = Hp / 5.5;
      var yb0 = bankH(px, pz), m = per[ti], st = 0.25 + ti * 0.065, du = 0.13;
      // the frame of the pine: cw points at the camera, sw is sideways
      var cd = Math.hypot(px, 16.3 - pz), cwX = -px / cd, cwZ = (16.3 - pz) / cd, swX = -cwZ, swZ = cwX;
      for (var j = 0; j < m; j++) {
        var f = m > 1 ? j / (m - 1) : 0.5;                 // evenly from bottom to tip
        var rad = (1.72 * Math.pow(1 - f, 1.12) + 0.05) * sc0 * (1 + (vn(px * 0.5 + j, pz * 0.5) - 0.5) * 0.16);
        var ang = j * 2.4;                                 // one turn every 2.6 lamps
        var side = rad * Math.sin(ang), fwd = rad * Math.abs(Math.cos(ang)) + 0.25;
        var yy = yb0 + 0.10 + f * (Hp - 0.28) + (rnd() - 0.5) * 0.10;
        var gx = px + cwX * fwd + swX * side, gz = pz + cwZ * fwd + swZ * side;
        var gy = bankH(gx, gz) + 0.06; if (yy < gy) yy = gy;
        pp[n * 3] = gx; pp[n * 3 + 1] = yy; pp[n * 3 + 2] = gz;
        pst[n] = st; pdu[n] = du; pht[n] = f; pph[n] = rnd() * 6.2832;
        psz[n] = 22.0 + sc0 * 8.0 + rnd() * 1.0; n++;       // 22 to 30 px at 1080
      }
    }
    var pg = new T.BufferGeometry();
    pg.setAttribute("position", new T.BufferAttribute(pp, 3));
    pg.setAttribute("aSt", new T.BufferAttribute(pst, 1));
    pg.setAttribute("aDu", new T.BufferAttribute(pdu, 1));
    pg.setAttribute("aHt", new T.BufferAttribute(pht, 1));
    pg.setAttribute("aPh", new T.BufferAttribute(pph, 1));
    pg.setAttribute("aSz", new T.BufferAttribute(psz, 1));
    pg.boundingSphere = new T.Sphere(new T.Vector3(0, 3, -12), 40);
    plMat = glow(PL_VS, PL_FS, { uK: { value: 0 } });
    var plPts = new T.Points(pg, plMat); plPts.frustumCulled = false; scene.add(plPts);

    // 3. the ring over the ice, and the sparkles it wakes
    var rge = new T.PlaneGeometry(66, 66, 1, 1);
    ringMat = glow(RN_VS, RN_FS, { uR: { value: 2 }, uA: { value: 0 } });
    var rmesh = new T.Mesh(rge, ringMat);
    rmesh.rotation.x = -Math.PI / 2; rmesh.position.y = 0.07; rmesh.frustumCulled = false;
    scene.add(rmesh);

    // the wall of light standing on the ring: open cylinder, no lids, both sides
    var wge = new T.CylinderGeometry(1, 1, 1, 96, 1, true);
    wallMat = glow(RW_VS, RW_FS, { uA: { value: 0 } });
    wallMat.side = T.DoubleSide;
    var wmesh = new T.Mesh(wge, wallMat);
    wmesh.frustumCulled = false; scene.add(wmesh);
    window._magicWall = wmesh;

    var SN2 = 300, sp2 = new Float32Array(SN2 * 3), sr = new Float32Array(SN2), sph = new Float32Array(SN2), ssz = new Float32Array(SN2), k2 = 0;
    for (var s = 0; s < SN2; s++) {
      var rr2 = 3.3 + rnd() * 20.5, th2 = rnd() * 6.2832, xx2 = Math.sin(th2) * rr2, zz2 = Math.cos(th2) * rr2;
      if (Math.abs(xx2) > 7.0) { s--; continue; }                  // not on the banks
      if ((xx2 / 3.4) * (xx2 / 3.4) + (zz2 / 2.8) * (zz2 / 2.8) < 1.35) { s--; continue; }   // not on the island
      sp2[k2 * 3] = xx2; sp2[k2 * 3 + 1] = 0.03; sp2[k2 * 3 + 2] = zz2;
      sr[k2] = rr2; sph[k2] = rnd(); ssz[k2] = 26.0 + rnd() * 14.0; k2++;
    }
    var sg2 = new T.BufferGeometry();
    sg2.setAttribute("position", new T.BufferAttribute(sp2, 3));
    sg2.setAttribute("aR", new T.BufferAttribute(sr, 1));
    sg2.setAttribute("aPh", new T.BufferAttribute(sph, 1));
    sg2.setAttribute("aSz", new T.BufferAttribute(ssz, 1));
    sg2.boundingSphere = new T.Sphere(new T.Vector3(0, 0, 0), 30);
    spkMat = glow(SK_VS, SK_FS, { uR: { value: 2 }, uA: { value: 0 } });
    var spPts = new T.Points(sg2, spkMat); spPts.frustumCulled = false; scene.add(spPts);

    // 4. class 6: three shooting stars, high and left or right of the tree,
    //    away from the brightest part of the aurora
    if (cls === 6) {
      var S = [[-0.32, 0.26, 0.16], [0.42, 0.30, -0.14], [-0.17, 0.22, 0.12]];
      var D = [[0.80, -0.34, -0.35], [-0.74, -0.38, 0.28], [-0.55, -0.42, 0.32]];
      var T0 = [4.6, 8.3, 12.5], LEN = [40, 46, 34], R0 = 300;
      var base = [], dir = [];
      for (var si = 0; si < 3; si++) {
        var A = Math.PI + S[si][0], el = S[si][1];
        base.push([Math.sin(A) * Math.cos(el) * R0, Math.sin(el) * R0, Math.cos(A) * Math.cos(el) * R0]);
        var dl = Math.hypot(D[si][0], D[si][1], D[si][2]);
        dir.push([D[si][0] / dl * LEN[si], D[si][1] / dl * LEN[si], D[si][2] / dl * LEN[si]]);
      }
      var cnt = 3 * SHN, shp = new Float32Array(cnt * 3);
      var sha = new Float32Array(cnt), shsz = new Float32Array(cnt);
      var shg = new T.BufferGeometry();
      shg.setAttribute("position", new T.BufferAttribute(shp, 3));
      shA = new T.BufferAttribute(sha, 1); shS = new T.BufferAttribute(shsz, 1);
      shg.setAttribute("aA", shA); shg.setAttribute("aSz", shS);
      shg.boundingSphere = new T.Sphere(new T.Vector3(0, 80, -300), 420);
      shMat = glow(SH_VS, SH_FS, {});
      shPts = new T.Points(shg, shMat); shPts.frustumCulled = false; scene.add(shPts);
      window._magicStars = { base: base, dir: dir, T0: T0 };
    }
  }

  function update(t, k) {
    if (cls < 5) return;
    var kk = k || 0;
    if (flMat) flMat.uniforms.uK.value = kk;
    if (plMat) plMat.uniforms.uK.value = kk;
    var u = (t - 12.0) / 1.7, uc = u < 0 ? 0 : u > 1 ? 1 : u;
    var rad = 2 + 24 * (1 - Math.pow(1 - uc, 1.7));
    var en = t < 12 ? 0 : ss(12.0, 12.14, t) * (1 - ss(13.0, 13.7, t));
    if (ringMat) { ringMat.uniforms.uR.value = rad; ringMat.uniforms.uA.value = en; }
    if (spkMat) { spkMat.uniforms.uR.value = rad; spkMat.uniforms.uA.value = en; }
    // the wall of light stands on the ring: scaled to its radius, taller as it grows
    var wm = window._magicWall;
    if (wm) {
      var wh = 0.55 + 0.30 * uc;
      wm.scale.set(rad, wh, rad);
      wm.position.y = 0.03 + wh * 0.5;
      wallMat.uniforms.uA.value = en;
    }
    var st = window._magicStars;
    if (shPts && st) {
      var pa = shPts.geometry.attributes.position;
      for (var i = 0; i < 3; i++) {
        var u2 = (t - st.T0[i]) / 0.7;
        for (var j = 0; j < SHN; j++) {
          var idx = i * SHN + j, a = 0;
          if (u2 >= 0 && u2 <= 1) {
            var s = 0.55 * u2 + 0.45 * u2 * u2 - (j / SHN) * 1.80;   // long tail behind
            if (s >= 0) {
              pa.setXYZ(idx, st.base[i][0] + st.dir[i][0] * s, st.base[i][1] + st.dir[i][1] * s, st.base[i][2] + st.dir[i][2] * s);
              // one smooth line: many weak points overlap, never brighter than the head
              a = (j === 0 ? 1.5 : 0.12) * Math.pow(1 - j / SHN, 0.65) * (1 - ss(0.70, 1.0, u2)) * ss(0.0, 0.06, u2);
            }
          }
          shA.array[idx] = a;
          shS.array[idx] = j === 0 ? 60.0 : 4.0 + 16.0 * (1 - j / SHN);
        }
      }
      pa.needsUpdate = true; shA.needsUpdate = true; shS.needsUpdate = true;
    }
  }

  // in the mirror picture the shooting stars must not show: hide the points
  // object itself, so any mirror size works; the uH test in SH_FS stays
  function inMirror(on) { if (shPts) shPts.visible = !on; }

  window.MagicPart = { build: build, update: update, inMirror: inMirror };
})();
