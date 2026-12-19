/* The scene: a painted wall, a colour number cut from the bag's own cloth, and the bag hanging in front of it,
   all under one lamp.

   Everything is drawn as relief in one shader and lit once, so the light and the shadows agree. The page works
   without this file: every bag also has a flat drawing. Colours come from CLOTH in index.html and prints from the
   tiles in this folder. One plain outline serves every backpack; the real bags are in the photographs. */
window.Scene = (() => {
    'use strict';

    const VERTEX = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0., 1.); }`;

    const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uSize;                            // the canvas, in css px
uniform float uDpr;
uniform vec3 uPaint, uNext, uLamp;             // the wall, the paint going over it, the lamp
uniform float uWipe, uGlow, uGrow;             // how far the new paint has got, the reach of the lamp, how much of the number is sewn
uniform vec3 uGround, uFoot, uThread, uHandle, uBind, uLabel, uPull, uStraps[7];
uniform int uRows, uKind;                      // straps in the pattern; 0 no bag, 1 backpack, 2 duffle, 3 waist pack, 4 photograph
uniform bool uBold, uHasPrint, uPanelOnly, uHasFigure, uHasTape, uHasLabel, uNumber, uPeg;
uniform sampler2D uPrint, uFigure, uField, uEdge, uCut, uCutLit;
uniform vec4 uBox;                             // the number: left, top, width, height
uniform vec4 uBag;                             // where the bag hangs, px per unit, angle
uniform float uTail;                           // how far its loose ends trail behind
uniform vec2 uLabelAt;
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
vec3 light(vec2 p, vec3 base, vec2 slope, float steep, float gloss, float tight, vec3 bounce) {
    vec3 n = normalize(vec3(-slope, steep)), d = uLamp - vec3(p, 0.);
    float far = length(d), near = 1. / (1. + sq(far / uGlow));
    vec3 l = d / far, h = normalize(l + vec3(0., 0., 1.));
    float relief = clamp(max(dot(n, l), 0.) / max(l.z, .22), 0., 2.2), sheen = pow(max(dot(n, h), 0.), tight) * gloss * near;
    vec3 c = base * (vec3(.52, .54, .58) * (.62 + .38 * n.z) + vec3(1.0, .965, .91) * relief * near * .98);
    c += (base * 1.4 + vec3(.05, .048, .044)) * sheen + bounce * base * sq(1. - n.z) * .9;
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
    vec3 ground = uHasPrint ? lin(tile(uPrint, p / (vec2(680., 480.) * k), 680. * k).rgb) : lin(uGround);
    ground *= (1. - .55 * exp(-max(under, 0.) / (3.6 * k))) * (1. - .3 * exp(-max(row * .5 - under, 0.) / (1.5 * k)));
    vec3 web = lin(uStraps[int(s.y)]);
    if (uHasFigure) web = over(web, tile(uFigure, vec2((p.x - 18.) / (row * 1.42), under / row), row * 1.42), .8);
    float sew = dashes(s.z, k), w = max((uBold ? 2.4 : 1.1) * k, .9 / uDpr);
    web *= 1. - .5 * exp(-s.w * s.w / (1.8 * k)) * (1. - sew); web = mix(web, lin(uThread), smoothstep(w, w - .7, abs(s.w)) * sew);
    vec3 c = mix(ground, web, s.x);
    return uHasTape ? over(c, tile(uFigure, vec2((p.x - 18.) / (row * 5.68), (p.y - uBox.w * .5 + row * 10.75) / (row * 7.)), row * 5.68), 1.) : c;
}
float puff(vec2 p) { return 13. * uScale * (1. - exp(-max(field(p), 0.) / (9. * uScale))); }
vec3 drawNumber(vec2 p, float d, float rim, float shade, vec3 bounce) {
    float k = uScale, e = .6; vec2 q = p - uBox.xy; float r = flatRelief(q);
    vec2 slope = vec2(flatRelief(q + vec2(e, 0.)) - r, flatRelief(q + vec2(0., e)) - r) / e + vec2(puff(p + vec2(1.5, 0.)) - puff(p - vec2(1.5, 0.)), puff(p + vec2(0., 1.5)) - puff(p - vec2(0., 1.5))) / 3.;
    vec3 base = flatDye(q) * (1. - .5 * exp(-max(d - rim, 0.) / (4. * k + .5)));
    float on = uGrow < 1. ? smoothstep(rim + .6, rim - .6, abs(d)) : 1. - edge(p).b;
    if (on > 0.) {                                                                            // threads wrapped round the edge
        float u = clamp(d / rim, -1., 1.), g = .7, t = edge(p).r; vec2 n = vec2(field(p + vec2(1., 0.)) - field(p - vec2(1., 0.)), field(p + vec2(0., 1.)) - field(p - vec2(0., 1.))) * .5;
        vec2 turn = -n * u / sqrt(max(1.1 - u * u, .12)) * .9 + vec2(edge(p + vec2(g, 0.)).r - edge(p - vec2(g, 0.)).r, edge(p + vec2(0., g)).r - edge(p - vec2(0., g)).r) * 1.2;
        base = mix(base, lin(uBind) * (.5 + .7 * t), on); slope = mix(slope, turn, on);
    }
    return light(p, base * shade, slope, 1.35, .42, 22., bounce);
}

// ---------- The bag, in units of its own: it hangs from (0, 0) and is about 140 tall ----------
float box(vec2 p, vec2 b, vec4 r) { r.xy = p.x > 0. ? r.xy : r.zw; r.x = p.y > 0. ? r.x : r.y; vec2 q = abs(p) - b + r.x; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r.x; }
float segment(vec2 p, vec2 a, vec2 b) { vec2 d = p - a, c = b - a; return length(d - c * clamp(dot(d, c) / dot(c, c), 0., 1.)); }
struct Shape { float body, panel, side, loop, tail; };                                        // each positive inside
Shape shapes(vec2 q) {
    Shape s; s.side = -99.; s.tail = -99.; q.x /= mix(.94, 1.025, smoothstep(20., 140., q.y));
    if (uKind == 1) {
        s.body = -box(q - vec2(0., 81.), vec2(36.5, 60.), vec4(12., 33., 12., 33.));
        s.panel = -box(q - vec2(0., 87.), vec2(28., 47.5), vec4(7., 25., 7., 25.));
        s.side = -box(vec2(abs(q.x) - 37.5, q.y - 108.5), vec2(10., 25.), vec4(8., 9., 8., 9.));
        s.loop = q.y < 25. ? 2.1 - abs(box(q - vec2(0., 16.), vec2(8., 14.), vec4(8.))) : -20.;
        float t = clamp((q.y - 136.) / 28., 0., 1.); s.tail = min(2.2 - abs(abs(q.x - uTail * t * t * 11.) - 23. - 3. * t), min(q.y - 130., 164. - q.y - step(0., q.x) * 5.));
    } else if (uKind == 2) {
        s.body = -box(q - vec2(0., 92.), vec2(62., 30.), vec4(14.)); s.panel = -box(q - vec2(0., 94.), vec2(34., 19.), vec4(5.));
        s.loop = 2.4 - segment(vec2(abs(q.x), q.y), vec2(1., 3.), vec2(29., 68.));
    } else {
        s.body = -box(q - vec2(0., 78.), vec2(40., 19.), vec4(17., 12., 17., 12.)); s.panel = -box(q - vec2(0., 81.), vec2(28., 10.), vec4(6.));
        s.loop = 2.6 - segment(vec2(abs(q.x), q.y), vec2(1., 3.), vec2(37., 68.));
    }
    return s;
}
// Rows of webbing across the panel and the side pockets: on one or not, which, how far down it, how far from a stitch.
vec4 rowAt(vec2 q, float from, float gap, float count, float loop) { float r = floor((q.y - from) / gap), down = q.y - from - r * gap; return vec4(step(0., r) * step(r, count - 1.) * step(down, 6.4), r, down, (fract(q.x / loop + .5) - .5) * loop); }
vec4 webAt(vec2 q, Shape s) {
    if (s.body <= 0.) return s.side > .9 ? rowAt(vec2(abs(q.x) - 42., q.y), 94.8, 12.2, 3., 11.) : vec4(0.);
    if (s.panel < 1.6) return vec4(0.);
    return uKind == 1 ? rowAt(q, 46., 12.2, 7., 9.5) : uKind == 2 ? rowAt(q, 82., 12.4, 2., 9.5) : rowAt(q, 77.5, 10., 1., 9.5);
}
float pillow(vec4 w) { return w.x * (1.15 * (1. - exp(-min(w.z, 6.4 - w.z) / .45)) + .85 * (1. - pow(1. - min(1., abs(w.w) / 4.75), 6.)) - .35 * exp(-w.w * w.w / .12)); }
float bagHeight(vec2 q) {
    Shape s = shapes(q);
    if (s.body > 0.) {
        vec2 a = q - vec2(0., 19.); float far = length(a), drape = noise(vec2(atan(a.x, a.y) * 5., far * .03)) * 2.2 * exp(-far / 34.);       // creases where it hangs from
        float h = 16. * (1. - exp(-s.body / 8.)) + 1.2 * exp(-sq((s.body - 1.4) / .8)) + 3.6 * (1. - exp(-max(s.panel, 0.) / 1.8)) - 1. * exp(-sq(s.panel / .7));
        return h + drape + folds(q * 3.4) * .3 + pillow(webAt(q, s));
    }
    if (s.side > 0.) return 9. * (1. - exp(-s.side / 4.5)) + folds(q * 3.4 + 40.) * .3 + pillow(webAt(q, s)) + 1. * exp(-sq((q.y - 86.5) / .8));
    return 2.6 * sqrt(clamp(max(s.loop, s.tail) / 2.1, 0., 1.));
}
vec3 drawBag(vec2 p, vec2 q, Shape s, vec3 bounce) {
    float px = uBag.z, k = clamp(px / 3.2, .55, 1.), fine; vec4 w = webAt(q, s); bool web = w.x > 0.; vec2 cloth = q * px, g = vec2(.7, 0.), d;
    vec3 base;
    if (s.body <= 0. && s.side <= 0.) {                                                       // the handle and the loose ends
        base = lin(s.loop > 0. ? uHandle : uStraps[0]); fine = ribs(cloth, k); d = vec2(ribs(cloth + g, k), ribs(cloth + g.yx, k)) - fine;
        if (s.loop <= 0.) base *= 1. - .6 * exp(-max(q.y - 139., 0.) / 3.);
    } else {
        base = uHasPrint && (!uPanelOnly || (s.body > 0. && s.panel > 0.)) ? lin(tile(uPrint, (q + vec2(60., 10.)) / vec2(112., 79.), 112. * px).rgb) : lin(uGround);
        if (uKind == 1 && s.body > 0. && q.y > 131.5) base = lin(uFoot);
        if (s.body > 0. && s.body < 2.5) base = mix(base, lin(uBind), .96);
        if (s.body > 0.) {                                                                    // the zip round the front pocket
            float along = abs(q.x) > 24. ? q.y : q.x; base = mix(base, base * .12 + .012, exp(-sq(s.panel / .8)) * .9);
            base += .11 * step(.5, fract(along * 1.1)) * smoothstep(.45, .25, abs(s.panel));
        }
        if (web) {
            base = lin(uStraps[int(mod(w.y, float(uRows)))]); if (s.body <= 0.) base = lin(uStraps[int(mod(w.y + 4., float(uRows)))]);
            if (uHasFigure) base = over(base, tile(uFigure, vec2(q.x / 9.5, w.z / 12.8 + .5), 9.5 * px), .8);
            float sew = dashes(w.z, .22), width = uBold ? .75 : .34; base *= 1. - .5 * exp(-w.w * w.w / .5) * (1. - sew); base = mix(base, lin(uThread), smoothstep(width, width - .3, abs(w.w)) * sew);
            fine = ribs(cloth, k); d = vec2(ribs(cloth + g, k), ribs(cloth + g.yx, k)) - fine;
        } else { fine = nylon(cloth, k); d = vec2(nylon(cloth + g, k), nylon(cloth + g.yx, k)) - fine; }
        if (!web && uKind == 1 && (s.panel > 1.6 || s.body <= 0.)) { float u = mod(q.y - 46., 12.2); if (q.y > (s.body > 0. ? 46. : 94.) && q.y < 131.) base *= (1. - .55 * exp(-max(u - 6.4, 0.) / 1.3)) * (1. - .28 * exp(-(12.2 - u) / .7)); }
        if (uHasTape && s.body > 0. && s.panel > 1.6) { vec4 t = tile(uFigure, vec2(q.x / 38., (q.y - 40.2) / 85.4), 38. * px); base = over(base, t, 1.); d *= 1. - .7 * t.a; }
        if (uHasLabel && s.body > 0.) { vec2 m = abs(q - uLabelAt); if (m.x < 6. && m.y < 2.9) { base = m.x < 3.7 && m.y < 1. ? lin(uLabel) : vec3(.011); d *= .3; } }
        if (s.body > 0. && uKind == 1) { vec2 c = q - vec2(uTail * .5, 0.); float a = min(segment(c, vec2(-21.5, 51.5), vec2(-21.2 + uTail, 60.)), segment(c, vec2(-18.2, 48.), vec2(-18. + uTail, 56.))); if (a < 1.3) { base = lin(uPull); d = vec2(0.); } else base *= 1. - .35 * exp(-(a - 1.3) / .8); }
        if (s.body <= 0.) base *= 1. - .62 * exp(s.body / 3.5);                               // the pocket sits in the shade of the body
        base *= 1. - .3 * exp(-max(s.body > 0. ? s.body : s.side, 0.) / 1.6);
    }
    float e = .28, h = bagHeight(q); vec2 slope = vec2(bagHeight(q + vec2(e, 0.)) - h, bagHeight(q + vec2(0., e)) - h) / e, turned = slope * .92 + d / .7 * .8;
    float a = uBag.w; turned = mat2(cos(a), sin(a), -sin(a), cos(a)) * turned;
    return light(p, base, turned, 1.25, .5, 18., bounce);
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
    if (uKind == 4) { if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) { cut = tile(uCut, uv, 87.3 * px); bagIn = cut.a; } }
    else if (uKind > 0) { s = shapes(q); bagIn = smoothstep(-.5, .5, max(max(s.body, s.side), max(s.loop, s.tail)) * px * uDpr); }

    if (bagIn < 1.) {
        // Shadows fall away from the lamp: the bag's a long way, the number's a little.
        float bagShade = 1., numberShade = 1., numberIn = 0., d = -60.;
        if (uKind > 0) {
            vec2 t = turn * (p + from * px * 7. * away - vec2(0., px * 2.5) - uBag.xy) / px; float deep;
            if (uKind == 4) { vec2 m = vec2(t.x / 87.3 + .5, t.y / 150. + .004), past = max(abs(m - .5) - .5, 0.); deep = textureLod(uCut, clamp(m, .01, .99), 5.).a * exp(-length(past * vec2(1., 1.72)) * 45.); }
            else { Shape m = shapes(t); deep = smoothstep(-5.5, 3.5, max(max(m.body, m.side), max(m.loop, m.tail) * 2.)); }
            bagShade = 1. - .5 * deep;
        }
        if (uNumber) {
            d = field(p); numberShade = 1. - .46 * smoothstep(-20. * uScale, 9. * uScale, field(p + from * 13. * away * uScale - vec2(0., 5. * uScale))) * (1. - wet);
            numberIn = (d < -20. * uScale - uRim ? 0. : uGrow < 1. ? smoothstep(-uRim - .5 / uDpr, -uRim + .5 / uDpr, d) : edge(p).g) * (1. - wet);
        }
        if (numberIn < 1.) {
            vec2 r = p * .55 + 7.; float n = noise(r), plaster = noise(p * .9) * .5 + noise(p * .21) * .8 + noise(p * vec2(.012, .03)) * 1.4;
            c = light(p, wall * (.92 + .055 * plaster) * bagShade * numberShade, vec2(n - noise(r + vec2(.5, 0.)), n - noise(r + vec2(0., .5))) * .16 - vec2(ridge, 0.), 1.4, .10, 10., vec3(0.));
        }
        if (numberIn > 0.) c = mix(c, drawNumber(p, d, uRim, bagShade, bounce), numberIn);
        if (uPeg && q.y < 8.) { vec2 m = (p - uBag.xy - vec2(0., 3.2 * px)) / (3.1 * px); float in_ = smoothstep(1., 1. - 1. / px, length(m)); if (in_ > 0.) c = mix(c, light(p, vec3(.42), m * 1.1, 1., 1.6, 14., bounce), in_); }
    }
    if (bagIn > 0.) {
        vec3 b; if (uKind == 4) { vec4 lit = tile(uCutLit, uv, 87.3 * px); float near = 1. / (1. + sq(length(uLamp - vec3(p, 0.)) / (uGlow * .62))); b = mix(lin(cut.rgb / max(cut.a, .01)), lin(lit.rgb / max(lit.a, .01)), clamp(near * 0.92, 0., 1.)); }
        else b = drawBag(p, q, s, bounce);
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
    const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

    // Without a graphics chip every frame would hold up the page: better the flat drawing than that.
    function bySoftware(gl) {
        let name = gl.getParameter(gl.RENDERER); const more = /^WebKit/.test(name) && gl.getExtension('WEBGL_debug_renderer_info'); if (more) name = gl.getParameter(more.UNMASKED_RENDERER_WEBGL);
        return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
    }
    // fine: 1 for a print seen large, less for one seen small. numbersKept: how many cut numbers to hold on to.
    function make(canvas, cloth, { base = 'cloth/', fine = 1, numbersKept = 12 } = {}) {
        const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !window.drawAnyway });
        if (!gl || (!window.drawAnyway && bySoftware(gl))) return null;
        const program = gl.createProgram(), shaders = [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].map(([kind, text]) => { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); return s; });
        gl.bindAttribLocation(program, 0, 'corner'); gl.linkProgram(program);
        const scene = { ready: false }, parallel = gl.getExtension('KHR_parallel_shader_compile'), found = {}, at = n => (n in found ? found[n] : (found[n] = gl.getUniformLocation(program, n)));
        // Compiled off the page's own thread where the browser can.
        const compiled = new Promise((ok, no) => (function ask() {
            if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR) && !gl.isContextLost()) { setTimeout(ask, 16); return; }
            if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { no(new Error(shaders.map(s => gl.getShaderInfoLog(s)).join('\n') || 'no program')); return; }
            gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
            ['uPrint', 'uFigure', 'uField', 'uEdge', 'uCut', 'uCutLit'].forEach((n, i) => gl.uniform1i(at(n), i)); scene.ready = true; ok();
        })());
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
        // What a bag needs before it can be drawn: its print, and for a photographed bag its two exposures (its cloth alone does without).
        async function maps(code, clothOnly) {
            const c = cloth[code], shot = !clothOnly && c.photo; await compiled;
            const [print, figure, cut, lit] = await Promise.all([c.print ? tile(c.print === true ? code : c.print, 1.5 * fine * 680, 1.5 * fine * 480) : blank, c.figure ? tile(code, 272, 192, true) : c.tape ? tile(code, 1088, 1344, true) : blank, shot ? photo(shot) : blank, shot ? photo(shot.replace('.webp', '-lit.webp')) : blank]);
            return { print, figure, cut, lit };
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
            const c = cloth[o.code], w = Math.round(o.width * o.dpr), h = Math.round(o.height * o.dpr), f1 = (n, v) => gl.uniform1f(at(n), v), i1 = (n, v) => gl.uniform1i(at(n), v), f4 = (n, v) => gl.uniform4f(at(n), ...v), hue = (n, v) => gl.uniform3fv(at(n), rgb(v));
            if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, w, h);
            gl.uniform2f(at('uSize'), w / o.dpr, h / o.dpr); f1('uDpr', o.dpr); hue('uPaint', o.paint); hue('uNext', o.next || o.paint); f1('uWipe', o.wipe || 0); f1('uGrow', o.grow == null ? 1 : o.grow);
            gl.uniform3f(at('uLamp'), o.lamp.x, o.lamp.y, o.lamp.z); f1('uGlow', o.glow);
            const web = c.web || c.straps[0], straps = Array.from({ length: 7 }, (_, i) => c.straps[i % c.straps.length]);
            hue('uGround', c.plain || c.ground); hue('uFoot', c.foot || c.ground); hue('uThread', c.thread); hue('uHandle', c.handle || web); hue('uBind', c.edge || c.bind || web); hue('uLabel', c.label || '#000000'); hue('uPull', c.pull || c.handle || web); gl.uniform2fv(at('uLabelAt'), { duffle: [19, 84.8], waist: [15, 72] }[c.shape] || (c.row === 1 ? [9, 49.2] : [14, 61.4])); gl.uniform3fv(at('uStraps'), straps.flatMap(rgb));
            i1('uRows', Math.min(7, c.straps.length)); i1('uKind', o.bag ? (c.photo ? 4 : { duffle: 2, waist: 3 }[c.shape] || 1) : 0); i1('uBold', +!!c.bold); i1('uHasPrint', +!!c.print); i1('uPanelOnly', +!!c.plain); i1('uHasFigure', +!!c.figure); i1('uHasTape', +!!c.tape); i1('uHasLabel', +!!c.label); i1('uNumber', +!!o.number); i1('uPeg', +!!o.peg);
            bind(0, o.maps.print); bind(1, o.maps.figure); bind(4, o.maps.cut); bind(5, o.maps.lit); bind(2, o.number ? o.number.field : none); bind(3, o.number ? o.number.edge : blank);
            if (o.number) { f4('uBox', [o.at.x - o.number.pad, o.at.y - o.number.pad, o.number.width, o.number.height]); f1('uScale', o.number.scale); f1('uRow', o.number.row); f1('uRim', o.number.rim); } else f1('uScale', 1);
            if (o.bag) { f4('uBag', [o.bag.x, o.bag.y, o.bag.scale, o.bag.angle || 0]); f1('uTail', o.bag.tail || 0); }
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        Object.assign(scene, { gl, canvas, compiled, maps, number, cloth: length, draw });
        return scene;
    }
    return { make, fit };
})();
