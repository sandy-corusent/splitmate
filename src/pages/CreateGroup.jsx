import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { EMAIL_RE, useAuth } from '../context/AuthContext.jsx'
import { createGroup, getUserByEmail, normalizeEmail } from '../data/storage.js'
import { Button, ErrorText, Field, PendingBadge, inputClass } from '../components/ui.jsx'

export default function CreateGroup() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [emailInput, setEmailInput] = useState('')
  const [members, setMembers] = useState([]) // [{ email, name, status }]
  const [memberError, setMemberError] = useState('')
  const [error, setError] = useState('')

  const addMember = () => {
    const email = normalizeEmail(emailInput)
    if (!EMAIL_RE.test(email)) return setMemberError('Enter a valid email address.')
    if (email === user.email) return setMemberError("You're already in the group.")
    if (members.some((m) => m.email === email)) return setMemberError('That person is already added.')
    const existing = getUserByEmail(email)
    setMembers((ms) => [...ms, { email, name: existing?.name ?? null, status: existing ? 'active' : 'pending' }])
    setEmailInput('')
    setMemberError('')
  }

  const submit = (e) => {
    e.preventDefault()
    if (!name.trim()) return setError('Give your group a name.')
    const group = createGroup({ name, creatorId: user.id, memberEmails: members.map((m) => m.email) })
    navigate(`/group/${group.id}`, { replace: true })
  }

  return (
    <div className="mx-auto max-w-lg">
      <Link to="/dashboard" className="text-sm text-slate-500 hover:text-slate-800">← Back to dashboard</Link>
      <h1 className="mt-2 mb-6 text-2xl font-bold text-slate-900">Create a group</h1>

      <form onSubmit={submit} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <Field label="Group name" htmlFor="g-name">
          <input id="g-name" className={inputClass} placeholder="e.g. Goa trip" value={name} maxLength={60}
            onChange={(e) => setName(e.target.value)} />
        </Field>

        <div>
          <Field label="Add members by email" htmlFor="g-email">
            <div className="flex gap-2">
              <input id="g-email" type="email" className={inputClass} placeholder="friend@example.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addMember() } }} />
              <Button type="button" variant="secondary" onClick={addMember}>Add</Button>
            </div>
          </Field>
          {memberError && <p className="mt-1 text-sm text-red-600">{memberError}</p>}

          <ul className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
            <li className="flex items-center justify-between px-3 py-2.5">
              <MemberText name={`${user.name} (you)`} email={user.email} />
            </li>
            {members.map((m) => (
              <li key={m.email} className="flex items-center justify-between gap-3 px-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <MemberText name={m.name ?? m.email} email={m.name ? m.email : null} />
                  {m.status === 'pending' && <PendingBadge />}
                </div>
                <button type="button" className="text-sm text-slate-400 hover:text-red-600"
                  aria-label={`Remove ${m.email}`}
                  onClick={() => setMembers((ms) => ms.filter((x) => x.email !== m.email))}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
          {members.some((m) => m.status === 'pending') && (
            <p className="mt-2 text-xs text-slate-500">Pending members get access once they register with that email.</p>
          )}
        </div>

        <ErrorText>{error}</ErrorText>
        <div className="flex justify-end gap-2">
          <Link to="/dashboard" className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</Link>
          <Button type="submit">Create group</Button>
        </div>
      </form>
    </div>
  )
}

function MemberText({ name, email }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-sm font-medium text-slate-800">{name}</p>
      {email && <p className="truncate text-xs text-slate-500">{email}</p>}
    </div>
  )
}
