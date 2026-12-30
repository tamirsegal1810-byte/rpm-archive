/* The scene: a painted wall, a colour number cut from the bag's own cloth, and the bag hanging in front of it,
   all under one lamp.

   Everything is drawn as relief in one shader and lit once, so the light and the shadows agree. The page works
   without this file: every bag also has a flat drawing. Colours come from look.js and prints from the tiles in this
   folder. The backpack is measured off Nike's own front view of BA5403-320 and wears one of three fronts, as the
   photographs show them: straps with buckles, plates, or wide straps. The maker's mark is drawn as a plain bar. */
window.Scene = (() => {
    'use strict';

    const VERTEX = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0., 1.); }`;

    // PACK, DUFFLE, PHOTO and ANY are filled in by make(): a program is prepared for one sort of thing at a time, because one that
    // can draw them all takes a Windows computer seven seconds to prepare the first time.
    const FRAGMENT = `uniform vec2 uSize;                            // the canvas, in css px
uniform float uDpr;
uniform vec3 uPaint, uNext, uLamp;             // the wall, the paint going over it, the lamp
uniform float uWipe, uGlow, uGrow;             // how far the new paint has got, the reach of the lamp, how much of the number is sewn
uniform vec3 uGround, uFoot, uThread, uHandle, uBind, uLabel, uPull, uClasp, uTab, uStraps[7];
uniform int uRows, uKind, uFront, uOn;         // straps in the pattern; 0 no bag, 1 backpack, 2 duffle, 3 waist pack, 4 photograph; a backpack's front; its rows of webbing, one bit each
uniform bool uBold, uHasPrint, uPanelOnly, uEnds, uHasFigure, uHasTape, uHasLabel, uNumber, uPeg;
uniform sampler2D uPrint, uFigure, uField, uEdge, uCut;
uniform vec4 uBox;                             // the number: left, top, width, height
uniform vec4 uBag;                             // where the bag hangs, px per unit, angle
uniform float uTail;                           // how far its loose ends trail behind
uniform vec4 uLabelAt;                         // the maker's patch: where, and half its size
uniform vec4 uLine;                            // a line woven along the top row: its colour, and whether there is one
uniform vec4 uPocket;                          // the webbing and the pulls of the side pockets, if they are not of the front's: their colour, and whether it is so
uniform int uThree;                            // always three. A loop the compiler can't unroll is one it compiles once
uniform int uFine;                             // how many looks at each point of a drawn bag: 1 while it moves; 2 or 4 at rest, so that no edge inside it shows steps
uniform float uScale, uRow, uRim;              // the number's cloth: scale, height of a row; width of its binding
out vec4 colour;

const float PI = 3.14159265;
vec3 lin(vec3 c) { return pow(max(c, 0.), vec3(2.2)); }
vec3 over(vec3 base, vec4 t, float strength) { return mix(base, lin(t.rgb / max(t.a, .01)), t.a * strength); }      // a tile with clear parts
float sq(float x) { return x * x; }
vec4 tile(sampler2D map, vec2 uv, float across) { return textureLod(map, uv, log2(max(float(textureSize(map, 0).x) / (across * uDpr), 1.))); }      // across: how wide one tile is drawn, in css px
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float dome(float x) { return sqrt(max(0., 1. - 4. * x * x)); }
float pitch(float k) { return max(2., floor(3.1 * uDpr * k + .5) / uDpr); }                  // threads are whole device pixels wide
float dashes(float y, float k) { float u = fract(y / (7. * k + .001)); return smoothstep(0., .12, u) * smoothstep(.66, .54, u); }

// ---------- Cloth ----------
float nylon(vec2 p, float k) {                                                                // one thread over, one under
    vec2 q = p / pitch(k), c = floor(q), f = fract(q) - .5;
    float up = dome(f.x) * (.55 + .45 * cos(PI * f.y)), across = dome(f.y) * (.55 + .45 * cos(PI * f.x));
    return mix(up, across, mod(c.x + c.y, 2.)) * .75;
}
float ribs(vec2 p, float k) { vec2 q = p / (pitch(k) * vec2(1.05, .8)); q.y += .5 * mod(floor(q.x), 2.); return dome(fract(q.x) - .5) * (.5 + .5 * cos(2. * PI * (fract(q.y) - .5))) * .7; }
float folds(vec2 p) { return noise(p * .018 + 3.) * 4.5 + noise(p * vec2(.009, .022) + 9.) * 6.; }
// Webbing: y runs 0 to band down the strap, x from the nearest stitch.
float webbing(vec2 p, float y, float band, float x, float loop, float k) {
    float e = max(min(y, band - y), 0.), edge = 1. - exp(-e / (1.5 * k + .35)), rise = 1. - pow(1. - min(1., abs(x) / (loop * .5)), 7.);
    return 2.4 * edge * k + 2. * rise * edge * k + ribs(p, k) - 1.1 * exp(-x * x / (2.2 * k * k + .3));
}

// ---------- The lamp: warm and near, with a cool room round it and the wall's own colour on every turned edge ----------
// coat: how much of the lamp itself a surface throws back, on top of its dye. It is what lets black nylon show its folds.
const vec3 LAMP = vec3(.05, .048, .044);
vec3 light(vec2 p, vec3 base, vec2 slope, float steep, float gloss, float tight, vec3 coat, vec3 bounce) {
    vec3 n = normalize(vec3(-slope, steep)), d = uLamp - vec3(p, 0.);
    float far = length(d), near = 1. / (1. + sq(far / uGlow));
    vec3 l = d / far, h = normalize(l + vec3(0., 0., 1.));
    float relief = clamp(max(dot(n, l), 0.) / max(l.z, .22), 0., 2.2), sheen = pow(max(dot(n, h), 0.), tight) * gloss * near;
    vec3 c = base * (vec3(.52, .54, .58) * (.62 + .38 * n.z) + vec3(1.0, .965, .91) * relief * near * .98);
    c += (base * 1.4 + coat) * sheen + bounce * base * sq(1. - n.z) * .9;
    return c / (1. + .16 * max(max(c.r, c.g), c.b));
}

// ---------- The number: the bag's cloth laid flat, cut to shape, its edge bound with thread ----------
float field(vec2 p) { vec2 uv = (p - uBox.xy) / uBox.zw; return (all(greaterThan(uv, vec2(0.))) && all(lessThan(uv, vec2(1.))) ? textureLod(uField, uv, 0.).r : -60.) - (1. - uGrow) * 60. * uScale; }
vec4 edge(vec2 p) { return tile(uEdge, (p - uBox.xy) / uBox.zw, uBox.z); }                  // the threads; green is all of the number, blue what lies inside its binding
vec4 strapAt(vec2 p) {                                                                        // on it or not, which, how far down, how far from a stitch
    float row = uRow, y = p.y - uBox.w * .5 + row * 10.75, r = floor(y / row), down = y - r * row - row * .5, loop = row * 1.42, soft = .8 / uDpr;
    return vec4(smoothstep(-soft, soft, down) * smoothstep(-soft, soft, row * .5 - down), mod(r, float(uRows)), down, (fract((p.x - 18.) / loop + .5) - .5) * loop);
}
float flatRelief(vec2 p) { vec4 s = strapAt(p); float k = uScale, f = folds(p); return mix(nylon(p, k) + f, webbing(p, s.z, uRow * .5, s.w, uRow * 1.42, k) + f * .35, s.x); }
vec3 flatDye(vec2 p) {
    vec4 s = strapAt(p); float k = uScale, row = uRow, under = s.z + row * .5;
    vec3 ground = uHasPrint && !uEnds ? lin(tile(uPrint, p / (vec2(680., 480.) * k), 680. * k).rgb) : lin(uGround);
    ground *= (1. - .55 * exp(-max(under, 0.) / (3.6 * k))) * (1. - .3 * exp(-max(row * .5 - under, 0.) / (1.5 * k)));
    vec3 web = lin(uStraps[int(s.y)]); if (uLine.a * step(s.y, .5) > 0.) web = mix(web, lin(uLine.rgb), smoothstep(row * .115 + .4 / uDpr, row * .115 - .4 / uDpr, abs(s.z - row * .25)));
    if (uHasFigure) web = over(web, tile(uFigure, vec2((p.x - 18.) / (row * 1.42), under / row), row * 1.42), .8);
    float sew = dashes(s.z, k), w = max((uBold ? 2.4 : 1.1) * k, .9 / uDpr);
    web *= 1. - .5 * exp(-s.w * s.w / (1.8 * k)) * (1. - sew); web = mix(web, lin(uThread), smoothstep(w, w - .7, abs(s.w)) * sew);
    vec3 c = mix(ground, web, s.x);
    return uHasTape ? over(c, tile(uFigure, vec2((p.x - 18.) / (row * 5.68), (p.y - uBox.w * .5 + row * 10.75) / (row * 7.)), row * 5.68), 1.) : c;
}
float puff(vec2 p) { return 13. * uScale * (1. - exp(-max(field(p), 0.) / (9. * uScale))); }
vec3 drawNumber(vec2 p, float d, float rim, float shade, vec3 bounce) {
    float k = uScale, e = .6, r[3]; vec2 q = p - uBox.xy; for (int i = 0; i < uThree; i++) r[i] = flatRelief(q + (i == 1 ? vec2(e, 0.) : i == 2 ? vec2(0., e) : vec2(0.)));
    vec2 slope = vec2(r[1] - r[0], r[2] - r[0]) / e + vec2(puff(p + vec2(1.5, 0.)) - puff(p - vec2(1.5, 0.)), puff(p + vec2(0., 1.5)) - puff(p - vec2(0., 1.5))) / 3.;
    vec3 base = flatDye(q) * (1. - .5 * exp(-max(d - rim, 0.) / (4. * k + .5)));
    float on = uGrow < 1. ? smoothstep(rim + .6, rim - .6, abs(d)) : 1. - edge(p).b;
    if (on > 0.) {                                                                            // threads wrapped round the edge
        float u = clamp(d / rim, -1., 1.), g = .7, t = edge(p).r; vec2 n = vec2(field(p + vec2(1., 0.)) - field(p - vec2(1., 0.)), field(p + vec2(0., 1.)) - field(p - vec2(0., 1.))) * .5;
        vec2 turn = -n * u / sqrt(max(1.1 - u * u, .12)) * .9 + vec2(edge(p + vec2(g, 0.)).r - edge(p - vec2(g, 0.)).r, edge(p + vec2(0., g)).r - edge(p - vec2(0., g)).r) * 1.2;
        base = mix(base, lin(uBind) * (.5 + .7 * t), on); slope = mix(slope, turn, on);
    }
    return light(p, base * shade, slope, 1.35, .42, 22., LAMP, bounce);
}

// ---------- The bag, in units of its own: it hangs from (0, 0), and its body is 120 tall ----------
float box(vec2 p, vec2 b, vec4 r) { r.xy = p.x > 0. ? r.xy : r.zw; r.x = p.y > 0. ? r.x : r.y; vec2 q = abs(p) - b + r.x; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r.x; }
float within(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return r - min(max(q.x, q.y), 0.) - length(max(q, 0.)); }              // how far inside a rounded box
float segment(vec2 p, vec2 a, vec2 b) { vec2 d = p - a, c = b - a; return length(d - c * clamp(dot(d, c) / dot(c, c), 0., 1.)); }
float slab(float d, float high, float soft) { return high * (1. - exp(-max(d, 0.) / soft)); }
float arch(vec2 p, vec2 r) { vec2 q = abs(p) / r; float n = pow(q.x, 2.6) + pow(q.y, 2.6); vec2 g = 2.6 * pow(q, vec2(1.6)) / r; return abs(n - 1.) / max(length(g), .02); }      // how far from a flat-topped arch
float cord(float d, float r) { return sqrt(max(0., r * r - d * d)); }                         // half a round cord, d from its middle

struct Shape { float body, panel, side, loop, tail; };                                        // each positive inside
Shape shapes(vec2 q) {
    Shape s; s.side = -99.; s.tail = -99.; float ax = abs(q.x);
    if (PACK) {
        float foot = uFront == 1 ? 129.6 : 134.;
        s.body = -box(vec2(q.x / mix(.8, 1., smoothstep(30., 92., q.y)), q.y - 81.), vec2(38.5, 60.), vec4(13., 28., 13., 28.));
        s.panel = -box(vec2(q.x / mix(.78, 1., smoothstep(40., 122., q.y)), q.y - .5 * (foot + 29.)), vec2(33., .5 * (foot - 29.)), vec4(5., 22., 5., 22.));
        s.side = -box(vec2(ax - 38., q.y - 110.2 - .12 * (ax - 38.)), vec2(8.9, 22.2), vec4(8., 6., 3., 3.));
        vec2 l = vec2(ax, min(q.y - 15., 0.)) / vec2(9.4, 12.8); float rim = length(l); s.loop = q.y < 25. && rim > .5 ? 1.8 - abs(rim - 1.) * rim / length(l / vec2(9.4, 12.8)) : -20.;
        float t = clamp((q.y - 141.) / 20., 0., 1.), x = abs(abs(q.x - uTail * t * t * 9.) - 17.4 - 1.4 * t);
        s.tail = max(min(2.2 - x, min(q.y - 129., 161. - q.y - step(0., q.x) * 6.)), within(vec2(ax - 17.4, q.y - 138.2), vec2(3.2, 6.2), 1.2));
    } else if (DUFFLE) {
        s.body = -box(q - vec2(0., 93.), vec2(62., 31.), vec4(5., 12., 5., 12.)); s.panel = -box(q - vec2(1., 93.6), vec2(58., 30.4), vec4(4., 9., 4., 6.));
        float t = clamp((q.y - 3.) / 67., 0., 1.); s.loop = max(mix(1.7, 3.5, t) - segment(vec2(ax, q.y), vec2(.6, 3.), vec2(29.8, 72.)), q.y < 64. ? 1.2 - arch(vec2(ax, q.y - 64.), vec2(17.6, 9.8)) : -20.);
    } else {
        s.body = -box(vec2(q.x / mix(.86, 1., smoothstep(58., 88., q.y)), q.y - 80.7), vec2(41., 21.7), vec4(9., 8., 9., 8.)); s.panel = -box(q - vec2(0., 81.), vec2(34.8, 21.2), vec4(9., 8., 9., 8.));
        s.loop = max(1.4 - segment(vec2(ax, q.y), vec2(.6, 3.), vec2(32.8, 59.)), q.y < 61. ? 2. - arch(vec2(ax, q.y - 61.), vec2(10.6, 8.2)) : -20.);
    }
    return s;
}

// What lies on top at a point: which, and where on it.
struct On { int what; float row, down, stitch; };
const int CLOTH = 0, BASE = 1, WEB = 2, STRAP = 3, PLATE = 4, PLASTIC = 5, PATCH = 6, PIPING = 7, ZIP = 8, TAB = 9, METAL = 10, FRAME = 11;
const float ROW = 40.3, GAP = 13.3, HIGH = 6.8;                                               // seven rows of webbing down the front

float pillow(float down, float high, float stitch, float loop) { return 1.15 * (1. - exp(-min(down, high - down) / .45)) + .85 * (1. - pow(1. - min(1., abs(stitch) / (loop * .5)), 6.)) - .35 * exp(-stitch * stitch / .12); }
// A side-release buckle lying along x, and the ladder its strap runs through: how far inside it, and how it bulges.
float clasp(vec2 p, float high, out float bulge) {
    float body = within(p + vec2(1.4, 0.), vec2(4.6, high), 1.5); body = min(body, length(vec2(p.x + .7, abs(p.y) - high - 1.)) - 2.);
    float ladder = within(p - vec2(5.7, 0.), vec2(2.5, high * .97), .9); ladder = min(ladder, max(abs(p.x - 5.1) - .6, abs(p.y) - high + 1.2));
    bulge = .9 * sqrt(max(0., 1. - sq(p.y / (high + .8)))) - .6 * exp(-sq((p.x - 1.9) / .3)) - .35 * exp(-sq((p.x + 3.8) / .3));
    return max(body, ladder);
}
bool isOn(float r) { return (uOn >> int(r) & 1) == 1; }

float bulge(vec2 q, vec2 middle, vec2 half_, float high) { vec2 r = (q - middle) / half_; return -high * dot(r, r); }                          // a bag with something in it: fullest in the middle

float creases(vec2 q) { vec2 w = q + vec2(0., 5. * noise(q * vec2(.045, .02) + 2.) + q.x * .08); return 1.5 * noise(w * vec2(.05, .23)) + .22 * noise(w * vec2(.10, .50) + 11.); }      // cloth held between two straps sags: long, low folds, a little aslant

float relief(vec2 q, Shape s, out On f) {
    f = On(CLOTH, 0., 0., 9.); float ax = abs(q.x), swell, d, crumple = folds(q * 3.4) * .34;
    if (PACK) {
        // The two cinch straps at the foot
        vec2 c = vec2(q.y - 137.8, ax - 17.4); d = clasp(c, 3.1, swell); if (d > 0.) { f.what = PLASTIC; f.row = 1.; return 21. + slab(d, 1.5, .5) + swell; }
        if (s.tail > 0. && (s.body <= 0. || (abs(c.y) < 2.3 && q.y > 129.))) { f = On(TAB, 0., 0., 9.); return (s.body > 0. ? 19. : 6.) + slab(2.3 - abs(c.y), 1., .4); }
        if (s.panel > 0.) {
            if (s.panel < 1.6) { f.what = PIPING; return 15. + 1.3 * cord(s.panel - .8, .8); }
            bool up = q.y < 84.; int front = uFront == 3 ? up ? 1 : 2 : uFront; float tall = front == 0 ? 3.5 : up ? 4.9 : 5.2, reach = up ? 24.5 : 29.6, y = q.y - (up ? 57.3 : 110.5) - (front == 0 ? 1.4 : 0.);      // 3: a panel above, a wide strap below
            float lift = 16.5 + 1.6 * (1. - exp(-s.panel / 5.)) + crumple + bulge(q, vec2(0., 88.), vec2(33., 52.), 9.);
            if (isOn(up ? 1. : 5.) && abs(y) < tall + 2.4 && ax < reach + 5.) {                // the board straps
                if (uFront == 0) {
                    d = clasp(vec2(q.x - (up ? -5.6 : -11.6), y), 4.1, swell); if (d > 0.) { f.what = PLASTIC; return lift + 3. + slab(d, 1.5, .5) + swell; }
                    d = .75 - abs(within(vec2(q.x - (up ? 8.6 : 7.6), y), vec2(1.5, tall + .6), .8)); if (d > 0. && abs(y) > tall - 1.3) { f.what = PLASTIC; return lift + 2.4 + slab(d, 1., .3); }
                } else if (front == 1) {
                    float wide = uFront == 3 ? 23.2 : up ? 21.8 : 27.2; d = within(vec2(q.x, y), vec2(wide, up ? 5. : 4.8), .9);
                    if (d > 0.) { bool set = up && uFront == 1; float in_ = set ? within(vec2(q.x, y), vec2(wide - 1.9, 3.05), .4) : d - .02; f = On(in_ > 0. ? PLATE : FRAME, up ? 1. : 5., abs(d - .95), q.x); return lift + 2.6 + slab(d, .9, .3) - (set ? .5 * step(0., in_) : 0.) - .25 * exp(-sq((d - .95) / .2)); }
                } else if (uHasLabel && (up || uFront == 3)) { d = within(q - uLabelAt.xy, uLabelAt.zw, .5); if (d > 0.) { f = On(PATCH, 0., abs(d - .75), 9.); return lift + 3.3 + slab(d, .5, .25) - .2 * exp(-sq((d - .75) / .18)); } }
                float half_ = front == 1 ? 3.5 : tall;
                if (ax < reach - .2 && abs(y) < half_) { f = On(front == 1 ? TAB : STRAP, front == 1 ? 9. : up ? 1. : 5., y + half_, ax - reach + 3.6); return lift + 2. + slab(half_ - abs(y), 1.5, .6) - .6 * smoothstep(reach - 4., reach, ax) - .3 * exp(-sq((ax - reach + 3.6) / .2)); }
                d = .8 - abs(within(vec2(ax - reach, y), vec2(1.5, half_ + 1.2), 1.1)); if (d > 0.) { f.what = PLASTIC; return lift + 1.8 + slab(d, 1.1, .35); }
                if (ax > reach && abs(y) < half_ * .88) { f = On(front == 1 ? TAB : STRAP, front == 1 ? 9. : up ? 1. : 5., y + half_, 9.); return lift + .9 + slab(half_ * .88 - abs(y), .8, .4); }
            }
            if (uFront == 0 && uHasLabel) { d = within(q - vec2(10.8, 43.7), vec2(4.3, 2.5), .3); if (d > 0.) { f = On(PATCH, 1., abs(d - .6), 9.); return lift + 2.2 + slab(d, .4, .2); } }
            float r = floor((q.y - ROW) / GAP), down = q.y - ROW - r * GAP, st = (fract(q.x / 8.5 + .5) - .5) * 8.5;
            if (r >= 0. && r < 7. && down < HIGH && isOn(r) && (uFront == 0 || (r != 1. && r != 5.))) { f = On(WEB, r, down, st); return lift + pillow(down, HIGH, st, 8.5); }
            return lift + (uFront == 0 ? -.5 * exp(-q.x * q.x / .1) : 0.) + creases(q);
        }
        if (s.side > 0.) {
            float t = clamp((q.y - 92.) / 13., 0., 1.), x = ax - 35.6 - uTail * .4 * t * sign(q.x);
            if (abs(x) < 1.15 && q.y > 91. && q.y < 105.) { bool top = q.y < 94.2; f.what = top ? METAL : TAB; f.row = -1.; return 17. + (top ? 1.1 * cord(x, 1.15) : slab(1.15 - abs(x), .8, .3)); }
            float h = 4. + 11. * (1. - exp(-max(8.9 - abs(ax - 38.), 0.) / 3.6)) * (1. - exp(-max(22.2 - abs(q.y - 110.2), 0.) / 4.6)) + crumple, r = floor((q.y - ROW) / GAP), down = q.y - ROW - r * GAP, st = (fract((ax - 34.5) / 8.5 + .5) - .5) * 8.5;
            if (r >= 5. && r < 7. && down < HIGH && s.side > .8) { f = On(WEB, r, down, st); if (r == 5. && uFront != 0) f.row = 4.; return h + pillow(down, HIGH, st, 8.5); }
            if (q.y < 93.2 && abs(s.side - 2.7) < .5) { f.what = ZIP; f.row = ax; return h - .5; }
            return h;
        }
        if (s.body > 0.) {
            if (q.y > 24.5 && q.y < 31. && abs(ax - 1.9) < .95) { f.what = q.y < 27. ? METAL : TAB; f.row = -1.; return 14. + (f.what == METAL ? 1.1 * cord(ax - 1.9, .95) : slab(.95 - abs(ax - 1.9), 1., .3)); }
            float h = 12. * (1. - exp(-s.body / 6.5)) + 1.1 * cord(s.body - .9, .9) + crumple, far = length(q - vec2(0., 19.)); h += noise(vec2(atan(q.x, q.y - 19.) * 5., far * .03)) * 1.6 * exp(-far / 22.);
            if (s.body < 1.5) { f.what = PIPING; return h; }
            if (q.y < 90. && min(abs(s.body - 2.9), abs(s.body - 5.6)) < .5) { f.what = ZIP; f.row = abs(q.x) > 22. ? q.y : q.x; return h - .6; }
            return h;
        }
        f.what = TAB; return 2.4 * sqrt(clamp(s.loop / 1.8, 0., 1.));
    }
    // The duffle and the waist pack: a zip across, two rows of webbing, two straps down
    bool duffle = DUFFLE; float from = duffle ? 90.3 : 79.4, gap = duffle ? 13.4 : 9.4, high = duffle ? 7.6 : 5.5, loop = duffle ? 9.5 : 8.6, down, st, r;
    if (!duffle) { d = clasp(vec2(q.y - 101.2, ax - 21.8) * 1.15, 3.4, swell); if (d > 0. && q.y < 106.) { f.what = PLASTIC; return 21. + slab(d, 1.5, .5) + swell; } d = segment(vec2(ax, q.y), vec2(33.4, 57.), vec2(35., 63.)); if (d < 1.7) { f.what = PLASTIC; return 18. + cord(d, 1.7); } }
    if (s.loop > 0. && (duffle ? q.y < 72. : s.body <= 0.)) { f = On(TAB, 0., 0., 9.); return 19. + slab(s.loop, 1.2, .4); }
    if (s.body <= 0.) { f.what = TAB; return 1.; }
    float h = 14. * (1. - exp(-s.body / 7.)) + crumple + (duffle ? bulge(q, vec2(0., 94.), vec2(62., 31.), 4.) : bulge(q, vec2(0., 81.), vec2(41., 22.), 3.)); if (s.panel > 0.) h += 3.2 * (1. - exp(-s.panel / 1.8));
    if (abs(s.panel - .9) < .9) { f.what = PIPING; return 15. + 1.3 * cord(s.panel - .9, .9); }
    if (uHasLabel) { d = within(q - uLabelAt.xy, uLabelAt.zw, .4); if (d > 0.) { f = On(PATCH, 0., abs(d - .6), 9.); return h + 3.4 + slab(d, .5, .25); } }
    if (s.panel > 1.8) {
        float band = duffle ? 80.6 : 69.7, deep = duffle ? 3.3 : 4.1; if (abs(q.y - band) < deep) { f = On(WEB, 0., q.y - band + deep, 9.); if (abs(q.y - band) < .8) { f.what = ZIP; f.row = q.x; } return h + slab(deep - abs(q.y - band), .8, .4) - .7 * exp(-sq((q.y - band) / .9)); }
        float post = duffle ? 4.2 - abs(ax - 29.8) : 3.2 - abs(ax - 21.9);
        r = floor((q.y - from) / gap); down = q.y - from - r * gap; st = (fract(q.x / loop + .5) - .5) * loop;
        if (r >= 0. && r < 2. && down < high && (q.y < (duffle ? 115. : 97.))) { f = On(WEB, r, down, st); return h + 1. + pillow(down, high, st, loop); }
        if (post > 0. && q.y > band) { f = On(WEB, 0., min(post, 3.), 9.); return h + slab(post, .9, .4); }
    }
    return h;
}

vec3 drawBag(vec2 p, vec2 q, Shape s, vec3 bounce) {
    float px = uBag.z, k = clamp(px / 3.2, .55, 1.), gloss = .42, tight = 18.; vec2 cloth = q * px, g = vec2(.7, 0.), d = vec2(0.);
    On f, o; float e = .26, h = 0., hx = 0., hy = 0.;
    for (int i = 0; i < uThree; i++) {                                                        // here, a little to the right, a little lower
        vec2 at = q; Shape t = s; if (i > 0) { at += i == 1 ? vec2(e, 0.) : vec2(0., e); t = shapes(at); }
        float y = relief(at, t, o); if (i == 0) { h = y; f = o; } else if (i == 1) hx = y; else hy = y;
    }
    vec2 slope = clamp(vec2(hx - h, hy - h) / e, -4.5, 4.5) * .9;
    bool onPanel = s.panel > 0., web = f.what == WEB || f.what == STRAP || f.what == TAB;
    bool ofPocket = uPocket.a > 0. && s.side > .8 && !onPanel;
    vec3 dye = uHasPrint && !uEnds && (!uPanelOnly || onPanel) ? lin(tile(uPrint, (q + vec2(60., 10.)) / vec2(112., 79.), 112. * px).rgb) : lin(uGround), base = dye;
    float foot = PACK ? (uFront == 1 ? 129.6 : 133.8) : DUFFLE ? 116. : 999.; if (f.what == CLOTH && q.y > foot && s.side <= 0.) base = lin(uFoot);
    if (f.what == WEB || f.what == STRAP) {
        base = ofPocket && f.what == WEB ? lin(uPocket.rgb) : lin(uStraps[int(mod(f.row, float(uRows)))]) * (f.what == STRAP ? 1.12 : 1.); if (uLine.a > 0. && onPanel && f.row == 0.) base = mix(base, lin(uLine.rgb), smoothstep(1.68, 1.44, abs(f.down - 3.4)));
        if (uHasFigure) base = over(base, tile(uFigure, vec2(q.x / 8.5, f.down / 13.6 + .5), 8.5 * px), .8);
        float sew = dashes(f.down, .2), width = uBold && f.what == WEB ? .72 : .3; base *= 1. - .5 * exp(-f.stitch * f.stitch / .4) * (1. - sew); base = mix(base, lin(uThread), smoothstep(width, width - .28, abs(f.stitch)) * sew);
        if (uHasTape && onPanel && f.what == WEB) { vec4 t = tile(uFigure, vec2(q.x / 38., (q.y - 33.65) / 93.1), 38. * px); base = over(base, t, 1.); }
    } else if (f.what == TAB) { base = lin(f.row > 8. ? uTab : s.loop > 0. ? uHandle : f.row < 0. ? (ofPocket ? uPocket.rgb : uPull) : uTab); if (PACK && s.body <= 0. && s.loop <= 0.) base *= 1. - .5 * exp(-max(q.y - 143., 0.) / 3.); }
    else if (f.what == PLASTIC) { base = lin(f.row > 0. ? uPull : uClasp); gloss = 1.5; tight = 34.; }
    else if (f.what == METAL) { base = vec3(.34); gloss = 2.; tight = 24.; }
    else if (f.what == PIPING) base = lin(uBind);
    else if (f.what == ZIP) base = dye * .2 + .008 + .035 * smoothstep(.35, .65, abs(fract(f.row * 1.3) - .5) * 2.);
    else if (f.what == PLATE || f.what == FRAME) {
        base = f.what == PLATE ? lin(uStraps[int(mod(f.row, float(uRows)))]) : lin(uStraps[0]) * .8; gloss = f.what == PLATE ? .95 : .5; tight = 14.;
        base = mix(base, lin(uThread) * .8 + .02, smoothstep(.26, .1, f.down) * step(.4, fract(q.x * .9 + q.y * .9)) * .7);
        if (f.what == PLATE && f.row == 1. && uFront == 1) base *= 1. - .5 * step(abs(q.x - 13.6), 3.8) * step(abs(q.y - 57.3), .95);
    } else if (f.what == PATCH && f.row > 0.) { vec2 z = q - vec2(10.8, 43.7); base = uEnds ? mix(lin(uStraps[0]), lin(uLabel), step(abs(z.x + .3), 2.9) * step(abs(z.y + .5), .62) + step(abs(z.x + .3), 1.8) * step(abs(z.y - 1.05), .36)) : mix(vec3(.016), lin(uLabel) * .8, max(smoothstep(.24, .08, f.down), step(abs(z.x), 1.5) * step(abs(abs(z.y) - .62), .3))); } else if (f.what == PATCH) { base = vec3(.012); gloss = .7; vec2 z = (q - uLabelAt.xy) / uLabelAt.zw; base = (abs(z.x) < .56 && abs(z.y + .2) < .17) || (abs(z.x) < .34 && abs(z.y - .34) < .1) ? lin(uLabel) : base + .05 * smoothstep(.22, .1, f.down) * step(.4, fract((q.x + q.y) * 1.3)); }
    // On the first model the print is a hide of its own: the base, and each board strap up to its buckle
    bool up = q.y < 84., hide = uEnds && ((f.what == CLOTH && q.y > foot && s.side <= 0.) || (f.what == STRAP && onPanel && q.x < (up ? -11.5 : -17.5) && q.x > (up ? -24.3 : -29.4)));
    if (hide) { base = lin(tile(uPrint, q / vec2(46., 32.5), 46. * px).rgb) * (f.what == STRAP ? 1.1 : 1.); gloss = .8; } else if (web || f.what == FRAME) d = vec2(ribs(cloth + g, k), ribs(cloth + g.yx, k)) - ribs(cloth, k); else if (f.what == CLOTH || f.what == PIPING) d = vec2(nylon(cloth + g, k), nylon(cloth + g.yx, k)) - nylon(cloth, k);

    // What stands in front throws its shade on what lies behind
    if (PACK) {
        if (onPanel) {
            bool up = q.y < 84.; float tall = uFront == 0 ? 3.5 : 5.; vec2 c = q - vec2(.3, (up ? 57.3 : 110.5) + (uFront == 0 ? 3. : 1.6));
            if (f.what == CLOTH || f.what == WEB) {
                if (isOn(up ? 1. : 5.)) base *= 1. - .68 * smoothstep(-2.2, .7, within(c, vec2(up ? 25.5 : 30.5, tall), 1.));
                if (f.what == CLOTH) { float u = mod(q.y - ROW, GAP), r = floor((q.y - ROW) / GAP); if (r >= 0. && r < 7. && isOn(r) && (uFront == 0 || (r != 1. && r != 5.))) base *= 1. - .5 * exp(-max(u - HIGH, 0.) / 1.3); }
                base *= 1. - .4 * exp(-(s.panel - 1.6) / 1.4);
            }
            if (f.what == STRAP && uFront == 0) { vec2 b = vec2(q.x - (up ? -5.6 : -11.6) - .3, q.y - (up ? 57.3 : 110.5) - 2.4); base *= 1. - .5 * smoothstep(-1.4, .5, within(b - vec2(1.6, 0.), vec2(6.8, 4.1), 1.5)); }
        } else if (s.side > 0.) { base *= 1. - .6 * exp(s.panel / 2.6); if (f.what == CLOTH || f.what == WEB) { if (f.what == CLOTH) { float u = mod(q.y - ROW, GAP); if (q.y > 106.8 && q.y < 127.) base *= 1. - .45 * exp(-max(u - HIGH, 0.) / 1.3); } base *= 1. - .34 * exp(-s.side / 1.6); } }
        else if (s.body > 0.) { base *= (1. - .5 * exp(s.panel / 2.2)) * (1. - .55 * exp(s.side / 2.4)); base *= 1. - .3 * exp(-s.body / 1.4); }
        if (f.what != PLASTIC && q.y > 126.) base *= 1. - .55 * smoothstep(-1.6, .5, within(vec2(abs(q.x - .3) - 17.4, q.y - 139.8), vec2(3.1, 5.8), 1.2));
    } else if (s.body > 0.) {
        base *= 1. - .3 * exp(-s.body / 1.6); if (f.what == CLOTH && s.panel > 0.) { float from = DUFFLE ? 90.3 : 79.4, gap = DUFFLE ? 13.4 : 9.4, high = DUFFLE ? 7.6 : 5.5, u = mod(q.y - from, gap); if (q.y > from && q.y < from + gap * 1.9) base *= 1. - .5 * exp(-max(u - high, 0.) / 1.2); }
        if (s.panel <= 0.) base *= 1. - .45 * exp(s.panel / 2.2);
    }
    float a = uBag.w; vec2 turned = mat2(cos(a), sin(a), -sin(a), cos(a)) * (slope + d / .7 * .8);
    // Nylon shines, black nylon most of all, and the shine takes a little of the dye.
    vec3 coat = web || f.what == CLOTH || f.what == PIPING ? mix(vec3(1., .98, .95), base / max(max(max(base.r, base.g), base.b), .001), .5) * .42 / (1. + 7. * dot(base, vec3(.21, .72, .07))) : LAMP;
    return light(p, base, turned, 1.25, gloss, tight, coat, bounce);
}

void main() {
    vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr, from = normalize(uLamp.xy - p + .001);
    float a = uBag.w, px = uBag.z, away = clamp(length(uLamp.xy - p) / (uGlow * 1.1), .25, 1.); mat2 turn = mat2(cos(a), -sin(a), sin(a), cos(a));
    vec2 q = turn * (p - uBag.xy) / px;

    // New paint goes on from the left, with a wet edge.
    float wet = 0., ridge = 0.;
    if (uWipe > 0.) { float front = (p.x + (uSize.y - p.y) * .25 + (noise(vec2(p.y * .06, 1.)) - .5) * 26. + (noise(vec2(p.y * .9, 4.)) - .5) * 7.) / (uSize.x + uSize.y * .25), reach = uWipe * 1.06 - .03; wet = smoothstep(front - .002, front + .002, reach); ridge = exp(-sq((reach - front) * 260.)) * 1.2; }
    vec3 wall = lin(mix(uPaint, uNext, wet)), bounce = wall * 1.6, c = vec3(0.);

    // Is the bag here? Then nothing behind it needs drawing.
    Shape s; vec4 cut = vec4(0.); vec2 uv = vec2(q.x / 87.3 + .5, q.y / 150. + .004); float bagIn = 0.;
    if (PHOTO) { if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) { cut = tile(uCut, uv, 87.3 * px); bagIn = cut.a; } }
    else if (ANY) { s = shapes(q); bagIn = smoothstep(-.5, .5, max(max(s.body, s.side), max(s.loop, s.tail)) * px * uDpr); }

    if (bagIn < 1.) {
        // Shadows fall away from the lamp: the bag's a long way, the number's a little.
        float bagShade = 1., numberShade = 1., numberIn = 0., d = -60.;
        if (ANY) {
            vec2 t = turn * (p + from * px * 7. * away - vec2(0., px * 2.5) - uBag.xy) / px; float deep;
            if (PHOTO) { vec2 m = vec2(t.x / 87.3 + .5, t.y / 150. + .004), past = max(abs(m - .5) - .5, 0.); deep = textureLod(uCut, clamp(m, .01, .99), 5.).a * exp(-length(past * vec2(1., 1.72)) * 45.); }
            else { Shape m = shapes(t); deep = smoothstep(-5.5, 3.5, max(max(m.body, m.side), max(m.loop, m.tail) * 2.)); }
            bagShade = 1. - .5 * deep;
        }
        if (uNumber) {
            d = field(p); numberShade = 1. - .46 * smoothstep(-20. * uScale, 9. * uScale, field(p + from * 13. * away * uScale - vec2(0., 5. * uScale))) * (1. - wet);
            numberIn = (d < -20. * uScale - uRim ? 0. : uGrow < 1. ? smoothstep(-uRim - .5 / uDpr, -uRim + .5 / uDpr, d) : edge(p).g) * (1. - wet);
        }
        if (numberIn < 1.) {
            vec2 r = p * .55 + 7.; float n = noise(r), plaster = noise(p * .9) * .5 + noise(p * .21) * .8 + noise(p * vec2(.012, .03)) * 1.4;
            c = light(p, wall * (.92 + .055 * plaster) * bagShade * numberShade, vec2(n - noise(r + vec2(.5, 0.)), n - noise(r + vec2(0., .5))) * .16 - vec2(ridge, 0.), 1.4, .10, 10., LAMP, vec3(0.));
        }
        if (numberIn > 0.) c = mix(c, drawNumber(p, d, uRim, bagShade, bounce), numberIn);
        if (uPeg && q.y < 10.) { vec2 m = (p - uBag.xy - vec2(0., 6.5 * px)) / (2.5 * px); float in_ = smoothstep(1., 1. - 1. / px, length(m)); if (in_ > 0.) c = mix(c, light(p, vec3(.42), m * 1.1, 1., 1.6, 14., LAMP, bounce), in_); }
    }
    if (bagIn > 0.) {
        vec3 b; if (PHOTO) b = lin(cut.rgb / max(cut.a, .01));                                  // a photograph has its light in it already: the lamp leaves it alone, or black nylon would turn grey
        else {                                                                                // looks spread over the point so that no two share a row or a column; one that misses the bag hardly counts
            float all = 0.; b = vec3(0.);
            for (int i = 0; i < uFine; i++) {
                vec2 o = uFine == 1 ? vec2(0.) : (vec2(i, uFine == 4 ? (3 * (i + 1)) % 5 - 1 : i) + .5) / float(uFine) - .5, at = p + o / uDpr, z = turn * (at - uBag.xy) / px; Shape m = shapes(z);
                float w = max(max(m.body, m.side), max(m.loop, m.tail)) > 0. ? 1. : .001; b += drawBag(at, z, m, bounce) * w; all += w;
            }
            b /= all;
        }
        c = mix(c, b, bagIn);
    }
    colour = vec4(pow(max(c, 0.), vec3(1. / 2.2)) + (hash(p + .5) - .5) / 160., 1.);
}`;

    // ---------- How far each point is from the edge of the number: for its thickness, its binding and its shadow ----------
    function distance(alpha, w, h) {                                           // Felzenszwalb and Huttenlocher, started from the letters' own soft edge
        const far = 1e9, n = Math.max(w, h), v = new Int32Array(n), z = new Float64Array(n + 1), g = new Float64Array(n);
        const spread = start => {
            const d = Float64Array.from(alpha, start);
            const pass = (m, at) => {
                let k = 0; v[0] = 0; z[0] = -far; z[1] = far; for (let i = 0; i < m; i++) g[i] = d[at(i)];
                for (let i = 1; i < m; i++) { let s; do { const r = v[k]; s = (g[i] + i * i - g[r] - r * r) / (2 * i - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = i; z[k] = s; z[k + 1] = far; }
                k = 0; for (let i = 0; i < m; i++) { while (z[k + 1] < i) k++; d[at(i)] = (i - v[k]) ** 2 + g[v[k]]; }
            };
            for (let x = 0; x < w; x++) pass(h, i => i * w + x);
            for (let y = 0; y < h; y++) pass(w, i => y * w + i);
            return d;
        };
        const outside = spread(a => (a === 1 ? 0 : a === 0 ? far : Math.max(0, 0.5 - a) ** 2)), inside = spread(a => (a === 1 ? far : a === 0 ? 0 : Math.max(0, a - 0.5) ** 2));
        return Float32Array.from(inside, (d, i) => Math.sqrt(d) - Math.sqrt(outside[i]));
    }

    const STRETCH = { 62: 'extra-condensed', 75: 'condensed', 87: 'semi-condensed', 100: 'normal', 112: 'semi-expanded', 125: 'expanded' };
    const face = (size, stretch = 100) => `900 ${STRETCH[stretch]} ${size}px Archivo, "Arial Black", sans-serif`;
    const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d');
    // How big a number has to be set to fill a box, and the box it then takes up. The cloth's margin is the number's shadow.
    function fit(text, width, height, stretch) {
        pen.font = face(100, stretch); if ('letterSpacing' in pen) pen.letterSpacing = '1.5px';
        const m = pen.measureText(text), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, size = 100 * Math.min(width / w, height / h);
        return { text, stretch, size, left: m.actualBoundingBoxLeft * size / 100, rise: m.actualBoundingBoxAscent * size / 100, width: w * size / 100, height: h * size / 100 };
    }
    const FRONTS = ['buckles', 'plates', 'wide', 'panel'];
    const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

    // Without a graphics chip every frame would hold up the page: better the flat drawing than that.
    function bySoftware(gl) {
        let name = gl.getParameter(gl.RENDERER); const more = /^WebKit/.test(name) && gl.getExtension('WEBGL_debug_renderer_info'); if (more) name = gl.getParameter(more.UNMASKED_RENDERER_WEBGL);
        return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
    }
    // fine: 1 for a print seen large, less for one seen small. small: the lighter copies of the photographs will do.
    // numbersKept: how many cut numbers to hold on to.
    function make(canvas, cloth, { base = '/cloth/', fine = 1, small = false, numbersKept = 12 } = {}) {
        const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !window.drawAnyway });
        if (!gl || (!window.drawAnyway && bySoftware(gl))) return null;
        const parallel = gl.getExtension('KHR_parallel_shader_compile'), programs = {}, sortOf = c => (c.photo ? 'photo' : c.shape ? 'soft' : 'pack');
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        // Prepared off the page's own thread where the browser can. 'photo' also draws a wall with no bag, and lengths of cloth.
        function program(sort) {
            if (programs[sort]) return programs[sort];
            const [pack, duffle, photo, any] = { photo: [false, false, true, 'uKind > 0'], pack: [true, false, false, true], soft: [false, 'uKind == 2', false, true] }[sort], head = `#version 300 es\nprecision highp float;\n#define PACK ${pack}\n#define DUFFLE (${duffle})\n#define PHOTO ${photo}\n#define ANY (${any})\n`;
            const link = gl.createProgram(), shaders = [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, head + FRAGMENT]].map(([kind, text]) => { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(link, s); return s; }), found = {};
            gl.bindAttribLocation(link, 0, 'corner'); gl.linkProgram(link);
            const p = programs[sort] = { ready: false, link, at: n => (n in found ? found[n] : (found[n] = gl.getUniformLocation(link, n))) };
            p.done = new Promise((ok, no) => (function ask() {
                if (parallel && !gl.getProgramParameter(link, parallel.COMPLETION_STATUS_KHR) && !gl.isContextLost()) { setTimeout(ask, 16); return; }
                if (!gl.getProgramParameter(link, gl.LINK_STATUS)) { no(new Error(shaders.map(s => gl.getShaderInfoLog(s)).join('\n') || 'no program')); return; }
                gl.useProgram(link); ['uPrint', 'uFigure', 'uField', 'uEdge', 'uCut'].forEach((n, i) => gl.uniform1i(p.at(n), i)); gl.uniform1i(p.at('uThree'), 3); p.ready = true; ok();
            })()); p.done.catch(() => {}); return p;
        }
        function texture(source, o = {}) {
            const t = gl.createTexture(), set = (k, v) => gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindTexture(gl.TEXTURE_2D, t);
            if (o.float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, o.w, o.h, 0, gl.RED, gl.FLOAT, source);
            else { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!o.premultiply); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }
            if (o.float || o.clamp) { set(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); set(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
            if (o.float) { set(gl.TEXTURE_MIN_FILTER, gl.LINEAR); set(gl.TEXTURE_MAG_FILTER, gl.LINEAR); } else { gl.generateMipmap(gl.TEXTURE_2D); set(gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
            return t;
        }
        const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
        const blank = texture(Object.assign(document.createElement('canvas'), { width: 1, height: 1 })), none = texture(new Float32Array([-60]), { float: true, w: 1, h: 1 });
        const kept = new Map(), numbers = new Map(), keep = (key, get) => { if (!kept.has(key)) kept.set(key, get()); return kept.get(key); };
        const picture = src => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
        const tile = (code, width, height, clear) => keep(code, () => picture(`${base}${code}.svg`).then(i => { const c = Object.assign(document.createElement('canvas'), { width, height }); c.getContext('2d').drawImage(i, 0, 0, width, height); return texture(c, { premultiply: clear }); }));
        const photo = src => keep(src, () => picture(src).then(i => texture(i, { clamp: true, premultiply: true })));
        // What a bag needs before it can be drawn: its program, its print, and for a photographed bag its cut-out (its cloth alone does without).
        const needs = (code, clothOnly) => program(clothOnly ? 'photo' : sortOf(cloth[code]));
        async function maps(code, clothOnly) {
            const c = cloth[code], shot = !clothOnly && c.photo && (small ? c.photo.replace('/construction/', '/web/') : c.photo), p = needs(code, clothOnly);
            const [print, figure, cut] = await Promise.all([c.print ? tile(c.print === true ? code : c.print, 1.5 * fine * 680, 1.5 * fine * 480) : blank, c.figure ? tile(code, 272, 192, true) : c.tape ? tile(code, 1088, 1344, true) : blank, shot ? photo(shot) : blank, p.done]);
            return { print, figure, cut };
        }
        // A fitted number as a distance field, and the thread round its edge. Seven straps fit its height, as on the bag.
        function number(f) {
            const key = [f.text, f.stretch, Math.round(f.size * 2)].join(' '); if (numbers.has(key)) return numbers.get(key);
            const row = f.height / 7.15, scale = row / 88, rim = 1.4 + f.height / 72, pad = Math.ceil(34 * scale + 8), width = Math.ceil(f.width + pad * 2), height = Math.ceil(f.height + pad * 2), sharp = Math.min(2, Math.max(1.5, 900 / width)), rough = Math.min(1, Math.max(0.5, 220 / width));
            const sheet = q => { const c = Object.assign(document.createElement('canvas'), { width: Math.round(width * q), height: Math.round(height * q) }), x = c.getContext('2d', { willReadFrequently: q === rough }); x.scale(c.width / width, c.height / height); x.font = face(f.size, f.stretch); x.lineJoin = 'round'; if ('letterSpacing' in x) x.letterSpacing = `${0.015 * f.size}px`; return x; };
            const x = sheet(rough), w = x.canvas.width, h = x.canvas.height; x.fillText(f.text, pad + f.left, pad + f.rise);
            const bits = x.getImageData(0, 0, w, h).data, alpha = new Float32Array(w * h); for (let i = 0; i < w * h; i++) alpha[i] = bits[i * 4 + 3] / 255;
            const field = distance(alpha, w, h); for (let i = 0; i < field.length; i++) field[i] *= width / w;
            for (const step of [1, w]) { const was = field.slice(); for (let i = w + 1; i < w * h - w - 1; i++) field[i] = (was[i - step] + was[i] * 2 + was[i + step]) / 4; }
            const y = sheet(sharp), thread = Math.max(2.5, rim * 0.5), lay = (mode, colour, wide) => { y.globalCompositeOperation = mode; y.fillStyle = y.strokeStyle = colour; y.lineWidth = wide || 1; y[wide ? 'strokeText' : 'fillText'](f.text, pad + f.left, pad + f.rise); };
            y.fillRect(0, 0, width, height); lay('lighter', '#0ff'); lay('multiply', '#ff0', rim * 2); lay('lighter', '#0f0', rim * 2); y.setLineDash([thread * 0.64, thread * 0.36]); lay('lighter', '#f00', rim * 2 + 5);
            const n = { pad, width, height, scale, row, rim, field: texture(field, { float: true, w, h }), edge: texture(y.canvas, { clamp: true }) };
            numbers.set(key, n); if (numbers.size > numbersKept) { const [old, t] = numbers.entries().next().value; gl.deleteTexture(t.field); gl.deleteTexture(t.edge); numbers.delete(old); } return n;
        }
        // The same cloth with nothing cut from it: a length seven straps deep.
        const whole = { field: texture(new Float32Array([60]), { float: true, w: 1, h: 1 }), edge: texture(new ImageData(new Uint8ClampedArray([0, 255, 255, 255]), 1, 1)) };
        const length = (width, height) => ({ ...whole, pad: 0, width, height, scale: height / 616, row: height / 7, rim: 0 });
        function draw(o) {
            const c = cloth[o.code], p = needs(o.code, !o.bag), at = p.at, w = Math.round(o.width * o.dpr), h = Math.round(o.height * o.dpr), f1 = (n, v) => gl.uniform1f(at(n), v), i1 = (n, v) => gl.uniform1i(at(n), v), f4 = (n, v) => gl.uniform4f(at(n), ...v), hue = (n, v) => gl.uniform3fv(at(n), rgb(v));
            if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, w, h); gl.useProgram(p.link);
            gl.uniform2f(at('uSize'), w / o.dpr, h / o.dpr); f1('uDpr', o.dpr); hue('uPaint', o.paint); hue('uNext', o.next || o.paint); f1('uWipe', o.wipe || 0); f1('uGrow', o.grow == null ? 1 : o.grow);
            gl.uniform3f(at('uLamp'), o.lamp.x, o.lamp.y, o.lamp.z); f1('uGlow', o.glow);
            const web = c.web || c.straps[0], straps = Array.from({ length: 7 }, (_, i) => c.straps[i % c.straps.length]);
            hue('uGround', c.plain || c.ground); hue('uFoot', c.foot || c.ground); hue('uThread', c.thread); hue('uHandle', c.handle || web); hue('uBind', c.edge || c.bind || web); hue('uLabel', c.label || '#000000'); f4('uLine', [...rgb(c.line || '#000000'), +!!c.line]); f4('uPocket', [...rgb(c.pocket || '#000000'), +!!c.pocket]); hue('uPull', c.pull || c.handle || web); hue('uClasp', c.clasp || c.pull || web); hue('uTab', c.tab || web); gl.uniform4fv(at('uLabelAt'), { duffle: [30.7, 95, 3.8, 3.1], waist: [21.9, 82.2, 5.2, 2.9] }[c.shape] || (c.front === 'panel' ? [18.4, 110.5, 6.7, 3.9] : [12.4, 57.3, 6.7, 4.75])); i1('uFront', FRONTS.indexOf(c.front || 'wide')); i1('uOn', (c.rows || [0, 1, 2, 3, 4, 5, 6]).reduce((n, r) => n | 1 << r, 0)); gl.uniform3fv(at('uStraps'), straps.flatMap(rgb));
            i1('uRows', Math.min(7, c.straps.length)); i1('uKind', o.bag ? (c.photo ? 4 : { duffle: 2, waist: 3 }[c.shape] || 1) : 0); i1('uBold', +!!c.bold); i1('uHasPrint', +!!c.print); i1('uPanelOnly', +!!c.plain); i1('uEnds', +!!c.ends); i1('uHasFigure', +!!c.figure); i1('uHasTape', +!!c.tape); i1('uHasLabel', +!!c.label); i1('uNumber', +!!o.number); i1('uPeg', +!!o.peg); i1('uFine', o.fine || 1);
            bind(0, o.maps.print); bind(1, o.maps.figure); bind(4, o.maps.cut); bind(2, o.number ? o.number.field : none); bind(3, o.number ? o.number.edge : blank);
            if (o.number) { f4('uBox', [o.at.x - o.number.pad, o.at.y - o.number.pad, o.number.width, o.number.height]); f1('uScale', o.number.scale); f1('uRow', o.number.row); f1('uRim', o.number.rim); } else f1('uScale', 1);
            if (o.bag) { f4('uBag', [o.bag.x, o.bag.y, o.bag.scale, o.bag.angle || 0]); f1('uTail', o.bag.tail || 0); }
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        // can: whether this bag could be drawn at once. warm: prepare the program most bags need, if that does not hold up the page.
        return { gl, canvas, maps, number, cloth: length, draw, can: (code, clothOnly) => needs(code, clothOnly).ready, warm: () => parallel && program('pack') };
    }
    return { make, fit };
})();
