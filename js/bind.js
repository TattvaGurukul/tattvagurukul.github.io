/*
 * Shows settings from content.js on the page, and hides whatever has no setting yet.
 * Used by main.js in the browser and by tools/apply-config.mjs for the static HTML.
 *
 *   data-cfg-needs="platform"                shown only when CONFIG.platform is filled in
 *   data-cfg-needs="policies.a|policies.b"   shown when any of them is filled in
 *   data-cfg-needs="recordingPolicy=never"   shown only when the setting is exactly 'never'
 *   data-cfg-not="recordingPolicy=never"     hidden when the setting is exactly 'never'
 *   data-cfg="platform"                      its text becomes the setting
 *   data-cfg-src="somePath"                  its src becomes the setting
 */

/** The value at a dotted path, e.g. 'policies.reschedule'. */
export function cfgValue(config, path) {
  return path.split('.').reduce((v, key) => (v == null ? undefined : v[key]), config)
}

const filled = (v) => (typeof v === 'string' ? v.trim() !== '' : typeof v === 'number' ? Number.isFinite(v) : v != null && v !== false)

/** True if any alternative ('a|b|c=value') holds. */
export function cfgTest(config, expr) {
  return expr.split('|').some((part) => {
    const [path, want] = part.trim().split('=')
    const v = cfgValue(config, path)
    return want === undefined ? filled(v) : String(v ?? '').trim() === want
  })
}

export const cfgText = (config, path) => String(cfgValue(config, path) ?? '').trim()

export function applyBindings(root, config) {
  root.querySelectorAll('[data-cfg]').forEach((el) => { el.textContent = cfgText(config, el.dataset.cfg) })
  root.querySelectorAll('[data-cfg-src]').forEach((el) => {
    const src = cfgText(config, el.dataset.cfgSrc)
    if (src) el.setAttribute('src', src)
  })
  root.querySelectorAll('[data-cfg-needs]').forEach((el) => { el.hidden = !cfgTest(config, el.dataset.cfgNeeds) })
  root.querySelectorAll('[data-cfg-not]').forEach((el) => { el.hidden = cfgTest(config, el.dataset.cfgNot) })
  // Grids that lose items lay out by how many are left (see .details-grid in styles.css).
  root.querySelectorAll('[data-count-visible]').forEach((grid) => {
    grid.dataset.countVisible = String([...grid.children].filter((c) => !c.hidden).length)
  })
}
