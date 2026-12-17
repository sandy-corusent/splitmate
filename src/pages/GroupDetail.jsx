import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { addExpense, softDeleteExpense } from '../data/storage.js'
import useGroupData from '../hooks/useGroupData.js'
import AddExpenseModal from '../components/AddExpenseModal.jsx'
import BalanceLabel from '../components/BalanceLabel.jsx'
import { Button, PendingBadge } from '../components/ui.jsx'
import { formatDate, formatMoney } from '../utils/money.js'

export default function GroupDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const { group, expenses, net, settlements, reload } = useGroupData(id)
  const [showAdd, setShowAdd] = useState(false)

  const me = group?.members.find((m) => m.userId === user.id)
  if (!group || !me) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <p className="font-semibold text-slate-900">Group not found</p>
        <p className="mt-1 text-sm text-slate-500">It doesn't exist or you're not a member.</p>
        <Link to="/dashboard" className="mt-4 inline-block text-sm font-semibold text-emerald-700 hover:underline">Back to dashboard</Link>
      </div>
    )
  }

  const byId = Object.fromEntries(group.members.map((m) => [m.id, m]))
  const label = (memberId) => (memberId === me.id ? 'You' : byId[memberId]?.name ?? 'Unknown')

  const handleSave = (data) => {
    addExpense({ ...data, groupId: group.id, createdBy: user.id })
    setShowAdd(false)
    reload()
  }

  const handleDelete = (x) => {
    if (!window.confirm(`Delete "${x.description}"?`)) return
    softDeleteExpense(x.id, user.id)
    reload()
  }

  // Settlements involving the current user first.
  const sorted = [...settlements].sort(
    (a, b) => Number(b.from === me.id || b.to === me.id) - Number(a.from === me.id || a.to === me.id),
  )

  return (
    <div className="space-y-8">
      <div>
        <Link to="/dashboard" className="text-sm text-slate-500 hover:text-slate-800">← Back to dashboard</Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{group.name}</h1>
            <BalanceLabel cents={net[me.id] ?? 0} className="text-sm" />
          </div>
          <Button onClick={() => setShowAdd(true)}>Add expense</Button>
        </div>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Members ({group.members.length})
        </h2>
        <ul className="flex flex-wrap gap-2">
          {group.members.map((m) => (
            <li key={m.id} className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm">
              <span className={m.status === 'pending' ? 'text-slate-500' : 'text-slate-800'}>
                {m.id === me.id ? `${m.name} (you)` : m.name}
              </span>
              {m.status === 'pending' && <PendingBadge />}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Expenses</h2>
        {expenses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm text-slate-500">No expenses yet. Add the first one.</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {expenses.map((x) => (
              <li key={x.id} className="flex items-center gap-4 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-slate-900">{x.description}</p>
                  <p className="text-sm text-slate-500">
                    {label(x.paidBy)} paid · {formatDate(x.date)} · {x.splitType === 'percent'
                      ? `split by % between ${x.splits.length}`
                      : `split ${x.splits.length} ${x.splits.length === 1 ? 'way' : 'ways'}`}
                  </p>
                </div>
                <p className="font-semibold tabular-nums text-slate-900">{formatMoney(x.amountCents)}</p>
                <button onClick={() => handleDelete(x)} aria-label={`Delete ${x.description}`}
                  className="rounded-md px-2 py-1 text-sm text-slate-400 hover:bg-red-50 hover:text-red-600">
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Balances</h2>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          {sorted.length === 0 ? (
            <p className="text-slate-400">Everyone is settled up.</p>
          ) : (
            <ul className="space-y-2">
              {sorted.map((s) => {
                const amount = formatMoney(s.amountCents)
                if (s.from === me.id) {
                  return <li key={s.from + s.to} className="text-lg font-semibold text-red-600">You owe {label(s.to)} {amount}</li>
                }
                if (s.to === me.id) {
                  return <li key={s.from + s.to} className="text-lg font-semibold text-emerald-600">{label(s.from)} owes you {amount}</li>
                }
                return <li key={s.from + s.to} className="text-sm text-slate-400">{label(s.from)} owes {label(s.to)} {amount}</li>
              })}
            </ul>
          )}
        </div>
      </section>

      {showAdd && (
        <AddExpenseModal
          members={group.members}
          currentMemberId={me.id}
          onSave={handleSave}
          onClose={() => setShowAdd(false)}
        />
      )}
    </div>
  )
}
