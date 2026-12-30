// The app's own color rules (OKLCH, one hue per theme), so the page and the ribbon match what you get in Lumora.
export const THEMES = [
  ['evergreen', 'Evergreen', 184, 1], ['forest', 'Forest', 150, 1], ['olive', 'Olive', 118, .9], ['honey', 'Honey', 78, 1], ['clay', 'Clay', 45, 1.1], ['cherry', 'Cherry', 22, 1.4],
  ['rose', 'Rose', 358, 1.3], ['plum', 'Plum', 330, 1.2], ['violet', 'Violet', 298, 1.4], ['ocean', 'Ocean', 258, 1.4], ['lagoon', 'Lagoon', 228, 1.1], ['graphite', 'Graphite', 260, .08],
].map(([id, name, hue, strength]) => ({ id, name, hue, strength }))

export function linear(l, c, h) {
  h *= Math.PI / 180
  for (;; c -= .002) {
    const a = c * Math.cos(h), b = c * Math.sin(h)
    const l1 = (l + .3963377774 * a + .2158037573 * b) ** 3, m1 = (l - .1055613458 * a - .0638541728 * b) ** 3, s1 = (l - .0894841775 * a - 1.291485548 * b) ** 3
    const v = [4.0767416621 * l1 - 3.3077115913 * m1 + .2309699292 * s1, -1.2684380046 * l1 + 2.6097574011 * m1 - .3413193965 * s1, -.0041960863 * l1 - .7034186147 * m1 + 1.707614701 * s1]
    if (c < .002 || v.every(x => x > -.0005 && x < 1.0005)) return v.map(x => Math.min(1, Math.max(0, x)))
  }
}
export const tint = t => [linear(.36, .075 * t.strength, t.hue), linear(.70, .115 * t.strength, t.hue), linear(.965, .028 * Math.min(1, t.strength), t.hue)]
