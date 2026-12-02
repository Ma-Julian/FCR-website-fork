// "Bridged with FCR": a road sign above the hero's tagline, fading in just before it.
// The figure is what the transfers that relied on FCR were worth in US dollars, each one's token at
// its price when it was sent (data/time-saved.json, scripts/time-saved/), summed over the
// integrations shown in "Using FCR". Tokens the measurement doesn't list count as $0 and it is
// rounded down, so it is a lower bound ("≥"); never extrapolated between refreshes.
import { timeSaved } from '@src/lib/data.js'
import './saved.css'

// "$17.4" and "million": rounded down to a tenth, so the sign still says "at least" and moves with
// each morning's refresh.
const tenth = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 1 })
export function usdParts(usd) {
  const v = Math.max(0, Math.floor(usd))
  if (v >= 1e9) return { number: `$${tenth(Math.floor(v / 1e8) / 10)}`, unit: 'billion' }
  if (v >= 1e6) return { number: `$${tenth(Math.floor(v / 1e5) / 10)}`, unit: 'million' }
  return { number: `$${v.toLocaleString('en-US')}`, unit: '' }
}
export const usdText = (usd) => {
  const { number, unit } = usdParts(usd)
  return unit ? `${number} ${unit}` : number
}

export function mountSaved(el) {
  const usd = timeSaved?.volumeUsd
  if (usd == null) return
  const { number, unit } = usdParts(usd)
  // The final number from the start: a count-up changed the sign's width every frame.
  el.querySelector('[data-saved-number]').textContent = number
  el.querySelector('[data-saved-unit]').textContent = unit
  // Show it once the exact font weights it uses have loaded, so nothing reflows when they swap in.
  // document.fonts.ready alone isn't enough: it can resolve before these faces are even requested.
  // At most 2.5 s, so a font that never arrives doesn't hide the sign; its fixed height (saved.css)
  // keeps the box still even then.
  const show = () => { el.hidden = false }
  if (!document.fonts?.load) return show()
  const family = getComputedStyle(el).fontFamily || 'Overpass'
  const faces = ['800 32px', '700 16px'].map((w) => document.fonts.load(`${w} ${family}`))
  Promise.race([Promise.all(faces), new Promise((r) => setTimeout(r, 2500))]).then(show, show)
}
