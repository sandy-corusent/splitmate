// Balance calculation. Pure functions — always recomputed from scratch from
// the expense list, never stored.

/**
 * Net balance per member in cents: positive = they are owed, negative = they owe.
 * Soft-deleted expenses are always ignored.
 */
export function computeNetBalances(members, expenses) {
  const net = Object.fromEntries(members.map((m) => [m.id, 0]))
  for (const x of expenses) {
    if (x.isDeleted) continue
    net[x.paidBy] = (net[x.paidBy] ?? 0) + x.amountCents
    for (const s of x.splits) {
      net[s.memberId] = (net[s.memberId] ?? 0) - s.amountCents
    }
  }
  return net
}

// Exact search is exponential in the number of non-zero balances; above this
// we fall back to plain greedy matching (still at most n-1 payments).
const MAX_EXACT = 16

/**
 * Returns the minimum set of payments that settles all balances:
 * [{ from, to, amountCents }].
 *
 * The minimum number of payments is n - k, where n is the number of people
 * with a non-zero balance and k is the maximum number of disjoint subgroups
 * whose balances sum to zero (each subgroup of size s settles in s-1
 * payments). We find k with a bitmask DP, then settle each subgroup greedily.
 */
export function simplifyDebts(net) {
  const entries = Object.entries(net).filter(([, v]) => v !== 0)
  if (entries.length === 0) return []
  const parts = entries.length <= MAX_EXACT ? partitionZeroSum(entries) : [entries]
  return parts.flatMap(settleGreedy)
}

function partitionZeroSum(entries) {
  const n = entries.length
  const size = 1 << n
  const sum = new Float64Array(size)
  const dp = new Int8Array(size)
  for (let mask = 1; mask < size; mask++) {
    const low = mask & -mask
    sum[mask] = sum[mask ^ low] + entries[31 - Math.clz32(low)][1]
    let best = 0
    for (let i = 0; i < n; i++) {
      const bit = 1 << i
      if (mask & bit && dp[mask ^ bit] > best) best = dp[mask ^ bit]
    }
    dp[mask] = best + (sum[mask] === 0 ? 1 : 0)
  }

  // Recover an ordering whose zero-sum prefixes mark the subgroup boundaries.
  const order = []
  let mask = size - 1
  while (mask) {
    const target = dp[mask] - (sum[mask] === 0 ? 1 : 0)
    for (let i = 0; i < n; i++) {
      const bit = 1 << i
      if (mask & bit && dp[mask ^ bit] === target) {
        order.push(i)
        mask ^= bit
        break
      }
    }
  }
  order.reverse()

  const parts = []
  let current = []
  let running = 0
  for (const i of order) {
    current.push(entries[i])
    running += entries[i][1]
    if (running === 0) {
      parts.push(current)
      current = []
    }
  }
  return parts
}

function settleGreedy(entries) {
  const creditors = entries.filter(([, v]) => v > 0).map(([id, v]) => ({ id, v }))
  const debtors = entries.filter(([, v]) => v < 0).map(([id, v]) => ({ id, v: -v }))
  const payments = []
  while (creditors.length && debtors.length) {
    creditors.sort((a, b) => b.v - a.v)
    debtors.sort((a, b) => b.v - a.v)
    const c = creditors[0]
    const d = debtors[0]
    const amount = Math.min(c.v, d.v)
    payments.push({ from: d.id, to: c.id, amountCents: amount })
    c.v -= amount
    d.v -= amount
    if (c.v === 0) creditors.shift()
    if (d.v === 0) debtors.shift()
  }
  return payments
}

/** Convenience: net balances + settlements for a hydrated group. */
export function computeGroupBalances(group, expenses) {
  const net = computeNetBalances(group.members, expenses)
  return { net, settlements: simplifyDebts(net) }
}
