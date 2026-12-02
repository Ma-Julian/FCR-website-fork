// The way into the easter egg: hold F, C and R together (or tap an FCR wordmark three times on
// a touch screen). A line in the hero and one in the footer hint at it. The game (about 17 KB
// compressed) is fetched quietly once the page is idle, so it opens without a download; with
// Save-Data on it waits until someone finds it.
const KEYS = ['f', 'c', 'r']
const loadGame = () => import('./game.js')

function prefetchWhenIdle() {
  if (navigator.connection?.saveData) return
  const go = () => loadGame().catch(() => { /* fetched again on demand */ })
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 2000 }) : setTimeout(go, 1500))
  if (document.readyState === 'complete') idle()
  else window.addEventListener('load', idle, { once: true })
}

const typing = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))

export function mountGameTrigger() {
  prefetchWhenIdle()
  const down = new Set()
  let loading = false

  async function start() {
    if (loading || document.documentElement.classList.contains('gm-active')) return
    loading = true
    try {
      const { startGame } = await loadGame()
      startGame()
    } finally {
      loading = false
      down.clear()
    }
  }

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return
    const k = (e.key || '').toLowerCase()
    if (!KEYS.includes(k)) return
    down.add(k)
    if (KEYS.every((x) => down.has(x))) start()
  })
  window.addEventListener('keyup', (e) => down.delete((e.key || '').toLowerCase()))
  window.addEventListener('blur', () => down.clear())

  // Touch screens have no keyboard: three quick taps on the FCR wordmark, in the header or the big one
  // in the footer, which the footer's hint points to. This runs on the home page only, where the
  // wordmarks link to the page you are on, so a tap scrolls to the top instead of reloading. That
  // scroll waits until the taps stop: started on the first tap, it moved the page under the next
  // ones, and on iPhones the triple tap rarely got through.
  for (const mark of document.querySelectorAll('.site-header .wordmark, [data-footer-mark]')) {
    // No double-tap zoom on the wordmark, so each quick tap arrives as a click.
    mark.style.touchAction = 'manipulation'
    let taps = 0, timer = 0
    mark.addEventListener('click', (e) => {
      e.preventDefault()
      clearTimeout(timer)
      if (++taps >= 3) { taps = 0; start(); return }
      timer = setTimeout(() => {
        taps = 0
        window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
      }, 600)
    })
  }
  // The hints in the hero and the footer, now that the game can start (without JavaScript it couldn't).
  for (const hint of document.querySelectorAll('[data-intro-egg], [data-footer-egg]')) hint.removeAttribute('hidden')
}
