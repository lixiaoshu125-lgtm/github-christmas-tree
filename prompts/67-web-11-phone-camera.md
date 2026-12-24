# The whole tree on an upright phone (only film/main.js, only in renderAt and restFrame)
The picture is made for wide windows with cam.fov 38. In a window higher than wide the tree is cut or touches the edges. Write one small function fitCamera(w, h), used in both places where cam.aspect is set and also whenever the view of the start page is set:
- aspect = w / h. When aspect is 1 or more: fov 38 as today. Below 1: the fov is the larger of 38 degrees and 2 * atan(0.25 / aspect) in degrees, so a width of about 8.2 units is always visible around the tree. The tree is never squeezed: only fov and aspect change. updateProjectionMatrix afterwards.
- The view of the start page: wide windows keep their shift to the right. Upright windows today clear the shift; instead move the picture down by 0.12 of the height: cam.setViewOffset(innerWidth, innerHeight, 0, -0.12 * innerHeight, innerWidth, innerHeight).
- STILL (an address with t=) with aspect 1 or more stays exactly as it is.
