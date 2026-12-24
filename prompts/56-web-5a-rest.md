# The picture at rest that still lives: write one new file film/rest.js
All facts you need are here; do not search the library, write the file in one go (about 150 lines), then only run node --check. Plain script in brackets like film/sky.js, "use strict", no modules.

The camera stands still at the end and on the start page. Everything that stands still is drawn once into a big texture; each frame draws only the few glowing things.

window.RestPart = { build(o), step(), draw(), dispose(), ready }.
o has T (THREE), renderer, scene, camera, bloom (an UnrealBloomPass), width, height (canvas in dots), sharp (1 to 2), live (0.4 to 1), strips (1 to 8).

Moving things: every isPoints object, every mesh with renderOrder -850, every mesh whose material.blending is T.AdditiveBlending. Still things: all other visible meshes and instanced meshes that are direct children of the scene or stand in groups. Lights are neither. Remember in two lists only objects that are visible at build time.

build: make the targets and lists, set the counter to 0, ready false.
 - S, the still picture: T.WebGLRenderTarget width*sharp by height*sharp (rounded; longest side at most 3840), type T.HalfFloatType, samples 4, linear filters, depthBuffer true, depthTexture new T.DepthTexture(w, h).
 - M, the moving layer: width*live by height*live, HalfFloatType, no samples, depthBuffer true. G: the same size, no depth buffer.
 - bloom.setSize(size of M).
step: draws strip number n of S and counts on; returns true (and sets ready) after the last one. Moving things invisible, S.scissorTest true, S.scissor the strip, setRenderTarget(S), at the first strip clear the whole target before the scissor is set, renderer.autoClear false, render(scene, camera). Afterwards restore visibility, autoClear, the render target; scissorTest false.
draw, every frame:
 a. target M, clear colour black with alpha 0 (keep and restore the clear colour), then one full-screen triangle with a ShaderMaterial that has colorWrite false, depthTest true, depthFunc T.AlwaysDepth, depthWrite true and writes gl_FragDepth from the red channel of S.depthTexture. Then the scene with only the moving things visible, autoClear false. Before it set the uniform uH.value of every moving material that has one to the height of M, afterwards put the old values back.
 b. target G: full-screen triangle, S plus M.
 c. bloom.render(renderer, null, G, 0, false). Afterwards the glow alone lies in bloom.renderTargetsHorizontal[0].texture (this is checked, it is so).
 d. render target null, full-screen triangle: S + M + glow, alpha 1, then as the last lines of main `#include <tonemapping_fragment>` and `#include <colorspace_fragment>`; this material has toneMapped true, so the renderer's own ACES and sRGB are used.
 Restore autoClear.
The full-screen triangle: its own little scene with one mesh (positions -1,-1  3,-1  -1,3, frustumCulled false) and an orthographic camera; the vertex shader writes gl_Position directly from position.xy. The three materials are made once in build, or kept when build is called again. depthTest false and depthWrite false except in a.
dispose: frees S, its depth texture, M and G, ready false. build calls dispose first when there are old ones.
