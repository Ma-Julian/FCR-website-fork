// The footer shows the header's wordmark large, spanning the page and standing on the footer's bottom
// edge: FCR and "Fast Confirmation Rule" on one line, or stacked on phones (base.css). Its font size is set in
// container units (base.css, .footer-mark), and two measurements fit it, whatever the system font's metrics:
// --fit, taken once at 100 px, makes the line fill the width exactly (widths scale with the font size); and
// --below, the depth of the mark's box under the baseline, which a negative margin removes so the letters
// meet the frame's bottom border. --below is measured at the size shown, again whenever that size changes:
// browsers round line metrics to whole pixels, so a factor taken at 100 px put the baseline up to 2 px off
// the edge at other sizes, and a hairline of the footer's white showed under the letters (27 Nov 2026).
// The baseline is the sub's, the last line in either layout.
export function mountFooterMark() {
  const mark = document.querySelector('[data-footer-mark]')
  const sub = mark?.querySelector('.wordmark-sub')
  if (!sub) return
  const fit = () => {
    mark.style.fontSize = '100px'
    const width = mark.getBoundingClientRect().width
    mark.style.fontSize = ''
    if (width) mark.style.setProperty('--fit', (10000 / width).toFixed(3))
  }
  // Where an element's baseline is on screen.
  const baseline = (el) => {
    const probe = document.createElement('span')
    probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'
    el.appendChild(probe)
    const y = probe.getBoundingClientRect().bottom
    probe.remove()
    return y
  }
  const sink = () => {
    const below = mark.getBoundingClientRect().bottom - baseline(sub)
    mark.style.setProperty('--below', `${below.toFixed(3)}px`)
  }
  // The hint at the F+C+R game (home page only) sits beside the big FCR: on one line, over "Fast Confirmation
  // Rule" and starting where it starts, its bottom a little above the capitals; stacked, to the right of FCR and
  // centred on its capitals (cap height is about .72em in the system fonts).
  const egg = document.querySelector('[data-footer-egg]')
  const fcr = mark.querySelector('.wordmark-fcr')
  const place = () => {
    if (!egg || !fcr) return
    const wrapEl = mark.parentElement
    const wrap = wrapEl.getBoundingClientRect()
    const end = wrap.width - parseFloat(getComputedStyle(wrapEl).paddingRight)
    const stacked = getComputedStyle(mark).flexDirection === 'column'
    const x = stacked ? fcr.getBoundingClientRect().right - wrap.left + 16 : sub.getBoundingClientRect().left - wrap.left
    const y = stacked
      ? baseline(fcr) - 0.36 * parseFloat(getComputedStyle(fcr).fontSize) - wrap.top
      : baseline(sub) - 1.02 * parseFloat(getComputedStyle(sub).fontSize) - wrap.top
    egg.style.setProperty('--egg-x', `${x.toFixed(1)}px`)
    egg.style.setProperty('--egg-y', `${y.toFixed(1)}px`)
    egg.style.setProperty('--egg-w', `${Math.max(0, end - x).toFixed(1)}px`)
  }
  const update = () => { sink(); place() }
  fit()
  update()
  document.fonts?.ready.then(() => { fit(); update() })
  matchMedia('(max-width: 600px)').addEventListener?.('change', fit)
  // The font size follows the page's width, so the depth changes on every resize, zoom and layout switch.
  if ('ResizeObserver' in window) new ResizeObserver(update).observe(mark)
}
