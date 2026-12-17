import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import AuthShell from '../components/AuthShell.jsx'
import { Button, ErrorText, Field, inputClass } from '../components/ui.jsx'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    const res = register(form)
    if (!res.ok) return setError(res.error)
    navigate('/dashboard', { replace: true })
  }

  return (
    <AuthShell
      title="Create your account"
      footer={<>Already have an account? <Link to="/login" className="font-semibold text-emerald-700 hover:underline">Sign in</Link></>}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Name" htmlFor="name">
          <input id="name" autoComplete="name" className={inputClass} value={form.name} onChange={set('name')} />
        </Field>
        <Field label="Email" htmlFor="email">
          <input id="email" type="email" autoComplete="email" className={inputClass} value={form.email} onChange={set('email')} />
        </Field>
        <Field label="Password" htmlFor="password">
          <input id="password" type="password" autoComplete="new-password" className={inputClass}
            value={form.password} onChange={set('password')} />
        </Field>
        <ErrorText>{error}</ErrorText>
        <Button type="submit" className="w-full">Create account</Button>
      </form>
    </AuthShell>
  )
}
