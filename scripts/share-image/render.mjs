// Renders the share image, public/og-fcr.png (1200 × 630): the picture link previews show for
// fastconfirm.it and the docs. It is the hero's own bridge, drawn by the built site: the scene laid out
// for a 1720 × 630 screen and cut to its left 1200 px, which puts the road's vanishing point right of
// centre; the wordmark and tagline on the left over a white wash, and the address on the road. The signs
// come from a seeded schedule at a set moment, so every render is the same picture: the Chainlink lane
// opening at the exit for Gnosis, a tower behind it.
//
//   npm run build && node scripts/share-image/render.mjs    (once: npx playwright install chromium)
//
// Link previews are cached by the image's address: after a new render, raise the ?v= on og:image and
// twitter:image in pages/index.html and docs/.vitepress/config.mts.
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'

const DIST = fileURLToPath(new URL('../../dist/', import.meta.url))
const OUT = fileURLToPath(new URL('../../public/og-fcr.png', import.meta.url))
const W = 1200, H = 630, SCENE_W = 1720
// With today's data/projects.json, seed 3 opens the Chainlink lane at the second exit (Gnosis), 8½ spans in,
// and 10 s into the intro that gantry is 1,300 px ahead of the camera.
const SEED = 3, AT = 10000
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.ico': 'image/x-icon' }

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: SCENE_W, height: H }, deviceScaleFactor: 1 })
page.on('pageerror', (e) => { console.error('page error:', e.message); process.exitCode = 1 })
// The built site from dist/, at a made-up address so nothing reaches the network.
await page.route('**/*', async (route) => {
  const url = new URL(route.request().url())
  if (url.host !== 'share.test') return route.abort()
  const path = url.pathname.endsWith('/') ? `${url.pathname}index.html` : url.pathname
  const body = await readFile(DIST + path.slice(1)).catch(() => null)
  return body ? route.fulfill({ body, contentType: TYPES[extname(path)] || 'application/octet-stream' }) : route.fulfill({ status: 404, body: '' })
})
// The hero's signs are scheduled with Math.random: seed it, so every render shows the same ones.
await page.addInitScript((seed) => {
  let a = seed
  Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}, SEED)
await page.clock.install({ time: 0 })
await page.clock.pauseAt(0)
await page.goto('http://share.test/', { waitUntil: 'load' })
// The hero alone, filling the window: no orange frame, header or text layer.
await page.addStyleTag({ content: `
  :root { --frame: 0px; --frame-r: 0px; }
  body::after, .site-header, .skip-link, .intro-layer, .intro-black { display: none !important; }
  html, body { overflow: hidden; }` })
await page.clock.runFor(AT)

await page.evaluate(({ W, H }) => {
  const tagline = [...document.querySelectorAll('#intro-title span')].map((s) => s.textContent)
  const host = new URL(document.querySelector('meta[property="og:url"]').content).host
  const card = document.createElement('div')
  card.className = 'share-card'
  // The type is Inter, as in the first share image (the system font where Inter isn't installed).
  card.innerHTML = `<style>
    .share-card { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; z-index: 5; font-family: Inter, var(--font);
      background: linear-gradient(90deg, rgba(255, 255, 255, .9), rgba(255, 255, 255, .8) 420px, rgba(255, 255, 255, 0) 720px); }
    .share-card .wordmark { position: absolute; left: 72px; top: 292px; font-size: 54px; }
    .share-card .share-tagline { position: absolute; left: 72px; top: 459px; margin: 0; font-size: 56px; line-height: 61px; font-weight: 900; letter-spacing: -.04em; color: var(--text); }
    .share-card .share-tagline span { display: block; }
    .share-card .share-host { position: absolute; right: 72px; bottom: 61px; font-size: 22.5px; line-height: 1; font-weight: 700; color: var(--muted); }
  </style>
  <div class="wordmark"><span class="wordmark-fcr">FCR</span><span class="wordmark-sub">Fast Confirmation Rule</span></div>
  <p class="share-tagline">${tagline.map((t) => `<span>${t}</span>`).join('')}</p>
  <div class="share-host">${host}</div>`
  document.querySelector('.intro').appendChild(card)
}, { W, H })
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: OUT, clip: { x: 0, y: 0, width: W, height: H } })
await browser.close()
console.log(`Wrote ${OUT}`)
