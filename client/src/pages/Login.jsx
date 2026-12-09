import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { isUserId } from '../auth.js'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useLanguage } from '../contexts/LanguageContext.jsx'

function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const { t } = useLanguage()
  const [value, setValue] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    const id = value.trim()
    if (id === '') {
      setError(t.userIdRequired)
      return
    }
    if (!isUserId(id)) {
      setError(t.userIdInvalid)
      return
    }
    login(id)
    navigate('/dashboard')
  }

  return (
    <>
      <div className="page-top">
        <h1>{t.loginTitle}</h1>
      </div>
      <form className="card" onSubmit={handleSubmit} noValidate>
        {error && <p className="errors">{error}</p>}
        <div className="field">
          <label htmlFor="user">{t.userIdLabel}</label>
          <input
            id="user"
            type="text"
            inputMode="numeric"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
          <p className="hint">{t.userIdHint}</p>
        </div>
        <button className="btn" type="submit">
          {t.loginBtn}
        </button>
      </form>
    </>
  )
}

export default Login
