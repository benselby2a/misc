// The sea's edge and the clear water over the bed. GLSL shared by murk.js (rocks, bed, weed and fish seen through the surface)
// and watershader.js (the surface itself), so that both agree on where the water stands at each moment.
export const LAP = `
// how high the water laps here just now, in metres: slow small swells along the shore, uSea.x is how rough it is
float lapAt(vec2 p, float t) { float w = sin(p.x * .37 + p.y * .9) * 2.;
  return (.040 * sin(t * .8 + p.x * .55 + w) + .022 * sin(t * 1.37 + p.x * 1.7 - p.y * 1.1) + .014) * uSea.x; }`;

// vertex: what is under water shifts about as the surface over it tilts
export const WOBBLE = `
vec2 wobble(vec3 p, float t) { float d = min(-p.y, 1.2);
  return d * uSea.x * (.030 * vec2(sin(t * 1.5 + p.z * 1.9 + p.x * .7), sin(t * 1.2 + p.x * 1.6)) + .016 * vec2(sin(t * 2.7 + p.x * 4.1 + p.z * 2.3), cos(t * 2.3 + p.z * 4.7))); }`;

// fragment: `col` is the lit colour of a thing at P, `bed` whether it is part of the place (seen deeper)
export const UNDER = `
${LAP}
vec2 ripplesOver(vec3 p, float t) { float d = min(-p.y, .8) * uSea.x;      // finer than the vertices can follow
  return d * .022 * vec2(sin(p.z * 9. + t * 2.6 + p.x * 3.), sin(p.x * 8. - t * 2.2 + p.z * 4.)); }
vec3 under(vec3 col, vec3 P, float t, bool bed, bool fish) {
  if (P.y < 0.) {
    vec3 v = cameraPosition - P; float r = length(v), up = abs(v.y) / r, path = -P.y / sqrt(1. - (1. - up * up) * .566);   // bent downwards on its way in
    float sunny = smoothstep(.02, .6, uSun.y) * exp(P.y * .55) * smoothstep(0., .22, -P.y) * exp(-r * .07);
    if (bed && sunny > .02) { vec2 q = P.xz + uSun.xz / max(uSun.y, .3) * P.y;                       // the net of light the ripples throw down
      float a = texture2D(tNet, q * .31 + t * vec2(.021, .013)).r, b = texture2D(tNet, q * .37 + vec2(.4, .1) - t * vec2(.017, .024)).r; col *= .82 + 2.6 * min(a, b) * sunny + .18 * (1. - sunny); }
    if (fish) { float lum = dot(col, vec3(.3, .5, .2)); col *= mix(mix(1., .10, smoothstep(.010, .026, uMurk.g)), .8, smoothstep(.35, 1.4, lum)); }   // a dark back against lighter water, and now and then a silver flash
    vec3 T = bed ? exp(-path * vec3(.92, .52, .58) + P.y * .12) : exp(P.y * vec3(1.5, .80, .90)) * (1. - .7 * smoothstep(1.2, 1.9, -P.y));
    return mix(uMurk, col * vec3(.84, .95, .87), T); }
  if (P.y < .12 && bed) { float lv = lapAt(P.xz, t), k = lv - P.y;                                    // a film of water running up the rock and off again
    if (k > -.05) { float lace = texture2D(tNet, vec2(P.x + P.z * .4, P.z - P.y * 2.) * .62).g;
      col *= mix(1., .62, smoothstep(-.05, .0, k)); col = mix(col, uSunCol * .30 + vec3(.22), smoothstep(-.012, .004, k) * smoothstep(.40, .75, lace - k * 5.) * .55); } }
  return col; }`;

// fragment, before the light is worked out: between the ledges the shallow bed is cobbles, shingle and sand
export const BED = `
if (vMurkPos.y < -.12 && vMurkPos.y > -3.2 && distance(vMurkPos, cameraPosition) < 32.) { vec3 P = vMurkPos, up = normalize(cross(dFdx(vMurkAt), dFdy(vMurkAt))); float n = sin(P.x * .83 + 1.7 * sin(P.z * .61 + 1.)) + .7 * sin(P.z * 1.27 - P.x * .45 + sin(P.x * 1.9));
  vec4 s = texture2D(tNet, P.xz * .43), g = texture2D(tNet, P.zx * .77 + .3); float k = smoothstep(-.35, .25, n + (s.b - .4) * 1.2 + (g.a - .5) * .5) * smoothstep(-.12, -.4, P.y) * mix(.3, 1., smoothstep(-2.6, -1., P.y)) * smoothstep(.72, .9, abs(up.y)) * (1. - smoothstep(22., 32., distance(P, cameraPosition))) * smoothstep(-3.2, -2.6, P.y), sandy = smoothstep(.5, 1.1, n - s.b * .6);
  vec3 stone = mix(vec3(.030, .032, .024), vec3(.24, .22, .175), s.b) * (.65 + .5 * g.a), sand = vec3(.112, .096, .064) * (.72 + .4 * g.a);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(stone, sand, sandy), k); normal = normalize(mix(normal, normalize(vNormal), k * .8)); }`;

// r: the bright net thrown on the bed by ripples; g: broken foam; b: cobbles; a: shingle. Repeats; baked once
export const NET = `
void main() { vec2 w = vec2(tfbm(v * 6., 6.), tfbm(v * 6. + 13., 6.)) - .5;
  vec3 a = cells(v * 9. + w * 1.5, 9.), b = cells(v * 31. + w * 3., 31.); float e = a.y - a.x, f = b.y - b.x;
  float net = exp(-e * 11.) + .35 * exp(-e * 3.5), lace = (1. - smoothstep(0., .25, e)) * .5 + (1. - smoothstep(.02, .32, f)) * .5;
  vec2 k = v + w * .05; vec3 s = cells(k * 19. + w * .7, 19.), l = cells(k.yx * 8. + w, 8.), g = cells(k * 47. + w, 47.);
  float sa = .20 + .30 * fract(s.z * 7.), sb = .12 + .34 * fract(l.z * 7.);                                        // rounded stones of all sizes, lying on shingle
  float stones = .22 + .13 * g.z * smoothstep(0., .25, g.y - g.x); stones = mix(stones * (.55 + .45 * smoothstep(sa, sa + .2, s.x)), (.24 + .50 * s.z) * (1.08 - 1.1 * s.x * s.x), 1. - smoothstep(sa - .05, sa + .02, s.x));
  stones = mix(stones * mix(1., .55 + .45 * smoothstep(sb, sb + .14, l.x), step(.45, l.z)), (.22 + .55 * fract(l.z * 13.)) * (1.08 - 1.1 * l.x * l.x) * (.85 + .3 * g.z), (1. - smoothstep(sb - .03, sb + .01, l.x)) * step(.45, l.z));
  float grit = (.55 + .45 * g.z) * (.45 + .55 * smoothstep(0., .22, g.y - g.x));
  gl_FragColor = vec4(net * .75, lace * (.45 + 1.0 * tfbm(v * 7. + 3., 7.)), stones, grit); }`;
