import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import AuthShell from '../components/AuthShell.jsx'
import { Button, ErrorText, Field, inputClass } from '../components/ui.jsx'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const submit = (e) => {
    e.preventDefault()
    const res = login(email, password)
    if (!res.ok) return setError(res.error)
    navigate(location.state?.from ?? '/dashboard', { replace: true })
  }

  return (
    <AuthShell
      title="Sign in"
      footer={<>New to Splitmate? <Link to="/register" className="font-semibold text-emerald-700 hover:underline">Create an account</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" htmlFor="email">
          <input id="email" type="email" autoComplete="email" required className={inputClass}
            value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password" htmlFor="password">
          <input id="password" type="password" autoComplete="current-password" required className={inputClass}
            value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <ErrorText>{error}</ErrorText>
        <Button type="submit" className="w-full">Sign in</Button>
      </form>
      <p className="mt-4 text-xs text-slate-400">Test accounts: sandy@test.com, bob@test.com, rahul@test.com, eva@test.com — password “password”.</p>
    </AuthShell>
  )
}
