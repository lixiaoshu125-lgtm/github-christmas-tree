// film/rest.js — the picture at rest that still lives.
// The camera stands still: everything that stands still is drawn once, strip by
// strip, into one big texture S. Every frame only the few glowing things are drawn,
// on their own layer M, then the two are put together and the glow is bloomed.
// Sets window.RestPart = { build(o), step(), draw(), dispose(), ready }.
(function () {
  "use strict";
  var T, rd, scene, cam, bloom;
  var S, M, G, sw = 0, sh = 0, mw = 0, mh = 0, strips = 1, n = 0;
  var mv = [], st = [], mats = [];          // moving, still, materials of the moving
  var fsScene, fsMesh, fsCam, fsGeo, matA, matB, matD;

  var R = { build: build, step: step, draw: draw, dispose: dispose, ready: false, size: null };
  window.RestPart = R;

  // --- what stands still and what moves --------------------------------------
  function gather(o, out) {
    for (var i = 0; i < o.children.length; i++) {
      var c = o.children[i];
      if (!c.visible || c.isLight) continue;          // lights are neither
      if (c.isGroup) { gather(c, out); continue; }    // things that stand in groups
      if (c.isMesh || c.isPoints) out.push(c);        // visible at build time only
    }
    return out;
  }
  function oneMat(o) { return Array.isArray(o.material) ? o.material[0] : o.material; }
  function isMoving(o) {
    if (o.isPoints) return true;
    if (o.isMesh && o.renderOrder === -850) return true;
    var m = oneMat(o);
    return !!m && m.blending === T.AdditiveBlending;
  }
  // flip a list, remember what really changed, so the picture puts it back exactly
  function flip(list, v) {
    var ch = [];
    for (var i = 0; i < list.length; i++) { var o = list[i]; if (o.visible !== v) { ch.push([o, o.visible]); o.visible = v; } }
    return ch;
  }
  function back(ch) { for (var i = 0; i < ch.length; i++) ch[i][0].visible = ch[i][1]; }

  // --- the full-screen triangle: one little scene, three materials ------------
  var FS_VS = "varying vec2 vUv;void main(){vUv=position.xy*0.5+0.5;gl_Position=vec4(position.xy,0.0,1.0);}";
  // a: only the depth of the still picture, into the moving layer
  var A_FS = "varying vec2 vUv;uniform sampler2D uD;void main(){gl_FragDepth=texture2D(uD,vUv).r;}";
  // b: the still picture plus the moving glows
  var B_FS = "varying vec2 vUv;uniform sampler2D uS,uM;void main(){\n" +
    " vec4 a=texture2D(uS,vUv);vec4 b=texture2D(uM,vUv);\n" +
    " gl_FragColor=vec4(a.rgb+b.rgb,1.0);}";
  // d: everything, then the renderer's own ACES and sRGB
  var D_FS = "varying vec2 vUv;uniform sampler2D uS,uM,uG;void main(){\n" +
    " vec4 a=texture2D(uS,vUv);vec4 b=texture2D(uM,vUv);vec4 g=texture2D(uG,vUv);\n" +
    " gl_FragColor=vec4(a.rgb+b.rgb+g.rgb,1.0);\n" +
    " #include <tonemapping_fragment>\n" +
    " #include <colorspace_fragment>}";

  function mkFs() {
    fsGeo = new T.BufferGeometry();
    fsGeo.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    fsMesh = new T.Mesh(fsGeo, matA);
    fsMesh.frustumCulled = false;
    fsScene = new T.Scene(); fsScene.add(fsMesh);
    fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  // --- build the targets and the two lists -------------------------------------
  function build(o) {
    dispose();
    T = o.THREE; rd = o.renderer; scene = o.scene; cam = o.camera; bloom = o.bloom;
    var W = Math.max(1, Math.round(o.width || 1)), H = Math.max(1, Math.round(o.height || 1));
    var sp = o.sharp || 1, lv = o.live || 1;
    sw = Math.max(1, Math.round(W * sp)); sh = Math.max(1, Math.round(H * sp));
    var lg = Math.max(sw, sh);
    if (lg > 3840) { var q = 3840 / lg; sw = Math.max(1, Math.round(sw * q)); sh = Math.max(1, Math.round(sh * q)); }
    mw = Math.max(1, Math.round(W * lv)); mh = Math.max(1, Math.round(H * lv));
    strips = Math.max(1, Math.min(8, Math.round(o.strips || 1)));

    // S: the whole still picture, one strip at a time, with its own depth
    S = new T.WebGLRenderTarget(sw, sh, {
      type: T.HalfFloatType, samples: 4, depthBuffer: true,
      minFilter: T.LinearFilter, magFilter: T.LinearFilter,
      depthTexture: new T.DepthTexture(sw, sh)
    });
    S.texture.colorSpace = T.NoColorSpace;
    // a depth picture read as depth must not be smoothed: it would lie between
    // two values that stand for two different surfaces
    S.depthTexture.minFilter = T.NearestFilter;
    // M: only the moving glows, at the smaller live size, G: the two put together
    M = new T.WebGLRenderTarget(mw, mh, { type: T.HalfFloatType, samples: 0, depthBuffer: true, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    G = new T.WebGLRenderTarget(mw, mh, { type: T.HalfFloatType, samples: 0, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    M.texture.colorSpace = T.NoColorSpace; G.texture.colorSpace = T.NoColorSpace;
    if (bloom && bloom.setSize) bloom.setSize(mw, mh);

    var all = gather(scene, []), i;
    mv = []; st = []; mats = [];
    for (i = 0; i < all.length; i++) {
      var c = all[i];
      if (isMoving(c)) {
        mv.push(c);
        var m = oneMat(c);
        if (m && m.uniforms && mats.indexOf(m) < 0) mats.push(m);
      } else if (c.isMesh) st.push(c);
    }

    if (!fsScene) mkFs();
    // the three materials are made once, and kept when build is called again
    if (!matA) {
      matA = new T.ShaderMaterial({ vertexShader: FS_VS, fragmentShader: A_FS, uniforms: { uD: { value: null } }, blending: T.NoBlending, depthTest: true, depthWrite: true, depthFunc: T.AlwaysDepth, colorWrite: false });
      matB = new T.ShaderMaterial({ vertexShader: FS_VS, fragmentShader: B_FS, uniforms: { uS: { value: null }, uM: { value: null } }, blending: T.NoBlending, depthTest: false, depthWrite: false });
      matD = new T.ShaderMaterial({ vertexShader: FS_VS, fragmentShader: D_FS, uniforms: { uS: { value: null }, uM: { value: null }, uG: { value: null } }, blending: T.NoBlending, depthTest: false, depthWrite: false, toneMapped: true });
    }
    matA.uniforms.uD.value = S.depthTexture;
    matB.uniforms.uS.value = S.texture; matB.uniforms.uM.value = M.texture;
    matD.uniforms.uS.value = S.texture; matD.uniforms.uM.value = M.texture;
    fsMesh.material = matA;

    R.size = { width: sw, height: sh };
    n = 0; R.ready = false;
  }

  // --- one strip of the still picture, then the next one ----------------------
  function step() {
    if (!S) return true;
    if (n >= strips) { R.ready = true; return true; }
    var prevRT = rd.getRenderTarget(), prevAuto = rd.autoClear;
    var ch = flip(mv, false);                       // only the still things get baked
    var h = Math.floor(sh / strips), y = n * h, hh = (n === strips - 1) ? sh - y : h;
    rd.autoClear = false;
    // the scissor goes on before the target: three.js throws the multisampled
    // colours away after every resolve, so the resolve must stay inside the strip
    S.scissor.set(0, y, sw, hh); S.scissorTest = true;
    rd.setRenderTarget(S);
    rd.clear(true, true, true);                     // every strip, not only the first
    rd.render(scene, cam);
    S.scissorTest = false;
    rd.setRenderTarget(prevRT); rd.autoClear = prevAuto;
    back(ch);
    n++;
    if (n >= strips) R.ready = true;
    return n >= strips;
  }

  // --- one frame: the moving glows over the still picture ---------------------
  function draw() {
    if (!S) return;
    var prevRT = rd.getRenderTarget(), prevAuto = rd.autoClear;
    var cc = rd.getClearColor(new T.Color()), ca = rd.getClearAlpha();
    rd.setScissorTest(false);
    rd.autoClear = false;

    // a. the moving layer, with the depth of the still picture already in it
    rd.setRenderTarget(M);
    rd.setClearColor(0x000000, 0); rd.clear(); rd.setClearColor(cc, ca);
    fsMesh.material = matA; rd.render(fsScene, fsCam);
    var ch = flip(st, false);                       // only the moving things
    var ch2 = flip(mv, true);
    var uh = [];
    for (var i = 0; i < mats.length; i++) {         // the glows know the size they land on
      var u = mats[i].uniforms.uH;
      if (u) { uh.push([u, u.value]); u.value = mh; }
    }
    rd.render(scene, cam);
    for (i = 0; i < uh.length; i++) uh[i][0].value = uh[i][1];
    back(ch); back(ch2);

    // b. the still picture plus the moving glows
    rd.setRenderTarget(G);
    fsMesh.material = matB; rd.render(fsScene, fsCam);

    // c. the glow alone, afterwards, in the first horizontal target of the bloom
    if (bloom && bloom.render) bloom.render(rd, null, G, 0, false);
    var glow = bloom && bloom.renderTargetsHorizontal && bloom.renderTargetsHorizontal[0] ? bloom.renderTargetsHorizontal[0].texture : null;

    // d. everything on the screen, with the renderer's own tone mapping and sRGB
    rd.setRenderTarget(null);
    matD.uniforms.uG.value = glow;
    fsMesh.material = matD; rd.render(fsScene, fsCam);

    rd.autoClear = prevAuto;
    rd.setRenderTarget(prevRT);
  }

  function dispose() {
    if (S) { if (S.depthTexture) S.depthTexture.dispose(); S.dispose(); }
    if (M) M.dispose();
    if (G) G.dispose();
    S = M = G = null; n = 0; R.ready = false;
  }
})();
