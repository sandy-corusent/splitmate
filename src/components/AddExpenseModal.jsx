import { useState } from 'react'
import Modal from './Modal.jsx'
import { Button, ErrorText, Field, inputClass } from './ui.jsx'
import {
  FULL_PERCENT_BP,
  formatMoney,
  formatPercent,
  parseAmountToCents,
  parsePercentToBp,
  splitByPercent,
  splitEvenly,
  todayISO,
} from '../utils/money.js'

const MODES = [
  { id: 'equal', label: 'Equally' },
  { id: 'percent', label: 'By percentage' },
]

/** Even percentages for the given ids, as input strings: 3 people → 33.34 / 33.33 / 33.33. */
function evenPercents(ids) {
  return Object.fromEntries(splitEvenly(FULL_PERCENT_BP, ids).map((s) => [s.memberId, formatPercent(s.amountCents)]))
}

/**
 * Collects an expense and hands it to onSave. Persisting is the caller's job.
 */
export default function AddExpenseModal({ members, currentMemberId, onSave, onClose }) {
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(todayISO())
  const [paidBy, setPaidBy] = useState(currentMemberId ?? members[0]?.id)
  const [selected, setSelected] = useState(() => new Set(members.map((m) => m.id)))
  const [mode, setMode] = useState('equal')
  const [percents, setPercents] = useState({}) // memberId -> input string
  const [error, setError] = useState('')

  const amountCents = parseAmountToCents(amount)
  const participantIds = members.filter((m) => selected.has(m.id)).map((m) => m.id)

  // Percentage mode: parse every selected person's input.
  const bpById = Object.fromEntries(participantIds.map((id) => [id, parsePercentToBp(percents[id])]))
  const percentInvalid = participantIds.some((id) => bpById[id] == null)
  const totalBp = participantIds.reduce((s, id) => s + (bpById[id] ?? 0), 0)
  const remainingBp = FULL_PERCENT_BP - totalBp

  const splits =
    mode === 'equal'
      ? splitEvenly(amountCents ?? 0, participantIds)
      : percentInvalid || remainingBp !== 0
        ? null
        : splitByPercent(amountCents ?? 0, participantIds.map((id) => ({ memberId: id, bp: bpById[id] })))
  const shares = Object.fromEntries((splits ?? []).map((s) => [s.memberId, s.amountCents]))

  // Live preview of a share while percentages don't yet add up to 100%.
  const previewShare = (id) => {
    if (mode === 'equal' || splits) return shares[id] ?? 0
    const bp = bpById[id]
    return bp == null ? null : Math.round(((amountCents ?? 0) * bp) / FULL_PERCENT_BP)
  }

  const switchMode = (next) => {
    if (next === 'percent') setPercents(evenPercents(participantIds))
    setMode(next)
    setError('')
  }

  const toggle = (id) =>
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })

  const allSelected = selected.size === members.length

  const submit = (e) => {
    e.preventDefault()
    if (!description.trim()) return setError('What was it for?')
    if (amountCents == null || amountCents <= 0) return setError('Enter an amount greater than zero.')
    if (!date) return setError('Pick a date.')
    if (participantIds.length === 0) return setError('Select at least one person to share it.')
    if (mode === 'percent') {
      if (percentInvalid) return setError('Percentages can have at most 2 decimal places.')
      if (remainingBp !== 0) return setError(`Percentages must add up to 100% (currently ${formatPercent(totalBp)}%).`)
    }
    onSave({
      description,
      amountCents,
      date,
      paidBy,
      splitType: mode,
      // People given 0% aren't part of the expense.
      splits: splits
        .filter((s) => mode === 'equal' || bpById[s.memberId] > 0)
        .map((s) => (mode === 'percent' ? { ...s, percentBp: bpById[s.memberId] } : s)),
    })
  }

  return (
    <Modal title="Add expense" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="What was it for?" htmlFor="x-desc">
          <input id="x-desc" className={inputClass} value={description} placeholder="e.g. Dinner"
            onChange={(e) => setDescription(e.target.value)} maxLength={80} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Total amount" htmlFor="x-amount">
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">$</span>
              <input id="x-amount" className={`${inputClass} pl-7`} inputMode="decimal" placeholder="0.00"
                value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
          </Field>
          <Field label="Date" htmlFor="x-date">
            <input id="x-date" type="date" className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>

        <Field label="Who paid?" htmlFor="x-paid">
          <select id="x-paid" className={inputClass} value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id === currentMemberId ? `You (${m.name})` : m.name}
              </option>
            ))}
          </select>
        </Field>

        <fieldset>
          <legend className="mb-1 text-sm font-medium text-slate-700">Split</legend>
          <div role="radiogroup" className="mb-3 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
            {MODES.map((m) => (
              <button key={m.id} type="button" role="radio" aria-checked={mode === m.id}
                onClick={() => switchMode(m.id)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  mode === m.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}>
                {m.label}
              </button>
            ))}
          </div>

          <div className="mb-1 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              {mode === 'equal' ? 'Shared equally between' : 'Enter each person’s percentage'}
            </span>
            <div className="flex gap-3">
              {mode === 'percent' && participantIds.length > 0 && (
                <button type="button" className="text-xs font-medium text-emerald-700 hover:underline"
                  onClick={() => setPercents(evenPercents(participantIds))}>
                  Reset to even
                </button>
              )}
              <button type="button" className="text-xs font-medium text-emerald-700 hover:underline"
                onClick={() => setSelected(new Set(allSelected ? [] : members.map((m) => m.id)))}>
                {allSelected ? 'Clear all' : 'Select all'}
              </button>
            </div>
          </div>

          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {members.map((m) => {
              const on = selected.has(m.id)
              const share = on ? previewShare(m.id) : null
              return (
                <li key={m.id} className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50">
                  <label className="flex flex-1 cursor-pointer items-center gap-3">
                    <input type="checkbox" className="h-4 w-4 accent-emerald-600" checked={on}
                      onChange={() => toggle(m.id)} />
                    <span className="flex-1 text-sm text-slate-800">
                      {m.id === currentMemberId ? 'You' : m.name}
                    </span>
                  </label>
                  {mode === 'percent' && on && (
                    <div className="relative w-24">
                      <input inputMode="decimal" aria-label={`Percentage for ${m.name}`} placeholder="0"
                        className={`${inputClass} py-1 pr-7 text-right text-sm ${bpById[m.id] == null ? 'border-red-400' : ''}`}
                        value={percents[m.id] ?? ''}
                        onChange={(e) => setPercents((p) => ({ ...p, [m.id]: e.target.value }))} />
                      <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-sm text-slate-400">%</span>
                    </div>
                  )}
                  <span className={`w-20 text-right text-sm tabular-nums ${on ? 'text-slate-700' : 'text-slate-300'}`}>
                    {share == null ? '—' : formatMoney(share)}
                  </span>
                </li>
              )
            })}
          </ul>

          {mode === 'percent' && participantIds.length > 0 && !percentInvalid && (
            <p className={`mt-2 text-right text-xs font-medium ${remainingBp === 0 ? 'text-emerald-600' : 'text-amber-700'}`}>
              {remainingBp === 0
                ? 'Adds up to 100%'
                : remainingBp > 0
                  ? `${formatPercent(remainingBp)}% left to assign`
                  : `${formatPercent(-remainingBp)}% over 100%`}
            </p>
          )}
        </fieldset>

        <ErrorText>{error}</ErrorText>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Save</Button>
        </div>
      </form>
    </Modal>
  )
}
