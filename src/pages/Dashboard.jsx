import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { getExpensesForGroup, getGroupsForUser } from '../data/storage.js'
import { computeNetBalances } from '../utils/balances.js'
import { formatMoney } from '../utils/money.js'
import BalanceLabel from '../components/BalanceLabel.jsx'

export default function Dashboard() {
  const { user } = useAuth()

  const groups = useMemo(
    () =>
      getGroupsForUser(user.id).map((g) => {
        const me = g.members.find((m) => m.userId === user.id)
        const net = computeNetBalances(g.members, getExpensesForGroup(g.id))
        return { ...g, myBalance: net[me.id] ?? 0 }
      }),
    [user.id],
  )

  const owedToYou = groups.reduce((s, g) => s + Math.max(g.myBalance, 0), 0)
  const youOwe = groups.reduce((s, g) => s + Math.max(-g.myBalance, 0), 0)
  const net = owedToYou - youOwe

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900">Hi, {user.name}</h1>
        {groups.length > 0 && (
          <Link to="/group/new" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
            Create group
          </Link>
        )}
      </div>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Owed to you" value={formatMoney(owedToYou)} tone={owedToYou > 0 ? 'text-emerald-600' : 'text-slate-900'} />
        <Stat label="You owe" value={formatMoney(youOwe)} tone={youOwe > 0 ? 'text-red-600' : 'text-slate-900'} />
        <Stat
          label="Net balance"
          value={`${net < 0 ? '−' : net > 0 ? '+' : ''}${formatMoney(net)}`}
          tone={net > 0 ? 'text-emerald-600' : net < 0 ? 'text-red-600' : 'text-slate-900'}
        />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Your groups</h2>
        {groups.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="font-semibold text-slate-900">No groups yet</p>
            <p className="mt-1 text-sm text-slate-500">Create a group to start splitting expenses with friends.</p>
            <Link to="/group/new"
              className="mt-5 inline-block rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
              Create group
            </Link>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {groups.map((g) => (
              <li key={g.id}>
                <Link to={`/group/${g.id}`}
                  className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow">
                  <p className="font-bold text-slate-900">{g.name}</p>
                  <p className="mt-0.5 text-sm text-slate-500">
                    {g.members.length} {g.members.length === 1 ? 'member' : 'members'}
                  </p>
                  <BalanceLabel cents={g.myBalance} className="mt-3 block text-sm" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function Stat({ label, value, tone }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold tabular-nums ${tone}`}>{value}</p>
    </div>
  )
}
