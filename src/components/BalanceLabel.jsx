import { formatMoney } from '../utils/money.js'

/** "You're owed $X" (green) / "You owe $X" (red) / "All settled" (gray). */
export default function BalanceLabel({ cents, className = '' }) {
  if (cents > 0) return <span className={`font-semibold text-emerald-600 ${className}`}>You're owed {formatMoney(cents)}</span>
  if (cents < 0) return <span className={`font-semibold text-red-600 ${className}`}>You owe {formatMoney(cents)}</span>
  return <span className={`text-slate-400 ${className}`}>All settled</span>
}
