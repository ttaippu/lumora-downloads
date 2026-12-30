// The Lumora ribbon in 3D. Its shape was fitted to the logo, so from the front you see the logo itself.
const SHAPE = [-0.0453,0.0924,0.2897,-0.0496,0.6075,0.0835,0.0445,0.0052,0.0002,-0.0403,-0.022,-0.0345,0.1549,0.078,-0.7247,-0.0023,0.0004,0.0902,0.0593,-0.1229,-0.0092,0.0068,-0.081,-0.0676,0.1076,0.0222,-0.0394,-0.0397,0.4455,-0.0189,-0.0078,0.0016,-0.0354,0.7958,0.2541,-0.2334,-0.2172,0.4153,-0.191,-0.1315,-0.1354,0.2025,0.0407,0.0319,0.1437,-0.0405,0.0861,-0.0833,0.0083,0.0371,0.0889,0.021,0.0004,0.0063,0.0119]
const TURNS = 3, ALONG = 420, ACROSS = 28

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }
const wave = (p, at, t) => { let s = p[at]; for (let k = 1; k <= 5; k++) s += p[at + 2 * k - 1] * Math.cos(k * t) + p[at + 2 * k] * Math.sin(k * t); return s }

function mesh(p) {
  const middle = t => [wave(p, 0, t), wave(p, 11, t), wave(p, 22, t)]
  const frame = t => {
    const c = middle(t), a = middle(t - .01), b = middle(t + .01), d = unit(b.map((v, i) => v - a[i]))
    const u = unit(cross(d, unit(c))), v = cross(u, d), turn = wave(p, 33, t) + TURNS * t / 2, cs = Math.cos(turn), sn = Math.sin(turn)
    const side = u.map((x, i) => cs * x + sn * v[i])
    return { c, d, side, face: cross(d, side), w: Math.abs(wave(p, 44, t)) + .012 }
  }
  const at = (t, f) => { const r = frame(t), x = Math.cos(f), y = Math.sin(f), h = .011 + r.w * .035; return r.c.map((v, i) => v + r.side[i] * r.w * x + r.face[i] * h * y) }
  const rows = ALONG + 1, cols = ACROSS + 1, data = new Float32Array(rows * cols * 11), middles = []
  for (let i = 0; i < 120; i++) { const f = frame(i / 120 * 2 * Math.PI); for (const o of [-.6, 0, .6]) middles.push([f.c.map((v, k) => v + f.side[k] * f.w * o), f.w, i / 120]) }
  let n = 0
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const t = i / ALONG * 2 * Math.PI
    // Points crowd at the two edges, where the surface bends.
    const f = j / ACROSS * 2 * Math.PI, q = f - .42 * Math.sin(2 * f)
    const P = at(t, q), r = frame(t), h = .011 + r.w * .035
    const N = unit(r.side.map((v, k) => v * Math.cos(q) * h + r.face[k] * Math.sin(q) * r.w))
    // How much of the light other parts of the ribbon take away.
    let shade = 0
    for (const [m, w, s] of middles) {
      const gap = Math.abs(s - i / ALONG); if (Math.min(gap, 1 - gap) < .07) continue
      const v = m.map((x, k) => x - P[k]), l = Math.hypot(...v), up = (v[0] * N[0] + v[1] * N[1] + v[2] * N[2]) / l
      if (up > 0) shade += up * w * .16 / (l * l + .02)
    }
    data.set([...P, ...N, ...r.d, t / 2 / Math.PI, Math.exp(-shade)], n); n += 11
  }
  const index = new Uint32Array(ALONG * ACROSS * 6); n = 0
  for (let i = 0; i < ALONG; i++) for (let j = 0; j < ACROSS; j++) { const a = i * cols + j, b = a + cols; index.set([a, b, a + 1, a + 1, b, b + 1], n); n += 6 }
  return { data, index }
}

const VERTEX = `#version 300 es
in vec3 p; in vec3 n; in vec3 d; in vec2 s;
uniform mat3 turn; uniform vec4 lens;   // aspect, size, x, y
out vec3 P; out vec3 N; out vec3 D; out vec2 S;
void main() {
  P = turn * p; N = turn * n; D = turn * d; S = s;
  float away = 5.2 - P.z;
  gl_Position = vec4((P.xy * lens.y * 5.2 + lens.zw * away) * vec2(1. / lens.x, 1.), (away - 3.) / 4.4 * away * 2. - away, away);
}`

const PIXEL = `#version 300 es
precision highp float;
in vec3 P; in vec3 N; in vec3 D; in vec2 S;
uniform vec3 deep, mid, light; uniform float time;
out vec4 color;
float box(vec3 r, vec3 at, vec2 size, float soft) {           // a soft lamp somewhere around the ribbon
  vec3 z = normalize(at), x = normalize(cross(vec3(0, 1, 0), z)), y = cross(z, x);
  float f = dot(r, z); if (f <= 0.) return 0.;
  vec2 q = abs(vec2(dot(r, x), dot(r, y)) / f) - size;
  return 1. - smoothstep(0., soft, max(q.x, q.y));
}
vec3 room(vec3 r, float soft) {
  vec3 c = mix(deep * .22, deep * 1.1, smoothstep(-.9, .9, r.y));
  c += mid * .55 * box(r, vec3(-1., .1, .35), vec2(.5, .9), .5 + soft);
  c += light * 2.3 * box(r, vec3(-.35, 1., .55), vec2(.55, .16), .22 + soft);
  c += light * 1.5 * box(r, vec3(.9, .5, .75), vec2(.10, .7), .16 + soft);
  c += mid * 1.0 * box(r, vec3(.3, -1., .3), vec2(.8, .2), .5 + soft);
  c += light * .8 * box(r, vec3(-.2, .15, 1.), vec2(.9, .05), .20 + soft);
  return c;
}
void main() {
  vec3 V = normalize(vec3(0, 0, 5.2) - P), n = normalize(N); if (dot(n, V) < 0.) n = -n;
  vec3 t = normalize(D), R = reflect(-V, n);
  float edge = pow(1. - max(dot(n, V), 0.), 4.), ao = S.y;
  // silk: light smeared across the threads that run along the ribbon
  vec3 L = normalize(vec3(-.5, .75, .6)), H = normalize(L + V);
  float th = dot(t, H), silk = pow(max(1. - th * th, 0.), 60.) * smoothstep(-.05, .6, dot(n, L));
  float lit = smoothstep(-.5, 1., dot(n, L)), low = smoothstep(0., 1., dot(n, normalize(vec3(.7, -.5, .5))));
  vec3 body = mix(deep * .5, mid * 1.05, smoothstep(0., .62, lit)); body = mix(body, light * 1.12, smoothstep(.5, 1., lit) * .86);
  body += deep * 1.3 * low; body *= .3 + .7 * ao;
  vec3 c = body * .92 + room(R, .12) * (.26 + .75 * edge) * mix(.25, 1., ao);
  c += mix(light, vec3(1), .6) * silk * .55 * ao;
  // a thin film: the color drifts a little where you look along the surface
  float film = dot(n, V) * 5.5 + S.x * 12.566;
  c *= 1. + (.10 + .30 * edge) * cos(film + vec3(0., 1.7, 3.6));
  // light that travels along the ribbon
  float g = fract(S.x - time * .045) - .5; c += mix(mid, light, .6) * exp(-g * g * 150.) * .45 * (.3 + .7 * ao);
  // what lies deeper or in shadow keeps the color of the theme instead of turning gray
  float far = smoothstep(.75, -1., P.z), dim = clamp(far * .75 + (1. - ao) * .6, 0., 1.);
  c *= mix(1.12, .34, far) * pow(mid / max(mid.r, max(mid.g, mid.b)), vec3(1.5 * dim));
  c = c * (1. + c * .10) / (1. + c * .55);
  c = pow(max(c, 0.), vec3(1. / 2.2));
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  color = vec4(c, 1);
}`

/** Draws the ribbon on a canvas. `view` gives size, position and the resting angle; `tint` is [deep, mid, light] in linear RGB. */
export function ribbon(canvas, { size = .8, x = 0, y = 0, yaw = 0, pitch = 0, roll = 0, swing = .42, tint, still = false, shape = SHAPE }) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [kind, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, PIXEL]]) { const s = gl.createShader(kind); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null } gl.attachShader(program, s) }
  gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  const { data, index } = mesh(shape)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW)
  for (const [name, count, from] of [['p', 3, 0], ['n', 3, 3], ['d', 3, 6], ['s', 2, 9]]) { const l = gl.getAttribLocation(program, name); if (l < 0) continue; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, count, gl.FLOAT, false, 44, from * 4) }
  gl.enable(gl.DEPTH_TEST)
  const at = name => gl.getUniformLocation(program, name), U = { turn: at('turn'), lens: at('lens'), deep: at('deep'), mid: at('mid'), light: at('light'), time: at('time') }
  const me = { yaw, pitch, roll, size, x, y }, want = { px: 0, py: 0 }, now = { px: 0, py: 0 }
  let colors = tint, from = tint, blend = 1, clock = 0, last = 0, seen = false, frame = 0

  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.5e6 / (w * h || 1))); if (!w || !h) return
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr) }
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    const a = me.yaw + Math.sin(clock * .23) * swing + now.px * .22, b = me.pitch + Math.sin(clock * .17 + 1) * swing * .38 + now.py * .16, c = me.roll + Math.sin(clock * .11) * swing * .15
    const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)]
    // column by column; the shape was fitted with y pointing down, so y is turned over here
    const m = (vx, vy, vz) => { vy = -vy; let x1 = cc * vx - sc * vy, y1 = sc * vx + cc * vy, z1 = vz; const x2 = ca * x1 + sa * z1, z2 = -sa * x1 + ca * z1; return [x2, cb * y1 - sb * z2, sb * y1 + cb * z2] }
    gl.uniformMatrix3fv(U.turn, false, [...m(1, 0, 0), ...m(0, 1, 0), ...m(0, 0, 1)])
    gl.uniform4f(U.lens, w / h, me.size, me.x, me.y); gl.uniform1f(U.time, clock)
    const k = blend * blend * (3 - 2 * blend), mix = i => colors[i].map((v, j) => from[i][j] + (v - from[i][j]) * k)
    gl.uniform3fv(U.deep, mix(0)); gl.uniform3fv(U.mid, mix(1)); gl.uniform3fv(U.light, mix(2))
    gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_INT, 0)
  }
  function tick(ms) {
    frame = 0; const step = Math.min(.05, (ms - last) / 1000 || 0); last = ms
    if (!still) { clock += step; now.px += (want.px - now.px) * Math.min(1, step * 3); now.py += (want.py - now.py) * Math.min(1, step * 3) }
    if (blend < 1) blend = Math.min(1, blend + step / .7)
    draw(); if (!still || blend < 1) wake()
  }
  function wake() { if (!frame && seen && !document.hidden) frame = requestAnimationFrame(tick) }
  new IntersectionObserver(e => { seen = e[0].isIntersecting; wake() }).observe(canvas)
  document.addEventListener('visibilitychange', wake); new ResizeObserver(() => still ? draw() : wake()).observe(canvas)
  if (!still) addEventListener('pointermove', e => { want.px = e.clientX / innerWidth * 2 - 1; want.py = e.clientY / innerHeight * 2 - 1 }, { passive: true })
  draw()
  return { place(v) { Object.assign(me, v); still ? draw() : wake() }, tint(t) { const k = blend; from = from.map((c, i) => c.map((v, j) => v + (colors[i][j] - v) * k)); colors = t; blend = 0; last = performance.now(); wake() }, draw, set clock(v) { clock = v } }
}
