import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { api } from '../services/api.js'
import Logo from '../components/Logo.jsx'
import {
  AlertIcon,
  CheckIcon,
  ChevronDownIcon,
  EyeIcon,
  EyeOffIcon,
  FileIcon,
  SearchIcon,
  SpinnerIcon,
  UsersIcon,
} from '../components/Icons.jsx'
import { ROLES } from '../constants.js'
import s from './AuthPage.module.css'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function AuthPage() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('signin')

  useEffect(() => {
    if (!loading && user) navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true })
  }, [user, loading, navigate])

  if (loading) return null

  return (
    <div className={s.root}>
      <BrandPanel />
      <main className={s.formSide}>
        <div className={s.mobileBrand}>
          <Logo size={36} />
        </div>
        <div className={s.formCard}>
          <div className={s.tabs} role="tablist">
            <button
              role="tab"
              aria-selected={mode === 'signin'}
              className={`${s.tab} ${mode === 'signin' ? s.tabActive : ''}`}
              onClick={() => setMode('signin')}
            >
              Sign in
            </button>
            <button
              role="tab"
              aria-selected={mode === 'signup'}
              className={`${s.tab} ${mode === 'signup' ? s.tabActive : ''}`}
              onClick={() => setMode('signup')}
            >
              Create account
            </button>
            <span className={`${s.tabIndicator} ${mode === 'signup' ? s.tabIndicatorRight : ''}`} />
          </div>

          <div key={mode} className={mode === 'signup' ? s.slideFromRight : s.slideFromLeft}>
            {mode === 'signin' ? (
              <SignIn onSwitch={() => setMode('signup')} />
            ) : (
              <SignUp onSwitch={() => setMode('signin')} />
            )}
          </div>
        </div>
        <p className={s.legal}>© {new Date().getFullYear()} AgenDA · Agentic Document Analysis</p>
      </main>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function BrandPanel() {
  return (
    <section className={s.brand}>
      <div className={s.gridBg} />
      <div className={s.glowA} />
      <div className={s.glowB} />

      <div className={s.brandInner}>
        <Logo size={44} tone="light" />

        <div className={s.hero}>
          <p className={s.overline}>
            <span className={s.dot} /> Agentic Document Analysis
          </p>
          <h1 className={s.tagline}>
            Every answer,
            <br />
            traced to its <span className={s.highlight}>source</span>.
          </h1>
          <p className={s.sub}>
            AI-powered intelligence platform for Tender Reference Documents — search, analyse and match expert
            profiles at scale.
          </p>

          <ul className={s.features}>
            <li>
              <span className={s.featureIcon}><SearchIcon size={15} /></span>
              Natural-language search, in French or English
            </li>
            <li>
              <span className={s.featureIcon}><FileIcon size={15} /></span>
              Grounded answers, cited by file and page
            </li>
            <li>
              <span className={s.featureIcon}><UsersIcon size={15} /></span>
              Required profiles &amp; similar missions surfaced
            </li>
          </ul>
        </div>

        <div className={s.preview} aria-hidden="true">
          <div className={s.previewQ}>Quels sont les livrables attendus ?</div>
          <div className={s.previewA}>
            <span className={s.previewLine} style={{ width: '92%' }} />
            <span className={s.previewLine} style={{ width: '78%' }} />
            <span className={s.previewLine} style={{ width: '85%' }} />
            <div className={s.previewSource}>
              <FileIcon size={11} /> TDR_Mission_2023.pdf · Page 4 <span className={s.previewScore}>87%</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */

function PasswordInput({ id, name, value, onChange, placeholder, autoComplete, invalid }) {
  const [show, setShow] = useState(false)
  return (
    <div className={s.passwordWrap}>
      <input
        id={id}
        name={name}
        type={show ? 'text' : 'password'}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className={`${s.input} ${invalid ? s.inputError : ''}`}
      />
      <button type="button" className={s.eyeToggle} onClick={() => setShow((v) => !v)} aria-label="Toggle password visibility">
        {show ? <EyeOffIcon size={15} /> : <EyeIcon size={15} />}
      </button>
    </div>
  )
}

function Field({ label, htmlFor, error, children }) {
  return (
    <div className={s.field}>
      <label className={s.label} htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {error && <span className={s.error}>{error}</span>}
    </div>
  )
}

function SignIn({ onSwitch }) {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  function validate() {
    const e = {}
    if (!form.email.trim()) e.email = 'Required.'
    else if (!EMAIL_RE.test(form.email)) e.email = 'Invalid email.'
    if (!form.password) e.password = 'Required.'
    return e
  }

  function onChange(e) {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
    if (errors[name] || errors.submit) setErrors((er) => ({ ...er, [name]: null, submit: null }))
  }

  async function onSubmit(e) {
    e.preventDefault()
    const v = validate()
    if (Object.keys(v).length) return setErrors(v)
    setBusy(true)
    try {
      const u = await login(form.email, form.password)
      navigate(u.role === 'admin' ? '/admin' : '/dashboard')
    } catch (err) {
      setErrors({ submit: err.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className={s.header}>
        <h2 className={s.title}>Welcome back</h2>
        <p className={s.subtitle}>Sign in to continue to AgenDA</p>
      </div>
      <form className={s.form} onSubmit={onSubmit} noValidate>
        <Field label="Email address" htmlFor="si-email" error={errors.email}>
          <input
            id="si-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={form.email}
            onChange={onChange}
            className={`${s.input} ${errors.email ? s.inputError : ''}`}
          />
        </Field>
        <Field label="Password" htmlFor="si-pw" error={errors.password}>
          <PasswordInput
            id="si-pw"
            name="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={form.password}
            onChange={onChange}
            invalid={errors.password}
          />
        </Field>

        {errors.submit && (
          <div className={s.alertError}>
            <AlertIcon size={15} /> {errors.submit}
          </div>
        )}

        <button type="submit" className={s.submitBtn} disabled={busy}>
          {busy ? <SpinnerIcon size={18} /> : 'Sign in'}
        </button>
      </form>
      <p className={s.switchText}>
        Don&apos;t have an account?{' '}
        <button type="button" className={s.switchLink} onClick={onSwitch}>
          Create one
        </button>
      </p>
    </>
  )
}

function passwordStrength(pw) {
  if (!pw) return { score: 0, label: '', color: '' }
  let score = 0
  if (pw.length >= 8) score++
  if (/[A-Z]/.test(pw)) score++
  if (/[0-9]/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++
  return [
    { label: 'Too weak', color: 'var(--danger)' },
    { label: 'Weak', color: 'var(--coral-500)' },
    { label: 'Fair', color: 'var(--warning)' },
    { label: 'Good', color: 'var(--teal-500)' },
    { label: 'Strong', color: 'var(--success)' },
  ].map((x) => ({ ...x, score }))[score]
}

function SignUp({ onSwitch }) {
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', role: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [done, setDone] = useState(false)

  function validate() {
    const e = {}
    if (!form.firstName.trim()) e.firstName = 'Required.'
    if (!form.lastName.trim()) e.lastName = 'Required.'
    if (!form.email.trim()) e.email = 'Required.'
    else if (!EMAIL_RE.test(form.email)) e.email = 'Invalid email.'
    if (!form.role) e.role = 'Select a role.'
    if (!form.password) e.password = 'Required.'
    else if (form.password.length < 8) e.password = 'Min. 8 characters.'
    if (!form.confirm) e.confirm = 'Required.'
    else if (form.confirm !== form.password) e.confirm = "Doesn't match."
    if (!agreed) e.agreed = 'Please accept the terms.'
    return e
  }

  function onChange(e) {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
    if (errors[name] || errors.submit) setErrors((er) => ({ ...er, [name]: null, submit: null }))
  }

  async function onSubmit(e) {
    e.preventDefault()
    const v = validate()
    if (Object.keys(v).length) return setErrors(v)
    setBusy(true)
    try {
      await api.register({
        email: form.email,
        password: form.password,
        first_name: form.firstName,
        last_name: form.lastName,
        role_title: form.role,
      })
      setDone(true)
    } catch (err) {
      setErrors({ submit: err.message })
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <div className={s.successWrap}>
        <div className={s.successIcon}>
          <CheckIcon size={26} />
        </div>
        <h2 className={s.title}>Account created!</h2>
        <p className={s.successMsg}>
          Your request has been sent to the administrator. You&apos;ll be able to sign in once your account is approved.
        </p>
        <button className={s.submitBtn} onClick={onSwitch}>
          Back to Sign in
        </button>
      </div>
    )
  }

  const strength = passwordStrength(form.password)

  return (
    <>
      <div className={s.header}>
        <h2 className={s.title}>Create your account</h2>
        <p className={s.subtitle}>Access is granted after administrator approval</p>
      </div>
      <form className={s.form} onSubmit={onSubmit} noValidate>
        <div className={s.row}>
          <Field label="First name" htmlFor="su-fn" error={errors.firstName}>
            <input
              id="su-fn"
              name="firstName"
              autoComplete="given-name"
              placeholder="Jane"
              value={form.firstName}
              onChange={onChange}
              className={`${s.input} ${errors.firstName ? s.inputError : ''}`}
            />
          </Field>
          <Field label="Last name" htmlFor="su-ln" error={errors.lastName}>
            <input
              id="su-ln"
              name="lastName"
              autoComplete="family-name"
              placeholder="Doe"
              value={form.lastName}
              onChange={onChange}
              className={`${s.input} ${errors.lastName ? s.inputError : ''}`}
            />
          </Field>
        </div>

        <Field label="Email address" htmlFor="su-email" error={errors.email}>
          <input
            id="su-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={form.email}
            onChange={onChange}
            className={`${s.input} ${errors.email ? s.inputError : ''}`}
          />
        </Field>

        <Field label="Role" htmlFor="su-role" error={errors.role}>
          <div className={s.selectWrap}>
            <select
              id="su-role"
              name="role"
              value={form.role}
              onChange={onChange}
              className={`${s.input} ${s.select} ${errors.role ? s.inputError : ''}`}
            >
              <option value="">Select your role…</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <span className={s.selectChevron}>
              <ChevronDownIcon size={14} />
            </span>
          </div>
        </Field>

        <div className={s.row}>
          <Field label="Password" htmlFor="su-pw" error={errors.password}>
            <PasswordInput
              id="su-pw"
              name="password"
              autoComplete="new-password"
              placeholder="Min. 8 chars"
              value={form.password}
              onChange={onChange}
              invalid={errors.password}
            />
          </Field>
          <Field label="Confirm" htmlFor="su-cfm" error={errors.confirm}>
            <PasswordInput
              id="su-cfm"
              name="confirm"
              autoComplete="new-password"
              placeholder="Re-enter"
              value={form.confirm}
              onChange={onChange}
              invalid={errors.confirm}
            />
          </Field>
        </div>

        {form.password && (
          <div className={s.strength}>
            <div className={s.strengthTrack}>
              <div className={s.strengthFill} style={{ width: `${(strength.score / 4) * 100}%`, background: strength.color }} />
            </div>
            <span className={s.strengthLabel} style={{ color: strength.color }}>
              {strength.label}
            </span>
          </div>
        )}

        <label className={s.checkboxLabel}>
          <input
            type="checkbox"
            checked={agreed}
            className={s.checkbox}
            onChange={(e) => {
              setAgreed(e.target.checked)
              if (errors.agreed) setErrors((er) => ({ ...er, agreed: null }))
            }}
          />
          <span>
            I agree to the <span className={s.termLink}>Terms of Service</span> and{' '}
            <span className={s.termLink}>Privacy Policy</span>
          </span>
        </label>
        {errors.agreed && <span className={s.error}>{errors.agreed}</span>}

        {errors.submit && (
          <div className={s.alertError}>
            <AlertIcon size={15} /> {errors.submit}
          </div>
        )}

        <button type="submit" className={s.submitBtn} disabled={busy}>
          {busy ? <SpinnerIcon size={18} /> : 'Create account'}
        </button>
      </form>
      <p className={s.switchText}>
        Already have an account?{' '}
        <button type="button" className={s.switchLink} onClick={onSwitch}>
          Sign in
        </button>
      </p>
    </>
  )
}
