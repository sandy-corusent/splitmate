/** Parses user input like "12", "12.5", "$1,200.50" into integer cents. Returns null if invalid. */
export function parseAmountToCents(input) {
  const s = String(input ?? '').trim().replace(/[$,\s]/g, '')
  const match = /^(\d*)(?:\.(\d{0,2}))?$/.exec(s)
  if (!match || (match[1] === '' && !match[2])) return null
  const dollars = parseInt(match[1] || '0', 10)
  const cents = parseInt((match[2] ?? '').padEnd(2, '0') || '0', 10)
  return dollars * 100 + cents
}

/** Formats cents as "$1,800" or "$12.50". Always positive — callers add wording for direction. */
export function formatMoney(cents) {
  const abs = Math.abs(cents)
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: abs % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(abs / 100)
}

/**
 * Splits totalCents equally across ids. Leftover cents go one each to the
 * first ids so the shares always add up exactly to the total.
 */
export function splitEvenly(totalCents, ids) {
  if (!ids.length) return []
  const base = Math.floor(totalCents / ids.length)
  const remainder = totalCents - base * ids.length
  return ids.map((memberId, i) => ({ memberId, amountCents: base + (i < remainder ? 1 : 0) }))
}

// Percentages are handled as integer basis points (hundredths of a percent):
// 100% = 10000, 33.33% = 3333. Same integer-only approach as cents.
export const FULL_PERCENT_BP = 10000

/** Parses "50", "33.33", "12.5%" into basis points. Empty → 0. Returns null if invalid. */
export function parsePercentToBp(input) {
  const s = String(input ?? '').trim().replace(/%$/, '')
  if (s === '') return 0
  return parseAmountToCents(s) // same format: digits with up to 2 decimals
}

/** Basis points → "50" / "33.33" (no % sign, suitable for an input value). */
export function formatPercent(bp) {
  return bp % 100 === 0 ? String(bp / 100) : (bp / 100).toFixed(2)
}

/**
 * Splits totalCents by percentage ([{ memberId, bp }], bp summing to 10000).
 * Each share is rounded down, then leftover cents go to the largest
 * fractional remainders, so shares always add up exactly to the total.
 */
export function splitByPercent(totalCents, entries) {
  const rows = entries.map(({ memberId, bp }) => {
    const raw = totalCents * bp
    return { memberId, amountCents: Math.floor(raw / FULL_PERCENT_BP), frac: raw % FULL_PERCENT_BP }
  })
  let leftover = totalCents - rows.reduce((s, r) => s + r.amountCents, 0)
  for (const r of [...rows].sort((a, b) => b.frac - a.frac)) {
    if (leftover <= 0) break
    r.amountCents += 1
    leftover -= 1
  }
  return rows.map(({ memberId, amountCents }) => ({ memberId, amountCents }))
}

export function todayISO() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
