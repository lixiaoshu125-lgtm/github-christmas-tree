# The ring is still one thin line: two causes, only film/magic.js, edit at once
1. The additive blending multiplies colour by alpha. RW_FS writes vec4(colour*a, a), so the light is a squared and only a tenth is left. In RW_FS write alpha 1.0 and keep colour*a. Strength 0.62 instead of 0.55, falloff to the top with power 1.4 instead of 2. Keep it below 0.7 in every channel except red.
2. Both RW_FS and RN_FS fade out far above the numbers. Numbers end at 0.20 of the picture height from below, the horizon is at 0.36. Fade with botf(0.205, 0.245) in both.
3. In RN_FS also alpha 1.0 with colour*a*0.55 instead of colour*a*3.20 with alpha a.
4. The wall is 1.3 high at the start and 2.0 at the end.
5. The light lives longer: en goes from 12.0 to 12.14 up as now, and down from 13.0 to 13.7. The radius needs 1.7 s instead of 1.5 s.
6. Shooting stars: "uH<600.0" also switches them off in small pictures. Hide them only in the mirror: when uH is between 575.5 and 576.5.
node --check, picture: node tools/fast.mjs "sample=edge0&t=12.3" --page film/index.html --out m124 --limit 45. Write "Done." and stop. Do not commit.
