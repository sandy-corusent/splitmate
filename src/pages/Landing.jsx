import { Link } from 'react-router-dom'
import Logo from '../components/Logo.jsx'

const features = [
  { title: 'Create groups', body: 'Start a group for a trip, a flat or a dinner club and invite people by email.' },
  { title: 'Track shared expenses', body: 'Log who paid and who shared it. Splitmate splits it equally in seconds.' },
  { title: 'See who owes what', body: 'Balances are simplified to the fewest payments, so settling up is painless.' },
]

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5">
        <Logo />
        <Link to="/login" className="text-sm font-semibold text-slate-700 hover:text-emerald-700">Sign in</Link>
      </header>

      <main className="mx-auto max-w-5xl px-4">
        <section className="py-16 text-center sm:py-24">
          <h1 className="mx-auto max-w-2xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Split shared costs without the awkward maths.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-slate-600">
            Splitmate keeps track of who paid for what in your group and tells everyone exactly who owes whom.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/register"
              className="rounded-lg bg-emerald-600 px-6 py-3 font-semibold text-white shadow-sm hover:bg-emerald-700">
              Get started
            </Link>
            <span className="text-sm text-slate-600">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-emerald-700 hover:underline">Sign in</Link>
            </span>
          </div>
        </section>

        <section className="grid gap-4 pb-24 sm:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="font-bold text-slate-900">{f.title}</h2>
              <p className="mt-2 text-sm text-slate-600">{f.body}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  )
}
