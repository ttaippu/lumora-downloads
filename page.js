import { THEMES, tint } from './themes.js'
import { ribbon } from './ribbon.js'

const $ = (q, from = document) => from.querySelector(q), $$ = (q, from = document) => [...from.querySelectorAll(q)]
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
let theme = THEMES[0]

// The ribbon at the top, facing you like the logo, and a close one at the end of the page
const live = []
{
  const stand = (canvas, place) => {
    if (!canvas) return
    const box = canvas.parentElement, r = ribbon(canvas, { ...place(box.clientWidth / box.clientHeight), tint: tint(theme), still: calm })
    if (!r) return
    box.classList.add('live'); live.push(r)
    new ResizeObserver(() => { if (box.clientHeight) r.place(place(box.clientWidth / box.clientHeight)) }).observe(box)
  }
  /** On a phone the ribbon fills the room between the bar and the headline. */
  const above = () => {
    const hero = $('.hero'), half = hero.clientHeight / 2, room = parseFloat(getComputedStyle(hero).paddingTop), r = Math.min((room - 76) / 2, innerWidth * .42)
    return { size: r / half * .95, x: 0, y: 1 - (room + 66) / 2 / half, yaw: -.12, swing: .3 }
  }
  stand($('#ribbon'), a => innerWidth > 860 ? { size: Math.min(.88, a * .5), x: a * .57, y: .05, yaw: -.16, pitch: .02, swing: .34 } : above())
  stand($('#ribbon-close'), a => innerWidth > 860 ? { size: 1.7, x: a * .5 + 1.02, y: -.1, yaw: -.5, pitch: .2, roll: .5, swing: .3 } : { size: Math.min(a * 1.15, .62), x: a * .3, y: .42, yaw: -.4, roll: .5, swing: .3 })
}

// Pages of the app
const screen = $('#screen'), tabs = $$('[role=tab]'), panel = $('[role=tabpanel]')
const about = { today: screen.alt, tasks: 'The Tasks page: a table with status, priority, project and due date', projects: 'The Projects page: three projects in progress, two ideas and a finished one', calendar: 'The Calendar page: a month with events and tasks', habits: 'The Habits page: a graph for the month and a grid of ticks', sleep: 'The Sleep page: a bar for every night of the month, with averages beside it', wheel: 'The wheel of life with twelve parts and their scores' }
const shot = page => `img/app/${theme.id}/${page}.webp`

/** Swaps a picture without a flash: the old one fades out over the new one. */
async function swap(img, page) {
  const src = shot(page); img.dataset.shot = page; if (img.getAttribute('src') === src) return
  const next = new Image(); next.src = src
  try { await next.decode() } catch { return }
  if (shot(img.dataset.shot) !== src) return
  if (!calm && img === screen) { $$('.old', panel).forEach(o => o.remove()); const old = img.cloneNode(); old.removeAttribute('id'); old.alt = ''; old.className = 'old'; img.after(old); requestAnimationFrame(() => requestAnimationFrame(() => old.style.opacity = 0)); setTimeout(() => old.remove(), 420) }
  img.src = src
}
function open(tab) {
  for (const t of tabs) { t.setAttribute('aria-selected', t === tab); t.tabIndex = t === tab ? 0 : -1 }
  const row = tab.parentElement; row.scrollTo({ left: tab.offsetLeft - row.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' })
  panel.setAttribute('aria-label', tab.textContent); screen.alt = about[tab.dataset.page]; swap(screen, tab.dataset.page)
}
for (const t of tabs) {
  t.onclick = () => open(t); t.onpointerenter = () => { new Image().src = shot(t.dataset.page) }
  t.onkeydown = e => { const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (step) { e.preventDefault(); const n = tabs[(tabs.indexOf(t) + step + tabs.length) % tabs.length]; n.focus(); open(n) } }
}

// Twelve colors for the whole page
const dots = $('.dots')
for (const t of THEMES) {
  const label = document.createElement('label'), input = document.createElement('input'), dot = document.createElement('span')
  label.title = t.name; label.style.setProperty('--hue', t.hue); label.style.setProperty('--c', t.strength)
  Object.assign(input, { type: 'radio', name: 'color', value: t.id, checked: t === theme }); input.setAttribute('aria-label', t.name)
  input.onchange = () => {
    // the short way around the circle of hues
    const root = document.documentElement.style, was = parseFloat(root.getPropertyValue('--h') || THEMES[0].hue), turn = ((t.hue - was) % 360 + 540) % 360 - 180
    theme = t; root.setProperty('--h', was + turn); root.setProperty('--s', t.strength)
    live.forEach(r => r.tint(tint(t))); $$('[data-shot]').forEach(i => swap(i, i.dataset.shot))
  }
  label.append(input, dot); dots.append(label)
}

// The wheel of life, like in the app
{
  const parts = [['Health', 7], ['Love', 8], ['Friends', 6], ['Money', 4], ['Career', 7], ['Learning', 6], ['Family', 9], ['Home', 8], ['Fun', 7], ['Sleep', 8], ['Sport', 5], ['Mind', 7]].map(([name, score]) => ({ name, score }))
  const NS = 'http://www.w3.org/2000/svg', make = (tag, set, into) => { const e = document.createElementNS(NS, tag); for (const k in set) e.setAttribute(k, set[k]); into?.append(e); return e }
  const R = 210, step = 2 * Math.PI / parts.length, svg = make('svg', { viewBox: '-300 -262 600 524', role: 'group', 'aria-label': 'Wheel of life' })
  const on = (r, a) => [Math.sin(a) * r, -Math.cos(a) * r].map(v => v.toFixed(2)).join(' ')
  const wedge = (r, i) => `M0 0L${on(r, i * step + .012)}A${r} ${r} 0 0 1 ${on(r, (i + 1) * step - .012)}Z`
  for (let k = 2; k <= 10; k += 2) make('circle', { r: R * k / 10, class: 'ring' }, svg)
  for (let i = 0; i < parts.length; i++) { const [x, y] = on(R, i * step).split(' '); make('line', { x2: x, y2: y, class: 'spoke' }, svg) }
  const say = () => {
    const low = Math.min(...parts.map(p => p.score)), names = parts.filter(p => p.score === low).map(p => p.name.toLowerCase())
    $('#life-now').textContent = `Average ${(parts.reduce((s, p) => s + p.score, 0) / parts.length).toFixed(1)}. ` + (names.length > 3 ? `${names.length} parts are lowest.` : `Lowest: ${names.join(', ')}.`)
  }
  const show = (p, i) => {
    p.slice.setAttribute('d', wedge(R * p.score / 10, i)); p.slice.style.d = `path("${wedge(R * p.score / 10, i)}")`
    p.number.textContent = p.score; p.g.setAttribute('aria-valuenow', p.score)
  }
  parts.forEach((p, i) => {
    const mid = (i + .5) * step, x = Math.sin(mid) * (R + 20), y = -Math.cos(mid) * (R + 24)
    p.g = make('g', { role: 'slider', tabindex: 0, 'aria-label': p.name, 'aria-valuemin': 1, 'aria-valuemax': 10 }, svg)
    make('path', { d: wedge(R, i), class: 'area' }, p.g); p.slice = make('path', { class: 'slice' }, p.g)
    const text = make('text', { x, y, 'text-anchor': Math.abs(x) < 70 ? 'middle' : x > 0 ? 'start' : 'end' }, p.g); text.append(p.name + ' '); p.number = make('tspan', {}, text)
    p.g.onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); p.score = Math.min(10, Math.max(1, p.score + d)); show(p, i); say() } }
    show(p, i)
  })
  let held = null
  const set = e => {
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()), r = Math.hypot(at.x, at.y), p = parts[held], s = Math.min(10, Math.max(1, Math.ceil(r / R * 10)))
    if (s !== p.score) { p.score = s; show(p, held); say() }
  }
  svg.onpointerdown = e => { const g = e.target.closest('g'); if (!g || e.target.closest('text')) return; held = parts.findIndex(p => p.g === g); svg.setPointerCapture(e.pointerId); set(e) }
  svg.onpointermove = e => { if (held !== null) set(e) }
  svg.onpointerup = svg.onpointercancel = () => { held = null }
  $('.wheel').append(svg); say()
}

// Browsers let you drag a picture or a link away and show a ghost of it. The app's pictures invite dragging, so that is off.
addEventListener('dragstart', e => e.preventDefault())

// The bar, and which part of the page you are in
{
  const bar = $('.bar'), links = $$('.bar nav a'), parts = links.map(a => $(a.getAttribute('href')))
  const look = () => {
    bar.classList.toggle('on', scrollY > 24)
    let at = -1; parts.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .4) at = i })
    if (parts[at] && at === 0 && $('.facts').getBoundingClientRect().top < innerHeight * .4) at = -1
    if (at === 1 && $('.more').getBoundingClientRect().top < innerHeight * .4) at = -1
    if (at === 3 && $('.last').getBoundingClientRect().top < innerHeight * .4) at = -1
    links.forEach((a, i) => a.classList.toggle('here', i === at))
  }
  addEventListener('scroll', look, { passive: true }); addEventListener('resize', look); look()
}

// Parts below the screen come in as you reach them
if (!calm) {
  const watch = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) { e.target.classList.add('come'); e.target.classList.remove('wait'); watch.unobserve(e.target) } }, { rootMargin: '0px 0px -8% 0px' })
  for (const e of $$('.window, .facts div, .words, .crop, .wheel, .wall, dl div, ol li')) if (e.getBoundingClientRect().top > innerHeight) { e.classList.add('wait'); watch.observe(e) }
}
