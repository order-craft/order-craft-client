import React, { useState } from 'react'
import { CButton, CSpinner } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilWarning } from '@coreui/icons'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import axios from 'axios'
import { useAuth } from '../../../context/AuthContext'
import { BaseUrl } from '../../../helpers/BaseUrl'
import translations from '../../../app/Language'
import logo from '../../../assets/images/logo-.png'
import './Login.css'

// Demo account — available to every visitor
const DEMO_EMAIL = 'demo@order-craft.net'
const DEMO_PASSWORD = 'Demo2026!'

// Illustrative tickets for the brand panel. They show what the product does
// (orders moving from table to kitchen), not anyone's real data.
const TICKETS = [
  { table: 'Table 4', time: '12:41', items: ['2× Cappuccino', '1× Croissant'], status: 'pending' },
  {
    table: 'Table 9',
    time: '12:38',
    items: ['1× Espresso', '2× Pain au chocolat'],
    status: 'preparing',
  },
  { table: 'To-go #18', time: '12:33', items: ['3× Iced latte'], status: 'completed' },
]

const Login = () => {
  const navigate = useNavigate()
  const { login } = useAuth()

  const t = useSelector((state) => state.language)
  const Language = translations[t] || {}

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [revealed, setRevealed] = useState(false)

  const ticketLabel = {
    pending: Language.statusWaiting || 'Waiting',
    preparing: Language.preparing || 'Preparing',
    completed: Language.ready || 'Ready',
  }

  const handleLogin = async (e) => {
    if (e) e.preventDefault()
    if (!email || !password) {
      setError(Language.enterCredentials)
      return
    }
    setError('')
    setLoading(true)
    try {
      const response = await axios.post(`${BaseUrl}/auth/login`, {
        email: email.trim(),
        password,
      })
      const { token } = response.data
      if (!token) {
        setError(Language.errorMessage)
        return
      }
      localStorage.setItem('token', token)
      login(token)
      navigate('/')
    } catch (err) {
      if (err.response) {
        setError(err.response.data?.error || err.response.data?.msg || Language.invalidCredentials)
      } else if (err.request) {
        setError(Language.loginNetworkError || 'Can’t reach the server. Check your connection.')
      } else {
        setError(Language.errorMessage)
      }
    } finally {
      setLoading(false)
    }
  }

  // Fill the form with the demo credentials (does not auto-submit: the user
  // still presses "Sign in", which is clearer and less surprising).
  const fillDemo = () => {
    setEmail(DEMO_EMAIL)
    setPassword(DEMO_PASSWORD)
    setError('')
  }

  const onEdit = (setter) => (e) => {
    setter(e.target.value)
    if (error) setError('')
  }

  return (
    <div className="lg">
      <section className="lg-brand" aria-hidden="true">
        <div className="lg-mark">
          <img src={logo} alt="" />
          <span>Order Craft</span>
        </div>

        <div className="lg-pitch">
          <h1>{Language.loginPitch || 'Every order, from table to kitchen, in one calm view.'}</h1>
          <p>{Language.loginTagline}</p>
        </div>

        <div className="lg-rail">
          {TICKETS.map((tk, i) => (
            <article key={tk.table} className={`lg-ticket lg-ticket-${i}`}>
              <header>
                <strong>{tk.table}</strong>
                <span>{tk.time}</span>
              </header>
              <ul>
                {tk.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
              <span className={`oc-status is-${tk.status}`}>{ticketLabel[tk.status]}</span>
            </article>
          ))}
        </div>

        <footer className="lg-foot">© {new Date().getFullYear()} Order Craft</footer>
      </section>

      <main className="lg-form-side">
        <form className="lg-form" onSubmit={handleLogin}>
          <div className="lg-form-mark">
            <img src={logo} alt="" />
            <span>Order Craft</span>
          </div>

          <h2 className="lg-title">{Language.SignIn}</h2>
          <p className="lg-sub">{Language.signInHint}</p>

          {error && (
            <div className="lg-error" role="alert">
              <CIcon icon={cilWarning} />
              <span>{error}</span>
            </div>
          )}

          <div className="lg-demo">
            <div className="lg-demo-head">
              <span className="lg-demo-badge">Demo</span>
              <span className="lg-demo-title">
                {Language.demoTitle || 'Try it with the demo account'}
              </span>
            </div>
            <div className="lg-demo-creds">
              <div>
                <span className="lg-demo-label">{Language.Email}</span>
                <code>{DEMO_EMAIL}</code>
              </div>
              <div>
                <span className="lg-demo-label">{Language.Password}</span>
                <code>{DEMO_PASSWORD}</code>
              </div>
            </div>
            <CButton
              type="button"
              size="sm"
              color="primary"
              variant="outline"
              className="lg-demo-btn"
              onClick={fillDemo}
              disabled={loading}
            >
              {Language.useDemo || 'Use demo account'}
            </CButton>
          </div>

          <label className="lg-label" htmlFor="login-email">
            {Language.Email}
          </label>
          <input
            id="login-email"
            className="form-control lg-input"
            type="email"
            placeholder="you@example.com"
            autoComplete="username"
            autoFocus
            value={email}
            onChange={onEdit(setEmail)}
          />

          <div className="lg-label-row">
            <label className="lg-label" htmlFor="login-password">
              {Language.Password}
            </label>
            <button
              type="button"
              className="lg-reveal"
              onClick={() => setRevealed((v) => !v)}
              aria-controls="login-password"
            >
              {revealed ? Language.hide || 'Hide' : Language.show || 'Show'}
            </button>
          </div>
          <input
            id="login-password"
            className="form-control lg-input"
            type={revealed ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={onEdit(setPassword)}
          />

          <button type="submit" className="btn btn-primary lg-submit" disabled={loading}>
            {loading ? (
              <>
                <CSpinner size="sm" className="me-2" /> {Language.signingIn}
              </>
            ) : (
              Language.SignIn
            )}
          </button>

          <p className="lg-forgot">{Language.forgotPassword}</p>
        </form>
      </main>
    </div>
  )
}

export default Login
