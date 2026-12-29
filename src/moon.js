// Dates, and the moon for any night.
// The phase uses the main terms of the moon's motion (Meeus, Astronomical Algorithms, chapter 48).
const DAY = 864e5
const wrap = (x) => ((x % 1) + 1) % 1

export const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12) }
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12)
export const nightsBetween = (a, b) => Math.round((b - a) / DAY)
export const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12) }

// 0 is new, 0.25 first quarter, 0.5 full, 0.75 last quarter.
export function phaseAt(ms) {
  const T = (ms / DAY + 2440587.5 - 2451545) / 36525
  const sin = (deg) => Math.sin((deg * Math.PI) / 180)
  const D = 297.8501921 + 445267.1114034 * T, sun = 357.5291092 + 35999.0502909 * T, moon = 134.9633964 + 477198.8675055 * T
  return wrap((D + 6.289 * sin(moon) - 2.1 * sin(sun) + 1.274 * sin(2 * D - moon) + 0.658 * sin(2 * D) + 0.214 * sin(2 * moon) + 0.11 * sin(D)) / 360)
}
const ninePm = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 13) // 9pm in Malaysia
export const phaseOf = (d) => phaseAt(ninePm(d))
export const litOf = (p) => (1 - Math.cos(p * 2 * Math.PI)) / 2

// A night gets the name "Full moon" when the exact moment falls within 12 hours of 9pm.
export function nameOf(d) {
  const a = phaseAt(ninePm(d) - DAY / 2), b = phaseAt(ninePm(d) + DAY / 2), p = phaseOf(d)
  if (b < a) return 'New moon'
  if (a < 0.25 && b >= 0.25) return 'First quarter'
  if (a < 0.5 && b >= 0.5) return 'Full moon'
  if (a < 0.75 && b >= 0.75) return 'Last quarter'
  return p < 0.25 ? 'Waxing crescent' : p < 0.5 ? 'Waxing gibbous' : p < 0.75 ? 'Waning gibbous' : 'Waning crescent'
}
export function nextNight(from, name) {
  for (let i = 0; i < 32; i++) { const d = addDays(from, i); if (nameOf(d) === name) return d }
  return from
}
