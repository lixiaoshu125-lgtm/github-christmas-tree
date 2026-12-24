# Opening 2 seconds faster: one real light loop (only film/main.js)
Opening is slow because three.js writes its lamp loop 35 times one after the other into every shader. In film/main.js there is a block near the top, `if (!STILL) { var lpp = T.ShaderChunk.lights_physical_pars_fragment; ...`. Extend this same block:
1. T.ShaderChunk.lights_fragment_begin contains the text `#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )`. From this position on, take away only the first `#pragma unroll_loop_start` and the first `#pragma unroll_loop_end`. The other loops keep theirs.
2. In the same part, right after `pointLight = pointLights[ i ];`, insert GLSL that measures the vector from geometryPosition to pointLight.position and does `continue` when its squared length is larger than pointLight.distance squared: such a lamp gives nothing.
If one of the texts is not found, change nothing.
3. In the options of new T.WebGLRenderer add powerPreference: "high-performance".
